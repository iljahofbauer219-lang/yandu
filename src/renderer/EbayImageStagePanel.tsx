import { useEffect, useRef, useState } from 'react'
import type { EbayImageInspectionReport, ImageModelProfile } from '../shared/contracts'
import {
  DEFAULT_EBAY_IMAGE_CATEGORY_COUNTS,
  EBAY_IMAGE_CATEGORY_COUNT_MAX,
  EBAY_IMAGE_CATEGORY_COUNT_MIN,
  MARKETING_FACTS_VERSION,
  ZERO_EBAY_IMAGE_CATEGORY_COUNTS,
  buildCategoryGenerationPrompt,
  buildCategoryShotCards,
  buildMarketingFactRows,
  describeEbayImageCategoryCounts,
  ebayImageCountsFromLegacyPerCount,
  marketingFactCategoryLabel,
  marketingFactCategoryShortLabel,
  migrateEbayImageStageLane,
  normalizeEbayImageCategoryCounts,
  selectCategoryReferences,
  withEbayImageCategoryCount,
  type EbayCategoryShotCard,
  type EbayImageCategory,
  type EbayImageCategoryCounts,
  type EbayImageOutputMode,
  type EbayMarketingFacts
} from '../shared/ebayImageCategoryPlan'
import { humanizeLinduoImageError, isLinduoNoChannelError } from '../shared/linduoImageFallback'
import {
  DEFAULT_EBAY_IMAGE_MODEL_PRESENCE,
  DEFAULT_EBAY_IMAGE_RULES,
  EBAY_IMAGE_MODEL_PRESENCE_OPTIONS,
  EBAY_IMAGE_RULES,
  describeActiveEbayImageRules,
  normalizeEbayImageModelPresence,
  normalizeEbayImageRules,
  type EbayImageModelPresence,
  type EbayImageRuleState
} from '../shared/ebayImageRules'
import { findDuplicateGroups } from '../shared/imageSimilarity'
import {
  SIMPLE_CATEGORY_COUNT_MIN,
  mergeSimpleGalleryOrder,
  normalizeSimpleCategoryCounts,
  normalizeSimpleOrder,
  simpleSourceCategory,
  triageSimpleSources,
  withSimpleCategoryCount,
  type EbaySimpleBackground,
  type EbaySimpleGalleryMember,
  type EbaySimpleSourceCheck,
  type EbaySimpleTriage
} from '../shared/ebayImageSimpleLane'
import { fillMissingFinalCategories } from '../shared/ebayFinalSetConfirmFill'
import { getTokens } from './serverApi'
import { refreshSession } from '../shared/serverHttp'

// 简化流程：合规内置 → 原图 → 事实卡自动 → 模型+出图模式 → 生图规则勾选 → 一键生成四类图 → 逐图采纳/单张重生 → 保留回显
const CATEGORIES: EbayImageCategory[] = ['HERO', 'PRODUCT', 'PAIN_POINT', 'SCENE']
/** 零度API 整链无通道时自动跨厂商改用的模型（参照上限按其元数据重算） */
const CROSS_VENDOR_MODEL = 'wan2.7-image-pro'
/** 图片优化默认选中的生图模型（用户 2026-12-15 红框指定：Nano Banana 2 · $0.03–0.045/张） */
const DEFAULT_EBAY_IMAGE_STAGE_MODEL_ID='nano-banana-2'
/** 原图优化区单张重生成展示的规则子集：与单图出图直接相关的六条（另三条属批量口径，留在多生图片区） */
const SIMPLE_REGEN_RULE_IDS = ['FIDELITY', 'PLATFORM', 'CLEAN_FRAME', 'COLOR_TRUE', 'SOUND_STRUCTURE', 'SCALE_TRUE']
// 四类配色：数量输入标签与「⑥ 审核与采纳」分组标题共用，便于对应
const CATEGORY_COLORS: Record<EbayImageCategory, string> = {
  HERO: '#e74c3c', PRODUCT: '#27ae60', PAIN_POINT: '#1abc9c', SCENE: '#3498db'
}

interface AssetRecovery {
  sourceUrl: string
  url: string
  status: 'STORED' | 'PENDING' | 'MISSING'
  error?: string
}

interface GeneratedImage {
  cardId: string
  category: EbayImageCategory
  title: string
  url: string
  /** 实际出图模型（零度降级时与所选模型不同） */
  model?: string
  taskId?: string
  notice?: string
  /** 主进程算出的 64 位感知指纹（同类雷同检测用；取不到为空串，不参与判定） */
  hash?: string
  /** 与同类哪张雷同（每组保留第一张，其余标记出来供自动换参照重出/人工处理） */
  dupeOf?: string
  /** 原始分镜 instruction（重生时复用，保证同卡同提示词） */
  instruction?: string
}

interface PersistedState {
  mode: EbayImageOutputMode
  counts: EbayImageCategoryCounts
  rules: EbayImageRuleState
  presence: EbayImageModelPresence
  facts: EbayMarketingFacts | null
  generated: GeneratedImage[]
  keptByCategory: Partial<Record<EbayImageCategory, string[]>>
  preConfirmKept?: Partial<Record<EbayImageCategory, string[]>> | null
  lane?: 'simple' | 'model'
  simpleCounts?: EbayImageCategoryCounts
  simpleTriage?: EbaySimpleTriage | null
  simpleRegen?: Record<string, { url: string; model?: string }>
  simpleGenerated?: GeneratedImage[]
  simpleOrder?: string[]
  simpleDeleted?: string[]
  assetRecovery?: Record<string, AssetRecovery>
}

interface Props {
  listingId: string
  sourceImages: string[]
  sourceLabels: string[]
  title: string
  description: string
  itemSpecifics: Array<{ name: string; value: string }>
  /** 事实卡「核心商品词」与标题优化环节同源，不进大模型 */
  coreTerm: string
  /** 事实卡「搜索长尾词」取标题优化已确认市场词中最主要的 5 个，不进大模型 */
  searchTerms: string[]
  /** 每张原图的角色（主图/细节/场景…），简版档排序按类回传下游用 */
  sourceRoles: string[]
  /** 可选：人工改这张原图的角色；提供时标识胶囊可点开角色选择（首图固定为主图，不参与） */
  onChangeSourceRole?: (url: string, role: string) => void
  /** 可选：人工可选的角色列表 */
  sourceRoleOptions?: Array<{ value: string; label: string }>
  /** 每张原图的合规事实（尺寸+视觉规则），由 App 侧既有快照与缓存报告算出 */
  sourceChecks: EbaySimpleSourceCheck[]
  imageModels: ImageModelProfile[]
  onAllStagesConfirmed: (images: Record<string, string[]>) => void
  /** 可选：从原图选区剔除某张（简版档「非图文页图集」或尺寸不合格时提供） */
  onRemoveFromSelection?: (url: string) => void
  /** 可选：原图转存成功后把新地址回传给持有原图列表的一方（面板回写不了 props.sourceImages） */
  onAssetsStored?: (items: Array<{ sourceUrl: string; url: string }>) => void
  onPersisted?: (state: Record<string, unknown>) => void
  /** 可选：最终图集自动检查报告（App 侧 inspectFinalImages 结果），仅用于逐张未通过显性提示，不参与门禁 */
  finalInspection?: EbayImageInspectionReport | null
}

async function mapWithLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>, onProgress?: (done: number, total: number) => void): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  let done = 0
  const workers = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i], i)
      done++
      onProgress?.(done, items.length)
    }
  })
  await Promise.all(workers)
  return results
}

