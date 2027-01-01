/**
 * 货盘仓库（ai-hub-warehouse 同级入口）：参照设计图三区布局。
 * 红区 = 顶部 9 Tab 筛选/操作栏（selection-module-nav warehouse-flow-nav）；
 * 蓝区 = 左侧产品目录树（catalog-panel）；黄区 = 右侧产品列表（candidate-catalog-main）。
 * 入库处理 tab = 本地待确认队列（inbound_processing_items）：选品审批与服务器采集池双 intake；
 * 确认入库双写正式入库与货盘存放（spec 2026-09-29-inbound-gate-before-warehouse）。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { PanelCollapseButton, PanelExpandRail, usePanelCollapse } from '../panel-collapse'
import type { DelistedPalletItem, InboundProcessingItem, InboundSnapshot, PalletWarehouseItem, SupplyProductDownload } from '../../shared/contracts'
import { fetchErpCapabilities, fetchErpProducts, type ErpCapabilities } from './erpApi'
import { describeDesktopError } from '../../shared/desktopErrorText'
import { runWithSessionRetry } from '../serverApi'
import { useSession } from '../SessionGate'
import { usePageRefresh } from '../pageRefresh'
import { MOCK_CATEGORIES, MOCK_TERTIARY_CATALOG, PENDING_CATEGORY, buildCatalogTree, canonicalCatalogCategory, countCatalogCategory, countCatalogSubcategory, isCatalogBaselineCategory, matchCatalogFilter, resolveCatalogCategory } from './warehouseCatalogData'
import type { InboundCategorySuggestion } from '../../shared/inboundCategorySuggestion'
import ListPaginationBar, { listPageSizeStorageKey, useListPagination } from '../ListPaginationBar'
import { areAllListKeysSelected, toggleListPageKeys } from '../../shared/listSelection'

const HUB_TABS = ['入库处理', '全部产品', '地区货盘', '新品速递', '热销产品', '时节热品', '限时促销', '即将到货', '下架产品'] as const
type HubTab = (typeof HUB_TABS)[number]

// 我的货盘为个人入选视图：总货盘营运栏目五页签名称与功能一并移除，仅留全部产品/地区货盘/即将到货/下架产品
const MINE_HIDDEN_TABS: HubTab[] = ['入库处理', '新品速递', '热销产品', '时节热品', '限时促销']
export function hubTabsForScope(scope: 'warehouse' | 'mine'): readonly HubTab[] {
  return scope === 'mine' ? HUB_TABS.filter(tab => !MINE_HIDDEN_TABS.includes(tab)) : HUB_TABS
}

// 已接入数据源的 Tab：入库处理 / 全部产品 / 新品速递 / 下架产品；其余 Tab 暂无数据源
const DATA_READY_TABS: HubTab[] = ['入库处理', '全部产品', '新品速递', '下架产品']

const INBOUND_FILTERS = [
  { key: 'PENDING', label: '待确认' },
  { key: 'CONFIRMED', label: '已确认' },
  { key: 'REJECTED', label: '已驳回' }
] as const
type InboundFilter = (typeof INBOUND_FILTERS)[number]['key']

type CatalogPath = { category: string; subcategory: string; tertiaryCategory: string }

// 标题关键词兜底表：原始类目名匹配不上目录时使用（货源标题多为英文）
const CATEGORY_KEYWORDS: { category: string; subcategory?: string; keywords: string[] }[] = [
  { category: '汽车用品', subcategory: '电动车', keywords: ['electric tricycle', 'electric bike', 'e-bike', 'ebike', 'electric bicycle', 'scooter'] },
  { category: '汽车用品', subcategory: '摩托车配附件', keywords: ['motorcycle', 'motorbike'] },
  { category: '汽车用品', subcategory: '车灯', keywords: ['headlight', 'taillight', 'light bar'] },
  { category: '汽车用品', subcategory: '汽车内饰用品', keywords: ['seat cover', 'car interior', 'floor mat'] },
  { category: '汽摩及配件', subcategory: '电动车配件', keywords: ['hub motor', 'controller', 'battery pack'] },
  { category: '五金工具', subcategory: '电动工具', keywords: ['drill', 'grinder', 'power tool'] },
  { category: '五金工具', subcategory: '手动工具', keywords: ['wrench', 'screwdriver', 'pliers', 'tool set'] },
  { category: '办公文化', keywords: ['office', 'stationery', 'notebook', 'pen'] },
  { category: '居家日用品', keywords: ['kitchen', 'storage', 'household', 'cleaning'] }
]

const nameHit = (a: string, b: string) => Boolean(a) && Boolean(b) && (a === b || a.includes(b) || b.includes(a))

// 自动分类建议是否已被采纳：与入库快照一/二/三级逐级相等（三级空即只比到二级），故刷新与重启后状态不丢
const isSuggestionAdopted = (snapshot: InboundSnapshot, suggestion: InboundCategorySuggestion) =>
  snapshot.category === suggestion.category && (snapshot.subcategory || '') === suggestion.subcategory && (snapshot.tertiaryCategory || '') === suggestion.tertiaryCategory

// 两级匹配：先按快照原始一/二/三级类目名对目录做包含匹配，再按标题关键词兜底；三级匹配不到只推荐到二级
export function recommendCatalogPath(source: { title?: string; category?: string; subcategory?: string; tertiaryCategory?: string }): CatalogPath | null {
  const cat = canonicalCatalogCategory(source.category)
  const sub = (source.subcategory || '').trim()
  const ter = (source.tertiaryCategory || '').trim()
  const groupByName = MOCK_CATEGORIES.find(group => nameHit(group.name, cat))
  if (groupByName) {
    const subName = groupByName.children.find(child => nameHit(child, sub)) || groupByName.children.find(child => nameHit(child, ter)) || ''
    const terName = subName ? (MOCK_TERTIARY_CATALOG[subName] || []).find(option => nameHit(option.name, ter))?.name || '' : ''
    return { category: groupByName.name, subcategory: subName, tertiaryCategory: terName }
  }
  for (const group of MOCK_CATEGORIES) {
    const subName = group.children.find(child => nameHit(child, sub) || child === cat)
    if (subName) {
      const terName = (MOCK_TERTIARY_CATALOG[subName] || []).find(option => nameHit(option.name, ter))?.name || ''
      return { category: group.name, subcategory: subName, tertiaryCategory: terName }
    }
  }
  if (ter) {
    for (const [subName, options] of Object.entries(MOCK_TERTIARY_CATALOG)) {
      const option = options.find(entry => nameHit(entry.name, ter))
      const group = option ? MOCK_CATEGORIES.find(entry => entry.children.includes(subName)) : null
      if (option && group) return { category: group.name, subcategory: subName, tertiaryCategory: option.name }
    }
  }
  const title = (source.title || '').toLocaleLowerCase()
  if (title) {
    for (const entry of CATEGORY_KEYWORDS) {
      if (entry.keywords.some(keyword => title.includes(keyword))) return { category: entry.category, subcategory: entry.subcategory || '', tertiaryCategory: '' }
    }
  }
  return null
}

const DAY_MS = 86400000

export function PalletWarehousePage({ canEdit = false, onReturn, scope = 'warehouse', onSendToEbay, ebaySentIds, onDevRuleTabChange = () => undefined, hubTabRequest = null }: {
  canEdit?: boolean
  onReturn?: (item: PalletWarehouseItem) => Promise<void> | void
  /** warehouse = 总货盘；mine = 我的货盘（个人入选视图，界面与总货盘一致） */
  scope?: 'warehouse' | 'mine'
  /** 我的货盘：送入 eBay 工作台本地产品（成功后由调用方跳转） */
  onSendToEbay?: (warehouseProductId: string) => Promise<void> | void
  /** 已送入 eBay 工作台的货盘编号集合（本地产品/优品草稿同源），仅用于按钮已送态展示 */
  ebaySentIds?: ReadonlySet<string>
  onDevRuleTabChange?: (tab: string) => void
  hubTabRequest?: { tab: string; nonce: number } | null
}) {
  const { profile } = useSession()
  const orgId = profile?.org?.id ?? ''
  const catalogPanel = usePanelCollapse('pallet-catalog')
  const [hubTab, setHubTab] = useState<HubTab>('全部产品')
  useEffect(() => { onDevRuleTabChange(hubTab) }, [hubTab, onDevRuleTabChange])
  const [selected, setSelected] = useState('ALL')
  const [expanded, setExpanded] = useState('')
  const [selectedSubcategory, setSelectedSubcategory] = useState('')
  const [query, setQuery] = useState('')
  const [batchId, setBatchId] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [membershipFilter, setMembershipFilter] = useState('ALL')
  const isAllWarehouse = scope === 'warehouse' && hubTab === '全部产品'
  const isAllMine = scope === 'mine' && hubTab === '全部产品'
  const isRegionMine = scope === 'mine' && hubTab === '地区货盘'
  const isSecondaryMine = scope === 'mine' && (hubTab === '即将到货' || hubTab === '下架产品')
  const [sentFilter, setSentFilter] = useState('ALL')
  const sendingIdsRef = useRef(new Set<string>())
  const [sendingIds, setSendingIds] = useState<ReadonlySet<string>>(new Set())
  const [batchMode, setBatchMode] = useState(false)
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(new Set())
  const [items, setItems] = useState<PalletWarehouseItem[]>([])
  const [delistedItems, setDelistedItems] = useState<DelistedPalletItem[]>([])
  const [coreTermsByWp, setCoreTermsByWp] = useState<Record<string, { zh: string; en: string }>>({})
  const [notice, setNotice] = useState('')
  const [okNotice, setOkNotice] = useState('')
  const [noticeRetry, setNoticeRetry] = useState<(() => void) | null>(null)
  const [inboundItems, setInboundItems] = useState<InboundProcessingItem[]>([])
  const [inboundFilter, setInboundFilter] = useState<InboundFilter>('PENDING')
  const [selectedRegion, setSelectedRegion] = useState('')
  const [inboundNotice, setInboundNotice] = useState('')
  const [inboundOk, setInboundOk] = useState('')
  const [autoSuggestions, setAutoSuggestions] = useState<Record<string, InboundCategorySuggestion>>({})
  const [autoClassifyBusy, setAutoClassifyBusy] = useState('')
  const [caps, setCaps] = useState<ErpCapabilities | null>(null)
  const [capsLoaded, setCapsLoaded] = useState(false)
  const [inboundEdit, setInboundEdit] = useState<{ id: string; draft: InboundSnapshot } | null>(null)
  // 编辑区核心商品词草稿：enFrom 记录英文由哪个中文词译出，用于判断是否需要重新翻译
  const [editTerms, setEditTerms] = useState<{ zh: string; en: string; enFrom: string; busy: boolean; reason: string } | null>(null)
  const [activeInboundId, setActiveInboundId] = useState('')
  // 手动分类草稿：点选左侧目录树只改草稿，「确定」才把一/二/三级写入快照的货盘类目
  const [manualPick, setManualPick] = useState<{ id: string; path: CatalogPath } | null>(null)
  const [warehouseDownloads, setWarehouseDownloads] = useState<Record<string, SupplyProductDownload>>({})
  const [myPalletIds, setMyPalletIds] = useState<Set<string>>(new Set())
  // 目录树名称单源入参：恒为总货盘商品（我的货盘侧复用总货盘结果，不按自身入选推导）
  const [masterItems, setMasterItems] = useState<PalletWarehouseItem[]>([])

  const reloadItems = () => runWithSessionRetry(token => window.desktop.pallet.list(orgId, token)).then(async master => {
    setMasterItems(master)
    if (scope === 'mine') {
      const mine = await runWithSessionRetry(token => window.desktop.myPallet.list(token))
      setItems(mine)
      return mine
    }
    setItems(master)
    return master
  })

  useEffect(() => {
    void reloadItems()
      .catch(reason => failNotice(reason, scope === 'mine' ? '我的货盘加载' : '货盘仓库加载', retryLoad))
  }, [scope, orgId])

  // 我的货盘入选关系：总货盘卡片据此显示「已加入」态；我的货盘页移除后同步清态
  useEffect(() => {
    let alive = true
    runWithSessionRetry(token => window.desktop.myPallet.ids(token))
      .then(ids => { if (alive) setMyPalletIds(new Set(ids)) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (hubTab !== '下架产品') return
    let alive = true
    window.desktop.warehouses.delistedPallet()
      .then(list => { if (alive) setDelistedItems(list) })
      .catch(reason => { if (alive) failNotice(reason, '下架产品加载', retryLoad) })
    return () => { alive = false }
  }, [hubTab])

  // 入库卡/存放卡「查看页面」与主图点击门控：与正式入库卡同口径，仅 DOWNLOADED 图文档案可开服务器详情页
  useEffect(() => {
    if (!['入库处理', '全部产品', '新品速递', '地区货盘', '下架产品'].includes(hubTab)) return
    let alive = true
    runWithSessionRetry(token => window.desktop.warehouses.downloads(token))
      .then(list => { if (alive) setWarehouseDownloads(Object.fromEntries(list.map(item => [item.warehouseProductId, item]))) })
      .catch(() => undefined)
    return () => { alive = false }
  }, [hubTab])

  // 核心商品词补跑：存放/入库卡『中文产品/英文产品』两行取值；优先同源本地产品，回落千问按货盘标题生成（主进程落库）
  const coreTermsAttempted = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!['入库处理', '全部产品', '新品速递', '地区货盘', '下架产品'].includes(hubTab)) return
    const pools: { warehouseProductId: string | null; coreTermZh?: string; coreTermEn?: string }[] = [...masterItems, ...inboundItems, ...delistedItems]
    const unique = [...new Set(pools
      .filter(entry => entry.warehouseProductId && !entry.coreTermZh && !entry.coreTermEn
        && !coreTermsByWp[entry.warehouseProductId] && !coreTermsAttempted.current.has(entry.warehouseProductId))
      .map(entry => String(entry.warehouseProductId)))].slice(0, 10)
    if (!unique.length) return
    unique.forEach(wp => coreTermsAttempted.current.add(wp))
    let reason = ''
    void Promise.all(unique.map(wp => runWithSessionRetry(token => window.desktop.pallet.coreTerms(orgId, wp, token))
      .then(result => { if (result.reason && !reason) reason = result.reason; return result.item })
      .catch(() => null)))
      .then(updated => {
        const byId = new Map(updated.filter((entry): entry is { warehouseProductId: string; coreTermZh: string; coreTermEn: string } => Boolean(entry)).map(entry => [entry.warehouseProductId, entry]))
        if (byId.size) {
          setCoreTermsByWp(prev => {
            const next = { ...prev }
            for (const [wp, entry] of byId) next[wp] = { zh: entry.coreTermZh || '', en: entry.coreTermEn || '' }
            return next
          })
          const merge = <T extends { warehouseProductId: string }>(list: T[]) => list.map(entry => {
            const refreshed = byId.get(entry.warehouseProductId)
            return refreshed ? { ...entry, coreTermZh: refreshed.coreTermZh, coreTermEn: refreshed.coreTermEn } : entry
          })
          setMasterItems(merge)
          setItems(merge)
          setDelistedItems(merge)
        }
        if (reason) setNotice(`核心商品词提取未完成：${reason}`)
      })
  }, [hubTab, masterItems, inboundItems, delistedItems, coreTermsByWp])

  // ERP 能力摘要惰性加载：进入「入库处理」tab 拉取；canEdit 决定写按钮与采集池同步，队列读取对所有有栏目权限成员开放
  useEffect(() => {
    if (hubTab !== '入库处理' || capsLoaded) return
    let alive = true
    fetchErpCapabilities()
      .then(result => { if (alive) setCaps(result) })
      .catch(reason => { if (alive) failInbound(reason, 'ERP 能力摘要获取') })
      .finally(() => { if (alive) setCapsLoaded(true) })
    return () => { alive = false }
  }, [hubTab, capsLoaded])

  const reloadInbound = () => runWithSessionRetry(token => window.desktop.inbound.list(orgId, token)).then(setInboundItems).catch(reason => failInbound(reason, '入库队列加载'))

  // 顶栏「刷新」：原地重拉总货盘/我的货盘列表、入选关系与当前子页签数据（入库队列/下架列表/图文档案）；
  // 不动 hubTab/目录筛选/搜索/勾选，也不重跑 erpIntake 同步（只读共享队列）。
  const refreshPageData = () => {
    void reloadItems().catch(reason => failNotice(reason, scope === 'mine' ? '我的货盘加载' : '货盘仓库加载', retryLoad))
    void runWithSessionRetry(token => window.desktop.myPallet.ids(token))
      .then(ids => setMyPalletIds(new Set(ids)))
      .catch(() => undefined)
    if (hubTab === '入库处理') void reloadInbound()
    if (hubTab === '下架产品') void reloadDelisted()
    if (['入库处理', '全部产品', '新品速递', '地区货盘', '下架产品'].includes(hubTab)) {
      void runWithSessionRetry(token => window.desktop.warehouses.downloads(token))
        .then(list => setWarehouseDownloads(Object.fromEntries(list.map(item => [item.warehouseProductId, item]))))
        .catch(() => undefined)
    }
  }
  usePageRefresh(refreshPageData)

  useEffect(() => {
    if (!hubTabRequest) return
    const target = hubTabRequest.tab as HubTab
    if (!hubTabsForScope(scope).includes(target)) return
    setHubTab(target)
    setBatchMode(false)
    setCheckedKeys(new Set())
    setActiveInboundId('')
    setManualPick(null)
    setSelected('ALL')
    setSelectedSubcategory('')
    if (target === '入库处理') setInboundFilter('PENDING')
  }, [hubTabRequest, scope])

  // 进入 tab 即加载组织共享队列；具备 canEdit 时先同步服务器采集池（COLLECTED）快照，无权限只读共享队列
  useEffect(() => {
    if (hubTab !== '入库处理') return
    let alive = true
    if (!caps?.canEdit) { void reloadInbound(); return () => { alive = false } }
    fetchErpProducts({ status: 'COLLECTED', pageSize: 100 })
      .then(result => runWithSessionRetry(token => window.desktop.inbound.erpIntake(orgId, result.items.map(product => ({
        sourceId: product.id,
        snapshot: {
          platformCode: product.supplier?.code ?? '1688',
          warehouseCode: (product.supplier?.code ?? '1688') === 'GIGACLOUD' ? 'GIGACLOUD' : '1688',
          itemCode: product.sourceProductId || '',
          title: product.titleOriginal || '（无标题）',
          imageUrl: product.images?.[0]?.url || '',
          priceText: product.costPrice != null ? `${product.currency} ${product.costPrice}` : '',
          category: product.category || '',
          subcategory: '',
          tertiaryCategory: '',
          sourceUrl: product.sourceUrl || '',
          tags: [],
          collectedAt: product.createdAt
        }
      })), token)))
      .then(list => { if (alive) setInboundItems(list) })
      .catch(reason => { if (alive) { failInbound(reason, '入库处理同步'); void reloadInbound() } })
    return () => { alive = false }
  }, [hubTab, caps])

  const removeItems = (ids: string[]) => {
    if (!caps?.canEdit) return
    const wpIds = items.filter(item => ids.includes(item.id)).map(item => item.warehouseProductId)
    if (!wpIds.length) return
    void (async () => {
      for (const wpId of wpIds) await runWithSessionRetry(token => window.desktop.inbound.return(orgId, wpId, token))
    })()
      .then(() => reloadItems())
      .then(list => { setItems(list); setMasterItems(list); setCheckedKeys(new Set()) })
      .catch(reason => failNotice(reason, '删除'))
  }

  const syncMyPallet = (list: PalletWarehouseItem[]) => {
    setMyPalletIds(new Set(list.map(item => item.warehouseProductId)))
    if (scope === 'mine') { setItems(list); setCheckedKeys(new Set()) }
  }

  const addToMyPallet = (warehouseProductIds: string[]) => {
    if (!warehouseProductIds.length) return
    void runWithSessionRetry(token => window.desktop.myPallet.add(warehouseProductIds, token))
      .then(syncMyPallet)
      .catch(reason => failNotice(reason, '加入我的货盘'))
  }

  const removeFromMyPallet = (warehouseProductIds: string[]) => {
    if (!warehouseProductIds.length) return
    void runWithSessionRetry(token => window.desktop.myPallet.remove(warehouseProductIds, token))
      .then(list => {
        syncMyPallet(list)
        setNotice('')
        setNoticeRetry(null)
        setOkNotice(`已打回货盘仓库待选：${warehouseProductIds.length} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入`)
      })
      .catch(reason => failNotice(reason, '移出我的货盘'))
  }

  const checkedWarehouseIds = () => visible.filter(item => checkedKeys.has(item.id)).map(item => item.warehouseProductId)
  // 下架 tab 的 checkedKeys 来自 delistedVisible 切片，仅保留属于当前个人货盘的项做移除
  const checkedMinePalletIds = () => {
    if (hubTab !== '下架产品') return checkedWarehouseIds()
    const selectedWp = new Set(delistedVisible.filter(entry => checkedKeys.has(entry.id)).map(entry => entry.warehouseProductId))
    return items.filter(entry => selectedWp.has(entry.warehouseProductId)).map(entry => entry.warehouseProductId)
  }

  const inboundVisible = useMemo(() => {
    const byStatus = inboundItems.filter(item => item.status === inboundFilter)
    const normalized = query.trim().toLocaleLowerCase()
    if (!normalized) return byStatus
    return byStatus.filter(item => `${item.snapshot.title} ${item.snapshot.itemCode}`.toLocaleLowerCase().includes(normalized))
  }, [inboundItems, inboundFilter, query])

  const patchSnapshot = (item: InboundProcessingItem, next: InboundSnapshot, okMessage: string) => {
    if (!caps?.canEdit) return
    void runWithSessionRetry(token => window.desktop.inbound.reedit(orgId, item.id, next, token))
      .then(list => { setInboundItems(list); setInboundEdit(null); setEditTerms(null); setInboundNotice(''); setInboundOk(okMessage) })
      .catch(reason => failInbound(reason, '保存'))
  }

  // 入库卡核心商品词只认 coreTermsByWp（inbound 表不存 core_term，队列行不带该字段）
  const coreOf = (item: InboundProcessingItem) => {
    const wp = item.warehouseProductId || ''
    const entry = wp ? coreTermsByWp[wp] : undefined
    return { zh: entry?.zh || '', en: entry?.en || '' }
  }

  const openInboundEdit = (item: InboundProcessingItem) => {
    if (!caps?.canEdit) return
    const core = coreOf(item)
    setInboundEdit({ id: item.id, draft: { ...item.snapshot } })
    setEditTerms({ zh: core.zh, en: core.en, enFrom: core.zh, busy: false, reason: '' })
    setInboundNotice(''); setInboundOk('')
  }

  const closeInboundEdit = () => { setInboundEdit(null); setEditTerms(null) }

  // 中文产品改动 → 500ms 防抖自动翻译英文；英文只读，失败时保留上一版并给中文原因；清空中文产品时英文一并清空
  useEffect(() => {
    const zh = (editTerms?.zh || '').trim()
    if (!editTerms) return
    if (!zh) { setEditTerms(prev => (prev && !prev.zh.trim() ? { ...prev, en: '', enFrom: '', busy: false, reason: '' } : prev)); return }
    if (editTerms.enFrom === zh) return
    let alive = true
    const timer = window.setTimeout(() => {
      setEditTerms(prev => (prev && prev.zh.trim() === zh ? { ...prev, busy: true, reason: '' } : prev))
      void window.desktop.pallet.translateCoreTerm(zh).then(result => {
        if (!alive) return
        setEditTerms(prev => (prev ? { ...prev, busy: false, en: result.en || prev.en, enFrom: result.en ? zh : prev.enFrom, reason: result.en ? '' : (result.reason || '英文翻译未完成') } : prev))
      }).catch(reason => {
        if (!alive) return
        setEditTerms(prev => (prev ? { ...prev, busy: false, reason: describeDesktopError(reason, '英文翻译') } : prev))
      })
    }, 500)
    return () => { alive = false; window.clearTimeout(timer) }
  }, [editTerms?.zh])

  // 保存＝标题写入库快照 + 中/英文产品写进货盘核心商品词；两步都成功才算保存完成
  const saveInboundEdit = (item: InboundProcessingItem) => {
    if (!caps?.canEdit) return
    const draft = inboundEdit?.id === item.id ? inboundEdit.draft : null
    if (!draft) return
    const wp = item.warehouseProductId || ''
    const zh = (editTerms?.zh || '').trim()
    const en = (editTerms?.en || '').trim()
    const core = coreOf(item)
    const changed = !!editTerms && (zh !== core.zh || en !== core.en)
    const saveTerms = () => {
      if (!wp || !changed) return Promise.resolve()
      return runWithSessionRetry(token => window.desktop.pallet.saveCoreTerms(orgId, { warehouseProductId: wp, coreTermZh: zh, coreTermEn: en }, token)).then(() => {
        setCoreTermsByWp(prev => ({ ...prev, [wp]: { zh, en } }))
        const merge = <T extends { warehouseProductId: string }>(list: T[]) => list.map(entry => (entry.warehouseProductId === wp ? { ...entry, coreTermZh: zh, coreTermEn: en } : entry))
        setMasterItems(merge); setItems(merge); setDelistedItems(merge)
      })
    }
    // 标题写回时以卡片当前快照为底，避免编辑期间手动分类改过的类目被开卡时的旧草稿覆盖
    void saveTerms().then(() => patchSnapshot(item, { ...item.snapshot, title: draft.title }, '已保存编辑：标题与中文产品')).catch(reason => failInbound(reason, '保存编辑'))
  }

  const assignCatalog = (item: InboundProcessingItem, path: CatalogPath, okMessage: string, finish: boolean) => {
    if (finish) { setActiveInboundId(''); setSelectedSubcategory(''); setManualPick(null) }
    patchSnapshot(item, { ...item.snapshot, ...path }, okMessage)
  }

  const catalogPathText = (path: CatalogPath) => [path.category, path.subcategory, path.tertiaryCategory].filter(Boolean).join(' / ')

  const enterManualPick = (item: InboundProcessingItem) => {
    if (!caps?.canEdit) return
    const snapshot = item.snapshot
    // 草稿起点须是树里可继续点选的节点；库外旧类目（如采集原始「汽配」）不作起点，否则「确定」会原样写回并显示已选齐
    const group = catalogTree.categories.find(entry => entry.name === canonicalCatalogCategory(snapshot.category))
    const known = !!group && group.children.length > 0
    setActiveInboundId(item.id)
    setManualPick({ id: item.id, path: known ? { category: canonicalCatalogCategory(snapshot.category), subcategory: snapshot.subcategory || '', tertiaryCategory: snapshot.tertiaryCategory || '' } : { category: '', subcategory: '', tertiaryCategory: '' } })
    setInboundNotice(''); setInboundOk('')
  }

  const exitManualPick = () => { setActiveInboundId(''); setManualPick(null); setSelectedSubcategory('') }

  const setManualPath = (path: CatalogPath) => setManualPick(prev => (prev ? { ...prev, path } : prev))

  const confirmManualPick = (item: InboundProcessingItem) => {
    if (!caps?.canEdit) return
    if (!manualPick || manualPick.id !== item.id) return
    const path = manualPick.path
    assignCatalog(item, path, `已按手动选择归位类目：${catalogPathText(path)}`, true)
  }

  // 手动分类时树的高亮与点选跟随草稿，而非目录筛选选中项
  const treeActiveClass = (name: string, parent: string, tertiary = false) => {
    if (manualPick) {
      const path = manualPick.path
      if (tertiary) return path.tertiaryCategory === name && path.subcategory === parent ? 'active' : ''
      return parent ? (path.subcategory === name && path.category === parent ? 'active' : '') : (path.category === name ? 'active' : '')
    }
    return selected === name ? 'active' : ''
  }

  const confirmInbound = (id: string) => {
    if (!caps?.canEdit) return
    void runWithSessionRetry(token => window.desktop.inbound.confirm(orgId, id, token))
      .then(list => {
        setInboundItems(list)
        return reloadItems()
      })
      .then(list => { setItems(list); setInboundNotice(''); setInboundOk('已确认转入正式入库与货盘仓库') })
      .catch(reason => failInbound(reason, '确认入库'))
  }

  const rejectInbound = (id: string) => {
    if (!caps?.canEdit) return
    if (!window.confirm('确认驳回该产品？驳回后不写入正式入库与货盘仓库。')) return
    void runWithSessionRetry(token => window.desktop.inbound.reject(orgId, id, token))
      .then(list => { setInboundItems(list); setInboundNotice(''); setInboundOk('已驳回，商品已打回采集候选') })
      .catch(reason => failInbound(reason, '驳回'))
  }

  const returnPalletItem = (item: PalletWarehouseItem) => {
    void Promise.resolve(onReturn?.(item))
      .then(() => reloadItems())
      .then(list => setItems(list))
      .catch(reason => failNotice(reason, '退回入库处理'))
  }

  const countCategory = (name: string) => countCatalogCategory(items, name)
  const countSubcategory = (category: string, sub: string) => countCatalogSubcategory(items, category, sub)

  const regionGroups = [...new Set(items.map(entry => entry.region).filter((region): region is string => Boolean(region)))]
  const activeRegion = selectedRegion && regionGroups.includes(selectedRegion) ? selectedRegion : regionGroups[0] || ''
  const visible = useMemo(() => {
    if (scope === 'warehouse' && hubTab === '地区货盘') return items.filter(entry => entry.region === activeRegion)
    if (hubTab !== '全部产品' && hubTab !== '新品速递' && !(scope === 'mine' && hubTab === '地区货盘')) return [] as PalletWarehouseItem[]
    const base = hubTab === '新品速递'
      ? items.filter(item => Date.now() - Date.parse(item.storedAt) <= 7 * DAY_MS).sort((a, b) => Date.parse(b.storedAt) - Date.parse(a.storedAt))
      : items
    const normalized = query.trim().toLocaleLowerCase()
    return base.filter(item => {
      if (scope === 'mine' && hubTab === '地区货盘' && item.region !== activeRegion) return false
      if (!matchCatalogFilter(item, selected)) return false
      if (normalized && !`${item.title} ${item.itemCode}`.toLocaleLowerCase().includes(normalized)) return false
      if (scope === 'warehouse' && hubTab === '全部产品') {
        if (membershipFilter === 'ADDED' && !myPalletIds.has(item.warehouseProductId)) return false
        if (membershipFilter === 'NOT_ADDED' && myPalletIds.has(item.warehouseProductId)) return false
      }
      if (scope === 'mine' && hubTab === '全部产品') {
        if (sentFilter === 'SENT' && !ebaySentIds?.has(item.warehouseProductId)) return false
        if (sentFilter === 'NOT_SENT' && ebaySentIds?.has(item.warehouseProductId)) return false
      }
      return true
    })
  }, [items, hubTab, selected, query, scope, myPalletIds, membershipFilter, activeRegion, sentFilter, ebaySentIds])

  const delistedVisible = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase()
    return delistedItems.filter(item => {
      if (!matchCatalogFilter(item, selected)) return false
      if (normalized && !`${item.title} ${item.itemCode}`.toLocaleLowerCase().includes(normalized)) return false
      return true
    })
  }, [delistedItems, query, selected])

  // 8 组商品列表独立分页与每页条数本机记忆：切 tab/筛选/地区/搜索或改条数回第 1 页
  const pgAllMine = useListPagination(listPageSizeStorageKey('my-pallet-all'), [hubTab, selected, query, sentFilter])
  const pgRegionMine = useListPagination(listPageSizeStorageKey('my-pallet-region'), [hubTab, activeRegion, selected, query])
  const pgDelistedMine = useListPagination(listPageSizeStorageKey('my-pallet-delisted'), [hubTab, selected, query])
  const pgInbound = useListPagination(listPageSizeStorageKey('warehouse-inbound'), [hubTab, inboundFilter, query])
  const pgAllWarehouse = useListPagination(listPageSizeStorageKey('warehouse-all'), [hubTab, selected, query, membershipFilter])
  const pgRegionWarehouse = useListPagination(listPageSizeStorageKey('warehouse-region'), [hubTab, activeRegion])
  const pgNewWarehouse = useListPagination(listPageSizeStorageKey('warehouse-new'), [hubTab, selected, query])
  const pgDelistedWarehouse = useListPagination(listPageSizeStorageKey('warehouse-delisted'), [hubTab, selected, query])

  const allMineSlice = pgAllMine.paginate(visible)
  const regionMineSlice = pgRegionMine.paginate(visible)
  const delistedMineSlice = pgDelistedMine.paginate(delistedVisible)
  const inboundSlice = pgInbound.paginate(inboundVisible)
  const allWarehouseSlice = pgAllWarehouse.paginate(visible)
  const regionWarehouseSlice = pgRegionWarehouse.paginate(visible)
  const newWarehouseSlice = pgNewWarehouse.paginate(visible)
  const delistedWarehouseSlice = pgDelistedWarehouse.paginate(delistedVisible)

  const activeDelistedSlice = scope === 'mine' ? delistedMineSlice : delistedWarehouseSlice
  const activeStoredSlice = hubTab === '下架产品'
    ? activeDelistedSlice
    : scope === 'mine'
      ? (hubTab === '地区货盘' ? regionMineSlice : allMineSlice)
      : (hubTab === '地区货盘' ? regionWarehouseSlice : hubTab === '新品速递' ? newWarehouseSlice : allWarehouseSlice)
  const activePg = hubTab === '下架产品'
    ? (scope === 'mine' ? pgDelistedMine : pgDelistedWarehouse)
    : scope === 'mine'
      ? (hubTab === '地区货盘' ? pgRegionMine : pgAllMine)
      : (hubTab === '地区货盘' ? pgRegionWarehouse : hubTab === '新品速递' ? pgNewWarehouse : pgAllWarehouse)
  const activePageItems = activeStoredSlice.items
  const activePageKeys = activePageItems.map(item => item.id)
  const canBatchSelectList = DATA_READY_TABS.includes(hubTab) || hubTab === '地区货盘'
  const listGridRef = useRef<HTMLDivElement | null>(null)

  // 切目录/跨地区清空勾选；搜索或数据收缩时剔除不在当前过滤全集中的失效键
  useEffect(() => { setCheckedKeys(new Set()) }, [selected, activeRegion])
  useEffect(() => {
    if (hubTab === '入库处理') return
    const pool = hubTab === '下架产品' ? delistedVisible : visible
    const validIds = new Set(pool.map(item => item.id))
    setCheckedKeys(current => {
      if (!current.size) return current
      const next = new Set([...current].filter(key => validIds.has(key)))
      return next.size === current.size ? current : next
    })
  }, [query, hubTab, visible, delistedVisible])

  const reloadDelisted = () => window.desktop.warehouses.delistedPallet().then(setDelistedItems).catch(reason => failNotice(reason, '下架产品加载', retryLoad))

  const restoreDelisted = (warehouseProductId: string) => {
    void runWithSessionRetry(token => window.desktop.warehouses.restore(orgId, warehouseProductId, token))
      .then(() => Promise.all([reloadDelisted(), reloadItems()]))
      .then(() => { setNotice(''); setInboundOk('已恢复到正式入库') })
      .catch(reason => failNotice(reason, '恢复'))
  }

  const updateDelisted = (item: PalletWarehouseItem) => {
    void runWithSessionRetry(token => window.desktop.warehouses.download(orgId, item.warehouseProductId, token))
      .then(() => { setNotice(''); setInboundOk(`「${item.title}」图文已更新`) })
      .catch(reason => failNotice(reason, '更新产品'))
  }

  const deleteDelisted = (item: PalletWarehouseItem) => {
    if (!window.confirm(`确认永久删除「${item.title}」？删除后不可恢复。`)) return
    void runWithSessionRetry(token => window.desktop.warehouses.deleteProduct(item.warehouseProductId, token))
      .then(() => reloadDelisted())
      .then(() => { setNotice(''); setInboundOk('产品已永久删除') })
      .catch(reason => failNotice(reason, '删除产品'))
  }



  // 错误横幅：中文全文；加载类失败附重试动作；不直显英文技术串
  const failNotice = (reason: unknown, context: string, retry?: () => void) => {
    setInboundOk('')
    setNotice(describeDesktopError(reason, context))
    setNoticeRetry(retry || null)
  }
  const failInbound = (reason: unknown, context: string) => {
    setInboundOk('')
    setInboundNotice(describeDesktopError(reason, context))
  }
  const sendToEbay = async (warehouseProductId: string) => {
    if (!onSendToEbay || sendingIdsRef.current.has(warehouseProductId)) return
    sendingIdsRef.current.add(warehouseProductId)
    setSendingIds(new Set(sendingIdsRef.current))
    setNotice('')
    setNoticeRetry(null)
    try {
      await onSendToEbay(warehouseProductId)
    } catch (reason) {
      failNotice(reason, '送入eBay工作台失败', () => void sendToEbay(warehouseProductId))
    } finally {
      sendingIdsRef.current.delete(warehouseProductId)
      setSendingIds(new Set(sendingIdsRef.current))
    }
  }
  const retryLoad = () => {
    setNotice('')
    setNoticeRetry(null)
    void reloadItems().catch(reason => failNotice(reason, scope === 'mine' ? '我的货盘加载' : '货盘仓库加载', retryLoad))
    void runWithSessionRetry(token => window.desktop.myPallet.ids(token)).then(ids => setMyPalletIds(new Set(ids))).catch(reason => failNotice(reason, '我的货盘入选关系加载', retryLoad))
    if (hubTab === '下架产品') void reloadDelisted()
  }

  const toggleKey = (id: string) => setCheckedKeys(current => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  const catalogTree = useMemo(() => buildCatalogTree(masterItems), [masterItems])

  // 入库「自动分类」：千问按『中文产品』核心商品词在当前产品目录库内检索一/二/三级路径；建议只待采纳，采纳后才写入入库快照
  const runAutoClassify = (item: InboundProcessingItem) => {
    if (!caps?.canEdit) return
    const warehouseProductId = item.warehouseProductId || ''
    if (!warehouseProductId) { setInboundNotice('该入库商品缺少货盘编号，无法自动分类'); return }
    const snapshot = item.snapshot
    setAutoClassifyBusy(item.id)
    setInboundNotice('')
    setInboundOk('')
    void runWithSessionRetry(token => window.desktop.pallet.autoClassify(orgId, {
      warehouseProductId,
      sourceCategory: [snapshot.sourceCategory, snapshot.sourceSubcategory, snapshot.sourceTertiaryCategory].filter(Boolean).join(' / '),
      tree: catalogTree
    }, token)).then(result => {
      setAutoClassifyBusy('')
      if (result.coreTermZh || result.coreTermEn) {
        const zh = result.coreTermZh || ''
        const en = result.coreTermEn || ''
        setCoreTermsByWp(prev => ({ ...prev, [warehouseProductId]: { zh, en } }))
        setInboundItems(list => list.map(entry => entry.warehouseProductId === warehouseProductId ? { ...entry, coreTermZh: zh, coreTermEn: en } : entry))
      }
      const suggestion = result.suggestion
      if (suggestion) {
        setAutoSuggestions(prev => ({ ...prev, [item.id]: suggestion }))
        setInboundOk(`自动分类建议：${catalogPathText(suggestion)}，点「采纳建议」归位`)
      } else {
        setInboundNotice(result.reason || '千问未匹配到目录库类目，请手动选择')
      }
    }).catch(reason => { setAutoClassifyBusy(''); failInbound(reason, '自动分类') })
  }

  const tertiaryOptions = useMemo(() => {
    if (!selectedSubcategory) return [] as { name: string; icon: string; count: number }[]
    return (catalogTree.tertiary[selectedSubcategory] || []).map(option => ({ ...option, count: items.filter(item => item.tertiaryCategory === option.name).length }))
  }, [items, selectedSubcategory, catalogTree])

  // 存放卡渲染：全部产品/新品速递/地区货盘/下架产品共用，保证红框区口径一致；delisted 传入时附加下架追溯两行事实与下架操作按钮
  const renderStoredCard = (item: PalletWarehouseItem, delisted?: { reason: string; at: string | null }) => {
    const scoreValue = item.gigaIndex ?? item.score ?? null
    const coreEntry = item.warehouseProductId ? coreTermsByWp[item.warehouseProductId] : undefined
    const coreZh = coreEntry?.zh || item.coreTermZh || ''
    const coreEn = coreEntry?.en || item.coreTermEn || ''
    const scoreGrade = scoreValue === null ? null : Math.round(scoreValue) >= 80 ? 'A' : Math.round(scoreValue) >= 65 ? 'B' : 'C'
    const inventoryText = item.sellableInventory !== null && item.sellableInventory !== undefined ? item.sellableInventory.toLocaleString('zh-CN') : item.salesText?.replace(/^(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*/i, '') || '待补采'
    const sourceCatalogText = item.sourceCategory ? `${item.sourceCategory} / ${item.sourceSubcategory || '—'} / ${item.sourceTertiaryCategory || '—'}` : '类目待核实'
    const currentCatalogText = item.category ? `${canonicalCatalogCategory(item.category)} / ${item.subcategory || '—'} / ${item.tertiaryCategory || '—'}` : '—'
    const inPending = resolveCatalogCategory(item.category) === PENDING_CATEGORY
    const originCatalogText = item.category ? `${item.category}${item.subcategory ? ` / ${item.subcategory}` : ''}` : '未填写'
    const estimatedTotalText = (item.warehouseProductId ? warehouseDownloads[item.warehouseProductId]?.estimatedTotal : '') || ''
    // 主图与「查看页面」共用同一下载图文页链路：仅 DOWNLOADED 档案可点开
    const downloadId = item.warehouseProductId && warehouseDownloads[item.warehouseProductId]?.status === 'DOWNLOADED' ? item.warehouseProductId : ''
    const openStoredDownload = () => { if (!downloadId) return; void window.desktop.warehouses.openDownload(downloadId).catch(reason => failInbound(reason, '打开下载图文页')) }
    const sentToEbay = Boolean(ebaySentIds?.has(item.warehouseProductId))
    const sendingToEbay = sendingIds.has(item.warehouseProductId)
    return <article className={`product-card candidate-product-card supply-source-card${delisted ? ' delisted-product-card' : ''}`} key={item.id}>
      <div className="candidate-card-tools">{batchMode ? <label title="选择商品"><input type="checkbox" checked={checkedKeys.has(item.id)} onChange={() => toggleKey(item.id)}/></label> : null}</div>
      <button type="button" className="product-image" aria-label={downloadId ? `查看下载图文页：${item.title}` : `查看商品图片：${item.title}`} title={downloadId ? '点击查看下载图文页' : undefined} onClick={downloadId ? () => openStoredDownload() : undefined}>
        {item.imageUrl ? <img src={item.imageUrl} alt={item.title}/> : <span>无图</span>}
        {item.promotionText ? <span className="candidate-promotion">{item.promotionText}</span> : null}
        <span className={`score-badge${scoreValue === null ? ' pending' : ''}`} title={scoreValue === null ? 'GIGA Index 未采集，待重读补采' : `评分依据：GIGA Index ${item.gigaIndex}`}>{scoreValue === null ? '待评分' : `${Math.round(scoreValue)}分 · ${scoreGrade}级`}</span>
      </button>
      <div className="product-info supply-source-info">
        <b title={item.title}>{item.title}</b>
        <strong>{item.priceText || '价格待核验'}</strong>
        <dl className="candidate-source-facts">
          <div><dt>原货盘</dt><dd>{item.warehouseCode === 'GIGACLOUD' ? '大健云仓' : item.warehouseCode} · Item Code {item.itemCode || '—'}</dd></div>
          <div><dt>地区货盘</dt><dd>{item.region || '—'}</dd></div>
          <div><dt>预估总额</dt><dd title={estimatedTotalText ? `${estimatedTotalText} (含物流费)` : ''}>{estimatedTotalText ? `${estimatedTotalText} (含物流费)` : '待补采'}</dd></div>
          <div><dt>物流费</dt><dd>{item.shippingFeeText || '待补采'}</dd></div>
          <div><dt>可售库存</dt><dd>{inventoryText}</dd></div>
          <div><dt>原始类目</dt><dd title={sourceCatalogText}>{sourceCatalogText}</dd></div>
          <div><dt>货盘类目</dt><dd title={currentCatalogText}>{currentCatalogText}</dd></div>
          {inPending && <div className="pending-origin-fact"><dt>原类目</dt><dd title={originCatalogText}>{originCatalogText}</dd></div>}
          <div><dt>GIGA Index</dt><dd>{item.gigaIndexText ?? item.gigaIndex ?? '待补采'}</dd></div>
          <div><dt>采集时间</dt><dd>{(item.collectedAt || '').slice(0, 10) || '—'}</dd></div>
          <div><dt>中文产品</dt><dd title={coreZh || ''}>{coreZh || '—'}</dd></div>
          <div><dt>英文产品</dt><dd title={coreEn || ''}>{coreEn || '—'}</dd></div>
          {delisted && <div><dt>下架原因</dt><dd title={delisted.reason}>{delisted.reason || '—'}</dd></div>}
          {delisted && <div><dt>下架时间</dt><dd>{delisted.at ? new Date(delisted.at).toLocaleString('zh-CN') : '—'}</dd></div>}
        </dl>
        <div className="product-actions candidate-next-actions">
          {downloadId ? <button onClick={() => openStoredDownload()}>查看页面</button> : null}
          {delisted ? <>
            <button disabled={!canEdit} onClick={() => updateDelisted(item)}>更新产品</button>
            <button className="primary" disabled={!canEdit} onClick={() => restoreDelisted(item.warehouseProductId)}>重新上架</button>
            <button className="candidate-delete" disabled={!canEdit} onClick={() => deleteDelisted(item)}>删除产品</button>
          </> : <>
            {scope === 'warehouse' ? (
              myPalletIds.has(item.warehouseProductId)
                ? <button className="my-pallet-added" title="点击移出我的货盘" onClick={() => removeFromMyPallet([item.warehouseProductId])}>已加入</button>
                : <button onClick={() => addToMyPallet([item.warehouseProductId])}>加入我的货盘</button>
            ) : <>
              <button className={sentToEbay ? 'pallet-ebay-sent' : 'primary'} disabled={sendingToEbay} aria-busy={sendingToEbay} title={sendingToEbay ? '正在送入 eBay 工作台，请稍候' : sentToEbay ? '已送入 eBay 工作台，点击仍可再次送入' : '送入 eBay 工作台本地产品'} onClick={() => void sendToEbay(item.warehouseProductId)}>{sendingToEbay ? '发送中' : sentToEbay ? '已送eBay' : '送eBay'}</button>
              <button className="candidate-delete" onClick={() => removeFromMyPallet([item.warehouseProductId])}>移除</button>
            </>}
            {scope === 'warehouse' && canEdit && <button onClick={() => returnPalletItem(item)}>退回入库处理</button>}
          </>}
        </div>
      </div>
    </article>
  }

  const toolbarSummary = hubTab !== '入库处理' && !isAllWarehouse && !isAllMine && !isRegionMine && <div className="candidate-zone-summary">
    {hubTab === '下架产品' ? <>
      <span>已下架 <b>{delistedItems.length}</b></span>
      <span>可恢复 <b>{delistedItems.length}</b></span>
      <span>当前显示 <b>{delistedVisible.length}</b></span>
    </> : <>
      <span>{scope === 'mine' ? '我的货盘商品' : '货盘商品'} <b>{items.length}</b></span>
      <span>采集批次 <b>—</b></span>
      <span>采集方式 <b>{items.length ? 1 : 0}</b></span>
      <span>当前显示 <b>{visible.length}</b></span>
    </>}
  </div>

  return <>
    <div className="selection-module-nav warehouse-flow-nav">
      <button type="button" className="section-home-entry" aria-label={`回到${scope==='mine'?'我的货盘':'货盘仓库'}栏目首页`} title={`回到${scope==='mine'?'我的货盘':'货盘仓库'}栏目首页`} onClick={() => { const first = hubTabsForScope(scope)[0]; setHubTab(first); setBatchMode(false); setCheckedKeys(new Set()); setActiveInboundId(''); setManualPick(null) }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10.5V20h12v-9.5"/><path d="M10 20v-5.5h4V20"/></svg><span>栏目首页</span></button>
      {hubTabsForScope(scope).map(tab => <button key={tab} className={hubTab === tab ? 'active' : ''} onClick={() => { setHubTab(tab); setBatchMode(false); setCheckedKeys(new Set()); setActiveInboundId(''); setManualPick(null) }}><span>{tab}</span></button>)}
    </div>
    <section className={`candidate-page pallet-catalog-page${catalogPanel.collapsed?' side-collapsed':''}`}>
      {catalogPanel.collapsed?<PanelExpandRail panel={catalogPanel} label="产品目录库"/>:<aside className="catalog-panel collapsible-aside">
        <div className="catalog-heading catalog-heading-row"><h2>产品目录库</h2><PanelCollapseButton panel={catalogPanel}/></div>
        <button className={`catalog-all ${selected === 'ALL' ? 'active' : ''}`} onClick={() => { setSelected('ALL'); setSelectedSubcategory('') }}><span>全部产品</span><em>{items.length}</em></button>
        <div className="catalog-tree">
          {catalogTree.categories.map(group => {
            const isPending = group.name === PENDING_CATEGORY
            const open = !isPending && expanded === group.name
            return <div className="catalog-group" key={group.name}>
              <button className={treeActiveClass(group.name, '')} title={group.name} onClick={() => {
                if (isPending && manualPick) return
                if (manualPick) { setExpanded(group.name); setSelectedSubcategory(''); setManualPath({ category: group.name, subcategory: '', tertiaryCategory: '' }); return }
                setSelected(group.name); setExpanded(open ? '' : group.name); setSelectedSubcategory('')
              }}>
                <i>{open ? '⌄' : isPending ? '' : '›'}</i><span>{group.name}</span><em>{countCategory(group.name)}</em>
              </button>
              {open && <div>
                {group.children.map(child => <button key={child} className={treeActiveClass(child, group.name)} title={child} aria-expanded={selectedSubcategory===child} onClick={() => {
                  if (manualPick) {
                    setSelectedSubcategory((catalogTree.tertiary[child] || []).length ? child : '')
                    setManualPath({ category: group.name, subcategory: child, tertiaryCategory: '' })
                    return
                  }
                  setSelected(child); setSelectedSubcategory(child)
                }}>
                  <span>{child}</span><em>{countSubcategory(group.name, child)}</em><i className="catalog-sub-chevron" aria-hidden="true">›</i>
                </button>)}
              </div>}
            </div>
          })}
        </div>
        {selectedSubcategory && tertiaryOptions.length > 0 && <div className="tertiary-flyout">
          <div><small>LEVEL 3 CATEGORY</small><b>{selectedSubcategory}</b><button onClick={() => setSelectedSubcategory('')}>×</button></div>
          <div className="tertiary-icon-grid">
            {tertiaryOptions.map(option => <button key={option.name} className={treeActiveClass(option.name, selectedSubcategory, true)} onClick={() => {
              if (manualPick) { setManualPath({ ...manualPick.path, tertiaryCategory: option.name }); return }
              setSelected(option.name); setSelectedSubcategory('')
            }}>
              <i>{option.icon.endsWith('.png') || option.icon.startsWith('data:image/') ? <img src={option.icon} alt={option.name}/> : option.icon}</i><span>{option.name}</span><em>{option.count}</em>
            </button>)}
          </div>
        </div>}
      </aside>}
      <div className="candidate-catalog-main">
        <div className={isSecondaryMine ? 'pallet-toolbar inbound-toolbar-compact secondary-toolbar-compact' : isAllWarehouse || isAllMine || isRegionMine ? 'pallet-toolbar inbound-toolbar-compact warehouse-toolbar-compact' : hubTab === '入库处理' ? 'pallet-toolbar inbound-toolbar-compact' : 'pallet-toolbar'}>
        <div className="warehouse-page-heading"><div><div className="pallet-heading-title-row"><b>{hubTab === '入库处理' ? '入库处理 · 待确认队列' : hubTab === '下架产品' ? '下架产品 · 可恢复' : isRegionMine ? '我的货盘 · 地区货盘' : isAllMine ? '我的货盘 · 入选产品' : scope === 'mine' ? '我的入选 · 货盘仓库选入' : '全部货源 · 已存放'}</b><em>{hubTab === '入库处理' ? inboundVisible.length : hubTab === '下架产品' ? delistedVisible.length : isRegionMine ? items.length : visible.length}</em></div></div>{hubTab === '入库处理' && <div className="pallet-heading-switch"><div className="candidate-view-switch inbound-status-filter">
          {INBOUND_FILTERS.map(filter => <button key={filter.key} className={inboundFilter === filter.key ? 'active' : ''} onClick={() => setInboundFilter(filter.key)}>
            {filter.label} <em>{inboundItems.filter(item => item.status === filter.key).length}</em>
          </button>)}
        </div></div>}{isAllWarehouse && <div className="pallet-heading-switch"><div className="candidate-view-switch membership-status-filter">
          {[{ key: 'ALL', label: '全部货源' }, { key: 'ADDED', label: '已加入货盘' }, { key: 'NOT_ADDED', label: '未加入货盘' }].map(filter => <button key={filter.key} className={membershipFilter === filter.key ? 'active' : ''} aria-pressed={membershipFilter === filter.key} onClick={() => { setMembershipFilter(filter.key); setCheckedKeys(new Set()) }}>{filter.label}</button>)}
        </div></div>}{isAllMine && <div className="pallet-heading-switch"><div className="candidate-view-switch sent-status-filter">
          {[{ key: 'ALL', label: '全部产品' }, { key: 'SENT', label: '已抄送产品' }, { key: 'NOT_SENT', label: '未抄送产品' }].map(filter => <button key={filter.key} className={sentFilter === filter.key ? 'active' : ''} aria-pressed={sentFilter === filter.key} onClick={() => { setSentFilter(filter.key); setCheckedKeys(new Set()) }}>{filter.label}</button>)}
        </div></div>}{isRegionMine && <div className="pallet-heading-switch"><div className="candidate-view-switch region-toolbar-switch">{regionGroups.map(region => <button key={region} className={activeRegion === region ? 'active' : ''} aria-pressed={activeRegion === region} onClick={() => { setSelectedRegion(region); setCheckedKeys(new Set()) }}>{region} <em>{items.filter(entry => entry.region === region).length}</em></button>)}</div></div>}</div>
        <div className="candidate-filterbar">
          <input value={query} onChange={event => setQuery(event.target.value)} aria-label="搜索商品标题、商品ID或供应商" placeholder={hubTab === '入库处理' || isAllWarehouse || isAllMine || isRegionMine || isSecondaryMine ? '搜索商品、ID' : '搜索商品标题、商品ID或供应商'}/>
          {!isAllWarehouse && !isAllMine && !isRegionMine && <select value={batchId} onChange={event => setBatchId(event.target.value)}>
            <option value="ALL">全部采集批次</option>
          </select>}
          {hubTab !== '入库处理' && !isAllWarehouse && !isAllMine && !isRegionMine && <select value={status} onChange={event => setStatus(event.target.value)}>
            <option value="ALL">全部状态</option>
            <option value="SELECTED">AI已入选</option>
            <option value="REVIEW">待人工复核</option>
            <option value="DELETED">已删除</option>
          </select>}
          <button className={batchMode ? 'active candidate-batch-toggle' : 'candidate-batch-toggle'} onClick={() => { setBatchMode(!batchMode); setCheckedKeys(new Set()) }}>{batchMode ? '退出批量' : '批量管理'}</button>
        </div>
        {isSecondaryMine && toolbarSummary}
        </div>
        {batchMode && hubTab !== '入库处理' && canBatchSelectList && <div className="candidate-batchbar">
          <label><input type="checkbox" aria-label="全选当前页" checked={areAllListKeysSelected(checkedKeys, activePageKeys)} onChange={event => setCheckedKeys(current => toggleListPageKeys(current, activePageKeys, event.target.checked))}/>全选当前页</label>
          <span>已选 <b>{checkedKeys.size}</b> 个</span>
          <button type="button" disabled={!checkedKeys.size} onClick={() => setCheckedKeys(new Set())}>清空</button>
          {scope === 'warehouse'
            ? <button disabled={!checkedKeys.size} onClick={() => addToMyPallet(checkedWarehouseIds())}>加入我的货盘</button>
            : <button disabled={!checkedKeys.size} onClick={() => removeFromMyPallet(checkedMinePalletIds())}>移除已选</button>}
          {canEdit && scope === 'warehouse' && <button className="danger" disabled={!checkedKeys.size} onClick={() => removeItems([...checkedKeys])}>删除已选</button>}
        </div>}
        {!isSecondaryMine && toolbarSummary}
        {inboundOk ? <div className="erp-banner erp-banner-ok">{inboundOk}</div> : null}
        {inboundNotice ? <div className="erp-banner erp-banner-error">{inboundNotice}</div> : null}
        {okNotice ? <div className="erp-banner erp-banner-ok"><span>{okNotice}</span></div> : null}
        {notice ? <div className="erp-banner erp-banner-error"><span>{notice}</span>{noticeRetry ? <button type="button" onClick={() => noticeRetry()}>重试</button> : null}</div> : null}
        {hubTab === '入库处理' ? (
          inboundVisible.length === 0 ? <div className="empty-state"><span>◎</span><h2>暂无{INBOUND_FILTERS.find(filter => filter.key === inboundFilter)?.label}产品</h2><p>各货盘（1688、大健云仓等）选品审批通过或服务器采集池 COLLECTED 的原始产品会集中在这里待确认。</p></div> : (
          <>
          <div className="product-grid" ref={listGridRef}>
            {inboundSlice.items.map(item => {
              const snapshot = item.snapshot
              const edit = inboundEdit?.id === item.id ? inboundEdit.draft : null
              const termsDraft = inboundEdit?.id === item.id ? editTerms : null
              const assignedInCatalog = isCatalogBaselineCategory(snapshot.category)
              const rec = assignedInCatalog ? null : recommendCatalogPath(snapshot)
              const scoreValue = snapshot.gigaIndex ?? snapshot.score ?? null
              const scoreGrade = scoreValue === null ? null : Math.round(scoreValue) >= 80 ? 'A' : Math.round(scoreValue) >= 65 ? 'B' : 'C'
              const inventoryText = snapshot.sellableInventory !== null && snapshot.sellableInventory !== undefined ? snapshot.sellableInventory.toLocaleString('zh-CN') : snapshot.salesText?.replace(/^(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*/i, '') || '待补采'
              const sourceCatalogText = snapshot.sourceCategory ? `${snapshot.sourceCategory} / ${snapshot.sourceSubcategory || '—'} / ${snapshot.sourceTertiaryCategory || '—'}` : '类目待核实'
              const currentCatalogText = snapshot.category ? `${snapshot.category} / ${snapshot.subcategory || '—'} / ${snapshot.tertiaryCategory || '—'}` : '—'
              // 入库卡与存放卡同口径：主图与「查看页面」共用下载图文页链路
              const downloadId = item.warehouseProductId && warehouseDownloads[item.warehouseProductId]?.status === 'DOWNLOADED' ? item.warehouseProductId : ''
              const openInboundDownload = () => { if (!downloadId) return; void window.desktop.warehouses.openDownload(downloadId).catch(reason => failInbound(reason, '打开下载图文页')) }
              const estimatedTotalText = (downloadId ? warehouseDownloads[downloadId]?.estimatedTotal : '') || ''
              const coreEntry = item.warehouseProductId ? coreTermsByWp[item.warehouseProductId] : undefined
              const coreZh = coreEntry?.zh || ''
              const coreEn = coreEntry?.en || ''
              const autoSuggestion = autoSuggestions[item.id] || null
              const autoAdopted = autoSuggestion ? isSuggestionAdopted(snapshot, autoSuggestion) : false
              const manualActive = activeInboundId === item.id
              const manualPath = manualPick && manualPick.id === item.id ? manualPick.path : null
              const manualNeedsTertiary = !!(manualPath && (catalogTree.tertiary[manualPath.subcategory] || []).length)
              const manualReady = !!(manualPath?.category && manualPath.subcategory && (!manualNeedsTertiary || manualPath.tertiaryCategory))
              const manualHint = !manualPath?.category ? '请在左侧目录树点选一级类目' : !manualPath.subcategory ? '请继续点选二级类目' : manualNeedsTertiary && !manualPath.tertiaryCategory ? '该二级类目还有三级类目，请继续点选三级类目' : '类目已选齐，点「确定」写入货盘类目'
              return (
              <article className={`product-card candidate-product-card supply-source-card${manualActive ? ' inbound-card-active' : ''}`} key={item.id} onClick={event => { if ((event.target as HTMLElement).closest('button, input, select, textarea, a')) return; if (manualActive) exitManualPick(); else enterManualPick(item) }}>
                <button type="button" className="product-image" aria-label={downloadId ? `查看下载图文页：${snapshot.title}` : `查看商品图片：${snapshot.title}`} title={downloadId ? '点击查看下载图文页' : undefined} onClick={downloadId ? () => openInboundDownload() : undefined}>
                  {snapshot.imageUrl ? <img src={snapshot.imageUrl} alt={snapshot.title}/> : <span>无图</span>}
                  {snapshot.promotionText ? <span className="candidate-promotion">{snapshot.promotionText}</span> : null}
                  <span className={`score-badge${scoreValue === null ? ' pending' : ''}`} title={scoreValue === null ? 'GIGA Index 未采集，待重读补采' : `评分依据：GIGA Index ${snapshot.gigaIndex}`}>{scoreValue === null ? '待评分' : `${Math.round(scoreValue)}分 · ${scoreGrade}级`}</span>
                </button>
                <div className="product-info supply-source-info">
                  <b title={snapshot.title}>{snapshot.title}</b>
                  <strong>{snapshot.priceText || '价格待核验'}</strong>
                  <dl className="candidate-source-facts">
                    <div><dt>原货盘</dt><dd>{snapshot.platformCode === 'GIGACLOUD' ? '大健云仓' : snapshot.platformCode} · Item Code {snapshot.itemCode || '—'}</dd></div>
                    <div><dt>地区货盘</dt><dd>{item.region || '—'}</dd></div>
                    <div><dt>预估总额</dt><dd title={estimatedTotalText ? `${estimatedTotalText} (含物流费)` : ''}>{estimatedTotalText ? `${estimatedTotalText} (含物流费)` : '待补采'}</dd></div>
                    <div><dt>物流费</dt><dd>{snapshot.shippingFeeText || '待补采'}</dd></div>
                    <div><dt>可售库存</dt><dd>{inventoryText}</dd></div>
                    <div><dt>原始类目</dt><dd title={sourceCatalogText}>{sourceCatalogText}</dd></div>
                    <div><dt>货盘类目</dt><dd title={currentCatalogText}>{currentCatalogText}</dd></div>
                    <div><dt>GIGA Index</dt><dd>{snapshot.gigaIndexText ?? snapshot.gigaIndex ?? '待补采'}</dd></div>
                    <div><dt>采集时间</dt><dd>{(snapshot.collectedAt || '').slice(0, 10) || '—'}</dd></div>
                    <div><dt>中文产品</dt><dd title={coreZh || ''}>{coreZh || '—'}</dd></div>
                    <div><dt>英文产品</dt><dd title={coreEn || ''}>{coreEn || '—'}</dd></div>
                    {item.status === 'REJECTED' && <div><dt>驳回时间</dt><dd>{(item.updatedAt || '').slice(0, 10)}</dd></div>}
                    {item.status === 'CONFIRMED' && <div><dt>确认时间</dt><dd>{(item.confirmedAt || '').slice(0, 10)}</dd></div>}
                  </dl>
                  {autoSuggestion || !assignedInCatalog || manualActive ? (
                  <div className="inbound-category-row">
                    {manualActive ? (
                      <>
                        <span className={`path ${manualReady ? 'recommend' : 'empty'}`}>手动选择：{manualPath ? (catalogPathText(manualPath) || '—') : '—'}</span>
                        <span className="hint">{manualHint}</span>
                        <button type="button" className="primary" disabled={!caps?.canEdit || !manualReady} onClick={() => confirmManualPick(item)}>确定</button>
                        <button type="button" onClick={exitManualPick}>取消</button>
                      </>
                    ) : autoSuggestion ? (
                      <>
                        <span className="path recommend">自动分类：{catalogPathText(autoSuggestion)}</span>
                        <button type="button" className={autoAdopted ? 'adopted' : ''} disabled={!caps?.canEdit || autoAdopted} onClick={() => assignCatalog(item, autoSuggestion, `已采纳自动分类建议：${catalogPathText(autoSuggestion)}`, false)}>{autoAdopted ? '已采纳' : '采纳建议'}</button>
                      </>
                    ) : !assignedInCatalog && rec ? (
                      <>
                        <span className="path recommend">推荐：{catalogPathText(rec)}</span>
                        <button type="button" disabled={!caps?.canEdit} onClick={() => assignCatalog(item, rec, `已采纳推荐类目：${catalogPathText(rec)}`, false)}>采纳推荐</button>
                      </>
                    ) : !assignedInCatalog ? (
                      <span className="path empty">未匹配到推荐类目，请手动选择</span>
                    ) : null}
                  </div>
                  ) : null}
                  {edit ? (
                    <div className="inbound-edit-form">
                      <label>标题<input value={edit.title} onChange={event => setInboundEdit({ id: item.id, draft: { ...edit, title: event.target.value } })}/></label>
                      <label>中文产品<input value={termsDraft?.zh ?? ''} placeholder="如 赛车座椅" onChange={event => setEditTerms(prev => (prev ? { ...prev, zh: event.target.value } : prev))}/></label>
                      <label>英文产品（按中文自动翻译）<input value={termsDraft?.en ?? ''} readOnly placeholder={termsDraft?.busy ? '翻译中…' : '填写中文产品后自动生成'}/></label>
                      {termsDraft?.busy ? <span className="edit-hint">正在根据中文产品翻译英文…</span> : null}
                      {!termsDraft?.busy && termsDraft?.reason ? <span className="edit-hint warn">{termsDraft.reason}</span> : null}
                      <div className="product-actions candidate-next-actions"><button className="primary" disabled={!caps?.canEdit} onClick={() => saveInboundEdit(item)}>保存</button><button onClick={closeInboundEdit}>取消</button></div>
                    </div>
                  ) : null}
                  <div className="product-actions candidate-next-actions">
                    {item.status === 'PENDING' && <>
                      <button disabled={!caps?.canEdit} onClick={() => { if (edit) closeInboundEdit(); else openInboundEdit(item) }}>{edit ? '收起编辑' : '重新编辑'}</button>
                      <button className="primary" disabled={!caps?.canEdit} onClick={() => confirmInbound(item.id)}>确认入库</button>
                      <button className="candidate-delete" disabled={!caps?.canEdit} onClick={() => rejectInbound(item.id)}>驳回</button>
                    </>}
                    {item.status === 'REJECTED' && <button disabled={!caps?.canEdit} onClick={() => { if (edit) closeInboundEdit(); else openInboundEdit(item) }}>{edit ? '收起编辑' : '重新编辑'}</button>}
                    {downloadId ? <button onClick={() => openInboundDownload()}>查看页面</button> : null}
                    <button onClick={() => runAutoClassify(item)} disabled={!caps?.canEdit || autoClassifyBusy === item.id}>{autoClassifyBusy === item.id ? '类目检索中…' : '自动分类'}</button>
                    <button className={manualActive ? 'primary' : ''} disabled={!caps?.canEdit} onClick={() => { if (manualActive) exitManualPick(); else enterManualPick(item) }}>{manualActive ? '手动分类中' : '手动分类'}</button>
                  </div>
                </div>
              </article>
              )
            })}
          </div>
          <ListPaginationBar slice={inboundSlice} onPageChange={pgInbound.setPage} onPageSizeChange={pgInbound.setPageSize} ariaLabel="入库处理分页" scrollTargetRef={listGridRef} />
          </>)
        ) : hubTab === '下架产品' ? (
          delistedVisible.length === 0 ? <div className="empty-state"><span>◎</span><h2>暂无下架产品</h2><p>正式入库中下架的商品会保留原因和时间，可在此恢复为有效商品。</p></div> : <>
            <div className="product-grid" ref={listGridRef}>
              {activeDelistedSlice.items.map(item => renderStoredCard(item, { reason: item.delistedReason, at: item.delistedAt }))}
            </div>
            <ListPaginationBar slice={activeDelistedSlice} onPageChange={activePg.setPage} onPageSizeChange={activePg.setPageSize} ariaLabel="下架产品分页" scrollTargetRef={listGridRef} />
          </>
        ) : hubTab === '地区货盘' ? (
          regionGroups.length === 0 ? <div className="empty-state"><span>◎</span><h2>暂无地区货盘</h2><p>产品确认入库时携带地区货盘（如美国货盘）后，会在此按国家货盘分组展示。</p></div> : <>
            {!isRegionMine && <div className="candidate-view-switch inbound-status-filter">{regionGroups.map(region => <button key={region} className={activeRegion === region ? 'active' : ''} onClick={() => setSelectedRegion(region)}>{region} <em>{items.filter(entry => entry.region === region).length}</em></button>)}</div>}
            <div className="product-grid" ref={listGridRef}>{activePageItems.map(item => renderStoredCard(item))}</div>
            <ListPaginationBar slice={activeStoredSlice} onPageChange={activePg.setPage} onPageSizeChange={activePg.setPageSize} ariaLabel="地区货盘分页" scrollTargetRef={listGridRef} />
          </>
        ) : !DATA_READY_TABS.includes(hubTab) ? (
          <div className="empty-state"><span>◎</span><h2>{hubTab} · 即将上线</h2><p>该栏目暂未接入数据源，敬请期待；当前可使用「入库处理 / 全部产品 / 新品速递 / 下架产品」。</p></div>
        ) : visible.length === 0 ? <div className="empty-state"><span>◎</span><h2>{scope === 'mine' ? '暂无我的货盘产品' : '暂无货盘商品'}</h2><p>{scope === 'mine' ? '到「货盘仓库」在产品卡点击「加入我的货盘」挑选适合你营运的产品；加入后可在本页送 AI跨境 营运。' : '当前栏目或筛选条件下没有商品。产品经“入库处理”审核确认后转入这里。'}</p></div> : <>
          <div className="product-grid" ref={listGridRef}>
            {activePageItems.map(item => renderStoredCard(item))}
          </div>
          <ListPaginationBar slice={activeStoredSlice} onPageChange={activePg.setPage} onPageSizeChange={activePg.setPageSize} ariaLabel={isAllMine ? '我的货盘全部产品分页' : hubTab === '新品速递' ? '新品速递分页' : '全部产品分页'} scrollTargetRef={listGridRef} />
        </>}
      </div>
    </section>
  </>
}