function readPersisted(listingId: string): PersistedState | null {
  try {
    const raw = localStorage.getItem(`ebay-image-simplified:v1:${listingId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedState> & { perCount?: unknown }
    if (!parsed || typeof parsed !== 'object') return null
    // 旧版单一「每类图片数」自动迁移为四类同值
    const counts = parsed.counts && typeof parsed.counts === 'object'
      ? normalizeEbayImageCategoryCounts(parsed.counts)
      : ebayImageCountsFromLegacyPerCount(parsed.perCount)
    const laneDecision = migrateEbayImageStageLane({ lane: parsed.lane === 'simple' || parsed.lane === 'model' ? parsed.lane : undefined, counts })
    // 旧默认（模型档＋2/1/1/1）一次性迁移为简版：写回防再次触发；写回失败不阻断本次读取
    if (laneDecision.migrated) {
      try { localStorage.setItem(`ebay-image-simplified:v1:${listingId}`, JSON.stringify({ ...parsed, lane: 'simple' })) } catch { /* 忽略写回失败 */ }
    }
    return { assetRecovery: parsed.assetRecovery || {}, mode: parsed.mode === 'TEXT_COMBO' ? 'TEXT_COMBO' : 'PURE', counts, rules: normalizeEbayImageRules(parsed.rules), presence: normalizeEbayImageModelPresence(parsed.presence), facts: parsed.facts || null, generated: Array.isArray(parsed.generated) ? parsed.generated : [], keptByCategory: parsed.keptByCategory || {}, preConfirmKept: parsed.preConfirmKept && typeof parsed.preConfirmKept === 'object' ? parsed.preConfirmKept : null, lane: laneDecision.lane, simpleCounts: parsed.simpleCounts && typeof parsed.simpleCounts === 'object' ? normalizeSimpleCategoryCounts(parsed.simpleCounts) : undefined, simpleTriage: parsed.simpleTriage || null, simpleRegen: parsed.simpleRegen && typeof parsed.simpleRegen === 'object' ? parsed.simpleRegen : {}, simpleGenerated: Array.isArray(parsed.simpleGenerated) ? parsed.simpleGenerated : [], simpleOrder: Array.isArray(parsed.simpleOrder) ? parsed.simpleOrder : [], simpleDeleted: Array.isArray(parsed.simpleDeleted) ? parsed.simpleDeleted : [] }
  } catch {
    return null
  }
}

export default function EbayImageStagePanel(props: Props) {
  // A listing is a separate draft/session; late IPC responses must never cross this boundary.
  return <EbayImageStageSession key={props.listingId} {...props} />
}

function EbayImageStageSession(props: Props) {
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const persisted = useRef<PersistedState | null | undefined>(undefined)
  if (persisted.current === undefined) persisted.current = readPersisted(props.listingId)
  const [mode, setMode] = useState<EbayImageOutputMode>(persisted.current?.mode || 'PURE')
  const [counts, setCounts] = useState<EbayImageCategoryCounts>(persisted.current?.counts || { ...DEFAULT_EBAY_IMAGE_CATEGORY_COUNTS })
  const [rules, setRules] = useState<EbayImageRuleState>(persisted.current?.rules || { ...DEFAULT_EBAY_IMAGE_RULES })
  const [presence, setPresence] = useState<EbayImageModelPresence>(persisted.current?.presence || DEFAULT_EBAY_IMAGE_MODEL_PRESENCE)
  const [facts, setFacts] = useState<EbayMarketingFacts | null>(persisted.current?.facts || null)
  const [factsBusy, setFactsBusy] = useState(false)
  const [factsError, setFactsError] = useState('')
  const [modelId, setModelId] = useState('')
  // 优化档位：简版优化（原图优化→多生图片→图片排序）/ 模型优化（事实卡→规则→生成→采纳全链），默认简版；仅显式持久化模型档才保持模型
  const [lane, setLane] = useState<'simple' | 'model'>(persisted.current?.lane === 'model' ? 'model' : 'simple')
  const [generated, setGenerated] = useState<GeneratedImage[]>(persisted.current?.generated || [])
  const [keptByCategory, setKeptByCategory] = useState<Partial<Record<EbayImageCategory, string[]>>>(persisted.current?.keptByCategory || {})
  const [preConfirmKept, setPreConfirmKept] = useState<Partial<Record<EbayImageCategory, string[]>> | null>(persisted.current?.preConfirmKept ?? null)
  const [simpleCounts, setSimpleCounts] = useState<EbayImageCategoryCounts>(persisted.current?.simpleCounts || { ...ZERO_EBAY_IMAGE_CATEGORY_COUNTS })
  const [simpleTriage, setSimpleTriage] = useState<EbaySimpleTriage | null>(persisted.current?.simpleTriage || null)
  const [simpleRegen, setSimpleRegen] = useState<Record<string, { url: string; model?: string }>>(() => Object.fromEntries(Object.entries(persisted.current?.simpleRegen || {}).filter(([, entry]) => Boolean(entry?.url))))
  const [simpleGenerated, setSimpleGenerated] = useState<GeneratedImage[]>(persisted.current?.simpleGenerated || [])
  const [simpleOrder, setSimpleOrder] = useState<string[]>(persisted.current?.simpleOrder || [])
  const [simpleDeleted, setSimpleDeleted] = useState<string[]>(persisted.current?.simpleDeleted || [])
  const [triageBusy, setTriageBusy] = useState(false)
  const [regenBusyUrl, setRegenBusyUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [regeneratingCardId, setRegeneratingCardId] = useState('')
  const [error, setError] = useState('')
  /** 主进程重试/降级的中文说明（提示条展示） */
  const [genNotice, setGenNotice] = useState('')
  const [failListOpen, setFailListOpen] = useState(true)
  const lastRunRef = useRef<{ cards: EbayCategoryShotCard[]; replace: boolean; sink: 'model' | 'simple' }>({ cards: [], replace: true, sink: 'model' })
  const errorRef = useRef<HTMLDivElement | null>(null)
  const rotateRef = useRef<Record<string, number>>({})

  /** 原图清单变化时，过滤简版档持久化状态中已不在新清单的 URL */
  useEffect(() => {
    if (lane !== 'simple') return
    const sourceSet = new Set(props.sourceImages)
    // 生成图/重生成替换图不在原图清单里，不得随原图清单一起被裁掉，否则出图完成后再渲染会把结果清没
    const generatedUrls = new Set(simpleGenerated.map(image => image.url))
    const regenUrls = new Set(Object.values(simpleRegen).map(entry => entry.url))
    let changed = false
    // 持有方把原图地址换成转存地址后清单里不再有旧地址：分诊结论按转存记录搬到新地址，而不是当成过期条目删掉
    const triageUrl = (url: string) => {
      if (sourceSet.has(url)) return url
      const stored = resolveAssetUrl(url)
      return stored !== url && usable(url) && sourceSet.has(stored) ? stored : ''
    }
    let nextTriage: EbaySimpleTriage | null = simpleTriage
    if (simpleTriage) {
      const nextKeep = simpleTriage.keep.map(triageUrl).filter(Boolean)
      const nextRegen = simpleTriage.regen.map(item => ({ ...item, url: triageUrl(item.url) })).filter(item => item.url)
      const moved = nextKeep.length !== simpleTriage.keep.length || nextRegen.length !== simpleTriage.regen.length
        || nextKeep.some((url, index) => url !== simpleTriage.keep[index]) || nextRegen.some((item, index) => item.url !== simpleTriage.regen[index]?.url)
      if (moved) {
        nextTriage = { ...simpleTriage, keep: nextKeep, regen: nextRegen, checkedAt: new Date().toISOString() }
        setSimpleTriage(nextTriage)
        changed = true
      }
    }
    const nextOrder = simpleOrder.filter(url => sourceSet.has(url) || generatedUrls.has(url) || regenUrls.has(url))
    if (nextOrder.length !== simpleOrder.length) {
      setSimpleOrder(nextOrder)
      changed = true
    }
    const nextDeleted = simpleDeleted.filter(url => sourceSet.has(url) || generatedUrls.has(url) || regenUrls.has(url))
    if (nextDeleted.length !== simpleDeleted.length) {
      setSimpleDeleted(nextDeleted)
      changed = true
    }
    const nextRegenKeys = Object.keys(simpleRegen)
    if (changed) persist({ simpleTriage: nextTriage, simpleOrder: nextOrder, simpleDeleted: nextDeleted, simpleRegen: Object.fromEntries(nextRegenKeys.map(url => [url, simpleRegen[url]])) })
  }, [lane, props.listingId, props.sourceImages])

  const [assetRecovery, setAssetRecovery] = useState<Record<string, AssetRecovery>>(() => Object.fromEntries(Object.entries(persisted.current?.assetRecovery || {}).filter(([key]) => Boolean(key))))
  const [recovering, setRecovering] = useState<string[]>([])
  const [retryMarks, setRetryMarks] = useState<Record<string, { count: number; time: string }>>({})
  const latest = useRef<PersistedState>(null!)
  latest.current = { mode, counts, rules, presence, facts, generated, keptByCategory, preConfirmKept, lane, simpleCounts, simpleTriage, simpleRegen, simpleGenerated, simpleOrder, simpleDeleted, assetRecovery }
  const generatedUrlsOf = (state: PersistedState) => [...new Set([
    ...state.generated.map(image => image.url), ...(state.simpleGenerated || []).map(image => image.url),
    ...Object.values(state.simpleRegen || {}).map(image => image.url)
  ].filter(Boolean))]
  /** 转存成功的记录自带可显示地址；显示与回传一律走它，避免原地址失效后反复破图 */
  const resolveAssetUrl = (url: string) => {
    const asset = latest.current.assetRecovery?.[url]
    return asset && asset.status === 'STORED' && asset.url ? asset.url : url
  }
  const usable = (url: string) => {
    const state = latest.current
    const asset = state.assetRecovery?.[url]
    // 记录指向生成图地址时，说明该地址已被生成图取代、不能复活；其余转存成功即视为可用（原图列表由 App 持有、面板回写不了）
    if (asset) return asset.status === 'STORED' && Boolean(asset.url) && (asset.url === url || !generatedUrlsOf(state).includes(asset.url))
    return !generatedUrlsOf(state).includes(url)
  }
  const isGeneratedSource = (url: string) => {
    const generatedUrls = generatedUrlsOf(latest.current)
    return generatedUrls.includes(url) || generatedUrls.includes(latest.current.assetRecovery?.[url]?.url || '')
  }
  const keptUrls = new Set(Object.values(keptByCategory).flat().filter(usable))
  const generatedRef = useRef(generated)
  useEffect(() => { generatedRef.current = generated }, [generated])

  const persist = (next: Partial<PersistedState>) => {
    if (!alive.current) return
    const state = { ...latest.current, ...next }
    latest.current = state
    try { localStorage.setItem(`ebay-image-simplified:v1:${props.listingId}`, JSON.stringify(state)) } catch { /* 忽略配额错误 */ }
    try { props.onPersisted?.(state as unknown as Record<string, unknown>) } catch { /* 云同步失败不阻断本机操作 */ }
  }

  // 清理旧版写入 localStorage 的空 url 重生成与空键转存记录，避免持续同步脏数据
  useEffect(() => {
    const raw = persisted.current
    if (!raw) return
    const dirtyRegen = Object.values(raw.simpleRegen || {}).some(entry => !entry?.url)
    const dirtyRecovery = Object.keys(raw.assetRecovery || {}).some(key => !key)
    if (dirtyRegen || dirtyRecovery) persist({ simpleRegen, assetRecovery })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // One transaction replaces references in every collection, preserving user edits made while IPC was pending.
  const applyRecovery = (items: AssetRecovery[]) => {
    if (!alive.current) return
    const cleanItems = items.filter(item => item && Boolean(item.sourceUrl))
    const current = latest.current
    const generatedBefore = generatedUrlsOf(current)
    const sourceSet = new Set(props.sourceImages)
    const recovery = { ...current.assetRecovery }
    const replacements = new Map<string, string>()
    for (const item of cleanItems) {
      recovery[item.sourceUrl] = item
      if (item.status === 'STORED' && item.url) {
        replacements.set(item.sourceUrl, item.url)
        recovery[item.url] = { ...item, sourceUrl: item.url }
      }
    }
    const replace = (url: string) => replacements.get(url) || url
    const list = (urls: string[]) => [...new Set(urls.map(replace))]
    const categories = (value: Partial<Record<EbayImageCategory, string[]>>) => Object.fromEntries(Object.entries(value).map(([category, urls]) => [category, list(urls)]))
    const next = {
      generated: current.generated.map(image => ({ ...image, url: replace(image.url) })),
      simpleGenerated: (current.simpleGenerated || []).map(image => ({ ...image, url: replace(image.url) })),
      simpleRegen: Object.fromEntries(Object.entries(current.simpleRegen || {}).map(([url, image]) => [replace(url), { ...image, url: replace(image.url) }])),
      keptByCategory: categories(current.keptByCategory),
      preConfirmKept: current.preConfirmKept ? categories(current.preConfirmKept) : null,
      simpleOrder: list(current.simpleOrder || []), simpleDeleted: list(current.simpleDeleted || []), assetRecovery: recovery
    }
    persist(next)
    generatedRef.current = next.generated
    simpleGeneratedRef.current = next.simpleGenerated
    setGenerated(next.generated); setSimpleGenerated(next.simpleGenerated); setSimpleRegen(next.simpleRegen)
    setKeptByCategory(next.keptByCategory); setPreConfirmKept(next.preConfirmKept)
    setSimpleOrder(next.simpleOrder); setSimpleDeleted(next.simpleDeleted); setAssetRecovery(recovery)
    // 只把「本商品原图、地址确实变了、且新地址不是生成图」的转存结果回传给持有原图列表的一方
    const generatedAfter = generatedUrlsOf({ ...current, ...next })
    const stored = cleanItems.filter(item => item.status === 'STORED' && Boolean(item.url) && item.url !== item.sourceUrl
      && sourceSet.has(item.sourceUrl) && !generatedBefore.includes(item.url) && !generatedAfter.includes(item.url))
    if (stored.length) props.onAssetsStored?.(stored.map(item => ({ sourceUrl: item.sourceUrl, url: item.url })))
  }
  const inFlightRecovery = useRef(new Set<string>())
  const recoverAssets = async (urls: string[], manual = false) => {
    const requested = [...new Set(urls.filter(url => typeof url === 'string' && Boolean(url.trim())))].filter(url => !inFlightRecovery.current.has(url))
    if (!requested.length || !alive.current) return
    requested.forEach(url => inFlightRecovery.current.add(url))
    setRecovering([...inFlightRecovery.current])
    const unchecked = requested.filter(url => !latest.current.assetRecovery?.[url])
    if (unchecked.length) applyRecovery(unchecked.map(url => ({ sourceUrl: url, url, status: 'PENDING' })))
    try {
      let token = getTokens()?.accessToken ?? ''
      let result = await window.desktop.image.recoverAssets(requested, token)
      if (result.items.some(item => item.status !== 'STORED' && (item.error || '').includes('SERVER_SESSION_EXPIRED'))) {
        const refreshed = await refreshSession(token).catch(() => false)
        if (!alive.current) return
        if (refreshed) {
          token = getTokens()?.accessToken ?? ''
          result = await window.desktop.image.recoverAssets(requested, token)
        }
      }
      if (!alive.current) return
      result.items.filter(item => item.status === 'STORED').forEach(item => checkedAssets.current.add(item.url))
      const resolved: AssetRecovery[] = requested.map(url => result.items.find(item => item.sourceUrl === url) || { sourceUrl: url, url, status: 'PENDING', error: '转存未完成，请重试转存。' })
      applyRecovery(resolved)
      if (manual) {
        const now = new Date().toLocaleTimeString('zh-CN', { hour12: false })
        setRetryMarks(prev => {
          const next = { ...prev }
          requested.forEach(url => { next[url] = { count: (prev[url]?.count || 0) + 1, time: now } })
          return next
        })
        if (resolved.every(item => item.status === 'STORED' && Boolean(item.url))) {
          setGenNotice('图片转存成功，已恢复服务器永久地址并更新卡片。')
        }
      }
    } catch {
      applyRecovery(requested.map(url => ({ sourceUrl: url, url, status: latest.current.assetRecovery?.[url]?.status === 'MISSING' ? 'MISSING' : 'PENDING', error: '转存服务暂时不可用，请重试转存；不会重新生成图片。' })))
    } finally {
      requested.forEach(url => inFlightRecovery.current.delete(url))
      if (alive.current) setRecovering([...inFlightRecovery.current])
    }
  }
  const checkedAssets = useRef(new Set<string>())
  const recoveryKey = generatedUrlsOf(latest.current).join('|')
  useEffect(() => {
    const urls = generatedUrlsOf(latest.current).filter(url => !checkedAssets.current.has(url))
    urls.forEach(url => checkedAssets.current.add(url))
    if (urls.length) void recoverAssets(urls)
  }, [recoveryKey])
  const imageFailed = (url: string) => applyRecovery([{ sourceUrl: url, url, status: 'MISSING', error: '图片暂时无法读取，请重试转存恢复原图。' }])
  const recoveryLabel = (url: string) => assetRecovery[url]?.status === 'MISSING' ? '原图待恢复' : '待转存'
  const formatRecoveryError = (reason?: string) => {
    if (reason && reason.includes('SERVER_SESSION_EXPIRED')) return '登录会话已过期或未登录，图片已安全保存在本机。请重新登录后再点击「重试转存」。'
    return reason || '尚未完成服务器转存，请点击「重试转存」重试；不会重新调用模型生成。'
  }
  const renderRecovery = (url: string) => {
    const asset = assetRecovery[url]
    const isBusy = recovering.includes(url)
    const mark = retryMarks[url]
    return <div className="ebay-stage-recovery">
      <span className="ebay-stage-simple-chip warn" title={asset?.error}>{recoveryLabel(url)}</span>
      {isBusy ? <p className="ebay-stage-recovery-hint" role="status">正在转存到服务器，请稍候…</p> : <>
        <p className="ebay-stage-recovery-reason">{formatRecoveryError(asset?.error)}</p>
        {asset?.status === 'MISSING' && <p className="ebay-stage-recovery-hint">原图已失效且本机无缓存：请点下方「重新生成」重出，或「撤销重生成」恢复原图；不会复活死链。</p>}
        {mark && <p className="ebay-stage-recovery-hint">已重试 {mark.count} 次（最近 {mark.time}）仍未完成，可再次重试或稍后重试</p>}
      </>}
      <button type="button" className="yd-button yd-button--secondary" disabled={isBusy} onClick={() => void recoverAssets([url], true)}>{isBusy ? '转存中…' : '重试转存'}</button>
    </div>
  }

  const emit = (kept: Partial<Record<EbayImageCategory, string[]>>) => {
    const mapped: Record<string, string[]> = {}
    for (const category of CATEGORIES) {
      const urls = (kept[category] || []).filter(url => Boolean(url) && usable(url)).map(resolveAssetUrl)
      if (urls.length) mapped[category] = urls
    }
    props.onAllStagesConfirmed(mapped)
  }

  // 进入环节回显：已保留图片直接接入下游（视频/终检链）；简版档有排序存档时以排序为准，不重复回显模型档采纳
  const emittedOnMount = useRef(false)
  useEffect(() => {
    if (lane !== 'model' && emittedOnMount.current) return
    emittedOnMount.current = true
    if (lane === 'simple') return
    emit(keptByCategory)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lane, keptByCategory, assetRecovery])

  // 红条在面板末尾：出错自动滚到可视区，避免用户只看到「生成中」结束而误以为静默失败
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [error])

  // 模型默认推荐：优先默认模型，其次匹配主图/白底 strengths
  useEffect(() => {
    if (modelId || !props.imageModels.length) return
    const preferred=props.imageModels.find(model=>model.id===DEFAULT_EBAY_IMAGE_STAGE_MODEL_ID)
    const recommended = preferred || props.imageModels.find(model => ['主图', '白底', '保真'].some(keyword => (model.strengths || '').includes(keyword) || (model.description || '').includes(keyword))) || props.imageModels[0]
    if (recommended) setModelId(recommended.id)
  }, [props.imageModels, modelId])

  const loadFacts = async () => {
    setFactsBusy(true)
    setFactsError('')
    try {
      const result = await window.desktop.image.marketingFacts({ title: props.title, description: props.description, itemSpecifics: props.itemSpecifics, listingId: props.listingId })
      if (!result) throw new Error('事实卡生成失败：视觉模型未返回可用内容，请确认商品详情后重试')
      setFacts(result)
      persist({ facts: result })
    } catch (reason) {
      setFactsError(reason instanceof Error ? reason.message : '事实卡生成失败')
    } finally {
      setFactsBusy(false)
    }
  }

  // 事实卡自动产出（有详情或属性即可；失败可手动重试）
  useEffect(() => {
    if (facts || factsBusy || !props.sourceImages.length) return
    void loadFacts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facts, factsBusy, props.sourceImages.length, props.listingId])

  // 旧口径存档（无版本戳或版本落后）：挂载后自动重生成一次，版本戳写入后不再触发，避免循环
  const staleFactsRefreshed = useRef(false)
  useEffect(() => {
    if (!facts || staleFactsRefreshed.current || facts.factsVersion === MARKETING_FACTS_VERSION) return
    staleFactsRefreshed.current = true
    void loadFacts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facts])

  // 参照上限优先读模型元数据（0=纯文生图不传参照），缺失按模型族回退，与主进程裁剪规则一致；按实际出图模型取值（降级/切换时不用旧选中值）
  const referenceLimitFor = (id: string): number => {
    const profile = props.imageModels.find(model => model.id === id)
    if (typeof profile?.maxReferenceImages === 'number') return profile.maxReferenceImages
    return id.startsWith('wan2.7') ? 8 : id === 'z-image-turbo' ? 1 : 3
  }
  const shotContext = { title: props.title, description: props.description, itemSpecifics: props.itemSpecifics }

  const modelLabel = (id: string) => props.imageModels.find(model => model.id === id)?.name || id

  /** 一批分镜在指定模型下出图（rotationOffset 让重出时换一组参照） */
  const generateForCards = async (cards: EbayCategoryShotCard[], activeModel: string, rotationOffset: number): Promise<{
    fresh: GeneratedImage[]
    failed: Array<{ cardId: string; message: string; noChannel: boolean }>
    notices: string[]
    modelsUsed: string[]
    aborted: { message: string; noChannel: boolean } | null
  }> => {
    const referenceLimit = referenceLimitFor(activeModel)
    const notices: string[] = []
    const modelsUsed: string[] = []
    try {
      const groups = await mapWithLimit(cards, 2, async card => {
        if (!alive.current) return { failed: false, noChannel: false, cardId: card.id, images: [], message: '' }
        // 逐卡按角色挑参照：细节卡用细节/尺寸原图、场景卡用场景原图；同类第 N 张锚定第 N 个机位，不再全卡共用同一组参照
        // 简版档「原图整改」以被整改原图为唯一参照（至少 1 张，纯文生图模型也强制带上）
        const references = card.referenceUrls && card.referenceUrls.length
          ? card.referenceUrls.slice(0, Math.max(1, referenceLimit))
          : selectCategoryReferences(props.sourceImages, props.sourceLabels, card.category, referenceLimit, (card.siblingIndex ?? 0) + rotationOffset)
        try {
          const result = await window.desktop.image.generate({
            model: activeModel,
            referenceImageUrls: references,
            promptExtend: false,
            size: card.category === 'HERO' || card.category === 'PRODUCT' ? '2K' : '1K',
            count: card.variations,
            prompt: buildCategoryGenerationPrompt(card, facts as EbayMarketingFacts, mode, { rules, presence })
          }, getTokens()?.accessToken ?? '', true)
          if (!alive.current) return { failed: false, noChannel: false, cardId: card.id, images: [], message: '' }
          if (result.notice) notices.push(result.notice)
          modelsUsed.push(result.model || activeModel)
          const assets: AssetRecovery[] = result.assetRecovery?.length ? result.assetRecovery : result.imageUrls.map(url => ({ sourceUrl: url, url, status: 'STORED' }))
          const recovery = { ...latest.current.assetRecovery }
          assets.forEach(asset => { if (!asset.sourceUrl) return; recovery[asset.sourceUrl] = asset; if (asset.url) recovery[asset.url] = asset })
          persist({ assetRecovery: recovery }); setAssetRecovery(recovery)
          return { failed: false, noChannel: false, cardId: card.id, images: assets.filter(asset => Boolean(asset.sourceUrl || asset.url)).map(asset => ({ cardId: card.id, category: card.category, title: card.title, url: asset.status === 'STORED' && asset.url ? asset.url : asset.sourceUrl, model: result.model || activeModel, taskId: result.taskId, notice: result.notice, instruction: card.instruction })), message: '' }
        } catch (reason) {
          // 单个分镜失败不再销毁其余已出图的分类：缺的那张走卡上「↻ 重新生成」
          const raw = reason instanceof Error ? reason.message : '图片生成失败'
          return { failed: true, noChannel: isLinduoNoChannelError(raw), cardId: card.id, images: [], message: humanizeLinduoImageError(raw) }
        }
      }, (done, total) => { if (alive.current) setProgress(`正在生成 ${done}/${total} 组分镜…`) })
      return {
        fresh: groups.flatMap(group => group.images),
        failed: groups.filter(group => group.failed).map(group => ({ cardId: group.cardId, message: group.message, noChannel: group.noChannel })),
        notices, modelsUsed, aborted: null
      }
    } catch (reason) {
      const raw = reason instanceof Error ? reason.message : '图片生成失败'
      return { fresh: [], failed: [], notices: [], modelsUsed: [], aborted: { message: humanizeLinduoImageError(raw), noChannel: isLinduoNoChannelError(raw) } }
    }
  }

  /**
   * 规则「同类不重复」的落地：主进程算 64 位感知指纹，同类汉明距离 ≤阈值的并成一组。
   * 每组保留第一张，其余打上「与谁雷同」标记返回给调用方自动换参照重出。指纹取不到时不判雷同。
   */
  const markDuplicates = async (images: GeneratedImage[]): Promise<{ marked: GeneratedImage[]; dupes: GeneratedImage[] }> => {
    if (images.length < 2 || !window.desktop?.image?.fingerprints) return { marked: images, dupes: [] }
    let hashByUrl: Map<string, string>
    try {
      const result = await window.desktop.image.fingerprints(images.filter(image => usable(image.url)).map(image => image.url))
      hashByUrl = new Map(result.map(item => [item.url, item.hash]))
    } catch {
      return { marked: images, dupes: [] }
    }
    const marked = images.map(image => ({ ...image, hash: hashByUrl.get(image.url) ?? image.hash ?? '' }))
    for (const category of CATEGORIES) {
      const sameCategory = marked.filter(image => image.category === category && image.hash && usable(image.url))
      if (sameCategory.length < 2) continue
      for (const group of findDuplicateGroups(sameCategory.map(image => ({ id: image.url, hash: image.hash })))) {
        const keeper = marked.find(image => image.url === group[0])
        for (const url of group.slice(1)) {
          const target = marked.find(image => image.url === url)
          if (target) target.dupeOf = keeper?.title || '同类另一张'
        }
      }
    }
    return { marked, dupes: marked.filter(image => image.dupeOf) }
  }

  const commit = (next: GeneratedImage[]) => {
    generatedRef.current = next
    setGenerated(next)
    persist({ generated: next })
  }

  /** 出图落点：模型档走 generated/采纳链，简版档走 simpleGenerated/排序链 */
  type GenerationSink = 'model' | 'simple'
  const simpleGeneratedRef = useRef(simpleGenerated)
  useEffect(() => { simpleGeneratedRef.current = simpleGenerated }, [simpleGenerated])
  const commitTo = (sink: GenerationSink, next: GeneratedImage[]) => {
    if (!alive.current) return
    if (sink === 'simple') {
      simpleGeneratedRef.current = next
      setSimpleGenerated(next)
      persist({ simpleGenerated: next })
      return
    }
    commit(next)
  }
  const currentOf = (sink: GenerationSink) => (sink === 'simple' ? simpleGeneratedRef.current : generatedRef.current)

  /** 一批分镜出图 + 同类雷同自动换参照重出（只兜一次，避免循环烧额度） */
  const runBatch = async (cards: EbayCategoryShotCard[], replace: boolean, activeModel: string, prelude: string, rotationOffset = 0, sink: GenerationSink = 'model'): Promise<{ ok: boolean; noChannel: boolean; message: string }> => {
    const outcome = await generateForCards(cards, activeModel, rotationOffset)
    if (!alive.current) return { ok: false, noChannel: false, message: '' }
    const notices: string[] = prelude ? [prelude] : []
    if (outcome.aborted) return { ok: false, noChannel: outcome.aborted.noChannel, message: outcome.aborted.message }
    if (!outcome.fresh.length) {
      return { ok: false, noChannel: outcome.failed.length > 0 && outcome.failed.every(item => item.noChannel), message: outcome.failed[0]?.message || '模型未返回图片，请更换模型或重试' }
    }
    // 零度链内降级：把下拉框切到实际出图模型，避免用户停留在已无通道的模型上
    if (outcome.fresh.some(image => !usable(image.url))) notices.push('部分图片已生成但尚未完成转存，暂不计入可用图片；请在图片卡片上重试转存，不会重新生成。')
    const actual = outcome.modelsUsed.find(id => id !== activeModel) || activeModel
    if (actual !== activeModel) setModelId(actual)
    notices.push(...outcome.notices)
    if (outcome.failed.length) notices.push(`${outcome.failed.length} 个分镜本次未出图（${outcome.failed[0].message || '上游未返回图片'}），可在该分镜卡上单独重新生成。`)
    const cardIds = new Set(cards.map(card => card.id))
    commitTo(sink, [...(replace ? [] : currentOf(sink).filter(image => !cardIds.has(image.cardId))), ...outcome.fresh])
    const checked = await markDuplicates(currentOf(sink))
    if (!alive.current) return { ok: false, noChannel: false, message: '' }
    const retry = checked.dupes.filter(image => cardIds.has(image.cardId))
    if (retry.length) {
      const retryCardIds = new Set(retry.map(image => image.cardId))
      const kept = checked.marked.filter(image => !retryCardIds.has(image.cardId) || !image.dupeOf)
      commitTo(sink, kept)
      const back = await generateForCards(cards.filter(card => retryCardIds.has(card.id)), activeModel, rotationOffset + Math.max(1, cards.length))
      const merged = [...kept, ...back.fresh]
      const final = await markDuplicates(merged)
      commitTo(sink, final.marked)
      notices.push(`${retry.length} 张同类图片雷同，已按「同类不重复」规则自动换参照重出。` + (final.dupes.some(image => retryCardIds.has(image.cardId)) ? '重出后仍有雷同，可在该分镜卡上单独重新生成或换模型。' : ''))
    } else {
      commitTo(sink, currentOf(sink).map(image => {
        const checkedImage = checked.marked.find(item => item.url === image.url)
        return checkedImage ? { ...image, hash: checkedImage.hash, dupeOf: checkedImage.dupeOf } : image
      }))
    }
    setGenNotice([...new Set(notices)].join(' '))
    return { ok: true, noChannel: false, message: '' }
  }

  const generateCards = async (cards: EbayCategoryShotCard[], replace: boolean, rotationOffset = 0, sink: GenerationSink = 'model') => {
    const activeModel = modelId
    if (!activeModel) { setError('请先选择图片生成大模型'); return }
    lastRunRef.current = { cards, replace, sink }
    setBusy(true)
    setError('')
    setGenNotice('')
    setProgress('')
    let outcome = await runBatch(cards, replace, activeModel, '', rotationOffset, sink)
    if (!alive.current) return
    if (!outcome.ok && outcome.noChannel && activeModel !== CROSS_VENDOR_MODEL) {
      // 零度整链无通道：自动改用万相重跑同一批分镜（本会话内只兜一次，避免循环）
      const notice = `零度API 当前无可用生图通道，已自动改用 ${modelLabel(CROSS_VENDOR_MODEL)} 完成本次生成。`
      setModelId(CROSS_VENDOR_MODEL)
      outcome = await runBatch(cards, replace, CROSS_VENDOR_MODEL, notice, rotationOffset, sink)
      setError(outcome.ok ? '' : `${notice}${outcome.message}`)
    } else if (!outcome.ok) {
      setError(outcome.message)
    }
    setBusy(false)
    setProgress('')
  }

  // 红条动作：原样重跑上一次的分镜集合（含简版档 sink，避免简版失败重试落到模型档落点）
  const retryLastRun = () => {
    const last = lastRunRef.current
    if (!last?.cards.length) return
    void generateCards(last.cards, last.replace, 0, last.sink)
  }

  const runOneClick = () => {
    if (!facts) { setError('事实卡尚未生成，请稍候或点击“重新生成事实卡”'); return }
    void generateCards(buildCategoryShotCards(facts, counts, shotContext), true)
  }

  const regenerateCard = (cardId: string) => {
    if (!facts) return
    const sample = generatedRef.current.find(image => image.cardId === cardId)
    if (!sample) return
    const card: EbayCategoryShotCard = buildCategoryShotCards(facts, counts, shotContext).find(item => item.id === cardId)
      || { id: cardId, category: sample.category, title: sample.title, instruction: sample.title, variations: 1 }
    setRegeneratingCardId(cardId)
    // 每次点 ↻ 都把参照往前挪一格，避免同一张卡反复拿到同一组原图导致又出雷同图
    const rotation = (rotateRef.current[cardId] || 0) + 1
    rotateRef.current[cardId] = rotation
    void generateCards([card], false, rotation).finally(() => setRegeneratingCardId(''))
  }

  const toggleKept = (image: GeneratedImage) => {
    if (!usable(image.url)) return
    setKeptByCategory(current => {
      const list = current[image.category] || []
      const nextList = list.includes(image.url) ? list.filter(url => url !== image.url) : [...list, image.url]
      const next = { ...current, [image.category]: nextList }
      setPreConfirmKept(null)
      persist({ keptByCategory: next, preConfirmKept: null })
      emit(next)
      return next
    })
  }

  const unkeep = (category: EbayImageCategory, url: string) => {
    setKeptByCategory(current => {
      const next = { ...current, [category]: (current[category] || []).filter(item => item !== url) }
      setPreConfirmKept(null)
      persist({ keptByCategory: next, preConfirmKept: null })
      emit(next)
      return next
    })
  }

  /** 已采纳且恢复判定可用的引用；确认与已确认态回传共用，破图/待转存不算已采纳 */
  const usableKept = () => Object.fromEntries(Object.entries(keptByCategory).map(([category, urls]) => [category, (urls || []).filter(usable)]).filter(([, urls]) => (urls as string[]).length)) as Partial<Record<EbayImageCategory, string[]>>
  /** 确认/排序回传共用的可用源与可用生成图，保证两条出口同一补齐口径 */
  const confirmSources = () => props.sourceImages.map((url, index) => ({ url, role: props.sourceRoles[index] || 'DETAIL' })).filter(image => usable(image.url) && !isGeneratedSource(image.url))
  const confirmGenerated = () => {
    const byCategory: Partial<Record<EbayImageCategory, string[]>> = {}
    for (const image of (lane === 'simple' ? simpleGenerated : generated).filter(image => usable(image.url))) {
      byCategory[image.category] = [...(byCategory[image.category] || []), image.url]
    }
    return byCategory
  }

  /** 「确认所有最终图片」：缺类沿用已选原图/该类生成图补齐为最终图，落采纳态供存优品门禁；preConfirmKept 留确认前快照供撤销 */
  const confirmAllFinalImages = () => {
    // 已采纳但恢复判定不可用（破图/待转存）的引用不算已采纳，交给缺类补齐换可用图，避免确认态静默少一类
    const filled = fillMissingFinalCategories({
      kept: usableKept(),
      sources: confirmSources(),
      generated: confirmGenerated()
    })
    setPreConfirmKept(keptByCategory)
    setKeptByCategory(filled)
    persist({ keptByCategory: filled, preConfirmKept: keptByCategory })
    emit(filled)
  }

  const undoFinalImagesConfirm = () => {
    if (!preConfirmKept) return
    const restore = preConfirmKept
    setPreConfirmKept(null)
    setKeptByCategory(restore)
    persist({ keptByCategory: restore, preConfirmKept: null })
    emit(restore)
  }

  const keptCount = keptUrls.size

  // ─── 简版档：① 原图优化 → ② 多生图片 → ③ 图片排序 ────────────────────────────
  const persistLane = (next: 'simple' | 'model') => { setLane(next); persist({ lane: next }) }

  /** 逐张判定原图：尺寸/视觉规则取既有事实，主图白底走指纹 IPC 的本地像素探测（不新增外网抓取） */
  const runSimpleTriage = async () => {
    if (!props.sourceImages.length) return
    setTriageBusy(true)
    setError('')
    try {
      const probes = await window.desktop.image.fingerprints(props.sourceImages)
      const backgrounds: Record<string, EbaySimpleBackground> = {}
      probes.forEach(probe => { backgrounds[probe.url] = probe.background || 'UNKNOWN' })
      const outcome = triageSimpleSources(props.sourceChecks, backgrounds)
      const next: EbaySimpleTriage = { checkedAt: new Date().toISOString(), keep: outcome.keep, regen: outcome.regen }
      setSimpleTriage(next)
      persist({ simpleTriage: next })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '原图检查未完成，请重试')
    } finally {
      setTriageBusy(false)
    }
  }

  // 进入简版档且从未检查过：自动跑一次分诊（合规原图直接沿用，不产生生成费用）
  const simpleTriageStarted = useRef(false)
  useEffect(() => {
    if (lane !== 'simple' || simpleTriage || triageBusy || simpleTriageStarted.current || !props.sourceImages.length) return
    simpleTriageStarted.current = true
    void runSimpleTriage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lane, simpleTriage, triageBusy, props.sourceImages.length])

  /** 分诊只是建议：用户可把待整改原图改判为沿用 */
  const keepOriginal = (url: string) => {
    setSimpleTriage(current => {
      if (!current || !current.regen.some(item => item.url === url)) return current
      const next = { ...current, keep: [...current.keep, url], regen: current.regen.filter(item => item.url !== url) }
      persist({ simpleTriage: next })
      return next
    })
  }

  const clearSimpleRegen = (url: string) => {
    setSimpleRegen(current => {
      const next = { ...current }
      delete next[url]
      persist({ simpleRegen: next })
      return next
    })
  }

  /** 不合规原图整改：以原图为唯一参照重出一张，落「已重生成」标识 */
  const regenSimpleSource = (url: string, index: number) => {
    if (!modelId) { setError('请先选择图片生成大模型'); return }
    const category = simpleSourceCategory(props.sourceRoles[index] || 'DETAIL')
    const card: EbayCategoryShotCard = {
      id: `SIMPLE-REG-${index + 1}`,
      category,
      title: '原图整改',
      instruction: '以参照图为唯一商品依据重新出图：商品外观、颜色、材质、结构与配件保持完全一致，仅纠正尺寸、背景与水印/边框/角标问题，使其符合 eBay 图片规则。',
      variations: 1,
      referenceUrls: [url]
    }
    setRegenBusyUrl(url)
    setError('')
    void generateForCards([card], modelId, 0).then(outcome => {
      if (!alive.current) return
      if (outcome.aborted) { setError(outcome.aborted.message); return }
      if (!outcome.fresh.length) { setError(outcome.failed[0]?.message || '重生成未完成，请重试或更换模型'); return }
      const image = outcome.fresh[0]
      setSimpleRegen(current => {
        const next = { ...current, [url]: { url: image.url, model: image.model, taskId: image.taskId, notice: image.notice } }
        persist({ simpleRegen: next })
        return next
      })
      if (outcome.notices.length) setGenNotice([...new Set(outcome.notices)].join(' '))
    }).finally(() => setRegenBusyUrl(''))
  }

  /** 多生图片单张重生：复用原卡 instruction 重出一张，替换 simpleGenerated 中对应条目 */
  const regenSimpleGenerated = (image: GeneratedImage) => {
    if (!modelId) { setError('请先选择图片生成大模型'); return }
    if (!facts) { setError('事实卡尚未生成，请稍候或点击"重新生成事实卡"'); return }
    // 旧数据可能没有 instruction，按 category 从当前事实卡取一张同类默认提示词
    let instruction = image.instruction
    if (!instruction) {
      const fallbackCards = buildCategoryShotCards(facts, simpleCounts, shotContext, SIMPLE_CATEGORY_COUNT_MIN)
      const sameCategory = fallbackCards.find(c => c.category === image.category)
      if (!sameCategory) { setError(`当前事实卡无法生成${marketingFactCategoryLabel(image.category)}，请调整事实卡后重试。`); return }
      instruction = sameCategory.instruction
    }
    const card: EbayCategoryShotCard = {
      id: `SIMPLE-REGEN-${image.url}`,
      category: image.category,
      title: image.title,
      instruction,
      variations: 1
    }
    setRegenBusyUrl(image.url)
    setError('')
    void generateForCards([card], modelId, 0).then(outcome => {
      if (!alive.current) return
      if (outcome.aborted) { setError(outcome.aborted.message); return }
      if (!outcome.fresh.length) { setError(outcome.failed[0]?.message || '重生成未完成，请重试或更换模型'); return }
      const next = outcome.fresh[0]
      setSimpleGenerated(current => {
        const replaced = current.map(item => item.url === image.url ? next : item)
        persist({ simpleGenerated: replaced })
        return replaced
      })
      if (outcome.notices.length) setGenNotice([...new Set(outcome.notices)].join(' '))
    }).finally(() => setRegenBusyUrl(''))
  }

  const runSimpleGenerate = () => {
    if (!facts) { setError('事实卡尚未生成，请稍候或点击“重新生成事实卡”'); return }
    const cards = buildCategoryShotCards(facts, simpleCounts, shotContext, SIMPLE_CATEGORY_COUNT_MIN)
    if (!cards.length) { setError('四类张数均为 0，无需生成；需要补图请把对应张数调大于 0。'); return }
    void generateCards(cards, true, 0, 'simple')
  }

  const onSimpleCount = (category: EbayImageCategory, raw: string) => {
    const next = withSimpleCategoryCount(simpleCounts, category, raw)
    setSimpleCounts(next)
    persist({ simpleCounts: next })
  }

  /** 排序池：沿用原图 + 已重生成替换图 + 多生图片；待整改未重生成的原图不进图集 */
  const simpleMembers: EbaySimpleGalleryMember[] = []
  props.sourceImages.forEach((url, index) => {
    if (isGeneratedSource(url)) return
    const category = simpleSourceCategory(props.sourceRoles[index] || 'DETAIL')
    const flagged = (simpleTriage?.regen || []).some(item => item.url === url)
    const replaced = simpleRegen[url]
    if (replaced) simpleMembers.push({ url: replaced.url, category, kind: 'REGENERATED' })
    else if (!flagged) simpleMembers.push({ url, category, kind: 'ORIGINAL' })
  })
  Object.entries(simpleRegen).forEach(([sourceUrl, image]) => {
    if (!props.sourceImages.includes(sourceUrl)) simpleMembers.push({ url: image.url, category: 'PRODUCT', kind: 'REGENERATED' })
  })
  simpleGenerated.forEach(image => simpleMembers.push({ url: image.url, category: image.category, kind: 'GENERATED' }))
  const simpleOrderEffective = normalizeSimpleOrder(simpleOrder, simpleMembers, simpleDeleted).filter(url => !simpleDeleted.includes(url))
  const simpleOrderKey = simpleOrderEffective.join('|')
  const simpleMembersKey = simpleMembers.map(member => `${member.url}:${member.kind}`).join('|')

  // 最终图集检查报告只做逐张显性提示与就地处理入口，不改门禁与人工确认豁免
  const inspectionByUrl = new Map((props.finalInspection?.images || []).map(item => [item.url, item]))
  const finalIssues = (props.finalInspection?.images || []).map((item, index) => ({ item, position: index + 1 })).filter(entry => entry.item.status !== 'PASSED')
  const renderInspection = (url: string) => {
    const item = inspectionByUrl.get(url)
    if (!item || item.status === 'PASSED') return null
    return (
      <>
        <em className={`ebay-stage-simple-chip ${item.status === 'BLOCKED' ? 'warn' : 'regen'}`}>{item.status === 'BLOCKED' ? '检查未通过' : '待人工确认'}</em>
        {item.findings.length > 0 && <span className="ebay-stage-inspect-reason">{item.findings.join('；')}</span>}
      </>
    )
  }
  const locateStageUrl = (url: string) => {
    const el = document.querySelector(`[data-stage-url=${JSON.stringify(url)}]`)
    if (!el) return
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center' })
    el.classList.add('ebay-stage-inspect-flash')
    window.setTimeout(() => el.classList.remove('ebay-stage-inspect-flash'), 1800)
  }
  const renderFailAction = (url: string) => {
    const sourceIndex = props.sourceImages.indexOf(url)
    if (sourceIndex >= 0) return (
      <>
        <button type="button" className="yd-button yd-button--secondary" disabled={busy || regenBusyUrl === url || !modelId} onClick={() => regenSimpleSource(url, sourceIndex)}>
          {regenBusyUrl === url ? '生成中…' : '重生成这张'}
        </button>
        <button type="button" className="yd-button yd-button--secondary" onClick={() => keepOriginal(url)}>沿用原图</button>
      </>
    )
    const regenKey = Object.keys(simpleRegen).find(key => simpleRegen[key].url === url)
    if (regenKey) return <button type="button" className="yd-button yd-button--secondary" onClick={() => clearSimpleRegen(regenKey)}>撤销重生成</button>
    const gen = simpleGenerated.find(image => image.url === url)
    if (gen) return (
      <button type="button" className="yd-button yd-button--secondary" disabled={busy || regenBusyUrl === url || !modelId} onClick={() => regenSimpleGenerated(gen)}>
        {regenBusyUrl === url ? '生成中…' : '↻ 重生成'}
      </button>
    )
    return null
  }

  // 排序即最终图集：同类内顺序=上传顺序，类间按主图→细节→痛点→场景回传下游
  useEffect(() => {
    if (lane !== 'simple') return
    if (simpleOrder.join('|') !== simpleOrderKey) setSimpleOrder(simpleOrderEffective)
    persist({ simpleOrder: simpleOrderEffective })
    // 已确认态以排序合并为底、用确认采纳态补缺类，避免重挂载/恢复刷新把确认补出的类覆盖丢（少一类）
    const merged = mergeSimpleGalleryOrder(simpleOrderEffective, simpleMembers)
    emit(preConfirmKept ? { ...usableKept(), ...merged } : merged)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simpleOrderKey, simpleMembersKey, lane, assetRecovery])

  const moveSimpleOrder = (url: string, delta: number) => {
    const list = [...simpleOrderEffective]
    const from = list.indexOf(url)
    const to = from + delta
    if (from < 0 || to < 0 || to >= list.length) return
    list.splice(from, 1)
    list.splice(to, 0, url)
    setSimpleOrder(list)
    persist({ simpleOrder: list })
  }

  const removeSimpleOrder = (url: string) => {
    setSimpleOrder(simpleOrderEffective.filter(item => item !== url))
    setSimpleDeleted(current => {
      const next = current.includes(url) ? current : [...current, url]
      persist({ simpleDeleted: next })
      return next
    })
  }

  const restoreSimpleOrder = (url: string) => {
    setSimpleDeleted(current => {
      const next = current.filter(item => item !== url)
      persist({ simpleDeleted: next })
      return next
    })
    setSimpleOrder([...simpleOrderEffective, url])
  }

  const onModelCount = (category: EbayImageCategory, raw: string) => {
    const next = withEbayImageCategoryCount(counts, category, raw)
    setCounts(next)
    persist({ counts: next })
  }

  /** 模型下拉：多生图片区与原图优化区共用同一份选中状态；所选模型带场景标注时随行显示 */
  const renderModelSelect = () => {
    const selected = props.imageModels.find(model => model.id === modelId)
    return (
      <>
        <select value={modelId} onChange={event => setModelId(event.target.value)} aria-label="图片生成大模型">
          <option value="">请选择模型</option>
          {props.imageModels.map(model => (
            <option key={model.id} value={model.id}>{model.name}{model.costLabel ? ` · ${model.costLabel}` : ''}</option>
          ))}
        </select>
        {selected?.scenario ? <p className="ebay-stage-model-scenario">适用场景：{selected.scenario}</p> : null}
      </>
    )
  }

  /** 单条规则勾选：两区共用同一份勾选状态与持久化 */
  const renderRuleItem = (rule: (typeof EBAY_IMAGE_RULES)[number]) => (
    <label className={`ebay-stage-rule-item${rule.locked ? ' locked' : ''}`} key={rule.id}>
      <input type="checkbox" checked={rules[rule.id]} disabled={rule.locked}
        onChange={event => { const next = { ...rules, [rule.id]: event.target.checked }; setRules(next); persist({ rules: next }) }} />
      <span className="ebay-stage-rule-item-body">
        <span className="ebay-stage-rule-item-label">{rule.label}{rule.locked && <em className="ebay-stage-rule-lock">必守</em>}</span>
        <span className="ebay-stage-rule-item-detail">{rule.detail}</span>
      </span>
    </label>
  )

  /** 模型与出图模式区块：两档共用同一套控件，仅张数下限不同（简版档允许 0） */
  const renderModelMode = (minCount: number, value: EbayImageCategoryCounts, onCount: (category: EbayImageCategory, raw: string) => void) => (
    <>
      <div className="ebay-stage-model-select">
        {renderModelSelect()}
        <div className="ebay-stage-count-grid">
          <span className="ebay-stage-count-grid-title">各类图片张数</span>
          {CATEGORIES.map(category => (
            <label className="ebay-stage-count-input" key={category}>
              <span className="ebay-stage-count-input-label" style={{ color: CATEGORY_COLORS[category] }}>{marketingFactCategoryShortLabel(category)}</span>
              <input aria-label={`${marketingFactCategoryShortLabel(category)}图片数`} type="number" min={minCount} max={EBAY_IMAGE_CATEGORY_COUNT_MAX}
                value={value[category]}
                onChange={event => onCount(category, event.target.value)} />
            </label>
          ))}
        </div>
      </div>
      <div className="ebay-stage-naturalize-profile">
        <span>出图模式：</span>
        <label><input type="radio" name="image-output-mode" checked={mode === 'PURE'} onChange={() => { setMode('PURE'); persist({ mode: 'PURE' }) }} /> 纯图片（适合 eBay）</label>
        <label><input type="radio" name="image-output-mode" checked={mode === 'TEXT_COMBO'} onChange={() => { setMode('TEXT_COMBO'); persist({ mode: 'TEXT_COMBO' }) }} /> 图片和文字结合（适合亚马逊）</label>
      </div>
    </>
  )

  /** 生图规则确认区块：两档共用 */
  const renderRules = () => (
    <>
      <div className="ebay-stage-rule-grid">
        {EBAY_IMAGE_RULES.map(renderRuleItem)}
      </div>
      <div className="ebay-stage-presence-row">
        <span className="ebay-stage-count-grid-title">痛点图 / 场景图模特：</span>
        {EBAY_IMAGE_MODEL_PRESENCE_OPTIONS.map(option => (
          <label key={option.id} title={option.detail}>
            <input type="radio" name="ebay-image-model-presence" checked={presence === option.id}
              onChange={() => { setPresence(option.id); persist({ presence: option.id }) }} /> {option.label}
          </label>
        ))}
      </div>
      <p className="ebay-stage-rule-summary">{describeActiveEbayImageRules(rules, presence, mode)}（主图与细节图任何选择下都不出现人物或动物）</p>
    </>
  )

  /** 原图优化区单张重生成控件：模型 + 六条规则，与多生图片区同一份状态，改一处两区同步 */
  const renderSimpleRegenControls = () => (
    <div className="ebay-stage-simple-regen-controls">
      <div className="ebay-stage-simple-regen-head">
        <span className="ebay-stage-count-grid-title">单张重生成模型</span>
        {renderModelSelect()}
        <small>「重生成这张」按此处模型与勾选规则出图；与「多生图片」区同一套配置，改一处两区同步</small>
      </div>
      <div className="ebay-stage-rule-grid">
        {EBAY_IMAGE_RULES.filter(rule => SIMPLE_REGEN_RULE_IDS.includes(rule.id)).map(renderRuleItem)}
      </div>
    </div>
  )

  const [lightboxUrl,setLightboxUrl]=useState<string|null>(null)
  const [rolePickerKey,setRolePickerKey]=useState<string|null>(null)
  const roleEditable=(index:number)=>Boolean(props.onChangeSourceRole&&props.sourceRoleOptions?.length)&&index!==0
  const toggleRolePicker=(scope:string,url:string)=>setRolePickerKey(current=>current===`${scope}:${url}`?null:`${scope}:${url}`)
  const sourceLabelProps=(scope:string,url:string,index:number)=>roleEditable(index)?{
    role:'button' as const,
    tabIndex:0,
    title:'点击修改这张原图的分类',
    onClick:(event:{stopPropagation:()=>void})=>{event.stopPropagation();toggleRolePicker(scope,url)},
    onKeyDown:(event:{key:string;preventDefault:()=>void;stopPropagation:()=>void})=>{if(event.key!=='Enter'&&event.key!==' ')return;event.preventDefault();event.stopPropagation();toggleRolePicker(scope,url)}
  }:{}
  const renderRolePicker=(scope:string,url:string,index:number)=>rolePickerKey===`${scope}:${url}`&&props.sourceRoleOptions?.length?(
    <div className="ebay-stage-role-picker" role="group" aria-label={`选择原图 ${index + 1} 的分类`}>
      {props.sourceRoleOptions.map(option=>(
        <button type="button" key={option.value} className={option.value===props.sourceRoles[index]?'active':''} onClick={event=>{event.stopPropagation();setRolePickerKey(null);props.onChangeSourceRole?.(url,option.value)}}>{option.label}</button>
      ))}
      <button type="button" className="ebay-stage-role-picker-close" onClick={event=>{event.stopPropagation();setRolePickerKey(null)}}>收起</button>
    </div>
  ):null
  useEffect(()=>{if(!rolePickerKey)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setRolePickerKey(null)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[rolePickerKey])
  const renderThumb = (url: string, alt: string) => usable(url)
    ? <button type="button" className="ebay-stage-thumb" aria-label={`查看原大 ${alt}`} onClick={event => { event.stopPropagation(); setLightboxUrl(url) }}><img src={resolveAssetUrl(url)} alt={alt} onError={() => imageFailed(url)} /></button>
    : <div className="ebay-stage-placeholder">{renderRecovery(url)}</div>
  useEffect(()=>{if(!lightboxUrl)return;const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setLightboxUrl(null)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[lightboxUrl])
  return <div className="ebay-stage-panel" onClick={event=>{const target=event.target as HTMLElement;if(target.tagName==='IMG'){const img=target as HTMLImageElement;const src=img.currentSrc||img.src;if(src)setLightboxUrl(src)}}}>
    <div className="ebay-stage-header" style={{ borderLeftColor: '#1abc9c' }}>
      <b>图片优化 · 简化流程</b>
      <small>合规规则内置于生图提示词 → 读取产品原图 → 事实卡自动 → 选模型与出图模式 → 勾选生图规则与模特 → 一键生成 → 同类雷同自动换参照重出 → 逐图采纳/单张重生 → 保留回显</small>
    </div>

    <section className="ebay-stage-section">
      <header><b>① 产品原图</b><small>来自『02 选择原图』，共 {props.sourceImages.length} 张（含服务器产品页图集）</small></header>
      <div className="ebay-stage-source-grid">
        {props.sourceImages.slice(0, 12).map((url, index) => (
          <div className={`ebay-stage-source-item${usable(url) ? ' selected' : ''}`} key={url}>
            {renderThumb(url, `原图 ${index + 1}`)}
            <span className={`ebay-stage-source-label${props.sourceRoles[index]==='HERO'?' is-hero':''}`} {...sourceLabelProps('source',url,index)}>{props.sourceLabels[index] || `原图 ${index + 1}`}</span>
            {renderRolePicker('source',url,index)}
          </div>
        ))}
      </div>
    </section>

    <section className="ebay-stage-section">
      <header>
        <b>② 营销事实卡（自动）</b>
        <button className="yd-button yd-button--secondary" disabled={factsBusy} onClick={() => void loadFacts()}>
          {factsBusy ? '生成中…' : facts ? '重新生成事实卡' : '生成事实卡'}
        </button>
      </header>
      {facts ? (
        <div className="ebay-stage-fact-cards">
          <div className="ebay-stage-fact-global">
            {buildMarketingFactRows(facts, { coreTerm: props.coreTerm, searchTerms: props.searchTerms }).map(row => (
              <p key={row.label}><b>{row.label}：</b>{row.text}</p>
            ))}
          </div>
        </div>
      ) : factsBusy ? <p className="ebay-stage-placeholder">正在根据产品详情页内容生成事实卡…</p>
        : <p className="ebay-stage-placeholder">{factsError || '等待事实卡生成（依据产品详情页描述与属性）'}</p>}
    </section>

    <section className="ebay-stage-section ebay-stage-lane-section">
      <div className="ebay-stage-lane-row" role="group" aria-label="图片优化方式">
        <button type="button" className={lane === 'simple' ? 'ebay-stage-lane-btn active' : 'ebay-stage-lane-btn'} onClick={() => persistLane('simple')}>简版优化</button>
        <button type="button" className={lane === 'model' ? 'ebay-stage-lane-btn active' : 'ebay-stage-lane-btn'} onClick={() => persistLane('model')}>模型优化</button>
      </div>
    </section>

    {lane === 'simple' && <>
    <section className="ebay-stage-section">
      <header>
        <b>① 原图优化</b>
        <small>符合平台规则的原图直接沿用、不生成；不合规的重生成并标「已重生成」</small>
        <button className="yd-button yd-button--secondary" disabled={triageBusy || !props.sourceImages.length} onClick={() => void runSimpleTriage()}>
          {triageBusy ? '检查中…' : simpleTriage ? '重新检查原图' : '开始检查原图'}
        </button>
      </header>
      {renderSimpleRegenControls()}
      {triageBusy ? <p className="ebay-stage-placeholder">正在逐张读取原图并按平台规则判定（尺寸、视觉规则、主图白底）…</p>
        : !simpleTriage ? <p className="ebay-stage-placeholder">点击「开始检查原图」：合规原图直接沿用、不产生生成费用，个别不合规的才重生成。</p>
          : (
            <div className="ebay-stage-source-grid">
              {props.sourceImages.map((url, index) => {
                const regenItem = simpleTriage.regen.find(item => item.url === url)
                const replaced = simpleRegen[url]
                const check = props.sourceChecks.find(item => item.url === url)
                return (
                  <div className={`ebay-stage-source-item${usable(replaced ? replaced.url : url) && (replaced || !regenItem) ? ' selected' : ''}`} key={url} data-stage-url={url}>
                    {renderThumb(replaced ? replaced.url : url, `原图 ${index + 1}`)}
                    <span className={`ebay-stage-source-label${props.sourceRoles[index]==='HERO'?' is-hero':''}`} {...sourceLabelProps('triage',url,index)}>{props.sourceLabels[index] || `原图 ${index + 1}`}</span>
                    {renderRolePicker('triage',url,index)}
                    {check?.extraToPage && <em className="ebay-stage-simple-chip warn" title="该图不在产品下载图文页图集中">非图文页图集</em>}
                    {!usable(replaced ? replaced.url : url) ? null : replaced ? <em className="ebay-stage-simple-chip regen">已重生成</em>
                      : regenItem ? <em className="ebay-stage-simple-chip warn">待整改</em>
                        : <em className="ebay-stage-simple-chip ok">沿用</em>}
                    {regenItem && !replaced && <em className="ebay-stage-simple-reasons">{regenItem.reasons.join('；')}</em>}
                    {renderInspection(replaced ? replaced.url : url)}
                    {regenItem && !replaced ? (
                      <span className="ebay-stage-simple-actions">
                        <button type="button" className="yd-button yd-button--primary" disabled={busy || regenBusyUrl === url || !modelId} onClick={() => regenSimpleSource(url, index)}>
                          {regenBusyUrl === url ? '生成中…' : '重生成这张'}
                        </button>
                        <button type="button" className="yd-button yd-button--secondary" onClick={() => keepOriginal(url)}>沿用原图</button>
                        {props.onRemoveFromSelection && <button type="button" className="yd-button yd-button--secondary" onClick={() => props.onRemoveFromSelection?.(url)}>从选区剔除</button>}
                      </span>
                    ) : replaced ? (
                      <span className="ebay-stage-simple-actions">
                        {!usable(replaced.url) && <button type="button" className="yd-button yd-button--secondary" disabled={busy || regenBusyUrl === url || !modelId} onClick={() => regenSimpleSource(url, index)}>{regenBusyUrl === url ? '生成中…' : '重新生成'}</button>}
                        <button type="button" className="yd-button yd-button--secondary" onClick={() => clearSimpleRegen(url)}>撤销重生成</button>
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
    </section>

    <section className="ebay-stage-section">
      <header><b>② 多生图片</b><small>张数可设 0 代表该类不生成；模型与规则勾选与模型档同一套</small></header>
      {renderModelMode(SIMPLE_CATEGORY_COUNT_MIN, simpleCounts, onSimpleCount)}
      {renderRules()}
      <div className="ebay-stage-simple-generate-row">
        <button className={`yd-button ${simpleGenerated.length ? 'yd-button--secondary' : 'yd-button--primary'}`} disabled={!facts || !modelId || busy} onClick={runSimpleGenerate}>
          {busy ? progress || '生成中…' : simpleGenerated.length ? `重新生成多生图片（${describeEbayImageCategoryCounts(simpleCounts)}）` : `生成多生图片（${describeEbayImageCategoryCounts(simpleCounts)}）`}
        </button>
        {simpleGenerated.some(image => usable(image.url)) && <em className="ebay-stage-simple-chip ok">已出 {simpleGenerated.filter(image => usable(image.url)).length} 张，到「③ 图片排序」调整顺序</em>}
      </div>
      {simpleGenerated.length > 0 && (
        <div className="ebay-stage-simple-gen-grid">
          {simpleGenerated.map(image => (
            <div className="ebay-stage-simple-gen-cell" key={image.url} data-stage-url={image.url}>
              {renderThumb(image.url, `${marketingFactCategoryLabel(image.category)}生成图`)}
              <em className="ebay-stage-simple-chip gen">{marketingFactCategoryLabel(image.category)}</em>
              {renderInspection(image.url)}
              {image.model && <span className="ebay-stage-simple-gen-model">{modelLabel(image.model)}</span>}
              <button type="button" className="ebay-stage-simple-regen-btn" disabled={busy || regenBusyUrl === image.url || !modelId} onClick={() => regenSimpleGenerated(image)} title={regenBusyUrl === image.url ? '生成中…' : '用原提示词重新生成这张'}>
                {regenBusyUrl === image.url ? '生成中…' : '↻ 重生成'}
              </button>
            </div>
          ))}
        </div>
      )}
      {genNotice && <div className="ebay-stage-gen-notice" role="status">{genNotice}</div>}
      {error && (
        <div className="ebay-stage-error" role="alert" ref={errorRef}>
          <b>生成未完成</b>
          <span>{error}</span>
          <div className="ebay-stage-error-actions">
            <button type="button" className="yd-button yd-button--secondary" disabled={busy || !lastRunRef.current.cards.length} onClick={retryLastRun}>重试</button>
          </div>
        </div>
      )}
    </section>

    <section className="ebay-stage-section">
      <header><b>③ 图片排序</b><small>顺序即上传 eBay 图片库顺序：同类内按此顺序，类间按主图→细节→痛点→场景</small></header>
      {simpleOrderEffective.length === 0 ? (
        <p className="ebay-stage-placeholder">暂无可排序图片：请先在「① 原图优化」沿用原图，或在「② 多生图片」出图。</p>
      ) : (
        <div className="ebay-stage-order-list">
          {simpleOrderEffective.map((url, position) => {
            const member = simpleMembers.find(item => item.url === url)
            if (!member) return null
            return (
              <div className="ebay-stage-order-row" key={url} data-stage-url={url}>
                <span className="ebay-stage-order-index">{position + 1}</span>
                {usable(url) ? renderThumb(url, `排序第 ${position + 1} 张`) : <span aria-label="图片待恢复" />}
                <span className="ebay-stage-order-tags">
                  {!usable(url) ? renderRecovery(url) : <em className={member.kind === 'GENERATED' ? 'gen' : member.kind === 'REGENERATED' ? 'regen' : 'keep'}>
                    {member.kind === 'GENERATED' ? '多生图片' : member.kind === 'REGENERATED' ? '已重生成' : '沿用原图'}
                  </em>}
                  <em>{marketingFactCategoryLabel(member.category)}</em>
                  {renderInspection(url)}
                </span>
                <span className="ebay-stage-order-actions">
                  <button type="button" className="yd-button yd-button--secondary" disabled={position === 0} onClick={() => moveSimpleOrder(url, -1)}>前移</button>
                  <button type="button" className="yd-button yd-button--secondary" disabled={position === simpleOrderEffective.length - 1} onClick={() => moveSimpleOrder(url, 1)}>后移</button>
                  <button type="button" className="yd-button yd-button--secondary" onClick={() => removeSimpleOrder(url)}>删除</button>
                </span>
              </div>
            )
          })}
        </div>
      )}
      {props.finalInspection && finalIssues.length > 0 && (
        <div className="ebay-stage-fail-list" role="region" aria-label="最终图集检查未通过清单">
          <header className="ebay-stage-fail-head">
            <b>最终图集检查：{props.finalInspection.blocked} 张未通过、{props.finalInspection.review} 张待人工确认</b>
            <button type="button" className="yd-button yd-button--secondary" onClick={() => setFailListOpen(open => !open)}>{failListOpen ? '收起清单' : '展开清单'}</button>
          </header>
          {failListOpen && finalIssues.map(({ item, position }) => (
            <div className="ebay-stage-fail-row" key={item.url}>
              <span className="ebay-stage-order-index">{position}</span>
              <img className="ebay-stage-fail-thumb" src={item.url} alt={`最终图集第 ${position} 张`} />
              <span className="ebay-stage-fail-info">
                <em className={`ebay-stage-simple-chip ${item.status === 'BLOCKED' ? 'warn' : 'regen'}`}>{item.status === 'BLOCKED' ? '检查未通过' : '待人工确认'}</em>
                <span className="ebay-stage-inspect-reason">{item.findings.join('；') || '未通过自动检查'}</span>
              </span>
              <span className="ebay-stage-order-actions">
                <button type="button" className="yd-button yd-button--secondary" onClick={() => locateStageUrl(item.url)}>定位</button>
                {renderFailAction(item.url)}
                <button type="button" className="yd-button yd-button--secondary" onClick={() => removeSimpleOrder(item.url)}>删除</button>
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="ebay-stage-final-confirm-row">
        <small>{preConfirmKept ? '已确认所有最终图片（缺类沿用已选原图补齐）；点击撤销回到确认前采纳态。' : '确认后将把未生成类沿用已选原图补齐为最终图，供「存入优品仓库」门禁使用。'}</small>
        {preConfirmKept ? (
          <button type="button" className="yd-button yd-button--secondary" onClick={undoFinalImagesConfirm}>✓ 已确认所有最终图片 · 点击撤销</button>
        ) : (
          <button type="button" className="yd-button yd-button--primary" disabled={!simpleOrderEffective.length} onClick={confirmAllFinalImages}>确认所有最终图片</button>
        )}
      </div>
      {simpleDeleted.length > 0 && (
        <div className="ebay-stage-order-restore">
          <span>已删除（可恢复）：</span>
          {simpleDeleted.map(url => {
            const member = simpleMembers.find(item => item.url === url)
            if (!member) return null
            return <button type="button" key={url} className="yd-button yd-button--secondary" onClick={() => restoreSimpleOrder(url)}>恢复{marketingFactCategoryLabel(member.category)}</button>
          })}
        </div>
      )}
    </section>
    </>}

    {lane === 'model' && <>
    <section className="ebay-stage-section">
      <header><b>③ 模型与出图模式</b><small>eBay 模式严禁附加文字；亚马逊模式允许简洁卖点文字图层</small></header>
      {renderModelMode(EBAY_IMAGE_CATEGORY_COUNT_MIN, counts, onModelCount)}
    </section>

    <section className="ebay-stage-section">
      <header>
        <b>④ 生图规则确认（生成前勾选）</b>
        <small>勾选的规则逐条写入本次生图提示词；标「必守」的三条关掉就等于出违规图，不可取消</small>
      </header>
      {renderRules()}
    </section>

    <section className="ebay-stage-section">
      <header>
        <b>⑤ 一键生成四类图</b>
        <button className={`yd-button ${generated.length ? 'yd-button--secondary' : 'yd-button--primary'}`} disabled={!facts || !modelId || busy} onClick={runOneClick}>
          {busy ? progress || '生成中…' : generated.length ? `重新一键生成（${describeEbayImageCategoryCounts(counts)}）` : `一键生成（${describeEbayImageCategoryCounts(counts)}）`}
        </button>
      </header>
      <small>eBay 图片规则内置：商品呈现准确、无额外边框、无附加文字或营销图形、无水印；主图纯白底且商品占幅≥80%。采纳后系统自动执行最终图集检查。</small>
      {genNotice && <div className="ebay-stage-gen-notice" role="status">{genNotice}</div>}
      {error && (
        <div className="ebay-stage-error" role="alert" ref={errorRef}>
          <b>生成未完成</b>
          <span>{error}</span>
          <div className="ebay-stage-error-actions">
            <button type="button" className="yd-button yd-button--secondary" disabled={busy || !lastRunRef.current.cards.length} onClick={retryLastRun}>重试</button>
          </div>
        </div>
      )}
    </section>

    {generated.length > 0 && (
      <section className="ebay-stage-section">
        <header><b>⑥ 审核与采纳</b><small>点击图采纳/取消；↻ 单张重生成（每次换一组参照）；已采纳 {keptCount} 张</small></header>
        {CATEGORIES.map(category => {
          const images = generated.filter(image => image.category === category)
          if (!images.length) return null
          const fallbackModel = images.map(image => image.model).find(model => model && model !== modelId) || ''
          const fallbackName = fallbackModel ? (props.imageModels.find(model => model.id === fallbackModel)?.name || fallbackModel) : ''
          return <div key={category} className="ebay-stage-generated">
            <p className="ebay-stage-gen-hint" style={{ color: CATEGORY_COLORS[category], fontWeight: 600 }}>{marketingFactCategoryLabel(category)} · {images.length} 张{counts[category] > images.length ? `（设定 ${counts[category]}，受事实卡条数限制）` : ''}{fallbackName ? ` · 实际模型：${fallbackName}` : ''}</p>
            {images.map((image, index) => (
              <div key={image.url} className="ebay-stage-gen-cell">
                <div className={`ebay-stage-gen-item ${keptUrls.has(image.url) ? 'selected' : ''}`}>
                  {renderThumb(image.url, `${image.title} ${index + 1}`)}
                  <em className="ebay-stage-gen-card-tag">{image.cardId} · {image.title}</em>
                  {image.dupeOf && <em className="ebay-stage-gen-dupe-tag">与「{image.dupeOf}」雷同，建议换参照重出</em>}
                  <button type="button" className="ebay-stage-gen-adopt" disabled={!usable(image.url)} onClick={() => toggleKept(image)}><span>{!usable(image.url) ? recoveryLabel(image.url) : keptUrls.has(image.url) ? '✓ 已采纳' : '点击采纳'}</span></button>
                </div>
                <button type="button" className="ebay-stage-gen-regen" disabled={busy || regeneratingCardId === image.cardId} onClick={() => regenerateCard(image.cardId)}>
                  {regeneratingCardId === image.cardId ? '生成中…' : '↻ 重新生成'}
                </button>
              </div>
            ))}
          </div>
        })}
      </section>
    )}

    {Object.values(keptByCategory).some(urls => urls.length > 0) && (
      <section className="ebay-stage-section">
        <header><b>⑦ 已保留图片</b><small>按商品持久化保存，下次进入本环节自动回显并接入视频与终检链</small></header>
        <div className="ebay-stage-confirmed-grid">
          {CATEGORIES.flatMap(category => (keptByCategory[category] || []).map(url => (
            <div className="ebay-stage-gen-cell" key={url}>
              {renderThumb(url, `已保留 ${marketingFactCategoryLabel(category)}`)}
              <button type="button" onClick={() => unkeep(category, url)}>移除</button>
            </div>
          )))}
        </div>
      </section>
    )}
    </>}
    {lightboxUrl&&usable(lightboxUrl)&&<div className="ebay-image-lightbox" role="dialog" aria-label="原大图片查看" onClick={()=>setLightboxUrl(null)}>
      <img src={lightboxUrl} alt="原大图片" onError={() => imageFailed(lightboxUrl)} onClick={event=>event.stopPropagation()}/>
      <button type="button" className="ebay-image-lightbox-close" aria-label="关闭原大图片" onClick={()=>setLightboxUrl(null)}>×</button>
    </div>}
  </div>
}
