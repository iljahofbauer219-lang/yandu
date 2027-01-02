import { writeFileSync } from 'node:fs'
import { app, BaseWindow, BrowserWindow, WebContentsView, clipboard, type Cookie, type OnHeadersReceivedListenerDetails, type Session, type WebContents } from 'electron'
import { AMAZON_LISTING_EVIDENCE_SCRIPT, AMAZON_REVIEW_EVIDENCE_SCRIPT, AMAZON_SAMPLES_SCRIPT, type AmazonListingEvidence, type AmazonMarketSample, type AmazonReviewEvidence } from '../../shared/amazonScraper'
import { matchSellableInventoryText } from '../../shared/sellableInventory'
import { supplySessionPartitionForUrl, supplyPartitionForGroup, platformDomainsForCode, hostAllowedForDomains, isGigaCloudPageUrl, PALLET_HOME_URLS, palletNavigationTarget } from '../../shared/supplyPlatformSessions'
import { adapterForHost, adapterForCode, buildCollectorScript, buildRegistryExtractScript } from '../../shared/collectorAdapters'
import { collectorBadgeAnchor, collectorBadgeCss, collectorBadgeState, collectorBadgeView, collectorEffectiveCollected, COLLECTOR_BADGE_CSS } from '../../shared/collectorBadge'
import { buildEbayDraftContinueUrl, readEbayPublishedLanding } from '../../shared/ebayListingTarget'
import { pickSupplyDescriptionText } from '../../shared/supplyDescription'
import { isExpectedLanding } from '../../shared/navLanding'
import { GIGA_PAGE_EXPIRED_CODE, buildGigaExpiryMessage, buildGigaSessionRestoredMessage, classifyGigaExpirySignal, readGigaExpirySignal, type GigaExpiryKind, type GigaExpirySignal } from '../../shared/gigaSession'
import { pickSupplyFees } from '../../shared/supplyFeePick'
import { pickDropshipShippingFee } from '../../shared/supplyDropshipFee'
import { parseEbayAggregateMetrics, parseEbayResearchRows } from '../../shared/ebayMarketResearchParse'
import { parseEbayPlatformCategoryRecommendations, toEbayPlatformCategoryOptions } from '../../shared/ebayPlatformCategoryParse'
import { shouldActivateSupplyView } from '../../shared/supplyAutoEnter'
import { shouldRetryWithoutProxy } from '../../shared/ebayDirectFallback'
import { EBAY_CLEAR_CHALLENGE_HASH, buildEbayBlockedNoticeScript, isEbayBlockedStatus, pickEbayChallengeCookies } from '../../shared/ebayBlockedPageNotice'
import { challengeRegexSource, loginRegexSource } from '../../shared/browserChallenge'
import { pollUntil } from '../../shared/pageReadyPoll'
import { decideEbayReadOutcome, ebayReadFailureMessage } from '../../shared/ebayReadOutcome'
import { isPlausibleEbayTitle, pickEbayGridOriginalTitle, pickEbayOriginalTitle, resolveEbayPluginItemTitle } from '../../shared/ebayOriginalTitle'
import type { EbayGridTitleCandidates } from '../../shared/ebayOriginalTitle'
import { buildSemanticDigest, mergeSemanticFallback, shouldAttemptSemanticFallback } from '../../shared/semanticFallback'
import type { SemanticExtractionResult, SemanticField } from '../../shared/semanticFallback'
import { EBAY_SITE_ROOT_DOMAINS, isEbayDotComHost } from '../../shared/ebaySites'
import { buildNativeLanguageDp1, ebayDeliveryAlpha3, ebayNativeLanguage, isEbayListingFormUrl, parseEbayPreferencePost, readEbayDeliveryPostal, resolveEbayDeliveryCountry, resolvePostalRetention } from '../../shared/ebayDeliveryCountry'
import { extractPolicyIdFromLabel } from '../../shared/ebayListingForm'
import { resolveEbayListingTarget, resolveEbayListingTargetForProduct, ebayPublishRefFromUrl, type EbayPublishRef } from '../../shared/ebayListingTarget'
import type { EbayFitmentPlan } from '../../shared/ebayFitmentPlan'
import { chooseEbayDraftForReuse, type EbayDraftRow } from '../../shared/ebayDraftDedup'
import { EBAY_ACTIVE_SKU_PAGE_SIZE, buildEbayActiveSkuFetchPageScript, evaluateEbayActiveSkuPage, type EbayActiveSkuRow } from '../../shared/ebayActiveSkuScan'
import { planEbayUploadMedia, classifyMediaInputAccept, planEbayMediaSync, type EbayUploadMediaPlanRow } from '../../shared/ebayUploadMediaPlan'
import { EBAY_POLICY_MODEL_FIELDS, parseEbayPolicyModel, parseEbayPolicyModelChoices, type EbayPolicyModelChoices, type EbayPolicyModelField } from '../../shared/ebayPolicyModel'
import { parseEbayItemSpecificsSection, parseEbayItemSpecificsCard, type EbayItemSpecificsCardRaw, type EbayItemSpecificsRaw, type EbayItemSpecificsSection, type EbayItemSpecificSlot } from '../../shared/ebayItemSpecificsModel'
import { EBAY_LOCAL_FILL_TARGETS, ebayLocalFillPayload, ebayPolicyFillPlan, ebayStoreCategoryFillPlan, ebayFixedFillPageTargets } from './ebayLocalFill'
import { ebayFixedFillPlan, normalizeEbayFixedFillPreset, type EbayFixedFillPreset } from '../../shared/ebayAutoFillPlan'
import { pickGigaMainImage } from '../../shared/gigaImageResolve'
import type { BrowserBounds, BrowserState, BrowserTab, BuiltInCollectorState, CollectedOzonProduct, CollectedSupplyProduct, CollectorPluginProduct, EbayBrowserPluginState, EbayCategorySpecificRequirement, EbayCollectedProduct, EbayDeliveryCountry, EbayDeliveryCountryResult, EbayDirectoryProductScanCategory, EbayLoginResult, EbayMarketResearchFilter, EbayMarketResearchMetric, EbayMarketResearchSample, EbayMarketResearchSnapshot, EbayOptimizationDraft, EbayPlatformCategoryOption, EbayProductDetails, EbaySellerHubAcceptanceSnapshot, EbayStoreCategory, MarketplacePlatformCode, NetworkStrategy, Platform, SelectionTask, SupplyActivationResult } from '../../shared/contracts'
import gigaCatalog from '../../renderer/gigaCatalog.json'
import type { EbayBusinessPolicyKind, EbayLocalListingRequirements, EbayLocalProduct, EbayLocalRevisionPreparationResult, EbayScrapedPolicyOption } from '../../shared/contracts'

const GIGA_CATALOG_VERSION = 'gigab2b-2026-07-13'
/** 页面刷新后等站点重新拿到令牌再判定恢复的静默窗口（毫秒） */
const GIGA_RESTORE_SETTLE_MS = 5000
const GIGA_CATEGORY_PATHS = Object.fromEntries(gigaCatalog.flatMap(level1 => level1.children.flatMap(level2 => level2.children.map(level3 => [level3.id, [
  { id:level1.id, name:level1.name }, { id:level2.id, name:level2.name }, { id:level3.id, name:level3.name }
]]))))

/**
 * eBay 店铺浏览视图未打开的错误码。
 * 调用方（main.ts）据此自动打开 Seller Hub 后重试。历史上这里靠消息子串匹配，
 * 而两个抛出点的文案并不一致（「…店铺浏览器」vs「…店铺并完成登录」），导致部分重试路径永不触发。
 * 改文案不会影响控制流，但新增抛出点必须带上这个 code。
 */
export const EBAY_STORE_VIEW_REQUIRED = 'EBAY_STORE_VIEW_REQUIRED'

function ebayStoreViewError(message: string) {
  return Object.assign(new Error(message), { code: EBAY_STORE_VIEW_REQUIRED })
}

/**
 * ReviseItem 页政策下拉的类别清单（Task 5 抓取侧）。页内脚本按同一顺序匹配下拉并回原始文本，
 * 文本解析全留在 TS：这里同时充当 kind 的运行时白名单（Task 4 评审把「row.kind 无运行时校验」钉在 T5），
 * 脚本里出现清单外的 kind 时该行被丢弃——政策计数缺口警告会随之点名，不会静默入库脏类别。
 * 单测 src/main/browser/__tests__/ebayPolicyScrape.test.ts 钉死两侧 kind 集合一致，Task 9 真机复验下拉命中的是同一批区块。
 */
export const EBAY_POLICY_SCRAPE_KINDS: EbayBusinessPolicyKind[] = ['PAYMENT', 'SHIPPING', 'RETURN', 'FULFILLMENT']

/**
 * 政策类别的中文点名用词，只服务于面向用户的 warnings 文案（全局约束：提示一律中文完整句，不得出现裸英文技术串）。
 * 键集用 Record<EbayBusinessPolicyKind,string> 由类型系统强制补齐四类：新增类别时不写中文用词就过不了 typecheck，
 * 单测另钉一条「点名文案里不得出现 PAYMENT/SHIPPING/RETURN/FULFILLMENT 裸串」。
 */
const EBAY_POLICY_SCRAPE_KIND_LABELS: Record<EbayBusinessPolicyKind, string> = { PAYMENT:'付款', SHIPPING:'运输', RETURN:'退货', FULFILLMENT:'发货' }

/**
 * 从修改页 <script> 里按锚点切出三段政策模型原文的页内代码（R2 现网：政策编号只在模型里，控件 value 只有显示文本）。
 * 「读取刊登规则」的抓取和「准备发布」的政策灌字段都要这段原文，两处各写一遍迟早漂移（锚点少一个类别就静默抓空），
 * 所以做成一份常量原文两边插值共用。判据全留 TS 侧：这里只切原文，编号/在架数/显示文本由 parseEbayPolicyModel* 解出。
 */
const EBAY_POLICY_MODEL_SLICE = String.raw`const modelAnchors={paymentPolicy:'"paymentPolicy":{"name"',shippingPolicy:'"shippingPolicy":{"name"',returnPolicy:'"returnPolicy":{"name"'};
      const modelText=[...document.querySelectorAll('script')].map(node=>node.textContent||'').find(text=>text.indexOf(modelAnchors.paymentPolicy)>=0)||'';
      const objectAt=(source,from)=>{let i=source.indexOf('{',from);const start=i;let depth=0,inString=false,escaped=false;for(;i<source.length;i+=1){const ch=source[i];if(inString){if(escaped){escaped=false;continue}if(ch==='\\'){escaped=true;continue}if(ch==='"')inString=false;continue}if(ch==='"'){inString=true;continue}if(ch==='{')depth+=1;else if(ch==='}'){depth-=1;if(depth===0)return source.slice(start,i+1)}}return ''};
      const policyModels={};
      for(const field of Object.keys(modelAnchors)){const anchor=modelAnchors[field];const index=modelText.indexOf(anchor);policyModels[field]=index<0?'':objectAt(modelText,index+anchor.length-8)}`

/** 准备发布前的一次性模型读取：只做切片，不判登录、不判错误页（那两件事仍由灌字段脚本负责，判据不重复写两份）。 */
const READ_EBAY_POLICY_MODELS_SCRIPT = `(() => {
      ${EBAY_POLICY_MODEL_SLICE}
      return {url:location.href,policyModels};
    })()`

// 页签额度：8 枚按栏目计（与渲染层页签条的过滤口径一致），24 枚为跨栏目全局硬顶防内存失控。
// 保活后其它栏目的页签不再被自动清理，若仍按全局计 8 枚，用户会被要求去关当前页签条里看不见的页签。
const TAB_LIMIT_PER_GROUP = 8
const TAB_LIMIT_TOTAL = 24

function tabGroupLabel(platform: Platform, scopeId?: string) {
  if (scopeId) return scopeId.startsWith('ebay:') ? 'eBay 店铺' : '店铺会话'
  if (platform === 'ie') return 'IE浏览'
  if (platform === 'web') return '通用网页'
  if (platform === '1688') return '1688 采购'
  return 'Ozon'
}

interface DetailTab {
  id: string
  platform: Platform
  title: string
  faviconUrl?: string
  siteLogoUrl?: string
  view: WebContentsView
  generic?: boolean
  closable?: boolean
  scopeId?: string
  domains?: string[]
  group?: string
  /** 自动发布专用页签：只有它允许被自动发布链自动关闭，用户手动开的页签永不被自动关 */
  runOwned?: boolean
}

interface BuiltInCollectorSnapshot {
  products: CollectorPluginProduct[]
  visibleUrls: string[]
  changes?: Array<{ selected: boolean; product: CollectorPluginProduct }>
}

/** 后台静默抓取供应商品详情页的结构化结果（正式入库「下载产品」落盘前数据） */
export interface SupplyProductPageSnapshot {
  html: string
  /** 隐藏窗 0 图时借用可见供应页签复抓的中文说明（供下载档案 notice 展示） */
  scrapeNote?: string
  extracted: {
    title: string
    price: string
    specs: Array<{ key: string; value: string }>
    images: string[]
    descriptionText: string
    finalUrl: string
    category?: string
    itemCode?: string
    firstStockAt?: string
    returnRate?: string
    sellableInventory?: string
    unitPrice?: string
    packingFee?: string
    freightFee?: string
    shippingFee?: string
    estimatedTotal?: string
    dropshipLeadTime?: string
    gigaIndex?: string
    gigaIndexText?: string
    materialPackUrl?: string
    materialPackDownloads?: string
    videos?: string[]
    files?: Array<{ name: string; url: string; label?: string }>
    features?: string[]
    descriptionImages?: string[]
    descriptionFlow?: Array<{ kind: 't' | 'img' | 'tbl'; text?: string; i?: number; rows?: string[][] }>
    loginWall?: boolean
  }
}

const HOME: Record<Platform, string> = {
  ozon: 'https://www.ozon.ru/',
  '1688': 'https://www.1688.com/',
  web: 'about:blank',
  ie: 'about:blank'
}

/** 页面向只读诊断账本：回答「这次采集失败是渲染崩了、页面挂死、加载被拒还是脚本报错」。 */
interface PageDiagnostics {
  gone: Array<{ reason: string; exitCode: number; at: number }>
  unresponsive: Array<{ startedAt: number; recoveredAt: number | null }>
  mainFrameFailures: Array<{ code: number; description: string; url: string; at: number }>
  resourceFailureCount: number
  consoleErrorCount: number
  consoleErrors: Array<{ message: string; source: string; at: number }>
}

export class BrowserWorkspace {
  private readonly views = new Map<Platform, WebContentsView>()
  private readonly supplyViews = new Map<'1688'|'GIGACLOUD', WebContentsView>()
  private readonly detailTabs = new Map<string, DetailTab>()
  // 保存草稿须与填写同页签：记录最近一次 fillCurrentEbayTab 所用页签，避免回落任意 lstng 页签存错页
  private lastFillTabId:string|null=null
  // 后台对账视图：与店铺页签同登录分区，但不 attach、不发状态，用户正在看的页面不会被拉走
  private readonly ebayBackgroundViews=new Map<string,WebContentsView>()
  // 同店铺后台刮取串行：并发导航同一视图会互相打断（loadURL 被中止），按店铺排队
  private readonly ebayBackgroundScrapeChains=new Map<string,Promise<unknown>>()
  /** 自动发布专用页签集合：调度链自己开的页，只允许被自动关闭（用户手动开的 eBay 页签永不被自动关） */
  private readonly ebayRunTabIds=new Set<string>()
  /** 同一条 eBay 草稿当前在跑的自动发布页签：重试前先关掉旧页，自动发布越跑窗口越多 */
  private readonly ebayRunTabByDraft=new Map<string,string>()
  private active: Platform = '1688'
  private activeTabId = 'home-1688'
  private attached: WebContentsView | null = null
  private modalSuppressionIds = new Set<string>()
  private modalPreAttachedView: WebContentsView | null = null
  private modalPreBrowserVisible = false
  private modalRestoreCancelled = false
  private lastAiEmployeeBounds: BrowserBounds | null = null
  private ebayDeliveryPostalSnapshots=new Map<Session,{postal:string;cookie:Cookie}>()
  private browserVisible = false
  // renderer 页签权限位：非店铺浏览页签时 renderer hide 置 false，主进程内部 show/attach 不得越权附着（重叠乱态根因）
  private rendererAllowsBrowser = true
  private activationVersion = 0
  // 大健云仓会话是否在线：未在线时 openTab 的深链一律改落首页，避免站点弹「Page expired」原生框
  private gigaLoginOk = false
  // 是否真的跑过大健云仓登录检查：没查过就不能当成「已失效」，否则会话在线时深链也被静默改落首页
  private gigaLoginChecked = false
  private bounds: BrowserBounds = { x: 264, y: 112, width: 900, height: 640 }
  private marketplaceTitle = 'Ozon 市场'
  private marketplaceDomains = ['ozon.ru']
  private marketplacePartition = 'persist:market:OZON:ozon-default'
  private supplyTabVisible = true
  private supplyTitle = '1688 采购'
  private readonly viewFavicons = new WeakMap<WebContentsView, string>()
  private supplyPlatformCode: '1688'|'GIGACLOUD' = '1688'
  private marketplaceTabVisible = false
  private credentialDomains: string[] = []
  private builtInCollectorActive = false
  private readonly builtInCollectorProducts = new Map<string, CollectorPluginProduct>()
  private erpCollectorActive = false
  private erpCollectorSupplier: { id: string; code: string; name: string; domains: string[] } | null = null
  private erpCollectorRules: Record<string, any> = {}
  private readonly erpCollectedStates = new Map<string, string>()
  private ebayPluginActive = false
  private ebayCollectedUrls: string[] = []
  private supplyCollectedUrls: string[] = []
  private serverSupplyCollectedUrls: string[] = []
  private collectedUrlProvider?: (kind: 'ebay' | 'supply') => string[]
  setCollectedUrlProvider(fn: (kind: 'ebay' | 'supply') => string[]) { this.collectedUrlProvider = fn }
  private readonly ebayPluginProducts = new Map<string,EbayCollectedProduct>()
  private gigaAutoLoginAttemptedAt = 0
  private gigaLoginInFlight: { version: number; promise: Promise<SupplyActivationResult | null> } | null = null
  private readonly ebayAutoLoginAttemptedAt = new Map<string,number>()
  private readonly ebayFreshLoadUntil = new Map<WebContentsView,number>()
  private readonly credentialLoadFailures = new Map<WebContentsView,string>()
  private productLoginWindow: BrowserWindow | null = null
  private readonly pageDiagnostics = new Map<number, PageDiagnostics>()

  constructor(private readonly window: BaseWindow, private readonly shellContents: WebContents) {
    // 旁挂在进程创建上，覆盖所有可见 Tab、隐藏采集窗口与弹层，不给 20+ 处 view 创建点各加一遍
    app.on('web-contents-created', (_event, contents) => this.trackPageDiagnostics(contents))
  }

  /** #6 语义兜底：由 main.ts 注入，指向既有 DeepSeek 服务；未注入即整套兜底不参与，读取行为与 C4 完全一致 */
  private semanticFallbackRunner?: (digest: string, fields: SemanticField[]) => Promise<SemanticExtractionResult>

  setSemanticFallbackRunner(runner: (digest: string, fields: SemanticField[]) => Promise<SemanticExtractionResult>): void {
    this.semanticFallbackRunner = runner
  }

  private diagnosticsOf(id: number): PageDiagnostics {
    let entry = this.pageDiagnostics.get(id)
    if (!entry) {
      entry = { gone: [], unresponsive: [], mainFrameFailures: [], resourceFailureCount: 0, consoleErrorCount: 0, consoleErrors: [] }
      this.pageDiagnostics.set(id, entry)
    }
    return entry
  }

  /** 只记账与打日志，不拦截、不重试、不改任何判定；账本随页面销毁回收，且只经 [page-diagnostics] 日志出口，不写入 BrowserState，避免这轮改动渲染层契约 */
  private trackPageDiagnostics(contents: WebContents) {
    const id = contents.id
    const note = (layer: string, detail: Record<string, unknown>) => {
      let url = ''
      try { url = contents.getURL() } catch { url = '' }
      console.log(`[page-diagnostics] ${layer} id=${id} url=${url.slice(0, 180)} ${JSON.stringify(detail)}`)
    }
    contents.on('render-process-gone', (_event, details) => {
      const entry = this.diagnosticsOf(id)
      entry.gone.unshift({ reason: details.reason, exitCode: details.exitCode, at: Date.now() })
      entry.gone.length = Math.min(entry.gone.length, 4)
      note('render-process-gone', { reason: details.reason, exitCode: details.exitCode })
    })
    contents.on('unresponsive', () => {
      this.diagnosticsOf(id).unresponsive.unshift({ startedAt: Date.now(), recoveredAt: null })
      note('unresponsive', {})
    })
    contents.on('responsive', () => {
      const latest = this.diagnosticsOf(id).unresponsive[0]
      if (latest && latest.recoveredAt === null) latest.recoveredAt = Date.now()
    })
    contents.on('did-fail-load', (_event, errorCode, errorDescription, validatedUrl, isMainFrame) => {
      const entry = this.diagnosticsOf(id)
      if (isMainFrame) {
        entry.mainFrameFailures.unshift({ code: errorCode, description: errorDescription, url: validatedUrl, at: Date.now() })
        entry.mainFrameFailures.length = Math.min(entry.mainFrameFailures.length, 8)
      } else entry.resourceFailureCount += 1
      if (isMainFrame) note('did-fail-load', { code: errorCode, description: errorDescription, url: validatedUrl })
    })
    contents.on('console-message', (details) => {
      if (details.level !== 'error') return
      const entry = this.diagnosticsOf(id)
      entry.consoleErrorCount += 1
      entry.consoleErrors.unshift({ message: String(details.message).slice(0, 300), source: String(details.sourceId ?? '').slice(0, 180), at: Date.now() })
      entry.consoleErrors.length = Math.min(entry.consoleErrors.length, 8)
      if (entry.consoleErrorCount <= 5) note('console-error', { message: String(details.message).slice(0, 300) })
    })
    contents.once('destroyed', () => { this.pageDiagnostics.delete(id) })
  }

  private sleep(milliseconds:number) { return new Promise(resolve=>setTimeout(resolve,milliseconds)) }

  private bindTabFavicon(tab:DetailTab) {
    const update=(faviconUrl?:string)=>{
      if(!faviconUrl||tab.faviconUrl===faviconUrl)return
      tab.faviconUrl=faviconUrl
      this.emitTabs()
    }
    tab.view.webContents.on('page-favicon-updated',(_event,favicons)=>{
      update(favicons.find(value=>/^https?:\/\//i.test(value)||/^data:image\//i.test(value)))
    })
    tab.view.webContents.on('dom-ready',()=>{
      void tab.view.webContents.executeJavaScript(`(() => {
        const icon=[...document.querySelectorAll('link[rel~="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]')]
          .map(node=>node.href).find(Boolean)
        return icon||''
      })()`).then(value=>update(typeof value==='string'?value:undefined)).catch(()=>undefined)
    })
    tab.view.webContents.on('did-stop-loading',()=>{
      if(tab.siteLogoUrl||tab.view.webContents.isDestroyed())return
      void tab.view.webContents.executeJavaScript(`(() => {
        const root=document.querySelector('#gh-logo,.gh-logo,a[aria-label="eBay"],a[aria-label*="eBay" i],header [class*="logo" i]')
        const node=root?.matches?.('img,svg')?root:(root?.querySelector?.('img,svg')||root)
        if(!node)return null
        const rect=node.getBoundingClientRect()
        if(rect.width<20||rect.height<10)return null
        return {x:Math.max(0,Math.floor(rect.x)),y:Math.max(0,Math.floor(rect.y)),width:Math.min(320,Math.ceil(rect.width)),height:Math.min(120,Math.ceil(rect.height))}
      })()`).then(async rect=>{
        if(!rect||tab.view.webContents.isDestroyed())return
        const logo=await tab.view.webContents.capturePage(rect)
        if(logo.isEmpty())return
        tab.siteLogoUrl=logo.toDataURL()
        this.emitTabs()
      }).catch(()=>undefined)
    })
  }

  private async protectCollectionStep(view:WebContentsView,task:SelectionTask,step:number,onProgress:(message:string,collected:number)=>void,startedAt:number) {
    if (!task.collectionProtectionEnabled) return
    const maxRunMinutes=task.collectionMaxRunMinutes||20
    if (Date.now()-startedAt>maxRunMinutes*60_000) throw new Error(`采集保护已暂停：连续运行达到${maxRunMinutes}分钟，请稍后重新启动`)
    if (task.collectionAutoPause!==false) {
      const issue=await view.webContents.executeJavaScript(`(() => { const text=(document.body?.innerText||'').slice(0,12000); const url=location.href; if (${challengeRegexSource('VERIFY_RATE')}.test(text+' '+url)) return '检测到安全验证或访问频繁'; if (${loginRegexSource('SUPPLY_ACCOUNT')}.test(text+' '+url)) return '登录状态可能已失效'; return ''; })()` ) as string
      if (issue) throw new Error(`采集保护已暂停：${issue}。请在右侧浏览器人工处理后重新启动`)
    }
    const actionRange=task.collectionProtectionMode==='CAUTIOUS'?[1400,2800]:task.collectionProtectionMode==='FAST'?[350,900]:[700,1600]
    await this.sleep(actionRange[0]+Math.random()*(actionRange[1]-actionRange[0]))
    const batchSteps=Math.max(2,Math.ceil((task.collectionBatchSize||12)/10))
    if (step>0&&step%batchSteps===0) {
      const minimum=Math.max(1,task.collectionRestMinSeconds||20),maximum=Math.max(minimum,task.collectionRestMaxSeconds||45)
      const seconds=Math.round(minimum+Math.random()*(maximum-minimum))
      onProgress(`采集保护：本批完成，休息${seconds}秒后继续`,0)
      await this.sleep(seconds*1000)
    }
  }

  private bindViewFavicon(view: WebContentsView) {
    const update = (faviconUrl?: string) => {
      if (!faviconUrl || view.webContents.isDestroyed() || this.viewFavicons.get(view) === faviconUrl) return
      this.viewFavicons.set(view, faviconUrl)
      this.emitTabs()
    }
    view.webContents.on('page-favicon-updated', (_event, favicons) => {
      update(favicons.find(value => /^https?:\/\//i.test(value) || /^data:image\//i.test(value)))
    })
    view.webContents.on('dom-ready', () => {
      if (view.webContents.isDestroyed()) return
      void view.webContents.executeJavaScript(`(() => {
        const icon=[...document.querySelectorAll('link[rel~="icon"],link[rel="shortcut icon"]')].map(node=>node.href).find(Boolean)
        return icon||''
      })()`).then(value => update(typeof value === 'string' ? value : undefined)).catch(() => undefined)
    })
  }

  private createView(platform: Platform, initialLoad = true) {
    if (platform === 'web' || platform === 'ie') throw new Error('通用网页必须通过新标签页创建')
    const view = new WebContentsView({
      webPreferences: {
        partition: platform === 'ozon' ? this.marketplacePartition : `persist:supply:${this.supplyPlatformCode}:default`,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        // 站点自己的 alert 是 Electron 原生对话框，会把渲染进程整个卡住（采集直接停摆），一律掐掉
        disableDialogs: true
      }
    })
    if (platform !== 'ozon') this.ensureGigaExpiryHeaderWatch(view.webContents)

    view.setBackgroundColor('#ffffff')
    const browserUserAgent = view.webContents
      .getUserAgent()
      .replace(/\sElectron\/[^\s]+/g, '')
      .replace(/\scross-border-sourcing-desktop\/[^\s]+/g, '')
    if (platform === 'ozon') {
      view.webContents.session.setUserAgent(browserUserAgent, 'ru-RU,ru;q=0.9,en;q=0.8')
    } else {
      view.webContents.setUserAgent(browserUserAgent)
    }
    view.webContents.setWindowOpenHandler(({ url }) => {
      void this.openTab(platform, url)
      return { action: 'deny' }
    })
    view.webContents.on('will-navigate', (event, url) => {
      if (!this.isAllowedUrl(platform, url)) event.preventDefault()
    })
    view.webContents.on('did-navigate', () => { this.emitState(platform); this.emitTabs() })
    view.webContents.on('did-navigate-in-page', () => {
      this.emitState(platform)
      this.emitTabs()
      if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined)
    })
    view.webContents.on('did-start-loading', () => this.emitState(platform))
    view.webContents.on('dom-ready', () => {
      if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined)
    })
    view.webContents.on('did-stop-loading', () => {
      this.emitState(platform)
      if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined)
    })
    view.webContents.on('page-title-updated', () => this.emitState(platform))
    this.bindViewFavicon(view)
    this.views.set(platform, view)
    if (platform === '1688') this.supplyViews.set(this.supplyPlatformCode, view)
    if (initialLoad) void this.configureNetworkAndLoad(platform, view)
    return view
  }

  /**
   * 使用内置 1688 浏览器的持久会话读取商品页。
   * 1688 会拦截云服务器和无会话 HTTP 请求，因此商品整页采集必须复用用户在客户端完成的登录/验证状态。
   */
  async read1688ProductPage(url: string): Promise<string> {
    const parsed = new URL(url)
    if (!(parsed.hostname === '1688.com' || parsed.hostname.endsWith('.1688.com')) || !/\/offer\/\d+\.html/i.test(parsed.pathname)) {
      throw new Error('请输入有效的1688商品详情页网址')
    }
    const view = this.get('1688')
    await view.webContents.loadURL(parsed.toString())
    await this.sleep(1_200)
    const issue = await view.webContents.executeJavaScript(String.raw`(() => {
      const text=(document.body?.innerText||'').slice(0,12000), url=location.href;
      if (${challengeRegexSource('VERIFY_RATE')}.test(text+' '+url)) return 'VERIFY';
      if (${loginRegexSource('SUPPLY_1688')}.test(text+' '+url)) return 'LOGIN';
      return '';
    })()` ) as string
    if (issue) {
      await this.open1688ProductLoginWindow(view.webContents.getURL() || parsed.toString())
      throw new Error(issue === 'LOGIN'
        ? '1688登录状态已失效，已打开独立登录窗口；请完成登录并关闭窗口后重新读取'
        : '1688要求安全验证，已打开独立验证窗口；请人工完成验证并关闭窗口后重新读取')
    }
    for (let index = 0; index < 4; index += 1) {
      await view.webContents.executeJavaScript('window.scrollBy(0, Math.max(900, window.innerHeight * 1.2))')
      await this.sleep(350)
    }
    await view.webContents.executeJavaScript('window.scrollTo(0, 0)')
    return view.webContents.executeJavaScript('document.documentElement.outerHTML') as Promise<string>
  }

  private async open1688ProductLoginWindow(url: string): Promise<void> {
    if (this.productLoginWindow && !this.productLoginWindow.isDestroyed()) {
      this.productLoginWindow.show()
      this.productLoginWindow.focus()
      if (this.productLoginWindow.webContents.getURL() !== url) await this.productLoginWindow.loadURL(url)
      return
    }
    const allowedDomains=['1688.com','alibaba.com','taobao.com','alipay.com']
    const allowed=(rawUrl:string)=>{try{const target=new URL(rawUrl);return target.protocol==='https:'&&allowedDomains.some(domain=>target.hostname===domain||target.hostname.endsWith(`.${domain}`))}catch{return false}}
    if(!allowed(url))url='https://login.1688.com/'
    const loginWindow=new BrowserWindow({
      width:1080,
      height:780,
      minWidth:760,
      minHeight:560,
      title:'1688 登录 / 安全验证（完成后关闭此窗口）',
      autoHideMenuBar:true,
      webPreferences:{partition:'persist:supply:1688:default',nodeIntegration:false,contextIsolation:true,sandbox:true}
    })
    this.productLoginWindow=loginWindow
    loginWindow.webContents.setUserAgent(loginWindow.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g,'').replace(/\scross-border-sourcing-desktop\/[^\s]+/g,''))
    loginWindow.webContents.setWindowOpenHandler(({url:nextUrl})=>{if(allowed(nextUrl))void loginWindow.loadURL(nextUrl);return{action:'deny'}})
    loginWindow.webContents.on('will-navigate',(event,nextUrl)=>{if(!allowed(nextUrl))event.preventDefault()})
    loginWindow.on('closed',()=>{if(this.productLoginWindow===loginWindow)this.productLoginWindow=null})
    await loginWindow.loadURL(url)
  }

  /**
   * 后台静默读取供应仓商品原网址详情页（正式入库「下载产品」使用）。
   * 复用供应平台持久会话 partition（persist:supply:{code}:default），隐藏窗口加载，用户无感知；
   * 命中登录失效/安全验证直接报错，由渲染端提示用户去 IE浏览/供应浏览器人工处理后重试。
   */
  async readSupplyProductPage(warehouseCode: '1688'|'GIGACLOUD', rawUrl: string): Promise<SupplyProductPageSnapshot> {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    const allowed = warehouseCode === 'GIGACLOUD'
      ? host === 'gigab2b.com' || host.endsWith('.gigab2b.com')
      : host === '1688.com' || host.endsWith('.1688.com')
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !allowed) {
      throw new Error(warehouseCode === 'GIGACLOUD' ? '原网址不属于大健云仓，无法下载' : '原网址不属于1688，无法下载')
    }
    const name = warehouseCode === 'GIGACLOUD' ? '大健云仓' : '1688'
    const window = new BrowserWindow({
      show: false,
      width: 1366,
      height: 900,
      title: `${name}商品下载`,
      webPreferences: { partition: `persist:supply:${warehouseCode}:default`, nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: false, disableDialogs: true }
    })
    this.ensureGigaExpiryHeaderWatch(window.webContents)
    try {
      window.webContents.setUserAgent(window.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g, '').replace(/\scross-border-sourcing-desktop\/[^\s]+/g, ''))
      window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
      return await this.readSupplyProductPageOn(window.webContents, warehouseCode, parsed, name)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (message.includes('要求安全验证') || message.includes('当前为未登录态') || message.includes('登录状态已失效')) {
        const live = await this.visibleSupplyCarrier(warehouseCode, parsed.toString())
        if (live) {
          try {
            return await this.readSupplyProductPageOn(live, warehouseCode, parsed, name)
          } catch (liveError) {
            if (liveError instanceof Error && liveError.message.includes('要求安全验证')) {
              const both = new Error(`${liveError.message}；可见供应页签同样被拦截，出口 IP 可能已被风控`) as Error & { code?: string }
              both.code = 'SUPPLY_VERIFY_REQUIRED'
              throw both
            }
            throw liveError
          }
        }
      }
      throw error
    } finally {
      if (!window.isDestroyed()) window.destroy()
    }
  }

  /** 隐藏窗报安全验证时的回落载体：同 partition 已登录的可见供应页签（原址同通道）；打不开返回 null */
  private async visibleSupplyCarrier(warehouseCode: '1688'|'GIGACLOUD', url: string): Promise<WebContents | null> {
    try {
      await this.openSupplyUrl(warehouseCode, url)
    } catch {
      return null
    }
    const view = this.supplyViews.get(warehouseCode)
    return view && !view.webContents.isDestroyed() ? view.webContents : null
  }

  private async readSupplyProductPageOn(wc: WebContents, warehouseCode: '1688'|'GIGACLOUD', parsed: URL, name: string): Promise<SupplyProductPageSnapshot> {
      await wc.loadURL(parsed.toString())
      await this.sleep(1500)
      const issue = await wc.executeJavaScript(String.raw`(() => {
        const text=(document.body?.innerText||'').slice(0,12000), url=location.href
        const challenge=${challengeRegexSource('VERIFY_RATE')}.test(text+' '+url)
        const productData=/单价\(件\)|可售库存|产品规格|打包费|Item Code|Unit Price|Sellable Inventory|Packing Fee/i.test(text)
        if (challenge&&!productData) return 'VERIFY'
        if (${loginRegexSource('SUPPLY_FULL')}.test(text+' '+url)) return 'LOGIN'
        return ''
      })()`) as string
      if (issue === 'LOGIN') throw new Error(`${name}登录状态已失效，请先在 IE浏览 中登录${name}后重试`)
      if (issue === 'VERIFY') {
        const verifyError = new Error(`${name}要求安全验证，请先在 IE浏览 中打开该商品页人工完成验证后重试`) as Error & { code?: string }
        verifyError.code = 'SUPPLY_VERIFY_REQUIRED'
        throw verifyError
      }
      for (let index = 0; index < 5; index += 1) {
        await wc.executeJavaScript('window.scrollBy(0, Math.max(900, window.innerHeight * 1.2))')
        await this.sleep(350)
      }
      await wc.executeJavaScript('window.scrollTo(0, 0)')
      await this.sleep(400)
      // 未登录闸口（仅大健云仓）：匿名实测页为英文登录壳——Item Code 有值但日期/退返品率掩码为 **、
      // 价格区「Login To See Price」，规格/费用/文件区整体缺失；旧 LOGIN 哨兵只认「请登录」会漏放，
      // 导致下载产出残缺页并覆盖线上合格页。渲染完成后再判定，防 SPA 未渲染误杀登录态
      if (warehouseCode === 'GIGACLOUD') {
        const sessionGate = await wc.executeJavaScript(String.raw`(() => {
          const text=((document.body?.innerText||'')+' '+(document.body?.textContent||'')).replace(/\s+/g,' ')
          return {
            loginEntry: /登录\/注册|立即登录|请登录|sign in/i.test(text),
            anonMask: /Login To See Price|登录后查看|登录可见|登录后可见/i.test(text),
            maskedRate: /(?:Return Rate|First Arrival Date|退返品率|首次到库时间)\s*[:：]?\s*\*\*/i.test(text),
            loggedIn: /退出登录|退出|个人中心|我的订单|下载次数|下载素材包|logout|log out|sign out|my orders|my seller|buyer中心|buyer center/i.test(text),
            productData: /单价\(件\)|可售库存|产品规格|打包费|Unit Price|Sellable Inventory|Packing Fee|Item Code/i.test(text)
          }
        })()`) as { loginEntry: boolean; anonMask: boolean; maskedRate: boolean; loggedIn: boolean; productData: boolean }
        const anonymous = sessionGate.anonMask || (sessionGate.maskedRate && !sessionGate.loggedIn) || (sessionGate.loginEntry && !sessionGate.loggedIn && !sessionGate.productData)
        if (anonymous && !sessionGate.loggedIn) {
          const gateError = new Error(`${name}当前为未登录态：商品页价格/规格/文件区被登录墙遮挡（掩码或 Login To See Price），继续下载只会得到残缺详情页。请先在 IE浏览 中登录${name}后重试`) as Error & { code?: string }
          gateError.code = 'SUPPLY_LOGIN_REQUIRED'
          throw gateError
        }
      }
      let html = await wc.executeJavaScript('document.documentElement.outerHTML') as string
      // 主图视频要点开「Play Video」才注入播放器，且真实播放器经 XHR/弹窗/MSE 取地址（DOM 常无 .mp4 字面量）：
      // 全通道捕获 = CDP Network（请求+响应 mime）+ 弹窗隐藏窗 DOM + 主窗 DOM/outerHTML 扫描；
      // 诊断写 /tmp/yandu-video-probe.log（与开发同机），debugger/弹窗handler 探完即还原
      const urlBeforeProbe = wc.getURL()
      const networkVideos: string[] = []
      let debuggerAttached = false
      const onDebuggerMessage = (_event: unknown, method: string, params: { request?: { url?: string; method?: string; type?: string }; response?: { url?: string; mimeType?: string } }) => {
        if (method === 'Network.requestWillBeSent') {
          const requestUrl = params?.request?.url || ''
          if (/\.(mp4|m3u8)(\?|#|$)/i.test(requestUrl) || /\/video\//i.test(requestUrl) || params?.request?.type === 'Media') networkVideos.push(requestUrl)
        } else if (method === 'Network.responseReceived') {
          const response = params?.response
          if (response && /^video\//i.test(response.mimeType || '') && /^https?:\/\//i.test(response.url || '')) networkVideos.push(response.url || '')
        }
      }
      try {
        wc.debugger.attach('1.3')
        debuggerAttached = true
        wc.debugger.on('message', onDebuggerMessage)
        // 播放器可能在跨进程 iframe 内：auto-attach 让其 Network 事件也汇入同一 message 通道
        await wc.debugger.sendCommand('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }).catch(() => undefined)
        await wc.debugger.sendCommand('Network.enable')
      } catch { /* debugger 不可用时仅保留 DOM 通道 */ }
      let popupUrl = ''
      let popupWindow: BrowserWindow | null = null
      const getPopup = (): BrowserWindow | null => popupWindow
      wc.setWindowOpenHandler(details => {
        popupUrl = details.url
        popupWindow = new BrowserWindow({ show: false, width: 1280, height: 800, webPreferences: { partition: `persist:supply:${warehouseCode}:default`, nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: false, disableDialogs: true } })
        this.ensureGigaExpiryHeaderWatch(popupWindow.webContents)
        popupWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
        return { action: 'allow', createWindow: () => (popupWindow as BrowserWindow).webContents }
      })
      let clicked = false
      let pageProbe: { blob?: boolean; videoNodes?: number; dialogs?: number; scan?: number } = {}
      const clickReport: { thumb?: boolean; stage?: boolean; dialogsBefore?: number } = {}
      try {
        // 真实交互是两段：先点可见的视频缩略图把轮播切到视频页，再点显现后的主图播放遮罩；
        // 直接点隐藏 slide 在本站无效果（诊断日志证伪：clicked=true 但 videoNodes/scan/network 全 0）
        const thumbReport = await wc.executeJavaScript(String.raw`(() => {
          const vis = (el) => !!(el && el.offsetParent !== null)
          const nodes = [...document.querySelectorAll('[title*="Play Video" i], .play-action')].map(el => el.closest('[title*="Play Video" i]') || el)
          const thumb = nodes.find(el => vis(el) && el.querySelector('img'))
          if (thumb) thumb.click()
          return { thumb: !!thumb, dialogsBefore: [...document.querySelectorAll('.el-dialog__wrapper, .el-dialog')].filter(d => !/display:\s*none/.test(d.getAttribute('style') || '')).length }
        })()`) as { thumb: boolean; dialogsBefore: number }
        clickReport.thumb = thumbReport.thumb
        clickReport.dialogsBefore = thumbReport.dialogsBefore
        clicked = thumbReport.thumb
        if (clicked) {
          await this.sleep(1500)
          clickReport.stage = await wc.executeJavaScript(String.raw`(() => {
            const vis = (el) => !!(el && el.offsetParent !== null)
            const visibles = [...document.querySelectorAll('[title*="Play Video" i]')].filter(vis)
            const stage = visibles.find(el => el.querySelector('.play-action, i[class*="play" i], svg')) || visibles[0]
            if (!stage) return false
            stage.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }))
            stage.click()
            return true
          })()`) as boolean
          // 上界沿用原 4000ms 盲等：无视频页面耗时不变，有视频页面在连续两次读到素材地址即提前取数
          const videoSettled = await pollUntil(async () => {
            pageProbe = await wc.executeJavaScript(String.raw`(() => {
              const vids = [...document.querySelectorAll('video, video source')].map(node => node.currentSrc || node.src || node.getAttribute('src') || '')
              const scan = (document.documentElement.outerHTML.match(/https?:\/\/[^"'\s<>\\)]+(?:\.mp4|\.m3u8|\/video\/)[^"'\s<>\\)]*/gi) || [])
              window.__yanduVideos = [...new Set([...vids.filter(u => /^https?:\/\//i.test(u)), ...scan])].slice(0, 8)
              return {
                blob: vids.some(u => u.startsWith('blob:')),
                videoNodes: vids.length,
                dialogs: [...document.querySelectorAll('.el-dialog__wrapper, .el-dialog')].filter(d => !/display:\s*none/.test(d.getAttribute('style') || '')).length,
                scan: scan.length
              }
            })()`) as typeof pageProbe
            return Boolean(pageProbe.videoNodes || pageProbe.scan || pageProbe.blob)
          }, { intervalMs: 400, timeoutMs: 4000, stableHits: 2 })
          console.log(`[page-poll] 主窗口视频就绪判定 ready=${videoSettled.ready} ${videoSettled.elapsedMs}ms polls=${videoSettled.polls}（上界 4000ms 不变）`)
          const popup = getPopup()
          if (popup && !popup.isDestroyed()) {
            let popupVideos: string[] = []
            const popupSettled = await pollUntil(async () => {
              popupVideos = await popup.webContents.executeJavaScript(String.raw`(() => {
                const vids = [...document.querySelectorAll('video, video source')].map(node => node.currentSrc || node.src || '')
                const scan = (document.documentElement.outerHTML.match(/https?:\/\/[^"'\s<>\\)]+(?:\.mp4|\.m3u8|\/video\/)[^"'\s<>\\)]*/gi) || [])
                return [...new Set([...vids.filter(u => /^https?:\/\//i.test(u)), ...scan])].slice(0, 8)
              })()`) as string[]
              return popupVideos.length > 0
            }, { intervalMs: 300, timeoutMs: 1500, stableHits: 2 })
            console.log(`[page-poll] 弹窗视频就绪判定 ready=${popupSettled.ready} ${popupSettled.elapsedMs}ms polls=${popupSettled.polls}（上界 1500ms 不变）`)
            networkVideos.push(...popupVideos)
          }
        }
        const merged = [...new Set([...networkVideos])].filter(u => /^https?:\/\//i.test(u) && !/\.jpg|\.png|\.webp/i.test(u)).slice(0, 8)
        if (merged.length) {
          await wc.executeJavaScript(`window.__yanduVideos = [...new Set([...(window.__yanduVideos || []), ...${JSON.stringify(merged)}])].slice(0, 8)`)
        }
        try {
          writeFileSync('/tmp/yandu-video-probe.log', JSON.stringify({ at: new Date().toISOString(), url: urlBeforeProbe, clickReport, popupUrl, pageProbe, networkVideos: [...new Set(networkVideos)].slice(0, 12), merged }, null, 2))
        } catch { /* 诊断落盘失败不影响采集 */ }
      } catch { /* 视频探测失败静默降级：videos 为空时公开页不渲染视频区 */ }
      if (debuggerAttached) {
        try {
          wc.debugger.removeListener('message', onDebuggerMessage)
          wc.debugger.detach()
        } catch { /* 忽略摘除失败 */ }
      }
      wc.setWindowOpenHandler(() => ({ action: 'deny' }))
      const leftoverPopup = getPopup()
      if (leftoverPopup && !leftoverPopup.isDestroyed()) leftoverPopup.destroy()
      if (wc.getURL() !== urlBeforeProbe) {
        await wc.loadURL(parsed.toString())
        await this.sleep(2000)
      }
      let extracted = await wc.executeJavaScript(String.raw`(() => {
        const bodyText = document.body?.innerText || ''
        const hostScore = (u) => (/b2bfiles|gigab2b\.cn|gigab2b\.com|alicdn|cbu\d*|1688/i.test(u) ? 1 : 0)
        const entries = []
        const push = (u, w, el) => {
          if (!u) return
          try {
            const abs = new URL(u, location.href).toString()
            if (!/^https?:\/\//i.test(abs)) return
            entries.push({ u: abs, w: w || 0, el: el || null })
          } catch (e) { /* 忽略无效图片地址 */ }
        }
        document.querySelectorAll('img').forEach(img => {
          push(img.currentSrc || img.src, img.naturalWidth || 0, img)
          const srcset = img.getAttribute('srcset') || ''
          srcset.split(',').forEach(part => push(part.trim().split(/\s+/)[0], (img.naturalWidth || 0) + 1, img))
        })
        document.querySelectorAll('[style*="background"]').forEach(el => {
          const match = /url\((['"]?)(.*?)\1\)/.exec(el.getAttribute('style') || '')
          if (match) push(match[2], 500, el)
        })
        const seen = new Set()
        const deduped = entries
          .sort((a, b) => (hostScore(b.u) - hostScore(a.u)) || (b.w - a.w))
          .filter(item => {
            if (seen.has(item.u)) return false
            seen.add(item.u)
            return !/logo|icon|sprite|avatar|blank|loading|\.svg(\?|$)/i.test(item.u)
          })
        // 分区根（叶子文本匹配，隐藏 Tab 也可命中）：画廊仅主图大图；描述图归描述区；关联产品图丢弃
        const sectionRoot = (titleText) => {
          const head = [...document.querySelectorAll('h1,h2,h3,h4,b,strong,span,div')].find(n => n.children.length === 0 && (n.textContent || '').trim() === titleText)
          return head ? (head.closest('section') || head.parentElement) : null
        }
        const descRoot = sectionRoot('图文描述')
        const relatedRoot = sectionRoot('关联产品') || sectionRoot('相关产品')
        const inRoot = (el, root) => !!(el && root && root.contains(el))
        const largeOnly = deduped.filter(item => item.w >= 300)
        const largePool = (largeOnly.length ? largeOnly : deduped).slice(0, 40)
        // 关联产品轮播卡（.card-item，alt 为其他商品）与视频海报（Play Video 缩略图）不得冒充主图
        const inCardOrPoster = (el) => !!(el && el.closest && el.closest('.card-item, [class*="card-item"], [title*="Play Video" i]'))
        const images = largePool.filter(item => !inRoot(item.el, descRoot) && !inRoot(item.el, relatedRoot) && !inCardOrPoster(item.el)).slice(0, 24).map(item => item.u)
        const pickText = (selector) => { const el = document.querySelector(selector); return el ? (el.textContent || '').trim().replace(/\s+/g, ' ') : '' }
        const title = pickText('h1') || (document.title || '').trim()
        const pricePattern = /(US\s?\$|\$|￥|¥|RMB)\s?\d[\d,]*(\.\d+)?(\s*[-–~]\s*(US\s?\$|\$|￥|¥)?\s?\d[\d,]*(\.\d+)?)?/i
        const priceNode = document.querySelector('[class*="price" i],[id*="price" i]')
        const priceMatch = pricePattern.exec((priceNode && priceNode.innerText) || '') || pricePattern.exec(bodyText)
        const price = priceMatch ? priceMatch[0].replace(/\s+/g, ' ').trim() : ''
        const specs = []
        const specSeen = new Set()
        // 费用/库存等已有专属字段的键不再进规格表，避免同一数值重复两处
        const specSkip = /^(预估物流费|物流费|基础运费|运费|打包费|单价|单价\(件\)|预估总额.*|货值.*|可售库存|首次到库时间|退返品率|GIGA\s*Index|一件代发发货时效|云送仓发货时效|仓租费)$/i
        const addSpec = (rawKey, rawValue) => {
          const key = (rawKey || '').trim().replace(/\s+/g, ' ').replace(/[:：]$/, '')
          const value = (rawValue || '').trim().replace(/\s+/g, ' ')
          if (!key || !value || key.length > 40 || value.length > 200 || specSeen.has(key) || specSkip.test(key)) return
          if (specs.length >= 80) return
          specSeen.add(key)
          specs.push({ key, value })
        }
        // gigab2b 规格形如 <div class="items"><span>颜色:</span><span title="Blue">Blue</span></div>，藏在 Tab 面板内
        // 图文描述区内的表格属描述块（已记 tbl 块），严禁混入产品规格，否则下载页规格比原址多一整块
        const inDescTable = (node) => !!(descRoot && descRoot.contains(node) && node.closest('table'))
        const pairChannels = [document.querySelector('#pane-description, [class*="des-content" i]'), document.body]
        for (const root of pairChannels) {
          if (!root) continue
          root.querySelectorAll('div,li,tr,td').forEach(node => {
            if (inDescTable(node)) return
            const kids = [...node.children]
            if (kids.length !== 2) return
            if (!kids.every(kid => kid.tagName === 'SPAN' || kid.tagName === 'TD' || kid.tagName === 'TH')) return
            addSpec(kids[0].textContent, kids[1].textContent)
          })
          if (specs.length) break
        }
        document.querySelectorAll('dl div, table tr, [class*="spec" i] li, [class*="attr" i] li, [class*="parameter" i] li, [class*="property" i] li').forEach(node => {
          if (inDescTable(node)) return
          const line = (node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ')
          if (!line || line.length > 200) return
          const kv = /^([^:：\t]{1,40})[:：\t]\s*(.{1,120})$/.exec(line)
          if (kv) addSpec(kv[1], kv[2])
        })
        // gigab2b 17 要素补充提取：innerText+textContent 双通道覆盖默认折叠面板；缺字段返回空串，服务端优雅降级
        const flat = bodyText.replace(/\s+/g, ' ')
        const flatAll = (document.body?.textContent || '').replace(/\s+/g, ' ')
        const grab = (re) => { const m = re.exec(flat) || re.exec(flatAll); return m && m[1] ? m[1].trim() : '' }
        const crumbNode = document.querySelector('[class*="breadcrumb" i],[class*="crumb" i],[class*="category-path" i]')
        const crumbParts = crumbNode ? (crumbNode.innerText || crumbNode.textContent || '').replace(/\s+/g, ' ').split(/[>/›/]+/).map(s => s.trim()).filter(Boolean) : []
        if (crumbParts.length > 1 && title && crumbParts[crumbParts.length - 1].length >= 8 && (title.includes(crumbParts[crumbParts.length - 1]) || crumbParts[crumbParts.length - 1].includes(title))) crumbParts.pop()
        const category = crumbParts.join(' / ')
        const itemCode = grab(/Item\s*Code[:：]\s*([A-Z0-9-]+)/i)
        const firstStockAt = grab(/首次到库时间[:：]\s*(\d{4}-\d{2}-\d{2})/)
        const returnRate = grab(/退返品率[:：]\s*(\S+)/)
        const matchStockFn = ${matchSellableInventoryText.toString()};
        const pickDescFn = ${pickSupplyDescriptionText.toString()};
        const stockHit = matchStockFn(flat) || matchStockFn(flatAll)
        const sellableInventory = stockHit && stockHit.sellableInventory !== null ? String(stockHit.sellableInventory) : ''
        // 金额统一支持区间（$20.63~$40.30）与「/件」后缀；真实页面标签后带冒号，费用面板默认折叠只能靠 textContent 通道
        const money = '((?:US\\s?\\$|\\$)\\s?[\\d,.]+(?:\\s*[~～\\-–]\\s*(?:US\\s?\\$|\\$)?\\s?[\\d,.]+)?(?:\\s*/\\s*件)?)'
        const unitPrice = grab(new RegExp('单价\\s*[（(]\\s*件\\s*[）)]\\s*[:：]?\\s{0,3}' + money)) || grab(new RegExp('单价\\s*[:：]?\\s{0,3}' + money))
        const estimatedTotal = grab(new RegExp('预估总额\\s*[（(]?\\s*含物流费\\s*[）)]?\\s*[:：]?\\s{0,3}' + money))
        // 原页「一件代发/云送仓」两套费用并存，按文档序首抓易误取未选套：全量收候选后按一致性打分择真
        // （total=unit+shipping 定物流费，shipping=packing+freight 定打包费/运费）；择真失败保留文档序首候选
        const allGrab = (reSrc) => {
          const scan = (text) => { const out = []; const re = new RegExp(reSrc, 'g'); let m; while ((m = re.exec(text)) !== null) { if (m[1]) out.push(m[1].trim()); if (re.lastIndex === m.index) re.lastIndex += 1 } return out }
          const hit = scan(flat)
          return hit.length ? hit : scan(flatAll)
        }
        const pickFeesFn = ${pickSupplyFees.toString()};
        const pickDropshipFn = ${pickDropshipShippingFee.toString()};
        // 物流方式区两张卡都写「预估物流费」，文档序抓取必误取云送仓：按 DOM 容器锁定含「一件代发」的最小节点直读，取不到才回落打分
        const dropshipCardTexts = [...document.querySelectorAll('div,section,li,tr,td,label')]
          .map(node => (node.textContent || ''))
          .filter(text => text.length <= 400 && text.includes('预估物流费'))
        let dropshipShipping = ''
        try { dropshipShipping = pickDropshipFn(dropshipCardTexts) || '' } catch (e) { /* 卡片结构变化时回落候选打分，注入脚本整体不得抛错 */ }
        const packingCandidates = allGrab('打包费\\s*[:：]?\\s{0,3}' + money)
        const freightCandidates = allGrab('(?:基础)?运费\\s*[:：]?\\s{0,3}' + money)
        const shippingCandidates = allGrab('(?<!预估)物流费\\s*/?\\s*件?\\s*[:：]?\\s{0,3}' + money)
        let packingFee = packingCandidates[0] || ''
        let freightFee = freightCandidates[0] || ''
        let shippingFee = dropshipShipping || shippingCandidates[0] || ''
        try {
          const feePick = pickFeesFn({ packing: packingCandidates, freight: freightCandidates, shipping: shippingCandidates }, unitPrice, estimatedTotal)
          packingFee = feePick.packingFee
          freightFee = feePick.freightFee
          if (!dropshipShipping) shippingFee = feePick.shippingFee
        } catch (e) { /* 打分异常保留文档序首候选，注入脚本整体不得抛错 */ }
        const dropshipLeadTime = grab(/一件代发发货时效\s*(\d+\s*-\s*\d+\s*个工作日)/)
        const gigaIndex = grab(/GIGA\s*Index[:：]\s*([\d.]+)/i)
        // 站点存在非数值形态（供应商卡「GIGA Index: <60」）：原样保留供展示与闸口判读，数值字段仅纯数字时才有
        const gigaIndexText = grab(/GIGA\s*Index[:：]\s*([<>≤≥]?\s*\d+(?:\.\d+)?)/i).replace(/\s+/g, '') || grab(/(新Seller|New\s*Seller)/i).slice(0, 60)
        const materialNode = [...document.querySelectorAll('a[href],button,[role="button"],span,div')].find(el => el.children.length <= 3 && /下载素材包/.test(el.textContent || '') && (el.textContent || '').trim().length <= 20)
        const materialAnchor = materialNode && (materialNode.closest('a[href]') || materialNode.querySelector('a[href]'))
        const materialFallback = [...document.querySelectorAll('a[href]')].find(a => /\.(zip|rar)$/i.test((a.href || '').split('?')[0]) || /material|download_product/i.test(a.href || ''))
        const materialPackUrl = (materialAnchor && materialAnchor.href) || (materialNode && materialNode.getAttribute && (materialNode.getAttribute('data-url') || materialNode.getAttribute('href')) || '') || (materialFallback ? materialFallback.href : '')
        const materialPackDownloads = grab(/下载次数[:：]?\s*([\d,]+)/)
        // 主图视频：真实页面点击「Play Video」后才注入播放器，主进程探测结果经 window.__yanduVideos 传入
        const probedVideos = (Array.isArray(window.__yanduVideos) ? window.__yanduVideos : []).filter(u => typeof u === 'string')
        const domVideos = [...document.querySelectorAll('video, video source, [data-video-url], [data-video], a[href*=".mp4"]')]
          .map(v => ({ u: v.src || v.currentSrc || v.getAttribute('data-video-url') || v.getAttribute('data-video') || v.href || '', tag: v.tagName }))
          .filter(item => /^https?:\/\/\S+/i.test(item.u) && (/\.mp4|\.m3u8/i.test(item.u) || item.tag === 'VIDEO' || item.tag === 'SOURCE'))
          .map(item => item.u)
        const videos = [...new Set([...probedVideos, ...domVideos])].filter(u => /^https?:\/\//i.test(u)).slice(0, 8)
        // 文件：gigab2b 藏在隐藏 Tab #pane-documents，条目为 .link-item（.type-name 标签 + .link-text 文件名），
        // 真实下载地址需登录态点击「获取文件链接」才生成，故 url 允许为空由服务端降级为纯文件名展示
        const fileRoots = [sectionRoot('文件'), document.querySelector('#pane-documents, [class*="doc-content" i]'), document.body].filter(Boolean)
        const headingOf = (node) => {
          let cursor = node
          while (cursor && cursor !== document.body) {
            for (let sib = cursor.previousElementSibling; sib; sib = sib.previousElementSibling) {
              const head = sib.querySelector ? (sib.querySelector('.text-20px, .font-bold, h2, h3, h4') || (/text-20px|font-bold/.test(sib.className || '') ? sib : null)) : null
              const text = head ? (head.textContent || '').trim().replace(/\s+/g, ' ') : ''
              if (text && text.length <= 20) return text
            }
            cursor = cursor.parentElement
          }
          return ''
        }
        const cleanLabel = (value) => (value || '').trim().replace(/\s+/g, ' ').replace(/[:：]$/, '').slice(0, 40)
        let files = []
        for (const root of fileRoots) {
          const linkItems = [...root.querySelectorAll('.link-item, [class*="link-item"]')].map(node => {
            const nameNode = node.querySelector('.link-text, [class*="link-text"]')
            const anchor = node.querySelector('a[href]')
            return {
              name: ((nameNode || node).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 200),
              label: cleanLabel((node.querySelector('.type-name, [class*="type-name"]') || {}).textContent || headingOf(node)),
              url: (anchor && /^https?:\/\//i.test(anchor.href || '') && anchor.href) || ''
            }
          }).filter(item => item.name && item.name.length <= 200 && !/获取文件链接|下载素材包/.test(item.name))
          if (linkItems.length) { files = linkItems; break }
          const anchors = [...root.querySelectorAll('a[href]')]
            .map(a => ({ name: (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 200), label: cleanLabel(headingOf(a)), url: a.href }))
            .filter(f => f.name && /^https?:\/\//i.test(f.url || '') && !/下载素材包/.test(f.name) && f.url !== materialPackUrl && (root === document.body ? (/\.(pdf|txt|zip|rar|xlsx?|docx?)$/i.test((f.url || '').split('?')[0]) || /download/i.test(f.url || '')) : true))
          if (anchors.length) { files = anchors; break }
        }
        files = files.slice(0, 20)
        const descriptionText = pickDescFn(descRoot ? (descRoot.innerText || descRoot.textContent || '') : null)
        // 产品特点：原站真 bullets 在描述面板 #pane-description 内；页首同名标题（特点标签块）在文档序上先命中会抓错，
        // 故先限定作用域再找标题叶子；面板不存在时才回退全文档（兼容其他仓形态）
        const featScope = document.querySelector('#pane-description, [class*="des-content" i]') || document
        const featHead = [...featScope.querySelectorAll('h1,h2,h3,h4,b,strong,span,div')].find(n => n.children.length === 0 && (n.textContent || '').trim() === '产品特点')
        const featuresRoot = featHead ? (featHead.closest('section') || featHead.parentElement) : (featScope === document ? sectionRoot('产品特点') : null)
        const features = featuresRoot
          ? (featuresRoot.innerText || featuresRoot.textContent || '').split(/\r?\n/).map(line => line.trim()).filter(line => line && line !== '产品特点' && line.length <= 2000).slice(0, 40)
          : []
        const descriptionImages = descRoot ? [...descRoot.querySelectorAll('img')].map(img => img.currentSrc || img.src).filter(u => /^https?:\/\//i.test(u)).slice(0, 40) : []
        // 图文描述流：按文档序记录文字块与图片下标，公开页才能「原排原渲」文图穿插；
        // 仅文字/仅图片的旧字段保留作历史回退与既有断言依赖
        const descriptionFlow = []
        if (descRoot) {
          const imgIndexOf = new Map(descriptionImages.map((u, idx) => [u, idx]))
          const walkFlow = (node) => {
            for (const child of [...node.children]) {
              const tag = child.tagName
              if (tag === 'IMG') {
                const u = child.currentSrc || child.src
                if (imgIndexOf.has(u)) descriptionFlow.push({ kind: 'img', i: imgIndexOf.get(u) })
                continue
              }
              if (tag === 'VIDEO' || tag === 'SCRIPT' || tag === 'STYLE') continue
              // 表格整体记一个 tbl 块（行×列文本），不递归——递归会把单元格拍平成散段，公开页表格结构全丢
              if (tag === 'TABLE') {
                const rows = []
                for (const tr of [...child.rows]) {
                  const cells = [...tr.cells].map(td => (td.innerText || td.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 600)).slice(0, 12)
                  if (cells.some(cell => cell)) rows.push(cells)
                  if (rows.length >= 60) break
                }
                if (rows.length) descriptionFlow.push({ kind: 'tbl', rows })
                continue
              }
              const hasBlock = !!child.querySelector('p,div,li,h1,h2,h3,h4,img,table,ul,ol,section')
              if (!hasBlock) {
                const leafText = (child.innerText || '').trim().replace(/\s+/g, ' ')
                if (leafText) descriptionFlow.push({ kind: 't', text: leafText.slice(0, 6000) })
                continue
              }
              walkFlow(child)
            }
          }
          walkFlow(descRoot)
        }
        // 半登录墙：价格/库存区「登录后查看」且双通道均无值 → 标记由主进程抛引导错误，杜绝静默半页
        const loginWall = /登录后查看|登录可见|登录后可见|登录后查看价格/.test(flat + ' ' + flatAll) && !unitPrice && !sellableInventory
        return { title, price, specs, images, descriptionText, finalUrl: location.href, category, itemCode, firstStockAt, returnRate, sellableInventory, unitPrice, packingFee, freightFee, shippingFee, estimatedTotal, dropshipLeadTime, gigaIndex, gigaIndexText, materialPackUrl, materialPackDownloads, videos, files, features, descriptionImages, descriptionFlow: descriptionFlow.slice(0, 200), loginWall }
      })()`) as SupplyProductPageSnapshot['extracted']
      if (extracted?.loginWall) throw new Error(`${name}的价格/库存区需登录后查看（供应会话已过期），请先在 IE浏览 中重新登录${name}后重试`)
      let scrapeNote = ''
      if (!extracted?.images?.length) {
        // 隐藏窗 0 图回落：原址同通道可见供应页签复抓（用户实证原址渲染正常、隐藏窗识别不到）
        try {
          await this.openSupplyUrl(warehouseCode, parsed.toString())
          const liveView = this.supplyViews.get(warehouseCode)
          const liveWc = liveView && !liveView.webContents.isDestroyed() ? liveView.webContents : null
          if (liveWc) {
            // 上界沿用原 4000ms 盲等：可见页签渲染出商品图即提前进入 scroll 复抓（pageReadyPoll 登记第 4 处）
            await pollUntil(async () => {
              try { return await liveWc.executeJavaScript('document.readyState==="complete"&&document.querySelectorAll("img").length>0') as boolean } catch { return false }
            }, { intervalMs: 400, timeoutMs: 4000, stableHits: 2 })
            for (let index = 0; index < 8; index += 1) {
              await liveWc.executeJavaScript('window.scrollBy(0, Math.max(900, window.innerHeight * 1.2))')
              await this.sleep(400)
            }
            const visibleImages = await liveWc.executeJavaScript(String.raw`(() => {
              const urls = new Set()
              for (const img of document.querySelectorAll('img')) {
                const src = img.currentSrc || img.src || img.getAttribute('data-src') || ''
                if (/^https?:/.test(src) && !/placeholder|logo|icon|avatar/i.test(src)) urls.add(src)
              }
              return [...urls]
            })()`) as string[]
            if (visibleImages.length) {
              extracted = { ...extracted, images: visibleImages }
              html = await liveWc.executeJavaScript('document.documentElement.outerHTML') as string
              scrapeNote = '隐藏窗未识别到图片，已借用可见供应页签（原址同通道）复抓成功'
            }
          }
        } catch { /* 回落失败保留原中文报错 */ }
        if (!extracted?.images?.length) throw new Error('原商品页没有识别到可下载图片，请确认商品页正常显示后重试')
      }
      // 文件/素材包签名链接发现（登录态）：站点「获取文件链接」实测只把签名地址放进 XHR JSON/剪贴板/弹窗，
      // 无下载事件也无新锚点 → 四通道并收：will-download / CDP 读 API 响应体 / 全页 x-oss-signature 扫描 / 剪贴板；
      // 签名链接仅内存瞬时供下载服务立即取字节，绝不落 meta（数小时即过期）；诊断写 /tmp/yandu-file-probe.log
      const probeSession = wc.session
      const probeUrls: string[] = []
      const probeLog: Array<Record<string, unknown>> = []
      const onProbeDownload = (_event: Electron.Event, item: Electron.DownloadItem) => {
        const downloadUrl = item.getURL()
        if (/gigab2b|b2bfiles/i.test(downloadUrl)) {
          probeUrls.push(downloadUrl)
          item.cancel()
        }
      }
      probeSession.on('will-download', onProbeDownload)
      const jsonResponses: Array<{ requestId: string; url: string }> = []
      const onDbgMessage = (_e: unknown, method: string, params: { requestId?: string; response?: { mimeType?: string; url?: string } }) => {
        if (method === 'Network.responseReceived') {
          const resp = params?.response
          if (resp && /json/i.test(resp.mimeType || '') && /gigab2b|b2bfiles/i.test(resp.url || '')) jsonResponses.push({ requestId: params?.requestId || '', url: resp.url || '' })
        }
      }
      let dbgOn = false
      try {
        wc.debugger.attach('1.3')
        dbgOn = true
        wc.debugger.on('message', onDbgMessage)
        await wc.debugger.sendCommand('Network.enable')
      } catch { dbgOn = false }
      const collectBodyUrls = async (fromIndex: number): Promise<string[]> => {
        if (!dbgOn) return []
        const out: string[] = []
        for (const entry of jsonResponses.slice(fromIndex)) {
          try {
            const body = await wc.debugger.sendCommand('Network.getResponseBody', { requestId: entry.requestId }) as { body?: string; base64Encoded?: boolean }
            if (body && !body.base64Encoded && body.body) out.push(...(body.body.match(/https?:\/\/[^"'\s<>\\)]+(?:x-oss-signature=|\.(?:pdf|txt|zip|rar)(?:\?|#|$))[^"'\s<>\\)]*/gi) || []))
          } catch { /* 单个响应体读取失败忽略 */ }
        }
        return out
      }
      const clickAndCollect = async (clickScript: string, waitMs: number, tag: string): Promise<string> => {
        const beforeDl = probeUrls.length
        const beforeJson = jsonResponses.length
        let clicked = false
        try {
          clicked = await wc.executeJavaScript(clickScript) as boolean
        } catch (error) {
          probeLog.push({ tag, stage: 'click', error: String(error && (error as Error).message) })
          return ''
        }
        if (!clicked) {
          probeLog.push({ tag, clicked: false })
          return ''
        }
        await this.sleep(waitMs)
        let domUrls: string[] = []
        try {
          domUrls = await wc.executeJavaScript(`(() => (document.documentElement.outerHTML.match(/https?:\\/\\/[^"'\\s<>)]+(?:x-oss-signature=|\\.(?:pdf|txt|zip|rar)(?:\\?|#|$))[^"'\\s<>)]*/gi) || []).slice(0, 12)`) as string[]
        } catch (error) {
          probeLog.push({ tag, stage: 'dom', error: String(error && (error as Error).message) })
        }
        const bodyUrls = await collectBodyUrls(beforeJson)
        const clipText = (clipboard.readText() || '').trim()
        const clipUrl = /^https?:\/\/\S+$/i.test(clipText) ? clipText : ''
        const seen = new Set(probeUrls.slice(0, beforeDl))
        const url = [...probeUrls.slice(beforeDl), ...bodyUrls, ...domUrls, clipUrl].find(u => u && !seen.has(u)) || ''
        probeLog.push({ tag, clicked: true, dl: probeUrls.slice(beforeDl).length, body: bodyUrls.length, dom: domUrls.length, clip: !!clipUrl, got: !!url })
        return url
      }
      try {
        let triggerCount = 0
        try {
          triggerCount = await wc.executeJavaScript('document.querySelectorAll(".link-item").length') as number
        } catch (error) {
          probeLog.push({ stage: 'triggerCount', error: String(error && (error as Error).message) })
          await this.sleep(1200)
          triggerCount = await wc.executeJavaScript('document.querySelectorAll(".link-item").length') as number
        }
        const fileList = extracted.files ?? []
        probeLog.push({ stage: 'start', triggerCount, fileCount: fileList.length })
        for (let idx = 0; idx < Math.min(triggerCount, fileList.length, 6); idx += 1) {
          try {
            const url = await clickAndCollect(
              `(() => { const node = document.querySelectorAll('.link-item')[${idx}]; const trigger = node && [...node.querySelectorAll('span,button,a')].find(el => /获取文件链接/.test(el.textContent || '')); if (!trigger) return false; trigger.click(); return true })()`,
              1800,
              `file-${idx}`
            )
            if (url && fileList[idx]) fileList[idx].url = url
          } catch (error) {
            probeLog.push({ tag: `file-${idx}`, error: String(error && (error as Error).message) })
          }
        }
        if (!extracted.materialPackUrl) {
          try {
            extracted.materialPackUrl = await clickAndCollect(
              `(() => { const node = [...document.querySelectorAll('span,div,button,a')].find(el => el.children.length <= 3 && /下载素材包/.test(el.textContent || '') && (el.textContent || '').trim().length <= 20); if (!node) return false; node.click(); return true })()`,
              3000,
              'pack'
            )
          } catch (error) {
            probeLog.push({ tag: 'pack', error: String(error && (error as Error).message) })
          }
        }
      } catch (error) {
        probeLog.push({ stage: 'outer', error: String(error && (error as Error).message) })
      }
      if (dbgOn) {
        try {
          wc.debugger.removeListener('message', onDbgMessage)
          wc.debugger.detach()
        } catch { /* 忽略摘除失败 */ }
      }
      probeSession.removeListener('will-download', onProbeDownload)
      try {
        writeFileSync('/tmp/yandu-file-probe.log', JSON.stringify({ at: new Date().toISOString(), entries: probeLog, files: (extracted.files ?? []).map(f => ({ name: f.name, url: !!f.url })), pack: !!extracted.materialPackUrl }, null, 2))
      } catch { /* 诊断落盘失败不影响采集 */ }
      return { html, extracted, scrapeNote }
  }


  private async extractGigaFacts(wc: WebContents): Promise<Partial<CollectedSupplyProduct>> {
      const issue = await wc.executeJavaScript(String.raw`(() => {
        const raw=(document.body?.innerText||''), text=raw.slice(0,12000), url=location.href
        const challenge=${challengeRegexSource('VERIFY_RATE')}.test(text+' '+url)
        const productData=/单价\(件\)|可售库存|产品规格|打包费|Item Code|Unit Price|Sellable Inventory|Packing Fee/i.test(text)
        if (challenge&&!productData) return 'VERIFY'
        if (${loginRegexSource('SUPPLY_FULL')}.test(text+' '+url)) return 'LOGIN'
        const flat=raw.replace(/\s+/g,' ')
        const anonMask=/Login To See Price|登录后查看|登录可见|登录后可见/i.test(flat)
        const maskedRate=/(?:Return Rate|First Arrival Date|退返品率|首次到库时间)\s*[:：]?\s*\*\*/i.test(flat)
        const loggedIn=/退出登录|个人中心|我的订单|下载次数|下载素材包|logout|log out|sign out|my orders|my seller|buyer中心|buyer center/i.test(flat)
        if (!loggedIn && (anonMask || maskedRate)) return 'LOGIN'
        return ''
      })()`) as string
      if (issue === 'LOGIN') {
        const loginError = new Error('大健云仓登录状态已失效，请先在大健云仓采集会话中完成登录后重试') as Error & { code?: string }
        loginError.code = 'SUPPLY_LOGIN_REQUIRED'
        throw loginError
      }
      if (issue === 'VERIFY') {
        const verifyError = new Error('大健云仓要求安全验证，请在大健云仓采集会话中打开该商品页人工完成验证后重试') as Error & { code?: string }
        verifyError.code = 'SUPPLY_VERIFY_REQUIRED'
        throw verifyError
      }
      for (let index = 0; index < 5; index += 1) {
        await wc.executeJavaScript('window.scrollBy(0, Math.max(900, window.innerHeight * 1.2))')
        await this.sleep(350)
      }
      return await wc.executeJavaScript(String.raw`(async () => {
        const text=(document.body?.innerText||'').replace(/\s+/g,' ');
        const knownCategoryPaths=${JSON.stringify(GIGA_CATEGORY_PATHS)};
        const categoryIdsOf=raw=>{try{const parsed=new URL(raw,location.href);return (parsed.searchParams.get('path')||parsed.searchParams.get('category_path')||parsed.searchParams.get('product_category_id')||parsed.searchParams.get('category_id')||parsed.searchParams.get('categoryId')||'').split(/[_>,\-]+/).filter(value=>/^\d+$/.test(value));}catch{return [];}};
        const anchors=[...document.querySelectorAll('a[href]')].map(node=>({node,ids:categoryIdsOf(node.href||'')})).filter(item=>item.ids.length);
        const namesById=new Map(anchors.map(item=>[item.ids[item.ids.length-1],(item.node.textContent||'').replace(/\s+/g,' ').trim()]));
        const rawIds=categoryIdsOf(location.href).slice(0,3);
        const knownPath=[...rawIds].reverse().map(id=>knownCategoryPaths[id]).find(Boolean);
        let pathIds=knownPath?knownPath.map(item=>item.id):rawIds;
        let capturedFrom=anchors.length?'BREADCRUMB':'PAGE_CONTEXT';
        // 详情页 URL 常无类目参数：回退到面包屑文本名称三元组反查目录
        let nameMatched=null;
        if(!pathIds.length){
          const crumb=(document.querySelector('[class*="breadcrumb" i],[class*="crumb" i],[class*="category-path" i],[class*="position" i]')?.innerText||'').replace(/\s+/g,' ');
          // 分隔符无关+容忍复数后缀：以目录名为针 against 面包屑原文做按序包含匹配（页面分隔符可为 / > 空格，站方名可能带复数后缀）
          const inOrder=(haystack,names)=>{let pos=0;for(const name of names){if(!name)return false;const idx=haystack.indexOf(name,pos);if(idx<0)return false;pos=idx+name.length;}return true;};
          const seq=crumb;
          if(seq){
            const entries=Object.entries(knownCategoryPaths);
            const hit3=entries.find(([,p])=>inOrder(seq,[p[0].name,p[1].name,p[2].name]));
            const hit2=hit3?null:entries.find(([,p])=>inOrder(seq,[p[0].name,p[1].name]));
            const hit=hit3||hit2;
            if(hit){nameMatched=hit[1];pathIds=hit3?hit[1].map(item=>item.id):hit[1].slice(0,2).map(item=>item.id);capturedFrom='BREADCRUMB';}
          }
        }
        const level=index=>pathIds[index]?{id:pathIds[index],name:nameMatched?.[index]?.name||knownPath?.[index]?.name||namesById.get(pathIds[index])||''}:undefined;
        const priceText=text.match(/\$\s*[\d,.]+(?:\s*-\s*\$?\s*[\d,.]+)?(?:\s*\/件)?/)?.[0]||'';
        // 可售库存：文本双形态（标签在前/数字在前）+ DOM 标签配对 + 节点自含三通道；0 是合法值不得吞掉
        const matchStock=${matchSellableInventoryText.toString()};
        let hit=matchStock(text);
        let stockText=hit?hit.stockText:'';
        let sellableInventory=hit?hit.sellableInventory:null;
        if(sellableInventory===null){
          const label=[...document.querySelectorAll('dt,th,label,[class*="label" i],[class*="key" i]')].find(node=>/可售库存|Available\s*Stock/i.test(node.textContent||''));
          const valueNode=label?.nextElementSibling||label?.parentElement?.querySelector('dd,td,[class*="value" i]');
          hit=matchStock((valueNode?.textContent||'')+' '+(label?.textContent||''));
          if(hit){sellableInventory=hit.sellableInventory;stockText=hit.stockText;}
        }
        if(sellableInventory===null){
          const stockNode=[...document.querySelectorAll('div,span,dd,td,p,b,strong,em')].find(n=>{const t=(n.textContent||'').trim();return t.length<=40&&/可售库存|Available\s*Stock/i.test(t);});
          hit=stockNode?matchStock(stockNode.textContent||''):null;
          if(hit){sellableInventory=hit.sellableInventory;stockText=hit.stockText;}
        }
        const shippingFeeText=text.match(/(?:Shipping(?:\s*Fee)?|物流费)\s*[:：]?\s*((?:US)?\$\s*[\d,.]+(?:\s*-\s*(?:US)?\$?\s*[\d,.]+)?(?:\s*\/件)?)/i)?.[1]||'';
        const promotionText=text.match(/\d+(?:\.\d+)?%\s*OFF/i)?.[0]||'';
        const gigaRaw=(text.match(/GIGA Index:\s*([<>≤≥]?\s*\d+(?:\.\d+)?)/i)?.[1]||'').replace(/\s+/g,'');
        // 新店卖家卡无 GIGA Index 行、仅身份徽章（新Seller）：徽章原文照读为文本，评分仍留空
        const gigaBadge=(text.match(/(新Seller|New\s*Seller)/i)?.[1]||'').replace(/\s+/g,'').slice(0,60);
        const gigaIndex=/^[<>≤≥]/.test(gigaRaw)?null:(Number(gigaRaw||0)||null);
        const gigaIndexText=gigaRaw||gigaBadge;
        // 重读同时修复主图：与内置采集器同口径（画廊优先+排除灰置），使存量串图候选可经「重读数据」纠正
        const GAL_SEL='[class*="el-image__preview"],[class*="gallery" i],[class*="zoom" i],[class*="swiper" i],[class*="preview" i]';
        const DIM_SEL='[class*="opacity-40"],[class*="opacity-0"],[hidden],[class*="invisible" i]';
        const pickMain=${pickGigaMainImage.toString()};
        const isRealImg=u=>/^https?:\/\//i.test(u||'')&&!/(?:product_base|placeholder|default[-_]?image|loading|lazyload|blank|transparent|no[-_]?image)/i.test(u);
        const urlOfIm=im=>{const ss=(im.getAttribute('srcset')||'').split(',').map(v=>v.trim().split(/\s+/)[0]).filter(Boolean).pop()||'';return [im.currentSrc,im.src,im.getAttribute('data-src'),im.getAttribute('data-original'),im.getAttribute('data-lazy-src'),ss].find(isRealImg)||'';};
        const choicesOf=()=>[...document.querySelectorAll('img')].map(im=>{const u=urlOfIm(im);if(!u)return null;return {url:u,inGallery:Boolean(im.closest(GAL_SEL)),dimmed:Boolean(im.closest(DIM_SEL))||Number(getComputedStyle(im).opacity)<0.5,naturalWidth:im.naturalWidth||0};}).filter(Boolean);
        let choices=choicesOf();
        if(!choices.some(item=>item.inGallery)){
          for(let wait=0;wait<8;wait+=1){
            await new Promise(resolve=>setTimeout(resolve,300));
            choices=choicesOf();
            if(choices.some(item=>item.inGallery))break;
          }
        }
        const imageUrl=pickMain(choices,true);
        const sourceCategory=pathIds.length?{platformCode:'GIGACLOUD',catalogVersion:${JSON.stringify(GIGA_CATALOG_VERSION)},level1:level(0),level2:level(1),level3:level(2),pathIds,pathNames:pathIds.map((id,index)=>nameMatched?.[index]?.name||knownPath?.[index]?.name||namesById.get(id)||'').filter(Boolean),capturedFrom,status:knownPath||nameMatched&&pathIds.length>=2?'EXACT':pathIds.length>=2?'EXACT':'PARTIAL',capturedAt:new Date().toISOString()}:undefined;
        return {priceText,salesText:stockText,shippingFeeText,sellableInventory,promotionText,gigaIndex,gigaIndexText,imageUrl,sourceCategory};
      })()`) as Partial<CollectedSupplyProduct>
  }

  // 采集候选「重读数据」：用供应站会话隐藏窗口重抓单个商品详情页的事实字段
  // （价格/可售库存/物流费/折扣/GIGA Index/原始类目），登录失效抛引导性错误供渲染器提示。
  async rereadSupplyCandidate(rawUrl: string): Promise<Partial<CollectedSupplyProduct>> {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !(host === 'gigab2b.com' || host.endsWith('.gigab2b.com'))) {
      throw new Error('仅大健云仓候选支持重读数据')
    }
    const liveView = this.supplyViews.get('GIGACLOUD')
    const liveWc = liveView && !liveView.webContents.isDestroyed() ? liveView.webContents : null
    if (liveWc) {
      // 优先在运行中的采集视图内提取：登录态存于运行视图的会话存储/内存令牌，新开窗口必然丢失
      if (liveWc.getURL() !== parsed.toString()) await liveWc.loadURL(parsed.toString())
      await this.sleep(1500)
      return await this.extractGigaFacts(liveWc)
    }
    const window = new BrowserWindow({
      show: false,
      width: 1366,
      height: 900,
      title: '重读候选商品',
      webPreferences: { partition: 'persist:supply:GIGACLOUD:default', nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: false, disableDialogs: true }
    })
    this.ensureGigaExpiryHeaderWatch(window.webContents)
    window.webContents.setUserAgent(window.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g, '').replace(/\scross-border-sourcing-desktop\/[^\s]+/g, ''))
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    await window.webContents.loadURL(parsed.toString())
    await this.sleep(1500)
    try {
      return await this.extractGigaFacts(window.webContents)
    } finally {
      if (!window.isDestroyed()) window.destroy()
    }
  }


  async activateMarketplace(platformCode: MarketplacePlatformCode, accountId: string, strategy: NetworkStrategy) {
    const profiles: Record<MarketplacePlatformCode, { title: string; url: string; domains: string[] }> = {
      OZON: { title: 'Ozon 市场', url: 'https://www.ozon.ru/', domains: ['ozon.ru'] },
      AMAZON: { title: 'Amazon 市场', url: 'https://www.amazon.com/', domains: ['amazon.com', 'amazon.cn'] },
      EBAY: { title: 'eBay 市场', url: 'https://www.ebay.com/', domains: EBAY_SITE_ROOT_DOMAINS },
      ALIEXPRESS: { title: 'AliExpress 市场', url: 'https://www.aliexpress.com/', domains: ['aliexpress.com'] },
      TEMU: { title: 'Temu 市场', url: 'https://www.temu.com/', domains: ['temu.com'] }
    }
    const profile = profiles[platformCode]
    this.active = 'ozon'
    this.activeTabId = 'home-ozon'
    this.supplyTabVisible = false
    this.marketplaceTabVisible = true
    const previous = this.views.get('ozon')
    if (previous && this.attached === previous) {
      this.window.contentView.removeChildView(previous)
      this.attached = null
    }
    this.views.delete('ozon')
    const previousContents = previous?.webContents
    if (previousContents && !previousContents.isDestroyed()) previousContents.close()
    this.marketplaceTitle = profile.title
    this.marketplaceDomains = profile.domains
    this.marketplacePartition = `persist:market:${platformCode}:${accountId}`
    const view = new WebContentsView({ webPreferences: { partition: this.marketplacePartition, nodeIntegration: false, contextIsolation: true, sandbox: true } })
    this.views.set('ozon', view)
    view.setBackgroundColor('#ffffff')
    const userAgent = view.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g, '').replace(/\scross-border-sourcing-desktop\/[^\s]+/g, '')
    view.webContents.session.setUserAgent(userAgent)
    if (strategy === 'LOCAL_DIRECT') await view.webContents.session.setProxy({ mode: 'direct' })
    else if (strategy === 'SYSTEM') await view.webContents.session.setProxy({ mode: 'system' })
    await view.webContents.session.closeAllConnections()
    view.webContents.setWindowOpenHandler(({ url }) => { if (this.isAllowedUrl('ozon', url)) void view.webContents.loadURL(url); return { action: 'deny' } })
    view.webContents.on('will-navigate', (event, url) => { if (!this.isAllowedUrl('ozon', url)) event.preventDefault() })
    const emit = () => { this.emitState('ozon'); this.emitTabs() }
    view.webContents.on('did-navigate', emit)
    view.webContents.on('did-navigate-in-page', emit)
    view.webContents.on('did-start-loading', () => this.emitState('ozon'))
    view.webContents.on('did-stop-loading', () => this.emitState('ozon'))
    this.attachView(view)
    this.emitTabs()
    try {
      await view.webContents.loadURL(profile.url)
    } catch (error) {
      const loadError = error as Error & { code?: string; errno?: number }
      const currentContents = view.webContents
      if (!currentContents || currentContents.isDestroyed()) return
      const currentUrl = currentContents.getURL()
      const redirectedToPlatform = Boolean(currentUrl) && this.isAllowedUrl('ozon', currentUrl)
      if (loadError.code !== 'ERR_ABORTED' && loadError.errno !== -3 && !(loadError.code === 'ERR_FAILED' && redirectedToPlatform)) throw error
    }
  }

  async activateSupplyPlatform(platformCode: '1688' | 'GIGACLOUD'): Promise<number | null> {
    const activationVersion = ++this.activationVersion
    const profile = platformCode === 'GIGACLOUD'
      ? { url: 'https://www.gigab2b.com/index.php?route=common/home', domains:['gigab2b.com'] }
      : { url: 'https://www.1688.com/', domains:['1688.com'] }
    this.supplyTitle = platformCode === 'GIGACLOUD' ? '大健云仓采购' : '1688 采购'
    this.supplyTabVisible = true
    this.marketplaceTabVisible = false
    this.active = '1688'
    this.activeTabId = 'home-1688'
    this.supplyPlatformCode = platformCode
    let view = this.supplyViews.get(platformCode)
    if (!view || view.webContents.isDestroyed()) {
      view = this.createView('1688', false)
      // 先挂载视图再发网络加载：整段首屏加载期间槽位不再露占位层（与 openCredentialLogin 既有范式一致）
      this.attachView(view)
      this.emitTabs()
      await this.configureNetworkAndLoad('1688', view)
    } else {
      this.views.set('1688', view)
      this.attachView(view)
      this.emitTabs()
      const currentUrl=view.webContents.getURL()
      let isPlatformPage=false
      try { const hostname=new URL(currentUrl).hostname;isPlatformPage=profile.domains.some(domain=>hostname===domain||hostname.endsWith(`.${domain}`)) } catch { isPlatformPage=false }
      if (!isPlatformPage) await view.webContents.loadURL(profile.url)
    }
    if (!this.isActivationCurrent(activationVersion, platformCode)) return null
    if (platformCode === 'GIGACLOUD') {
      this.builtInCollectorActive = true
    } else {
      this.builtInCollectorActive = false
      this.builtInCollectorProducts.clear()
    }
    this.attachView(view)
    this.emitTabs()
    if (!view.webContents.getURL()) await view.webContents.loadURL(profile.url)
    return this.isActivationCurrent(activationVersion, platformCode) ? activationVersion : null
  }

  // 渲染端「去登录」跳链：让供应会话视图加载指定站内地址（登录页），域名白名单与抓取口径一致
  async openSupplyUrl(platformCode: '1688' | 'GIGACLOUD', rawUrl: string): Promise<string> {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    const allowed = platformCode === 'GIGACLOUD'
      ? host === 'gigab2b.com' || host.endsWith('.gigab2b.com')
      : host === '1688.com' || host.endsWith('.1688.com')
    if (parsed.protocol !== 'https:' || !allowed) throw new Error('仅允许打开供应站内的 https 地址')
    let view = this.supplyViews.get(platformCode)
    if (!view || view.webContents.isDestroyed()) {
      this.supplyPlatformCode = platformCode
      view = this.createView('1688', false)
      // 先挂载视图再发网络加载：整段首屏加载期间槽位不再露占位层
      this.attachView(view)
      this.emitTabs()
      await this.configureNetworkAndLoad('1688', view)
    }
    this.supplyPlatformCode = platformCode
    this.supplyTitle = platformCode === 'GIGACLOUD' ? '大健云仓采购' : '1688 采购'
    this.supplyTabVisible = true
    this.marketplaceTabVisible = false
    this.active = '1688'
    this.activeTabId = 'home-1688'
    this.views.set('1688', view)
    this.attachView(view)
    this.emitTabs()
    await view.webContents.loadURL(parsed.toString())
    return parsed.toString()
  }

  async startBuiltInCollector(): Promise<BuiltInCollectorState> {
    const view = this.attached
    if (!view || !this.isCollectorAllowedView(view)) {
      const group = view ? [...this.detailTabs.values()].find(entry => entry.view === view)?.group || '' : ''
      const domains = view ? this.viewPlatformDomains(view) : []
      throw new Error(group ? `请先在右侧打开当前货盘平台（${group}，仅允许 ${domains.join('、')||'未登记域名'}）商品列表或详情页` : '请先在右侧打开大健云仓商品列表或详情页')
    }
    if (!this.builtInCollectorActive) this.builtInCollectorProducts.clear()
    this.builtInCollectorActive = true
    this.supplyCollectedUrls = this.collectedUrlProvider?.('supply') || []
    await Promise.all(this.getCollectorViews().map(item => this.injectBuiltInCollector(item).catch(error => console.info('[collector-inject] 注入失败：', error instanceof Error ? error.message : String(error)))))
    return this.getBuiltInCollectorState()
  }

  async getBuiltInCollectorState(): Promise<BuiltInCollectorState> {
    if (!this.builtInCollectorActive) return { active: false, platformCode: 'GIGACLOUD', recognizedCount: 0, products: [] }
    const views = this.getCollectorViews()
    let recognizedCount = 0
    for (const view of views) {
      const result = await this.readBuiltInCollectorSnapshot(view)
      if (view === this.attached) recognizedCount = new Set(result.visibleUrls).size
      result.changes?.forEach(change => {
        if (change.selected) this.builtInCollectorProducts.set(change.product.url, change.product)
        else this.builtInCollectorProducts.delete(change.product.url)
      })
    }
    const products = [...this.builtInCollectorProducts.values()]
    await Promise.all(views.map(view => this.syncBuiltInCollectorSelection(view, products)))
    const platformCode = this.detailTabs.get(this.activeTabId)?.group || 'GIGACLOUD'
    return { active: true, platformCode, recognizedCount, products }
  }

  async removeBuiltInCollectorProduct(url: string): Promise<BuiltInCollectorState> {
    this.builtInCollectorProducts.delete(url)
    if (this.builtInCollectorActive) {
      await Promise.all(this.getCollectorViews().map(async view => {
        try { await view.webContents.executeJavaScript(`window.__crossBorderCollector?.remove?.(${JSON.stringify(url)})`) } catch { /* 页面切换时由下一次同步更新 */ }
      }))
    }
    return this.getBuiltInCollectorState()
  }

  async stopBuiltInCollector() {
    this.builtInCollectorActive = false
    this.builtInCollectorProducts.clear()
    await Promise.all(this.getCollectorViews().map(async view => {
      try { await view.webContents.executeJavaScript(`window.__crossBorderCollector?.stop?.()`) } catch { /* 页面已经离开 */ }
    }))
  }

  // ==================== ERP 通用采集注入器（crawl_rules 驱动，规格 §4.4 规则存库不写死） ====================

  /** 匹配货盘域名的所有视图（主视图 + 详情标签页） */
  private getErpViews(): WebContentsView[] {
    const domains = this.erpCollectorSupplier?.domains ?? []
    if (!domains.length) return []
    return [...new Set([...this.views.values(), ...[...this.detailTabs.values()].map(tab => tab.view)])]
      .filter(view => {
        if (view.webContents.isDestroyed()) return false
        try {
          const host = new URL(view.webContents.getURL()).hostname
          return domains.some(domain => host === domain || host.endsWith(`.${domain}`))
        } catch { return false }
      })
  }

  /** 注入 crawl_rules 驱动的采集器：详情页浮动“采集此产品” + 列表页勾选框，只写 window.__erpCollector.outbox */
  async injectErpCollector(supplier: { id: string; code: string; name: string; domains: string[] }, crawlRules: Record<string, any>): Promise<{ active: boolean; injectedViews: number }> {
    this.erpCollectorSupplier = supplier
    this.erpCollectorRules = crawlRules ?? {}
    this.erpCollectorActive = true
    let injectedViews = 0
    for (const view of this.getErpViews()) {
      if (await this.injectErpCollectorInto(view)) injectedViews += 1
    }
    return { active: true, injectedViews }
  }

  private async injectErpCollectorInto(view: WebContentsView): Promise<boolean> {
    if (view.webContents.isDestroyed()) return false
    const rules = this.erpCollectorRules
    const supplier = this.erpCollectorSupplier
    const seeded = [...this.erpCollectedStates.entries()].map(([id, state]) => ({ id, state }))
    try {
      await view.webContents.executeJavaScript(String.raw`(() => {
        const RULES = ${JSON.stringify(rules)};
        const SUPPLIER = ${JSON.stringify(supplier)};
        const SEEDED = ${JSON.stringify(seeded)};
        window.__erpCollector?.stop?.();
        const outbox = [];
        const states = new Map(SEEDED.map(item => [item.id, item.state]));
        const q = (sel, root) => { try { return (root||document).querySelector(sel) } catch { return null } };
        const qa = (sel, root) => { try { return [...(root||document).querySelectorAll(sel)] } catch { return [] } };
        const text = (node) => (node?.innerText||node?.textContent||'').replace(/\s+/g,' ').trim();
        const pickText = (rule, root) => { if(!rule) return ''; const sel = typeof rule==='string'?rule:rule.selector; return sel?text(q(sel,root)):'' };
        const num = (value) => { const m = String(value||'').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : null };
        const imgSrcs = (rule, root) => { if(!rule) return []; const sel = typeof rule==='string'?rule:rule.selector; return qa(sel,root).map(n=>n.currentSrc||n.src||n.getAttribute('data-src')||n.getAttribute('data-original')||'').filter(u=>/^https?:\/\//i.test(u)) };
        const productIdFromUrl = (href) => { const rule = RULES.detail?.productId||RULES.list?.productId; const u=new URL(href,location.href); if(rule&&rule.pattern){ try{ const m=String(href).match(new RegExp(rule.pattern)); if(m) return m[1]||m[0] }catch{} } if(rule&&rule.param) return u.searchParams.get(rule.param)||''; return u.pathname };
        const extractDetail = () => {
          const d = RULES.detail||{}; const url = location.href;
          const images = imgSrcs(d.images, null).map((sourceUrl,i)=>({ imageType: i===0?'MAIN':'DETAIL', sourceUrl, sortOrder:i }));
          return { supplierId: SUPPLIER.id, sourceProductId: String(productIdFromUrl(url)||url), sourceUrl: url,
            sourceSku: pickText(d.sku,null), titleOriginal: pickText(d.title,null), descriptionOriginal: pickText(d.description,null),
            costPrice: num(pickText(d.price,null)), shippingCost: num(pickText(d.shipping,null)), stockQuantity: num(pickText(d.stock,null)),
            currency: d.currency||'CNY', category: pickText(d.category,null), brand: pickText(d.brand,null),
            images, crawlConfig: { capturedFrom:'DETAIL', supplierCode:SUPPLIER.code } };
        };
        const extractCard = (card) => {
          const l = RULES.list||{}; const linkSel=l.link||'a'; const anchor=card.querySelector(linkSel)||card.querySelector('a');
          const href = anchor?.href||location.href; const imageSel = typeof l.image==='string'?l.image:l.image?.selector;
          const img = imageSel?q(imageSel,card):card.querySelector('img');
          const src = img?(img.currentSrc||img.src||img.getAttribute('data-src')||''):'';
          return { supplierId: SUPPLIER.id, sourceProductId: String(productIdFromUrl(href)||href), sourceUrl: new URL(href,location.href).href,
            titleOriginal: pickText(l.title,card), costPrice: num(pickText(l.price,card)), currency: l.currency||'CNY',
            images: /^https?:\/\//i.test(src)?[{ imageType:'MAIN', sourceUrl:src, sortOrder:0 }]:[],
            crawlConfig: { capturedFrom:'LIST', supplierCode:SUPPLIER.code } };
        };
        const overlay=document.createElement('div');overlay.id='erp-collector-overlay';document.documentElement.appendChild(overlay);
        const style=document.createElement('style');style.id='erp-collector-style';style.textContent='#erp-collector-overlay{position:fixed!important;z-index:2147483646!important;inset:0!important;width:0!important;height:0!important;overflow:visible!important;pointer-events:none!important}.erp-collect-btn{position:fixed!important;z-index:2147483647!important;right:24px!important;padding:14px 18px!important;border:2px solid #fff!important;border-radius:10px!important;color:#fff!important;background:#16b7ae!important;box-shadow:0 4px 14px rgba(9,120,113,.35)!important;font:700 14px/1 sans-serif!important;pointer-events:auto!important;cursor:pointer!important}.erp-collect-btn.is-done{background:#e79500!important}.erp-card-check{position:absolute!important;z-index:2147483647!important;width:22px!important;height:22px!important;pointer-events:auto!important;cursor:pointer!important}.erp-card-active{outline:3px solid #16b7ae!important;outline-offset:-3px!important;border-radius:10px!important}';document.documentElement.appendChild(style);
        const mkBtn=(label,bottom)=>{const b=document.createElement('button');b.type='button';b.className='erp-collect-btn';b.style.bottom=bottom;b.textContent=label;overlay.appendChild(b);return b};
        const entries=[];
        const renderListMode=()=>{ const l=RULES.list||{}; if(!l.card) return; qa(l.card).forEach(card=>{ if(card.__erpBound) return; card.__erpBound=true; const check=document.createElement('input');check.type='checkbox';check.className='erp-card-check';const rect=card.getBoundingClientRect();check.style.top=(rect.top+scrollY+6)+'px';check.style.left=(rect.left+scrollX+6)+'px';check.addEventListener('change',()=>{card.classList.toggle('erp-card-active',check.checked);updateBatchCount()});document.body.appendChild(check);entries.push({card,check}); }); };
        const detailBtn = RULES.detail?mkBtn('\ud83e\udd16 \u91c7\u96c6\u6b64\u4ea7\u54c1','24px'):null;
        const batchBtn = (RULES.list&&RULES.list.card)?mkBtn('\u91c7\u96c6\u9009\u4e2d(0)','76px'):null;
        if(batchBtn) batchBtn.hidden=true;
        if(detailBtn) detailBtn.addEventListener('click',(e)=>{e.preventDefault();e.stopPropagation();outbox.push(extractDetail());detailBtn.textContent='\u2713 \u5df2\u52a0\u5165\u91c7\u96c6';detailBtn.classList.add('is-done');setTimeout(()=>{detailBtn.textContent='\ud83e\udd16 \u91c7\u96c6\u6b64\u4ea7\u54c1';detailBtn.classList.remove('is-done')},1600)});
        const updateBatchCount=()=>{ if(batchBtn) batchBtn.textContent='\u91c7\u96c6\u9009\u4e2d('+entries.filter(en=>en.check.checked).length+')' };
        if(batchBtn) batchBtn.addEventListener('click',(e)=>{e.preventDefault();e.stopPropagation();const chosen=entries.filter(en=>en.check.checked);chosen.forEach(en=>outbox.push(extractCard(en.card)));batchBtn.textContent='\u2713 \u5df2\u52a0\u5165 '+chosen.length+' \u4ef6';setTimeout(updateBatchCount,1600)});
        const scan=()=>{ const hasCards=(RULES.list&&RULES.list.card)?qa(RULES.list.card).length>0:false; if(hasCards){renderListMode();if(batchBtn)batchBtn.hidden=false;updateBatchCount()} const p=RULES.detail?.productId?.pattern; let urlIsDetail=false; if(p){try{urlIsDetail=new RegExp(p).test(location.href)}catch{}} const showDetail=Boolean(RULES.detail)&&(urlIsDetail||!hasCards); if(detailBtn)detailBtn.hidden=!showDetail; };
        let scanTimer=0;const observer=new MutationObserver(()=>{clearTimeout(scanTimer);scanTimer=setTimeout(scan,250)});observer.observe(document.body||document.documentElement,{childList:true,subtree:true});const interval=setInterval(scan,1200);scan();
        window.__erpCollector={ outbox, push:item=>outbox.push(item), snapshot:()=>({ supplierId:SUPPLIER.id, pending:outbox.length }), drain:()=>outbox.splice(0), syncStates:pairs=>{(pairs||[]).forEach(p=>states.set(p.id,p.state))}, stop:()=>{observer.disconnect();clearInterval(interval);clearTimeout(scanTimer);entries.forEach(en=>en.check.remove());detailBtn?.remove();batchBtn?.remove();overlay.remove();style.remove();delete window.__erpCollector} };
        return true;
      })()`)
      return true
    } catch { return false }
  }

  /** 主进程轮询：读取并清空所有 ERP 视图 outbox（渲染层据此调 POST /api/erp/collect）；同时对新页面补注入 */
  async drainErpOutbox(): Promise<{ active: boolean; supplierId: string; items: any[] }> {
    if (!this.erpCollectorActive || !this.erpCollectorSupplier) return { active: false, supplierId: '', items: [] }
    const items: any[] = []
    const views = this.getErpViews()
    for (const view of views) {
      if (view.webContents.isDestroyed()) continue
      try {
        const drained = await view.webContents.executeJavaScript(`window.__erpCollector?.drain?.() || []`)
        if (Array.isArray(drained)) items.push(...drained)
      } catch { /* 页面切换时等待下一次轮询 */ }
    }
    for (const view of views) {
      if (view.webContents.isDestroyed()) continue
      try {
        const present = await view.webContents.executeJavaScript(`Boolean(window.__erpCollector)`)
        if (!present) await this.injectErpCollectorInto(view)
      } catch { /* 忽略不可注入页面 */ }
    }
    return { active: true, supplierId: this.erpCollectorSupplier.id, items }
  }

  /** 组织级已采集标记（服务端 /api/erp/products 记录）推送：缓存＋增量下发所有 GIGA 视图，全员同页同标记 */
  syncServerSupplyCollectedUrls(urls: string[]) {
    this.serverSupplyCollectedUrls = [...new Set(urls.filter(Boolean))]
    for (const view of this.getGigaCloudViews()) {
      if (view.webContents.isDestroyed()) continue
      void view.webContents.executeJavaScript(`window.__crossBorderCollector?.syncCollected?.(${JSON.stringify(this.serverSupplyCollectedUrls)})`).catch(() => undefined)
    }
  }

  /** 采集结果回写注入 UI（已采集/已更新/失败），按 sourceProductId 标记状态 */
  async syncErpCollectorStates(states: Array<{ id: string; state: string }>): Promise<void> {
    for (const entry of states) this.erpCollectedStates.set(entry.id, entry.state)
    await Promise.all(this.getErpViews().map(async view => {
      if (view.webContents.isDestroyed()) return
      try { await view.webContents.executeJavaScript(`window.__erpCollector?.syncStates?.(${JSON.stringify(states)})`) } catch { /* 页面已切换 */ }
    }))
  }

  getErpCollectorState(): { active: boolean; supplier: { id: string; code: string; name: string; domains: string[] } | null } {
    return { active: this.erpCollectorActive, supplier: this.erpCollectorSupplier }
  }

  async stopErpCollector(): Promise<void> {
    this.erpCollectorActive = false
    await Promise.all(this.getErpViews().map(async view => {
      if (view.webContents.isDestroyed()) return
      try { await view.webContents.executeJavaScript(`window.__erpCollector?.stop?.()`) } catch { /* 页面已关闭 */ }
    }))
    this.erpCollectorSupplier = null
    this.erpCollectorRules = {}
    this.erpCollectedStates.clear()
  }

  private isEbayView(view: WebContentsView) {
    if (view.webContents.isDestroyed()) return false
    try {
      const current = new URL(view.webContents.getURL())
      return current.hostname === 'ebay.com' || current.hostname.endsWith('.ebay.com')
    } catch { return false }
  }

  private getEbayViews() {
    return [...new Set([...this.detailTabs.values()].map(tab => tab.view))].filter(view => this.isEbayView(view))
  }

  private async injectEbayPlugin(view: WebContentsView) {
    if (!this.isEbayView(view) || view.webContents.isDestroyed()) return
    const seeded = [...this.ebayPluginProducts.values()]
    const ebayBadgeCss = collectorBadgeCss({
      overlayId: 'cross-border-ebay-plugin-overlay',
      selectClass: 'cross-border-ebay-select',
      cardActiveClass: 'cross-border-ebay-card-active',
      cardCollectedClass: 'cross-border-ebay-card-collected',
      currentClass: 'cross-border-ebay-current'
    })
    await view.webContents.executeJavaScript(String.raw`(() => {
      const previous=window.__crossBorderEbayPlugin?.snapshot?.() || {products:[],changes:[]};
      window.__crossBorderEbayPlugin?.stop?.();
      const changes=previous.changes||[];
      const selected=new Map([...${JSON.stringify(seeded)},...(previous.products||[])].map(item=>[item.url,item]));
      const collected=new Set(${JSON.stringify(this.ebayCollectedUrls)});
      const overlay=document.createElement('div');overlay.id='cross-border-ebay-plugin-overlay';document.documentElement.appendChild(overlay);
      const entries=new Map();
      const dismissed=new Set();
      let resizeObserver=null;
      const collectorBadgeState=${collectorBadgeState.toString()};
      const collectorBadgeView=${collectorBadgeView.toString()};
      const collectorBadgeAnchor=${collectorBadgeAnchor.toString()};
      const collectorEffectiveCollected=${collectorEffectiveCollected.toString()};
      const normalize=raw=>{try{const url=new URL(raw,location.href);const match=url.pathname.match(/\/itm\/(?:[^/]+\/)?(\d+)/);return match?url.origin+'/itm/'+match[1]:url.origin+url.pathname}catch{return raw||''}};
      const textOf=node=>(node?.innerText||node?.textContent||'').replace(/\s+/g,' ').trim();
      const clean=value=>(value??'').replace(/\s+/g,' ').trim();
      const a11yFreeText=node=>{if(!node)return '';const clone=node.cloneNode(true);clone.querySelectorAll('.clipped,[class*="clipped"],[class*="a11y"],[class*="visually-hidden"],[class*="sr-only"]').forEach(element=>element.remove());return clean(clone.textContent)};
      const originalTextOf=node=>{if(!node)return'';const clone=node.cloneNode(true);if(clone instanceof Element&&clone.matches('[data-codex-translated]'))return(clone.getAttribute('data-codex-original')||clone.textContent||'').replace(/\s+/g,' ').trim();clone.querySelectorAll?.('[data-codex-translated]').forEach(item=>item.replaceWith(document.createTextNode(item.getAttribute('data-codex-original')||item.textContent||'')));return(clone.textContent||'').replace(/\s+/g,' ').trim()};
      const translatedTextOf=node=>{if(!node)return'';const wrappers=[...(node instanceof Element&&node.matches('[data-codex-translated]')?[node]:[]),...(node.querySelectorAll?.('[data-codex-translated]')||[])];return wrappers.map(item=>item.getAttribute('data-codex-translation')||'').filter(Boolean).join(' ').replace(/\s+/g,' ').trim()};
      const structuredTitleOf=()=>{for(const script of document.querySelectorAll('script[type="application/ld+json"]')){try{const queue=[JSON.parse(script.textContent||'null')];while(queue.length){const value=queue.shift();if(Array.isArray(value)){queue.push(...value);continue}if(!value||typeof value!=='object')continue;const type=value['@type'];if((type==='Product'||Array.isArray(type)&&type.includes('Product'))&&typeof value.name==='string'&&value.name.trim())return value.name.replace(/\s+/g,' ').trim();queue.push(...Object.values(value))}}catch{}}return ''};
      const imageOf=(image,card)=>{const candidates=[image?.currentSrc,image?.src,image?.getAttribute?.('data-src'),image?.getAttribute?.('data-original'),...(image?.getAttribute?.('srcset')||'').split(',').map(value=>value.trim().split(/\s+/)[0])];return candidates.find(value=>/^https?:\/\//i.test(value||'')&&!/(placeholder|loading|blank|transparent)/i.test(value))||[...card.querySelectorAll('img')].map(item=>item.currentSrc||item.src).find(value=>/^https?:\/\//i.test(value||''))||''};
      const categoryOf=()=>{const page=new URL(location.href);const selectors=['[aria-current="page"]','.str-categories__category-name','.breadcrumbs [aria-current="page"]','nav [class*="selected"]'];const selected=[...document.querySelectorAll('a[aria-current="page"],a[class*="selected"],.str-categories a')];const candidates=[page.searchParams.get('store_cat'),page.searchParams.get('_sacat'),page.searchParams.get('categoryId'),...selected.flatMap(anchor=>{try{const url=new URL(anchor.href,location.href);return [url.searchParams.get('store_cat'),url.searchParams.get('_sacat'),url.searchParams.get('categoryId')]}catch{return []}})].filter(Boolean);const categoryId=candidates.find(value=>/^\d{5,}$/.test(value||''))||'';const categoryName=selectors.map(selector=>textOf(document.querySelector(selector))).find(value=>value&&value.length<100&&!/^\d+$/.test(value)&&!/seller hub|ebay|\u5356\u5bb6\u4e13\u533a|\u5168\u90e8\u7269\u54c1|all items/i.test(value))||'';return {categoryId,categoryName}};
      const researchNums=card=>{const tds=card.querySelectorAll('td');const num=s=>parseFloat(String(s||'').replace(/[^0-9.]/g,''))||0;return{itemSoldCount:num(tds[4]&&tds[4].textContent),totalSales:num(tds[5]&&tds[5].textContent),avgSoldPrice:num(tds[2]&&tds[2].textContent)}};
      const extract=(anchor,card)=>{const url=normalize(anchor?.href||location.href);const listingId=url.match(/\/itm\/(\d+)/)?.[1]||'';const image=anchor?.querySelector('img')||card.querySelector('img');const text=textOf(card);const titleNode=card.querySelector('h1,h2,h3,[class*="title"]');const linkOriginalTitle=originalTextOf(anchor);const isItemPage=!anchor&&/\/itm\//.test(location.pathname);const gridCandidates=anchor?{cardTitleText:a11yFreeText(titleNode),imageAlt:clean(image?.getAttribute('alt')),anchorText:a11yFreeText(anchor),anchorTitleAttribute:clean(anchor?.getAttribute('title'))}:null;const machineTranslated=isItemPage&&(Boolean(document.querySelector('[data-codex-translated]'))||/^zh/i.test(document.documentElement.lang||''));const titleCandidates=isItemPage?{titleNodePresent:Boolean(document.querySelector('[data-testid="x-item-title"],.x-item-title__mainTitle')),documentTitle:clean(document.title),originalOverlayText:clean(document.querySelector('.x-item-title__infoOverlay_content')?.textContent),structuredName:structuredTitleOf(),domText:clean((document.querySelector('.x-item-title__mainTitle')||document.querySelector('h1')||document.querySelector('[data-testid="x-item-title"]'))?.textContent)}:null;const fallbackTitle=originalTextOf(titleNode)||anchor?.getAttribute('title')||image?.alt||originalTextOf(card).slice(0,180)||text.slice(0,180);const originalTitle=isItemPage?'':(linkOriginalTitle||fallbackTitle);const originalTitleVerified=isItemPage?false:Boolean(linkOriginalTitle);const titleSource=isItemPage?'UNVERIFIED_PAGE_TEXT':(linkOriginalTitle?'EBAY_STORE_LINK':'UNVERIFIED_PAGE_TEXT');const translatedTitle=translatedTextOf(anchor)||translatedTextOf(titleNode);const title=originalTitle;const priceText=text.match(/(?:US\s*)?\$\s*[\d,.]+|(?:RMB|USD|CNY|GBP|EUR)\s*[\d,.]+|[\d,.]+\s*(?:RMB|USD|CNY|GBP|EUR)/i)?.[0]||'';const currency=/GBP|\u00a3/i.test(priceText)?'GBP':/EUR|\u20ac/i.test(priceText)?'EUR':/RMB/i.test(priceText)?'RMB':/CNY|\u00a5|\uffe5/i.test(priceText)?'CNY':'USD';const price=priceText.replace(/[^0-9.,-]/g,'').replace(/,/g,'');return {url,listingId,title,originalTitle,translatedTitle:translatedTitle!==originalTitle?translatedTitle:'',originalTitleVerified,titleSource,...(titleCandidates?{titleCandidates,machineTranslated}:{}),...(gridCandidates?{gridCandidates}:{}),imageUrl:imageOf(image,card),price,currency,...categoryOf(),...(card&&card.tagName==='TR'?researchNums(card):{})}};
      const isResearchPage=/\/sh\/research/.test(location.pathname);
      const update=entry=>{const state=collectorBadgeState(entry.product.url,selected,collectorEffectiveCollected(collected,dismissed));const view=collectorBadgeView(state);entry.button.textContent=isResearchPage?view.icon:view.icon+' '+view.label;entry.button.title=view.title;entry.button.classList.remove('is-uncollected','is-selected','is-collected');entry.button.classList.add(view.className);if(!entry.detail){entry.card?.classList.toggle('cross-border-ebay-card-active',state==='selected');entry.card?.classList.toggle('cross-border-ebay-card-collected',state==='collected')}};
      const remove=entry=>{if(!entry.detail)entry.card?.classList.remove('cross-border-ebay-card-active','cross-border-ebay-card-collected');resizeObserver?.unobserve(entry.target);entry.button.remove();entries.delete(entry.url)};
      const toggle=entry=>{if(collected.has(entry.product.url)){if(dismissed.has(entry.product.url))dismissed.delete(entry.product.url);else dismissed.add(entry.product.url);update(entry);return}const chosen=!selected.has(entry.product.url);if(chosen){entry.product=extract(entry.anchor,entry.card||document.body);selected.set(entry.product.url,entry.product)}else selected.delete(entry.product.url);changes.push({selected:chosen,product:entry.product});update(entry)};
      const widthOf=entry=>{const width=entry.button.offsetWidth;if(width)entry.badgeWidth=width;return entry.badgeWidth||0};
      const position=()=>entries.forEach(entry=>{if(!entry.target?.isConnected){remove(entry);return}if(entry.detail){update(entry);return}const rect=entry.target.getBoundingClientRect();const anchor=collectorBadgeAnchor(rect,{width:innerWidth,height:innerHeight},{minSize:isResearchPage?20:60,place:isResearchPage?'after':'inside',gapAfter:44,badgeWidth:widthOf(entry)});entry.button.hidden=!anchor;if(!anchor)return;entry.button.style.top=anchor.top+'px';entry.button.style.left=anchor.left+'px';update(entry)});
      let frame=0;const schedulePosition=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;position()})};
      const scan=()=>{try{
        const anchors=[...document.querySelectorAll('a[href*="/itm/"]')];const seen=new Set();
        anchors.forEach(anchor=>{const url=normalize(anchor.href);if(!url||seen.has(url))return;seen.add(url);if(entries.has(url))return;const isResearch=/\/sh\/research/.test(location.pathname);const card=anchor.closest('li.s-item,[data-testid*="item"],[class*="item-card"],[class*="listing"],article,li,tr.research-table-row')||anchor.parentElement;const image=anchor.querySelector('img')||card?.querySelector('img');if(!card||!image||image.getBoundingClientRect().width<(isResearch?20:60))return;const button=document.createElement('button');button.type='button';button.className='cross-border-ebay-select';const entry={url,anchor,card,target:image.parentElement||image,button,product:extract(anchor,card)};if(isResearch&&card.tagName==='TR'){const tds=card.querySelectorAll('td');const num=s=>parseFloat(String(s||'').replace(/[^0-9.]/g,''))||0;entry.product.itemSoldCount=num(tds[4]&&tds[4].textContent);entry.product.totalSales=num(tds[5]&&tds[5].textContent);entry.product.avgSoldPrice=num(tds[2]&&tds[2].textContent)}if(selected.has(url))selected.set(url,entry.product);button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();toggle(entry)});entries.set(url,entry);overlay.appendChild(button);resizeObserver?.observe(entry.target);update(entry)});
        entries.forEach(entry=>{if(!seen.has(entry.url)&&!entry.detail)remove(entry)});
        if(/\/itm\//.test(location.pathname)&&!entries.has(normalize(location.href))){const url=normalize(location.href);const button=document.createElement('button');button.type='button';button.className='cross-border-ebay-select cross-border-ebay-current';const entry={url,anchor:null,card:document.body,target:document.documentElement,button,detail:true,product:extract(null,document.body)};if(selected.has(url))selected.set(url,entry.product);button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();toggle(entry)});entries.set(url,entry);overlay.appendChild(button);update(entry)}
      }finally{schedulePosition()}};
      const style=document.createElement('style');style.id='cross-border-ebay-plugin-style';style.textContent=${JSON.stringify(ebayBadgeCss)};document.documentElement.appendChild(style);
      let queued=false;const queue=()=>{if(queued)return;queued=true;setTimeout(()=>{queued=false;scan()},180)};const observer=new MutationObserver(queue);observer.observe(document.body||document.documentElement,{childList:true,subtree:true});const timer=setInterval(scan,1000);document.addEventListener('scroll',schedulePosition,true);addEventListener('resize',schedulePosition);if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>schedulePosition())}scan();
      window.__crossBorderEbayPlugin={snapshot:()=>({recognizedCount:entries.size,products:[...selected.values()],changes:changes.splice(0)}),sync:products=>{selected.clear();products.forEach(product=>selected.set(product.url,product));entries.forEach(update)},remove:url=>{selected.delete(url);const entry=entries.get(url);if(entry)update(entry)},stop:()=>{observer.disconnect();clearInterval(timer);cancelAnimationFrame(frame);resizeObserver?.disconnect();resizeObserver=null;document.removeEventListener('scroll',schedulePosition,true);removeEventListener('resize',schedulePosition);[...entries.values()].forEach(remove);overlay.remove();style.remove();delete window.__crossBorderEbayPlugin}};
      return true;
    })()`)
  }

  private normalizeEbayPluginTitle(product: EbayCollectedProduct): EbayCollectedProduct {
    if (product.gridCandidates) {
      const gridTitle = pickEbayGridOriginalTitle(product.gridCandidates)
      const rest = { ...product }
      delete rest.gridCandidates
      if (isPlausibleEbayTitle(gridTitle)) {
        const translated = rest.translatedTitle && rest.translatedTitle !== gridTitle ? rest.translatedTitle : ''
        return { ...rest, title: gridTitle, originalTitle: gridTitle, translatedTitle: translated, originalTitleVerified: true, titleSource: 'EBAY_STORE_LINK' }
      }
      return rest
    }
    if (!product.titleCandidates) return product
    const resolved = resolveEbayPluginItemTitle(product.titleCandidates, { machineTranslated: product.machineTranslated, translatedTitle: product.translatedTitle })
    const rest = { ...product }
    delete rest.titleCandidates
    delete rest.machineTranslated
    return { ...rest, ...resolved }
  }

  async startEbayPlugin(): Promise<EbayBrowserPluginState> {
    const views = this.getEbayViews()
    if (!views.length) throw new Error('请先在右侧打开 eBay 页面')
    this.ebayPluginActive = true
    this.ebayCollectedUrls = this.collectedUrlProvider?.('ebay') || []
    // 注入全部 eBay 视图（含未激活的研究页标签），保证后台标签也能识别/勾选
    await Promise.all(views.map(view => this.injectEbayPlugin(view).catch(() => undefined)))
    return this.getEbayPluginState()
  }

  async getEbayPluginState(): Promise<EbayBrowserPluginState> {
    if (!this.ebayPluginActive) return { active:false, recognizedCount:0, selectedCount:0, products:[] }
    let recognizedCount = 0
    const views=this.getEbayViews()
    for (const view of views) {
      try {
        const snapshot = await view.webContents.executeJavaScript(`window.__crossBorderEbayPlugin?.snapshot?.() || {recognizedCount:0,products:[],changes:[]}`) as { recognizedCount:number; products:EbayCollectedProduct[]; changes:Array<{selected:boolean;product:EbayCollectedProduct}> }
        snapshot.changes.forEach(change=>change.selected?this.ebayPluginProducts.set(change.product.url,this.normalizeEbayPluginTitle(change.product)):this.ebayPluginProducts.delete(change.product.url))
        if (view === this.attached) recognizedCount = snapshot.recognizedCount
      } catch { /* 页面切换时等待下一次轮询 */ }
    }
    const products=[...this.ebayPluginProducts.values()].map(product=>this.normalizeEbayPluginTitle(product))
    await Promise.all(views.map(async view=>{try{await view.webContents.executeJavaScript(`window.__crossBorderEbayPlugin?.sync?.(${JSON.stringify(products)})`)}catch{/* 页面切换时等待下一次轮询 */}}))
    return { active:true, recognizedCount, selectedCount:products.length, products }
  }

  async removeEbayPluginProduct(url:string) {
    this.ebayPluginProducts.delete(url)
    await Promise.all(this.getEbayViews().map(async view=>{try{await view.webContents.executeJavaScript(`window.__crossBorderEbayPlugin?.remove?.(${JSON.stringify(url)})`)}catch{/* 页面已切换 */}}))
    return this.getEbayPluginState()
  }

  async clearEbayPluginProducts() {
    this.ebayPluginProducts.clear()
    await Promise.all(this.getEbayViews().map(async view=>{try{await view.webContents.executeJavaScript(`window.__crossBorderEbayPlugin?.sync?.([])`)}catch{/* 页面已切换 */}}))
    return this.getEbayPluginState()
  }

  async stopEbayPlugin() {
    this.ebayPluginActive = false
    this.ebayPluginProducts.clear()
    await Promise.all(this.getEbayViews().map(async view=>{try{await view.webContents.executeJavaScript(`window.__crossBorderEbayPlugin?.stop?.()`)}catch{/* 页面已关闭 */}}))
  }

  private isGigaCloudView(view: WebContentsView) {
    if (view.webContents.isDestroyed()) return false
    try {
      const current = new URL(view.webContents.getURL())
      return current.hostname === 'gigab2b.com' || current.hostname.endsWith('.gigab2b.com')
    } catch { return false }
  }

  /** 采集/凭据域名闸口径：大健云仓沿用既有域，其余 web 页签按货盘组取自身登记域 */
  private viewPlatformDomains(view: WebContentsView): string[] {
    if (this.isGigaCloudView(view)) return ['gigab2b.com']
    const tab = [...this.detailTabs.values()].find(entry => entry.view === view)
    return tab?.group ? platformDomainsForCode(tab.group) : []
  }

  private isCollectorAllowedView(view: WebContentsView): boolean {
    const domains = this.viewPlatformDomains(view)
    if (!domains.length) return false
    try { return hostAllowedForDomains(new URL(view.webContents.getURL()).hostname, domains) } catch { return false }
  }

  private getGigaCloudViews() {
    return [...new Set([...this.views.values(), ...[...this.detailTabs.values()].map(tab => tab.view)])]
      .filter(view => this.isGigaCloudView(view))
  }

  /** 采集器视图集：大健云仓＋已接入适配器的名录货盘页（按域名闸判定） */
  private getCollectorViews() {
    return [...new Set([...this.views.values(), ...[...this.detailTabs.values()].map(tab => tab.view)])]
      .filter(view => this.isCollectorAllowedView(view))
  }

  private async readBuiltInCollectorSnapshot(view: WebContentsView): Promise<BuiltInCollectorSnapshot> {
    if (view.webContents.isDestroyed()) return { products: [], visibleUrls: [] }
    try {
      return await view.webContents.executeJavaScript(`(() => window.__crossBorderCollector?.snapshot?.() || { products: [], visibleUrls: [], changes: [] })()`)
    } catch { return { products: [], visibleUrls: [] } }
  }

  private async syncBuiltInCollectorSelection(view: WebContentsView, products: CollectorPluginProduct[]) {
    if (view.webContents.isDestroyed()) return
    try { await view.webContents.executeJavaScript(`window.__crossBorderCollector?.sync?.(${JSON.stringify(products)})`) } catch { /* 页面切换时等待下一次注入 */ }
  }

  private async injectBuiltInCollector(view: WebContentsView) {
    if (!this.isCollectorAllowedView(view)) return
    const seeded = [...this.builtInCollectorProducts.values()]
    let adapterHost = ''
    try { adapterHost = new URL(view.webContents.getURL()).hostname } catch { /* 保留空串走 gigab2b 分支 */ }
    const adapter = adapterForHost(adapterHost)
    if (adapter) {
      const group = [...this.detailTabs.values()].find(entry => entry.view === view)?.group || adapter.family
      await view.webContents.executeJavaScript(buildCollectorScript(adapter, group, seeded, [...this.supplyCollectedUrls, ...this.serverSupplyCollectedUrls]))
      return
    }
    await view.webContents.executeJavaScript(String.raw`(() => {
      const previousSnapshot = window.__crossBorderCollector?.snapshot?.() || {products:[],changes:[]};
      const previousSelected = previousSnapshot.products || [];
      const changes = previousSnapshot.changes || [];
      window.__crossBorderCollector?.stop?.();
      const selected = new Map([...${JSON.stringify(seeded)},...previousSelected].map(item => [item.url, item]));
      const collected = new Set([...${JSON.stringify(this.supplyCollectedUrls)}, ...${JSON.stringify(this.serverSupplyCollectedUrls)}]);
      const knownCategoryPaths=${JSON.stringify(GIGA_CATEGORY_PATHS)};
      const buttonClass = 'cross-border-collector-select';
      const textOf = node => (node?.innerText || node?.textContent || '').replace(/\s+/g,' ').trim();
      const isRealProductImage = url => /^https?:\/\//i.test(url || '') && !/(?:product_base|placeholder|default[-_]?image|loading|lazyload|blank|transparent|no[-_]?image)/i.test(url);
      const imageUrlOf = image => {
        if (!image) return '';
        const srcset = (image.getAttribute('srcset') || image.getAttribute('data-srcset') || '').split(',').map(value=>value.trim().split(/\s+/)[0]).filter(Boolean).pop() || '';
        return [image.currentSrc,image.src,image.getAttribute('data-src'),image.getAttribute('data-original'),image.getAttribute('data-lazy-src'),image.getAttribute('data-url'),srcset].find(isRealProductImage) || '';
      };
      const categoryIdsOf = rawUrl => {
        try {
          const parsed=new URL(rawUrl,location.href);
          const path=parsed.searchParams.get('path') || parsed.searchParams.get('category_path') || '';
          const direct=parsed.searchParams.get('product_category_id') || parsed.searchParams.get('category_id') || parsed.searchParams.get('categoryId') || '';
          return (path || direct).split(/[_>,\-]+/).map(value=>value.trim()).filter(value=>/^\d+$/.test(value));
        } catch { return []; }
      };
      const categoryContextOf = productUrl => {
        const categoryAnchors=[...document.querySelectorAll('a[href]')].map(node=>{
          const href=node.href || node.getAttribute('href') || '';
          const ids=categoryIdsOf(href);
          const isCategory=/route=product\/category|category_id=|[?&]path=/i.test(href) && !/route=product\/product/i.test(href);
          return {node,href,ids,isCategory};
        }).filter(item=>item.isCategory&&item.ids.length);
        const productIds=categoryIdsOf(productUrl);
        const pageIds=categoryIdsOf(location.href);
        const anchorIds=categoryAnchors.map(item=>item.ids).sort((left,right)=>right.length-left.length)[0] || [];
        const resolved=[{ids:productIds,from:'PRODUCT_URL'},{ids:pageIds,from:'PAGE_CONTEXT'},{ids:anchorIds,from:'BREADCRUMB'}].sort((left,right)=>right.ids.length-left.ids.length)[0];
        const rawIds=resolved.ids.slice(0,3);
        const knownPath=[...rawIds].reverse().map(id=>knownCategoryPaths[id]).find(Boolean);
        const ids=knownPath?knownPath.map(item=>item.id):rawIds;
        const namesById=new Map();
        categoryAnchors.forEach(item=>{const name=textOf(item.node);const id=item.ids[item.ids.length-1];if(id&&name&&name.length<100)namesById.set(id,name)});
        const names=ids.map((id,index)=>knownPath?.[index]?.name || namesById.get(id) || '');
        const level=(index)=>ids[index]?{id:ids[index],name:names[index]||''}:undefined;
        const capturedFrom=resolved.from==='PRODUCT_URL'?'PRODUCT_URL':resolved.from==='BREADCRUMB'?'BREADCRUMB':'PAGE_CONTEXT';
        return {platformCode:'GIGACLOUD',catalogVersion:${JSON.stringify(GIGA_CATALOG_VERSION)},level1:level(0),level2:level(1),level3:level(2),pathIds:ids,pathNames:names.filter(Boolean),capturedFrom,status:knownPath||ids.length>=2?'EXACT':ids.length?'PARTIAL':'NEEDS_REVIEW',capturedAt:new Date().toISOString()};
      };
      const extract = async (anchor, source) => {
        const url = new URL(anchor?.href || location.href, location.href);
        const productId = url.searchParams.get('product_id') || textOf(document.body).match(/Item\s*Code\s*:\s*([\w-]+)/i)?.[1] || '';
        let card = source === 'DETAIL' ? document.body : anchor.closest('[class*="product"],[class*="goods"],[class*="card"],li,article');
        if (!card || textOf(card).length < 15) card = anchor?.parentElement?.parentElement || document.body;
        const text = textOf(card);
        const heading = source === 'DETAIL' ? document.querySelector('h1,[class*="product-name"],[class*="product-title"]') : null;
        const imageNodes=[...new Set([...(anchor?.querySelectorAll?.('img') || []),...card.querySelectorAll('img')])];
        // 主图串图根因：画廊懒加载未就绪时，「b2bfiles 加分+已加载宽度」排序会选中跨变体页共享的
        // opacity-40 灰置变体缩略图（同卖家所有变体页同一张）。改为画廊容器优先+排除灰置+DETAIL 轮询等待懒加载。
        const GAL_SEL='[class*="el-image__preview"],[class*="gallery" i],[class*="zoom" i],[class*="swiper" i],[class*="preview" i]';
        const DIM_SEL='[class*="opacity-40"],[class*="opacity-0"],[hidden],[class*="invisible" i]';
        const pickMain=${pickGigaMainImage.toString()};
        const choicesOf=nodes=>nodes.map(im=>{const choiceUrl=imageUrlOf(im);if(!choiceUrl)return null;const opacity=Number(getComputedStyle(im).opacity);return {url:choiceUrl,inGallery:Boolean(im.closest(GAL_SEL)),dimmed:Boolean(im.closest(DIM_SEL))||opacity<0.5,naturalWidth:im.naturalWidth||0};}).filter(Boolean);
        let choices=choicesOf(imageNodes);
        if(source==='DETAIL'&&!choices.some(item=>item.inGallery)){
          for(let wait=0;wait<8;wait+=1){
            await new Promise(resolve=>setTimeout(resolve,300));
            choices=choicesOf(imageNodes);
            if(choices.some(item=>item.inGallery))break;
          }
        }
        const resolvedImageUrl=pickMain(choices);
        const image=imageNodes.find(item=>imageUrlOf(item)===resolvedImageUrl)||imageNodes[0]||null;
        const backgroundImageUrl=[...card.querySelectorAll('*')].map(node=>getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1] || '').find(isRealProductImage) || '';
        const finalImageUrl=resolvedImageUrl||backgroundImageUrl;
        const title = textOf(heading) || anchor?.getAttribute('title') || image?.alt || text.slice(0,180);
        const priceText = text.match(/(?:US)?\$\s*[\d,.]+(?:\s*-\s*(?:US)?\$?\s*[\d,.]+)?/i)?.[0] || '';
        const salesText = text.match(/(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*[\d,]+/i)?.[0] || '';
        const sellableInventory = Number(salesText.match(/[\d,]+/)?.[0]?.replace(/,/g,'') || 0) || null;
        const shippingFeeText = text.match(/(?:Shipping(?:\s*Fee)?|物流费)\s*[:：]?\s*((?:US)?\$\s*[\d,.]+(?:\s*-\s*(?:US)?\$?\s*[\d,.]+)?(?:\s*\/件)?)/i)?.[1] || '';
        const promotionText = text.match(/\d+(?:\.\d+)?%\s*OFF/i)?.[0] || '';
        const gigaRaw = (text.match(/(?:Seller\s*)?GIGA\s*Index\s*[:：]?\s*([<>≤≥]?\s*\d+(?:\.\d+)?)/i)?.[1] || '').replace(/\s+/g, '')
        const gigaBadge = (text.match(/(新Seller|New\s*Seller)/i)?.[1] || '').replace(/\s+/g, '').slice(0, 60)
        const gigaIndex = /^[<>≤≥]/.test(gigaRaw) ? null : (Number(gigaRaw || 0) || null)
        const gigaIndexText = gigaRaw || gigaBadge
        const storeReturnRate = text.match(/(?:店铺退货率|Shop\s*Return\s*Rate)\s*[:：]?\s*([^|,，;；]{1,20})/i)?.[1]?.trim() || '';
        const supplierName = text.match(/(?:Seller|Supplier|供应商)\s*[:：]\s*([^|,，;；]{2,80})/i)?.[1]?.trim() || '';
        return { platformCode:'GIGACLOUD', productId, url:url.href, title, imageUrl:finalImageUrl, priceText, salesText, shippingFeeText, sellableInventory, promotionText, supplierName, gigaIndex, gigaIndexText, storeReturnRate, capturedFrom:source, sourceCategory:categoryContextOf(url.href) };
      };
      const overlay=document.createElement('div');overlay.id='cross-border-collector-overlay';document.documentElement.appendChild(overlay);
      const entries=new Map();
      let resizeObserver=null;
      const collectorBadgeState=${collectorBadgeState.toString()};
      const collectorBadgeView=${collectorBadgeView.toString()};
      const collectorBadgeAnchor=${collectorBadgeAnchor.toString()};
      const update = entry => { const state=collectorBadgeState(entry.product.url,selected,collected); const view=collectorBadgeView(state); entry.button.textContent=view.icon+' '+view.label; entry.button.title=view.title; entry.button.classList.remove('is-uncollected','is-selected','is-collected'); entry.button.classList.add(view.className); entry.card?.classList.toggle('cross-border-collector-card-active',state==='selected'); entry.card?.classList.toggle('cross-border-collector-card-collected',state==='collected'); };
      const toggle = async entry => { if(collected.has(entry.product.url))return; const isSelected=!selected.has(entry.product.url);if(isSelected){entry.product={...entry.product,...await extract(entry.anchor,entry.product.capturedFrom||'LIST')};selected.set(entry.product.url,entry.product)}else selected.delete(entry.product.url);changes.push({selected:isSelected,product:entry.product});update(entry); };
      const removeEntry = entry => { entry.card?.classList.remove('cross-border-collector-card-active','cross-border-collector-card-collected');resizeObserver?.unobserve(entry.target);entry.button.remove();entries.delete(entry.product.url); };
      const position = () => {
        entries.forEach(entry=>{
          if(!entry.anchor?.isConnected||!entry.target?.isConnected){removeEntry(entry);return}
          if(entry.detail){update(entry);return}
          const rect=entry.target.getBoundingClientRect();
          const anchor=collectorBadgeAnchor(rect,{width:innerWidth,height:innerHeight});
          entry.button.hidden=!anchor;if(!anchor)return;
          entry.button.style.top=anchor.top+'px';entry.button.style.left=anchor.left+'px';
          update(entry);
        });
      };
      let frame=0;const schedulePosition=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;position()})};
      const scan = async () => {
        try {
          const anchors=[...document.querySelectorAll('a[href*="route=product/product"][href*="product_id="]')];
          const currentUrls=new Set();
          for (const anchor of anchors) {
            const url=new URL(anchor.href,location.href).href;currentUrls.add(url);
            if(entries.has(url)){const existing=entries.get(url);if(existing.anchor===anchor){const nextTarget=anchor.querySelector('img')?.parentElement||anchor;if(existing.target!==nextTarget){resizeObserver?.unobserve(existing.target);existing.target=nextTarget;resizeObserver?.observe(nextTarget)}continue}removeEntry(existing)}
            const card=anchor.closest('[class*="product"],[class*="goods"],[class*="card"],li,article') || anchor.parentElement;
            if(!card)continue;
            const product=await extract(anchor,'LIST');
            const button=document.createElement('button');button.type='button';button.className=buttonClass;
            const entry={anchor,card,target:anchor.querySelector('img')?.parentElement||anchor,product,button,detail:false};
            button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();void toggle(entry)});
            entries.set(url,entry);overlay.appendChild(button);resizeObserver?.observe(entry.target);update(entry);
          }
          entries.forEach(entry=>{if(!entry.detail&&!currentUrls.has(entry.product.url))removeEntry(entry)});
          if(location.href.includes('route=product/product')&&!document.querySelector('.cross-border-collector-current')){
            const product=await extract(null,'DETAIL');const button=document.createElement('button');button.type='button';button.className=buttonClass+' cross-border-collector-current';
            const entry={anchor:document.documentElement,card:null,target:document.documentElement,product,button,detail:true};button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();void toggle(entry)});entries.set(product.url,entry);overlay.appendChild(button);update(entry);
          }
        } finally {
          schedulePosition();
        }
      };
      const style=document.createElement('style');style.id='cross-border-collector-style';style.textContent=${JSON.stringify(COLLECTOR_BADGE_CSS)};document.documentElement.appendChild(style);
      let timer=0;let scanQueued=false;const queueScan=()=>{if(scanQueued)return;scanQueued=true;timer=setTimeout(()=>{scanQueued=false;void scan()},180)};const observer=new MutationObserver(queueScan);observer.observe(document.body||document.documentElement,{childList:true,subtree:true});const scanInterval=setInterval(()=>{void scan()},1000);if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>schedulePosition())}document.addEventListener('scroll',schedulePosition,true);addEventListener('resize',schedulePosition);void scan();
      window.__crossBorderCollector={
        snapshot:()=>({products:[...selected.values()],visibleUrls:[...entries.keys()],changes:changes.splice(0)}),
        sync:products=>{selected.clear();products.forEach(product=>selected.set(product.url,product));entries.forEach(update)},
        syncCollected: urls => { (urls||[]).forEach(u=>collected.add(u)); entries.forEach(update); },
        remove:url=>{selected.delete(url);const entry=entries.get(url);if(entry)update(entry)},
        stop:()=>{observer.disconnect();clearTimeout(timer);clearInterval(scanInterval);cancelAnimationFrame(frame);resizeObserver?.disconnect();resizeObserver=null;document.removeEventListener('scroll',schedulePosition,true);removeEventListener('resize',schedulePosition);[...entries.values()].forEach(removeEntry);overlay.remove();document.querySelector('#cross-border-collector-style')?.remove();delete window.__crossBorderCollector}
      };
      return true;
    })()`)
  }

  /**
   * eBay 会话在系统代理下遇连接类失败时，把该 partition 临时切直连重试一次，随后立即恢复系统代理。
   * 恢复是硬要求：店铺不能长期跑在真实出口 IP 上（eBay 靠 IP 关联店铺）。代理仍坏时，
   * 下一次加载会再触发一次回落，代理恢复后自动回到正常链路。
   */
  private async loadEbayWithDirectFallback(contents: WebContents, url: string, scene: string) {
    try {
      await contents.loadURL(url)
      return
    } catch (error) {
      if (contents.isDestroyed() || !shouldRetryWithoutProxy(error)) throw error
      console.warn(`[ebay-direct-fallback] ${scene}在系统代理下加载失败，回落直连重试一次：${(error as Error).message}`)
    }
    try {
      await contents.session.setProxy({ mode: 'direct' })
      await contents.session.closeAllConnections()
      if (contents.isDestroyed()) return
      await contents.loadURL(url)
      console.info(`[ebay-direct-fallback] ${scene}直连重试成功，已恢复系统代理`)
    } finally {
      if (!contents.isDestroyed()) {
        try {
          await contents.session.setProxy({ mode: 'system' })
          await contents.session.closeAllConnections()
        } catch (restoreError) {
          console.error(`[ebay-direct-fallback] ${scene}恢复系统代理失败，该店铺暂走直连：`, restoreError)
        }
      }
    }
  }

  async openCredentialLogin(accountId: string, title: string, url: string, domains: string[]) {
    const target = new URL(url)
    const ebayAccount = accountId.startsWith('ebay:')
    const allowed = (rawUrl:string)=>{try{const next=new URL(rawUrl);return next.protocol==='https:'&&domains.some(domain=>next.hostname===domain||next.hostname.endsWith(`.${domain}`))}catch{return false}}
    if (!allowed(target.toString())) throw new Error('登录地址不在平台HTTPS白名单中')
    const loadCredentialUrl=async(view:WebContentsView)=>{
      try {
        if (ebayAccount) await this.loadEbayWithDirectFallback(view.webContents, target.toString(), '店铺登录页')
        else await view.webContents.loadURL(target.toString())
        this.credentialLoadFailures.delete(view)
        if (ebayAccount) this.ebayFreshLoadUntil.set(view, Date.now()+20_000)
      } catch(error) {
        const loadError=error as Error & {code?:string;errno?:number}
        if(view.webContents.isDestroyed())throw error
        const currentUrl=view.webContents.getURL()
        const redirectedToPlatform=Boolean(currentUrl)&&allowed(currentUrl)
        if((loadError.code==='ERR_ABORTED'||loadError.errno===-3)&&redirectedToPlatform)return
        throw error
      }
    }
    const loadInBackground=(view:WebContentsView)=>{
      // 新视图初始没有可注入文档：executeJavaScript 会排队到远端首 commit 后才执行，占位将覆盖已加载页。
      // 先落 about:blank 本地文档、等占位注入完成，再发远端加载
      void view.webContents.loadURL('about:blank').then(()=>this.splashEbayLoading(view)).then(()=>loadCredentialUrl(view)).catch(error=>{
        this.credentialLoadFailures.set(view,error instanceof Error?error.message:String(error))
        this.emitState('web')
      })
    }
    // 登录页可能因网络或平台风控长时间处于加载中；先挂载视图，避免界面一直显示空白占位层。
    this.browserVisible = true
    if (accountId === 'supply:GIGACLOUD:default') {
      this.supplyPlatformCode='GIGACLOUD'
      const view=this.supplyViews.get('GIGACLOUD') || this.createView('1688',false)
      this.views.set('1688',view)
      this.active='1688';this.activeTabId='home-1688';this.supplyTitle=title;this.credentialDomains=domains
      this.attachView(view);this.emitTabs();await view.webContents.loadURL(url);return 'home-1688'
    }
    const id = `login-${accountId}`
    const previous = this.detailTabs.get(id)
    if (previous) {
      this.active='web';this.activeTabId=id;this.credentialDomains=domains;this.attachView(previous.view);this.emitTabs()
      if(!allowed(previous.view.webContents.getURL()))loadInBackground(previous.view)
      return id
    }
    const view = new WebContentsView({ webPreferences:{ partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true } })
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(view.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g,'').replace(/\scross-border-sourcing-desktop\/[^\s]+/g,''))
    view.webContents.setWindowOpenHandler(({url:next})=>{if(allowed(next))void view.webContents.loadURL(next);return{action:'deny'}})
    view.webContents.on('will-navigate',(event,next)=>{if(!allowed(next))event.preventDefault()})
    const tab: DetailTab = { id,platform:'web',title,view,generic:true,closable:false,scopeId:accountId,domains }
    this.detailTabs.set(id,tab)
    this.bindTabFavicon(tab)
    const emit=()=>{this.emitState('web');this.emitTabs()}
    view.webContents.on('did-navigate',emit)
    view.webContents.on('did-navigate-in-page',()=>{emit();if(this.builtInCollectorActive)void this.injectBuiltInCollector(view).catch(()=>undefined);if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    this.bindLoadingSignal(view,emit)
    if(ebayAccount)this.bindEbayBlockedNotice(view)
    view.webContents.on('dom-ready',()=>{if(ebayAccount)void this.injectEbayScrollbars(view).catch(()=>undefined);if(this.builtInCollectorActive)void this.injectBuiltInCollector(view).catch(()=>undefined);if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    view.webContents.on('did-stop-loading',()=>{if(ebayAccount)void this.injectEbayScrollbars(view).catch(()=>undefined);if(this.builtInCollectorActive)void this.injectBuiltInCollector(view).catch(()=>undefined);if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    this.active='web';this.activeTabId=id;this.credentialDomains=domains;this.attachView(view);this.emitTabs();loadInBackground(view);return id
  }

  async newEbayTab(accountId:string,title:string,targetUrl='https://www.ebay.com/') {
    this.assertTabCapacity('web',accountId)
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw ebayStoreViewError('请先打开当前eBay店铺浏览器')
    const domains = EBAY_SITE_ROOT_DOMAINS
    const target=new URL(targetUrl)
    if(target.protocol!=='https:'||!domains.some(domain=>target.hostname===domain||target.hostname.endsWith(`.${domain}`)))throw new Error('原商品链接不属于 eBay，已阻止打开')
    const id=`ebay-${accountId}-${crypto.randomUUID()}`
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(view.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g,'').replace(/\scross-border-sourcing-desktop\/[^\s]+/g,''))
    const allowed=(rawUrl:string)=>{try{const next=new URL(rawUrl);return next.protocol==='https:'&&domains.some(domain=>next.hostname===domain||next.hostname.endsWith(`.${domain}`))}catch{return false}}
    view.webContents.setWindowOpenHandler(({url})=>{if(allowed(url))void view.webContents.loadURL(url);return{action:'deny'}})
    view.webContents.on('will-navigate',(event,url)=>{if(!allowed(url))event.preventDefault()})
    const tab:DetailTab={id,platform:'web',title:title||'eBay 新标签页',view,generic:true,closable:true,scopeId:accountId,domains}
    this.detailTabs.set(id,tab)
    this.bindTabFavicon(tab)
    const emit=()=>{this.emitState('web');this.emitTabs()}
    view.webContents.on('did-navigate',()=>{emit();const url=view.webContents.getURL();if(url){try{tab.title=new URL(url).hostname.replace(/^www\./,'')||tab.title}catch{/* 保留标题 */}}this.emitTabs();if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    view.webContents.on('did-navigate-in-page',()=>{emit();if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    this.bindLoadingSignal(view,emit)
    this.bindEbayBlockedNotice(view)
    view.webContents.on('dom-ready',()=>{void this.injectEbayScrollbars(view).catch(()=>undefined);if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    view.webContents.on('did-stop-loading',()=>{void this.injectEbayScrollbars(view).catch(()=>undefined);if(this.ebayPluginActive)void this.injectEbayPlugin(view).catch(()=>undefined)})
    view.webContents.on('page-title-updated',(_event,pageTitle)=>{tab.title=pageTitle||title||tab.title;this.emitTabs()})
    this.browserVisible=true;this.active='web';this.activeTabId=id;this.credentialDomains=domains;this.attachView(view);this.emitTabs()
    await this.loadEbayWithDirectFallback(view.webContents, target.toString(), 'eBay 新标签页')
    return id
  }
  /** 原商品页落地判断：eBay 瞬时错误页自动有界刷新（3 次退避）直至商品页真特征就绪；验证页不刷新交人工 */
  async ensureEbayProductTabLanded(accountId:string, tabId:string):Promise<{retried:number;landed:boolean;verification?:boolean}> {
    const tab=this.detailTabs.get(tabId)
    if(!tab||tab.scopeId!==accountId||tab.view.webContents.isDestroyed())return {retried:0,landed:false}
    const view=tab.view
    const inspect=()=>view.webContents.executeJavaScript(`(()=>{const title=document.title||'';const text=(document.body?.innerText||'').replace(/\\s+/g,' ').slice(0,4000);const error=/Error Page/i.test(title)||/Something went wrong on our end/i.test(text);const verification=/captcha|splashui/i.test(location.href)||/verify it'?s you|security check|验证码|安全验证/i.test(text);const h1=(document.querySelector('h1')?.textContent||'').trim();return {error,verification,ready:!error&&!verification&&h1.length>10}})()`,true) as Promise<{error:boolean;verification:boolean;ready:boolean}>
    let retried=0
    for(let attempt=0;attempt<3;attempt+=1){
      let state:{error:boolean;verification:boolean;ready:boolean}
      try{state=await inspect()}catch{await this.sleep(1200);continue}
      if(state.verification)return {retried,landed:false,verification:true}
      if(state.ready)return {retried,landed:true}
      if(!state.error)return {retried,landed:true}
      retried+=1
      await this.sleep(1200*attempt+800)
      try{view.webContents.reload()}catch{return {retried,landed:false}}
      await this.sleep(2500)
    }
    let final:{error:boolean;verification:boolean;ready:boolean}
    try{final=await inspect()}catch{return {retried,landed:false}}
    if(final.verification)return {retried,landed:false,verification:true}
    return {retried,landed:final.ready||!final.error}
  }

  async readEbayProductDetails(accountId:string,title:string,targetUrl:string):Promise<EbayProductDetails> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw ebayStoreViewError('请先打开当前eBay店铺并完成登录')
    const target=new URL(targetUrl)
    if(target.protocol!=='https:'||!(target.hostname==='ebay.com'||target.hostname.endsWith('.ebay.com')))throw new Error('原商品链接不属于 eBay，已阻止读取')
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const script=`(async()=>{
      const clean=value=>(value||'').replace(/\\s+/g,' ').trim();
      const normalizeImage=value=>{try{value=String(value||'').replace(/&amp;/g,'&').trim();if(!value||value.startsWith('data:'))return '';if(value.startsWith('//'))value='https:'+value;const url=new URL(value,location.href);if(url.protocol!=='https:'||!(url.hostname==='ebayimg.com'||url.hostname.endsWith('.ebayimg.com')))return '';url.pathname=url.pathname.replace(/\\/s-l\\d+(?=\\.[a-z0-9]+$)/i,'/s-l1600');return url.toString()}catch{return ''}};
      const normalizeVideo=value=>{try{value=String(value||'').replace(/&amp;/g,'&').trim();if(!value||value.startsWith('data:'))return '';if(value.startsWith('//'))value='https:'+value;const url=new URL(value,location.href);if(url.protocol!=='https:')return '';if(!/\\.mp4(\\?|$)/i.test(url.pathname)&&!url.hostname.includes('video'))return '';return url.toString()}catch{return ''}};
      const images=[],imageKeys=new Set();
      let videoUrl='';
      const addImage=value=>{const url=normalizeImage(value);if(!url)return;const key=url.match(/\\/images\\/g\\/([^/]+)/i)?.[1]||url;if(!imageKeys.has(key)){imageKeys.add(key);images.push(url)}};
      const addNode=node=>{if(!node)return;['data-zoom-src','data-src','src'].forEach(name=>addImage(node.getAttribute?.(name)));addImage(node.currentSrc);const srcset=node.getAttribute?.('srcset')||node.getAttribute?.('data-srcset')||'';srcset.split(',').forEach(entry=>addImage(entry.trim().split(/\\s+/)[0]))};
      let structuredProduct=null;
      const addStructured=node=>{if(!node)return;if(Array.isArray(node)){node.forEach(addStructured);return}if(typeof node!=='object')return;const types=Array.isArray(node['@type'])?node['@type']:[node['@type']];if(types.some(type=>String(type).toLowerCase()==='product')){structuredProduct=structuredProduct||node;const values=Array.isArray(node.image)?node.image:[node.image];values.filter(Boolean).forEach(value=>typeof value==='string'?addImage(value):addImage(value?.url||value?.contentUrl));if(!videoUrl&&node.video){const videoValue=Array.isArray(node.video)?node.video[0]:node.video;if(typeof videoValue==='string')videoUrl=normalizeVideo(videoValue);else videoUrl=normalizeVideo(videoValue?.url||videoValue?.contentUrl)}}if(node['@graph'])addStructured(node['@graph'])};
      document.querySelectorAll('script[type="application/ld+json"]').forEach(node=>{try{addStructured(JSON.parse(node.textContent||''))}catch{}});
      if(!videoUrl){const videoElement=document.querySelector('video[src],video source[src]');if(videoElement)videoUrl=normalizeVideo(videoElement.getAttribute('src')||videoElement.querySelector('source')?.getAttribute('src'))}
      const gallerySelectors=['[data-testid*="image-carousel"] img','.ux-image-carousel img','[class*="image-carousel"] img','[class*="image-gallery"] img','[class*="ux-image"] img'];
      gallerySelectors.forEach(selector=>document.querySelectorAll(selector).forEach(addNode));
      document.querySelectorAll('a[href*="i.ebayimg.com"] , source[srcset*="i.ebayimg.com"]').forEach(node=>{addImage(node.getAttribute('href'));addNode(node)});
      const headings=[...document.querySelectorAll('h1,h2,h3,[role="heading"]')];
      const heading=headings.find(node=>/^(item specifics|物品详情|商品详情)$/i.test(clean(node.textContent)));
      const scope=heading?.closest('.ux-layout-section-evo,section,[data-testid*="section"]')||document;
      const pairs=[];
      const add=(name,value)=>{name=clean(name).replace(/:$/,'');value=clean(value);if(!name||!value||name.length>80||value.length>500)return;if(!pairs.some(item=>item.name.toLowerCase()===name.toLowerCase()))pairs.push({name,value});};
      scope.querySelectorAll('.ux-labels-values,[data-testid="ux-labels-values"]').forEach(row=>add(row.querySelector('.ux-labels-values__labels-content,[class*="labels-content"]')?.textContent,row.querySelector('.ux-labels-values__values-content,[class*="values-content"]')?.textContent));
      scope.querySelectorAll('dl').forEach(list=>{const terms=[...list.querySelectorAll(':scope>dt')];terms.forEach(term=>{let value=term.nextElementSibling;while(value&&value.tagName!=='DD')value=value.nextElementSibling;add(term.textContent,value?.textContent)})});
      const conditionNode=[...document.querySelectorAll('.ux-labels-values,[data-testid="ux-labels-values"]')].find(row=>/^condition$/i.test(clean(row.querySelector('.ux-labels-values__labels-content,[class*="labels-content"]')?.textContent).replace(/:$/,'')));
      const condition=clean(conditionNode?.querySelector('.ux-labels-values__values-content,[class*="values-content"]')?.textContent);
      const domTitle=clean((document.querySelector('.x-item-title__mainTitle')||document.querySelector('h1')||document.querySelector('[data-testid="x-item-title"]'))?.textContent||'');
      const structuredName=clean(structuredProduct?.name||'');
      const originalOverlayText=clean(document.querySelector('.x-item-title__infoOverlay_content')?.textContent||'');
      const titleNodePresent=Boolean(document.querySelector('[data-testid="x-item-title"],.x-item-title__mainTitle'));
      const subtitle=clean(document.querySelector('[data-testid*="subtitle"],.x-item-title__subTitle,[class*="subtitle"]')?.textContent);
      const offers=Array.isArray(structuredProduct?.offers)?structuredProduct.offers[0]:structuredProduct?.offers;
      const visiblePriceText=clean(document.querySelector('[data-testid*="price" i],.x-price-primary,.x-bin-price,[class*="price-primary" i]')?.textContent);
      const rawPrice=clean(offers?.price||document.querySelector('[itemprop="price"]')?.getAttribute('content')||visiblePriceText);
      const price=(rawPrice.match(/[\\d,.]+/)?.[0]||'').replace(/,/g,'');
      const currency=clean(offers?.priceCurrency||document.querySelector('[itemprop="priceCurrency"]')?.getAttribute('content')||(/RMB/i.test(visiblePriceText)?'RMB':/GBP|\u00a3/i.test(visiblePriceText)?'GBP':/EUR|\u20ac/i.test(visiblePriceText)?'EUR':/CNY|\u00a5|\uffe5/i.test(visiblePriceText)?'CNY':/\\$|USD/i.test(visiblePriceText)?'USD':''));
      let descriptionHtml='',descriptionText=clean(structuredProduct?.description);
      const descriptionRoot=document.querySelector('.x-item-description,.d-item-description,#viTabs_0_is');
      if(descriptionRoot){descriptionHtml=String(descriptionRoot.innerHTML||'').slice(0,100000);descriptionText=clean(descriptionRoot.textContent).slice(0,50000)}
      const descriptionFrame=document.querySelector('iframe#desc_ifr,iframe[src*="ebaydesc"],iframe[title*="description" i]');
      if(descriptionFrame?.src&&!descriptionText){try{const response=await fetch(descriptionFrame.src,{credentials:'include'});if(response.ok){const html=await response.text();const parsed=new DOMParser().parseFromString(html,'text/html');descriptionHtml=String(parsed.body?.innerHTML||'').slice(0,100000);descriptionText=clean(parsed.body?.textContent).slice(0,50000)}}catch{}}
      const sectionText=label=>{const head=headings.find(node=>clean(node.textContent).toLowerCase().includes(label));const section=head?.closest('section,.ux-layout-section-evo,[data-testid*="section"]');return clean(section?.textContent).slice(0,3000)};
      const shippingPolicy=sectionText('shipping');
      const returnPolicy=sectionText('return');
      const paymentPolicy=sectionText('payment');
      const sellerNotes=sectionText('seller');
      const text=clean(document.body?.innerText);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(text+' '+location.href);
      return {url:location.href,itemSpecifics:pairs.filter(item=>!/^condition$/i.test(item.name)),condition,imageUrls:images,videoUrl,structuredName,domTitle,originalOverlayText,titleNodePresent,subtitle,descriptionHtml,descriptionText,price,currency,shippingPolicy,returnPolicy,paymentPolicy,sellerNotes,login,verification,pageTitle:clean(document.title),pageHeadings:headings.map(node=>clean(node.textContent)).filter(Boolean).slice(0,12),pageText:text.slice(0,20000)};
    })()`
    let details:EbayProductDetails&{login?:boolean;verification?:boolean;pageTitle?:string;pageHeadings?:string[];pageText?:string;structuredName?:string;domTitle?:string;originalOverlayText?:string;titleNodePresent?:boolean}={url:targetUrl,itemSpecifics:[],condition:'',imageUrls:[]}
    // 加载事件只做软等待：eBay 商品页长连接常见，did-finish-load 慢不代表读不到内容，成败由下面的内容轮询决定
    let loadEventSettled=false
    try {
      await Promise.race([
        view.webContents.loadURL(target.toString()).then(()=>{loadEventSettled=true}),
        this.sleep(25_000)
      ])
      let previousImageCount=-1,stableImageReads=0
      for(let attempt=0;attempt<12;attempt+=1) {
        details=await view.webContents.executeJavaScript(script) as typeof details
        details.title=pickEbayOriginalTitle({titleNodePresent:details.titleNodePresent,documentTitle:details.pageTitle,originalOverlayText:details.originalOverlayText,structuredName:details.structuredName,domText:details.domTitle})
        const verdict=decideEbayReadOutcome(details,item=>Boolean(item.imageUrls.length||item.itemSpecifics.length||item.condition))
        if(verdict==='LOGIN')throw new Error('eBay登录会话已失效，请先返回店铺采集完成登录')
        if(verdict==='VERIFY')throw new Error('eBay要求安全验证，请先在店铺采集浏览器中完成人工验证')
        if(details.imageUrls.length===previousImageCount&&details.imageUrls.length)stableImageReads+=1
        else stableImageReads=0
        previousImageCount=details.imageUrls.length
        if(verdict==='READY'&&stableImageReads>=2&&(details.itemSpecifics.length||details.condition||attempt>=3))break
        await this.sleep(750)
      }
    } finally {
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
    if(!details.imageUrls.length&&!details.itemSpecifics.length&&!details.condition)throw new Error(ebayReadFailureMessage({pageLabel:'eBay 原商品页',loadEventSettled,sawContent:Boolean(details.title||details.descriptionText||details.price)}))
    // #6 语义兜底：只补结构化实测读空的字段（condition 不参与，它是上面 C4 成败判据之一），实测值一律不被覆盖，且逐字闸门在 shared
    const semanticMissing=(['title','price','descriptionText'] as SemanticField[]).filter(field=>!String(details[field]??'').trim())
    const semanticPage={url:details.url||targetUrl,documentTitle:details.pageTitle||'',headings:details.pageHeadings||[],bodyText:details.pageText||''}
    let semanticFallback:EbayProductDetails['semanticFallback']
    if(this.semanticFallbackRunner&&shouldAttemptSemanticFallback({page:semanticPage,missingFields:semanticMissing})) {
      try {
        const digest=buildSemanticDigest(semanticPage)
        const result=await this.semanticFallbackRunner(digest.markdown,semanticMissing)
        const merged=mergeSemanticFallback(details as unknown as Record<string,unknown>,result,new Date().toISOString())
        if(merged.mark) {
          details=merged.target as unknown as typeof details
          semanticFallback=merged.mark
          console.log(`[semantic-fallback] ${merged.mark.note}（摘要${digest.markdown.length}字${digest.truncated?'，已截断':''}，拒收${result.rejected.length}项）`)
        }
      } catch(error) {
        console.warn('[semantic-fallback] 语义兜底未启用：',String(error&&(error as Error).message))
      }
    }
    return {url:details.url,itemSpecifics:details.itemSpecifics,condition:details.condition,imageUrls:details.imageUrls,videoUrl:details.videoUrl,title:details.title,subtitle:details.subtitle,descriptionHtml:details.descriptionHtml,descriptionText:details.descriptionText,price:details.price,currency:details.currency,shippingPolicy:details.shippingPolicy,returnPolicy:details.returnPolicy,paymentPolicy:details.paymentPolicy,sellerNotes:details.sellerNotes,semanticFallback}
  }

  async readEbayRevisionCore(accountId:string,listingId:string,currency:string):Promise<{price:string;currency:string;descriptionText:string;descriptionHtml:string}> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw new Error('请先打开当前 eBay 店铺并完成登录')
    const reviseUrl=`https://www.ebay.com/sl/list?mode=ReviseItem&itemId=${encodeURIComponent(listingId)}&ReturnURL=${encodeURIComponent('https://www.ebay.com/sh/lst/active')}`
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const script=String.raw`(() => {
      const clean=value=>(value||'').replace(/\s+/g,' ').trim();
      const preserveDescription=value=>String(value||'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ');
      const visible=node=>Boolean(node&&node.getClientRects().length&&!node.disabled);
      const bodyText=clean(document.body?.innerText).slice(0,40000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      const roots=[document];
      for(let index=0;index<roots.length;index+=1){roots[index].querySelectorAll('*').forEach(node=>{if(node.shadowRoot&&!roots.includes(node.shadowRoot))roots.push(node.shadowRoot)})}
      const queryAll=selector=>roots.flatMap(root=>[...root.querySelectorAll(selector)]);
      const fields=queryAll('input').filter(visible);
      const explicitLabel=field=>{if(!field.id)return null;for(const root of roots){const label=root.querySelector('label[for="'+CSS.escape(field.id)+'"]');if(label)return label}return null};
      const labelFor=field=>clean(explicitLabel(field)?.textContent||field.closest('label')?.textContent||field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||field.id);
      const priceField=fields.find(field=>{const label=labelFor(field)+' '+(field.name||'')+' '+(field.id||'');return /buy it now price|fixed price|item price|商品价格|一口价|立即购买价格/i.test(label)&&!/(shipping|运费|discount|优惠)/i.test(label)})||fields.find(field=>{const label=labelFor(field)+' '+(field.name||'')+' '+(field.id||'');return /price|价格/i.test(label)&&!/(shipping|运费|discount|优惠)/i.test(label)});
      const raw=clean(priceField?.value||'');
      const price=(raw.match(/[\d,.]+/)?.[0]||'').replace(/,/g,'');
      const badDescription=value=>/item specifics\s*condition|brand\s*unbranded[\s\S]*upc\s*does not apply|shipping, returns, and payments/i.test(clean(value));
      const candidates=[];
      const addCandidate=(node,context='',bonus=0)=>{
        if(!node)return;
        const rawText=node.tagName==='TEXTAREA'||node.tagName==='INPUT'?node.value:node.innerText||node.textContent;
        const text=preserveDescription(rawText);
        if(text.length<40||badDescription(text))return;
        const label=clean(labelFor(node)+' '+context+' '+(node.name||'')+' '+(node.id||'')+' '+(node.className||''));
        let score=bonus+(text.length>=150?20:0)+(text.length>=400?10:0);
        if(/description|描述|详情/i.test(label))score+=120;
        if(/title|标题|price|价格|condition|成色|item specifics|物品详情/i.test(label))score-=180;
        const html=node.tagName==='TEXTAREA'||node.tagName==='INPUT'?text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>'):String(node.innerHTML||'');
        candidates.push({text,html,score});
      };
      const editableSelector='textarea,[contenteditable="true"],[role="textbox"]';
      queryAll(editableSelector).forEach(node=>addCandidate(node));
      const headings=queryAll('h1,h2,h3,h4,h5,h6,[role="heading"],label,legend').filter(node=>/^(description|描述)$/i.test(clean(node.textContent)));
      headings.forEach(heading=>{
        heading.scrollIntoView({block:'center'});
        let scope=heading.parentElement;
        for(let depth=0;scope&&depth<7;depth+=1,scope=scope.parentElement){
          const editors=[...scope.querySelectorAll(editableSelector)];
          if(editors.length){editors.forEach(node=>addCandidate(node,'description section',240-depth*15));break}
        }
      });
      queryAll('iframe').forEach(frame=>{
        try{
          const frameBody=frame.contentDocument?.body;
          if(frameBody)addCandidate(frameBody,clean(frame.title+' '+frame.name+' '+frame.id+' '+frame.parentElement?.textContent),/description|描述/i.test(frame.title+' '+frame.name+' '+frame.id)?220:40);
        }catch{}
      });
      candidates.sort((a,b)=>b.score-a.score||b.text.length-a.text.length);
      const description=candidates[0]||{text:'',html:'',score:0};
      return {url:location.href,login,verification,priceReady:Boolean(priceField&&price),descriptionReady:Boolean(description.text&&description.score>=100),price,descriptionText:description.text,descriptionHtml:description.html};
    })()`
    let result:{url:string;login:boolean;verification:boolean;priceReady:boolean;descriptionReady:boolean;price:string;descriptionText:string;descriptionHtml:string}={url:reviseUrl,login:false,verification:false,priceReady:false,descriptionReady:false,price:'',descriptionText:'',descriptionHtml:''}
    // 加载事件只做软等待：Seller Hub 修改页同样有长连接，did-finish-load 慢不代表读不到字段，成败由下面的轮询决定
    let loadEventSettled=false
    try {
      await Promise.race([
        view.webContents.loadURL(reviseUrl).then(()=>{loadEventSettled=true}),
        this.sleep(25_000)
      ])
      for(let attempt=0;attempt<24;attempt+=1) {
        result=await view.webContents.executeJavaScript(script,true) as typeof result
        const verdict=decideEbayReadOutcome(result,item=>item.priceReady&&item.descriptionReady)
        if(verdict==='LOGIN')throw new Error('eBay 登录会话已失效，请先完成登录')
        if(verdict==='VERIFY')throw new Error('eBay 要求安全验证，请人工完成后重试')
        if(verdict==='READY')break
        await this.sleep(750)
      }
      if(!result.priceReady||!result.descriptionReady) {
        const missing:string[]=[]
        if(!result.priceReady)missing.push('原刊登价格')
        if(!result.descriptionReady)missing.push('真实 DESCRIPTION 编辑器内容')
        throw new Error(`${ebayReadFailureMessage({pageLabel:'Seller Hub 修改页',loadEventSettled,sawContent:Boolean(result.price||result.descriptionText)})}仍未读到：${missing.join('、')}。`)
      }
      return {price:result.price,currency,descriptionText:result.descriptionText,descriptionHtml:result.descriptionHtml}
    } finally {
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }

  async captureCurrentEbayMarketResearch(accountId:string):Promise<{sourceUrl:string;query:string;periodDays:number;metrics:EbayMarketResearchMetric[];samples:EbayMarketResearchSample[];filters:EbayMarketResearchFilter[]}> {
    const tab=this.detailTabs.get(this.activeTabId)
    if(!tab||tab.scopeId!==accountId||tab.view.webContents.isDestroyed())throw new Error('请先打开当前店铺的“市场实况调研”页面')
    const view=tab.view
    const current=view.webContents.getURL()
    let url:URL
    try { url=new URL(current) } catch { throw new Error('当前页面地址无效，请重新打开市场实况调研') }
    if(!(url.hostname==='ebay.com'||url.hostname.endsWith('.ebay.com'))||url.pathname!=='/sh/research')throw new Error('当前浏览器不是 eBay Product Research 页面，请先点击“市场实况调研”')
    if(view.webContents.isLoading())throw new Error('eBay Research 页面仍在加载，请等待结果完整显示后再采集')
    const result=await view.webContents.executeJavaScript(`(()=>{
      const clean=value=>(value||'').replace(/\\s+/g,' ').trim();
      const rawBodyText=(document.body?.innerText||'').replace(/\\u00a0/g,' ');
      const bodyText=clean(rawBodyText);
      const lines=rawBodyText.split(/\\n+/).map(clean).filter(Boolean);
      const valueAfter=(labels,valuePattern)=>{for(const label of labels){const lowerLabel=label.toLowerCase();const index=lines.findIndex(line=>line.toLowerCase()===lowerLabel||line.toLowerCase().startsWith(lowerLabel+':')||line.toLowerCase().startsWith(lowerLabel+'：'));if(index<0)continue;const inline=clean(lines[index].slice(label.length).replace(/^[:：]/,''));for(const candidate of [inline,lines[index+1]||'']){const match=candidate.match(valuePattern);if(match?.[1])return clean(match[1])}}return''};
      const metric=(key,label,labels,patterns,valuePattern)=>{for(const pattern of patterns){const match=bodyText.match(pattern);if(match?.[1])return {key,label,value:clean(match[1]),available:true}}const value=valueAfter(labels,valuePattern);return {key,label,value:value||'页面未提供',available:Boolean(value)}};
      const metrics=[
        metric('TOTAL_SOLD','已售出',['已售出','总成交量','Total items sold'],[/已售出\\s*([\\d,.]+)/i,/total items sold\\s*([\\d,.]+)/i],/^([\\d,.]+)$/),
        metric('AVERAGE_SOLD_PRICE','平均售价',['平均售价','平均成交价','Average sold price'],[/平均售价\\s*((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)/i,/average sold price\\s*((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)/i],/^((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)$/i),
        metric('SOLD_PRICE_RANGE','售价范围',['售价范围','成交价区间','Sold price range'],[/售价范围\\s*((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+\\s*(?:-|–|至|to)\\s*(?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)/i],/^((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+\\s*(?:-|–|至|to)\\s*(?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)$/i),
        metric('AVERAGE_SHIPPING','平均运费',['平均运费','Average shipping'],[/平均运费\\s*((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)/i],/^((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+)$/i),
        metric('FREE_SHIPPING_RATE','包邮率',['包邮','包邮率','Free shipping'],[/包邮\\s*([\\d.]+%)/i,/free shipping\\s*([\\d.]+%)/i],/^([\\d.]+%)$/),
        metric('SELL_THROUGH_RATE','售出率',['售出率','售罄率','Sell-through rate'],[/售出率\\s*([\\d.]+%)/i,/sell.through rate\\s*([\\d.]+%)/i],/^([\\d.]+%)$/),
        metric('SELLER_COUNT','卖家总数',['卖家总数','成交卖家数','Total sellers'],[/卖家总数\\s*([\\d,.]+)/i,/total sellers\\s*([\\d,.]+)/i],/^([\\d,.]+)$/)
      ];
      const priceOf=text=>{const match=clean(text).match(/(?:USD|US\\s*\\$|\\$)\\s*([\\d,.]+)/i);return (match?.[1]||'').replace(/,/g,'')};
      const shippingOf=text=>clean(text).match(/(?:运费|shipping)\\s*[:：]?\\s*((?:USD|US\\s*\\$|\\$)?\\s*[\\d,.]+|free|包邮)/i)?.[1]||'';
      const soldDateOf=text=>clean(text).match(/(?:售出日期|成交日期|date last sold|last sold|sold)\\s*[:：]?\\s*([A-Za-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,4}[\\/-]\\d{1,2}[\\/-]\\d{1,4})/i)?.[1]||'';
      const samples=[],seen=new Set();
      const add=(row,anchor)=>{
        const text=clean(row?.innerText);if(!text||text.length<12)return;
        let href=anchor?.href||'';let itemId=href.match(/\\/itm\\/(?:[^/]+\\/)?(\\d{9,15})/)?.[1]||text.match(/(?:Item\\s*ID|物品编号)\\s*[:：]?\\s*(\\d{9,15})/i)?.[1]||'';
        const titleNode=row.querySelector?.('a[href*="/itm/"],[data-testid*="title"],[class*="title"],h3,h4');
        const title=clean(titleNode?.getAttribute?.('title')||titleNode?.textContent||anchor?.textContent);
        if(title.length<5||/^(shop on ebay|sign in|register|see all|view item|research)$/i.test(title))return;
        const key=itemId||title+'|'+priceOf(text);if(seen.has(key))return;seen.add(key);
        const image=row.querySelector?.('img');
        samples.push({title:title.slice(0,240),price:priceOf(text),currency:'USD',soldDate:soldDateOf(text),url:href||location.href,imageUrl:image?.currentSrc||image?.src||'',itemId,shipping:shippingOf(text),condition:text.match(/(?:Condition|状况)\\s*[:：]?\\s*([^|·]{2,40})/i)?.[1]?.trim()||'',listingFormat:text.match(/(?:Format|格式)\\s*[:：]?\\s*([^|·]{2,40})/i)?.[1]?.trim()||'',soldQuantity:text.match(/(?:Qty sold|数量已售|已售)\\s*[:：]?\\s*([\\d,.]+)/i)?.[1]||''});
      };
      [...document.querySelectorAll('a[href*="/itm/"]')].forEach(anchor=>add(anchor.closest('tr,[role="row"],article,li,[class*="result"],[class*="item"]')||anchor.parentElement,anchor));
      if(!samples.length)[...document.querySelectorAll('tr,[role="row"]')].forEach(row=>add(row,row.querySelector('a[href]')));
      const visible=node=>{const rect=node.getBoundingClientRect();const style=getComputedStyle(node);return rect.width>4&&rect.height>4&&style.display!=='none'&&style.visibility!=='hidden'};
      const filters=[...document.querySelectorAll('button,[role="button"],select')].filter(visible).map(node=>clean(node.getAttribute('aria-label')||node.textContent||node.value)).filter(value=>value&&value.length<100&&/(过去|天|类别|状况|格式|价格|评分|sold|active|category|condition|format|price|marketplace|ebay\\.com)/i.test(value)).slice(0,20).map((value,index)=>({label:'页面筛选 '+(index+1),value}));
      const query=document.querySelector('input[type="search"],input[placeholder*="研究"],input[placeholder*="Search"],input[aria-label*="search" i]')?.value||new URL(location.href).searchParams.get('keywords')||'';
      const dayRange=Number(new URL(location.href).searchParams.get('dayRange')||clean(filters.find(item=>/天|day/i.test(item.value))?.value).match(/\\d+/)?.[0]||30);
      return {sourceUrl:location.href,query:clean(query),periodDays:[30,90,365].includes(dayRange)?dayRange:30,metrics,samples:samples.slice(0,100),filters};
    })()`,true) as {sourceUrl:string;query:string;periodDays:number;metrics:EbayMarketResearchMetric[];samples:EbayMarketResearchSample[];filters:EbayMarketResearchFilter[]}
    if(!result.query)throw new Error('未识别到本次研究关键词，请先在 Research 页面执行一次研究')
    if(!result.metrics.some(item=>item.available)&&!result.samples.length)throw new Error('当前 Research 页面尚未显示可采集结果，请完成关键词研究并等待结果加载')
    return result
  }

  async inspectEbayListingRequirements(accountId:string,listingId:string,title:string,categoryId='',publishRef:EbayPublishRef|null=null):Promise<EbayLocalListingRequirements> {
    // C5：开页与准备发布共用同一条 shared 路由判据——产品在架编号合法走修改页，否则按平台类目直入首次刊登页；
    // 两者都没有时不开必然报错的页签，把路由点名原句抛给操作员。
    // B1：带上该本地产品自己的 publishRef——静默读改读它已有的草稿页，不再每次另开一条空白 AddItem 多建空草稿。
    const target=resolveEbayListingTarget({itemId:listingId,categoryId,publishRef})
    if(target.kind==='prelist')throw new Error(`读取刊登规则前还缺开页载体：${target.note}`)
    const reviseUrl=target.url
    const script=this.buildInspectRequirementsScript()
    const result=await this.readEbayRequirementsInBackgroundView(accountId,reviseUrl,script)
    // 解析全留在 TS：页内脚本只回下拉的原始文本与选中态、三段模型对象原文，编号与在架数一律在这里解出，
    // 这样这一段映射可以离线跑现网 fixtures（src/shared/__tests__/ebayPolicyModel.test.ts）。
    const selectPolicies:EbayScrapedPolicyOption[]=result.policyOptions.flatMap(item=>{
      const kind=item.kind as EbayBusinessPolicyKind
      if(!EBAY_POLICY_SCRAPE_KINDS.includes(kind))return []
      const parsed=extractPolicyIdFromLabel(item.raw)
      // label 兜底：eBay 偶发把选项写成只有编号（"(257217501013)"），此时解析出的 label 是空串，
      // 过 ID 门禁后会以空名字入库（label 列 NOT NULL 允许空串），Task 7 会显示成空白选项；改带走原始文本。
      return [{kind,label:parsed.label||item.raw,...(parsed.policyId?{policyId:parsed.policyId}:{}),...(parsed.listingCount?{listingCount:parsed.listingCount}:{}),selected:item.selected} satisfies EbayScrapedPolicyOption]
    })
    // combobox 改版后编号只在模型里，模型行整类独占：同一政策再从旧 <select> 进来会带出两套编号，
    // DAO 按类 DELETE 后互相抹掉；模型没覆盖到的类别（发货类，以及模型结构再变的类）才回落下拉行。
    const modelPolicies=EBAY_POLICY_MODEL_FIELDS.flatMap(field=>parseEbayPolicyModel(field,result.policyModels[field]||''))
    const modelKinds=new Set(modelPolicies.map(item=>item.kind))
    const policies:EbayScrapedPolicyOption[]=[...modelPolicies,...selectPolicies.filter(item=>!modelKinds.has(item.kind))]
    // 陈旧风险逐类点名（Task 4 裁定的落点）：DAO 的 DELETE 只跟着「至少有一条带编号存活行」的类别走，
    // 所以某一类读到选项却全类解析不出编号时，该类的旧行清不掉、又不会有任何提示（其余有编号的类别保持沉默）。
    // 只点名，不硬阻断任何按钮；类别名用中文，Task 7 据此知道该核对哪一块政策。
    const policyKindsWithOptions=[...new Set(policies.map(item=>item.kind))]
    const policyKindsWithId=new Set(policies.filter(item=>item.policyId).map(item=>item.kind))
    const stalePolicyWarnings=policyKindsWithOptions.filter(kind=>!policyKindsWithId.has(kind)).map(kind=>{
      const label=EBAY_POLICY_SCRAPE_KIND_LABELS[kind]
      return `${label}政策读到了选项但都解析不出政策编号，本地${label}政策保持上一次抓取的结果；请重新读取一次，或在 Seller Hub 修改页人工核对${label}政策编号`
    })
    // 整段原文（槽位+组标题说明+折叠两态+加属性按钮）与旧 categorySpecifics 各算各的：后者按标签文本正则
    // 剔掉了 Unit Quantity 这类行，前者只认控件 name 的 attributes 前缀 / UPC 全名 / pill 行 aria-label。
    // 读不到只点名缺口，绝不抛错。
    const attributeSection=parseEbayItemSpecificsSection({groups:result.attributeGroups,rows:result.attributeRows,toggles:result.attributeToggles,customAction:result.attributeCustomAction,collapsed:result.attributeCollapsedRows.length?{rows:result.attributeCollapsedRows,toggles:result.attributeCollapsedToggles}:undefined})
    // 建议卡按条件渲染，读不到就是 null：编辑器宁可不画，也不凭标题文字拼一张假卡片出来。
    const suggestedCard=parseEbayItemSpecificsCard(result.attributeCard)
    return {sourceUrl:result.url,categorySpecifics:result.categorySpecifics,attributeSection,suggestedCard,policies,inspectedAt:new Date().toISOString(),warnings:[
      ...(result.categorySpecifics.length||attributeSection.slots.length?[]:['页面未读取到类目属性；可能是页面结构变化或该类目没有可见属性']),
      ...(policies.length?[]:['页面未读取到付款/运输/退货政策；本地政策保持上一次抓取的结果，请在 Seller Hub 修改页确认政策区块已加载后重试']),
      ...stalePolicyWarnings
    ]}
  }

  /**
   * 读取刊登规则与类目属性：只走不附着窗口的后台视图，读完即关（2026-12-15 用户拍板）。
   * 原先无条件开可见页签且全程不关，进发布编辑器时的自动静默读因此在用户眼前多弹一个空白刊登页签。
   */
  private async readEbayRequirementsInBackgroundView(accountId:string,url:string,script:string){
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw ebayStoreViewError('请先打开当前eBay店铺浏览器')
    const domains=EBAY_SITE_ROOT_DOMAINS
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false}})
    view.setBackgroundColor('#ffffff')
    // 未附着的视图默认 0×0，eBay 表单不渲染字段；给足尺寸并关掉后台节流（脱离窗口的视图会被降频）
    view.setBounds({x:0,y:0,width:1280,height:900})
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const allowed=(rawUrl:string)=>{try{const next=new URL(rawUrl);return next.protocol==='https:'&&domains.some(domain=>next.hostname===domain||next.hostname.endsWith(`.${domain}`))}catch{return false}}
    view.webContents.setWindowOpenHandler(({url:next})=>{if(allowed(next))void view.webContents.loadURL(next);return{action:'deny'}})
    view.webContents.on('will-navigate',(event,next)=>{if(!allowed(next))event.preventDefault()})
    try{
      await this.loadEbayWithDirectFallback(view.webContents,url,'读取刊登规则')
      let result:{url:string;login:boolean;verification:boolean;ready:boolean;categorySpecifics:EbayCategorySpecificRequirement[];policyOptions:Array<{kind:string;raw:string;selected:boolean}>;policyModels:Record<string,string>;attributeGroups:EbayItemSpecificsRaw['groups'];attributeRows:EbayItemSpecificsRaw['rows'];attributeToggles:Array<{text:string}>;attributeCustomAction:string;attributeCollapsedRows:EbayItemSpecificsRaw['rows'];attributeCollapsedToggles:Array<{text:string}>;attributeCard:EbayItemSpecificsCardRaw}={url,login:false,verification:false,ready:false,categorySpecifics:[],policyOptions:[],policyModels:{paymentPolicy:'',shippingPolicy:'',returnPolicy:''},attributeGroups:[],attributeRows:[],attributeToggles:[],attributeCustomAction:'',attributeCollapsedRows:[],attributeCollapsedToggles:[],attributeCard:{text:'',options:[],buttons:[]}}
      for(let attempt=0;attempt<20;attempt+=1){result=await view.webContents.executeJavaScript(script,true) as typeof result;if(result.login)throw new Error('eBay 登录会话已失效，请先完成登录');if(result.verification)throw new Error('eBay 要求安全验证，请人工完成后重试');if(result.ready)break;await this.sleep(750)}
      if(!result.ready)throw new Error('Seller Hub 修改页尚未加载完成，请确认商品仍在线后重试')
      return result
    }finally{
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }

  private buildInspectRequirementsScript():string{
    return String.raw`(async () => {
      const clean=value=>(value||'').replace(/\s+/g,' ').trim();
      const visible=node=>Boolean(node&&node.getClientRects().length&&!node.disabled);
      const bodyText=clean(document.body?.innerText).slice(0,30000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      const fields=[...document.querySelectorAll('input,textarea,select,[contenteditable="true"]')];
      const labelFor=field=>{const attributeName=(field.name||'').match(/^(?:search-box-)?attributes[._-]?(.+)$/i)?.[1];if(attributeName)return clean(attributeName.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[._-]+/g,' '));const explicit=field.id?document.querySelector('label[for="'+CSS.escape(field.id)+'"]'):null;return clean(explicit?.textContent||field.closest('label')?.textContent||field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||field.id)};
      const categorySpecifics=[];
      for(const field of fields.filter(field=>/attributes/i.test((field.name||'')+' '+(field.id||'')))){const label=labelFor(field);if(!label||label.length>120||/title|标题|description|描述|price|价格|quantity|数量|sku/i.test(label))continue;const name=label.replace(/\*|required soon|recommended|required|必填|建议/ig,'').replace(/[:：]$/,'').trim();if(!name||categorySpecifics.some(item=>item.name.toLowerCase()===name.toLowerCase()))continue;const options=field.tagName==='SELECT'?[...field.options].map(item=>clean(item.textContent)).filter(Boolean).slice(0,100):[];const required=Boolean(field.required||field.getAttribute('aria-required')==='true'||/\[ESSENTIAL\]/i.test(field.id||'')||/\*|required|必填/i.test(label));categorySpecifics.push({name,required,value:clean(field.value||field.textContent),options,source:'SELLER_HUB'})}
      const policyGroups=[{kind:'PAYMENT',patterns:[/payment policy|付款政策|支付政策/i]},{kind:'SHIPPING',patterns:[/shipping policy|delivery policy|运输政策|物流政策/i]},{kind:'RETURN',patterns:[/return policy|退货政策/i]},{kind:'FULFILLMENT',patterns:[/fulfillment policy|handling policy|发货政策/i]}];
      const policyOptions=[];
      const claimed=new Set();
      for(const group of policyGroups){
        const matches=fields.filter(field=>field.tagName==='SELECT'&&!claimed.has(field)&&group.patterns.some(pattern=>pattern.test(labelFor(field)+' '+(field.name||'')+' '+(field.id||''))));
        const select=matches.find(field=>visible(field))||matches[0];
        if(!select)continue;
        claimed.add(select);
        for(const option of [...select.options]){const raw=clean(option.textContent);if(raw)policyOptions.push({kind:group.kind,raw,selected:option.selected})}
      }
      const titleField=fields.find(field=>visible(field)&&/^(title|listing title|item title|物品标题|商品标题|刊登标题)(?:\s|$)/i.test(labelFor(field)))||document.querySelector('input[name="title"],input[id="title"]');
      // R2 现网：政策控件是 input[role=combobox]（value 只有「名称 + 在架数」，没有编号），退货那一类连控件都没渲染；
      // 编号只存在于页面内嵌模型。这里按锚点切出对象原文（平衡花括号，字符串内的括号不算深度），
      // 政策编号 / 在架数的判据仍全留给 TS 侧，页内不解析、不点任何控件。切片代码与准备发布共用同一份常量。
      ${EBAY_POLICY_MODEL_SLICE}
      const attributeBox=document.querySelector('.summary__attributes');
      const docY=node=>Math.round((node?node.getBoundingClientRect().top:0)+window.scrollY);
      // 现网 ITEM SPECIFICS 段顶部还有一张 eBay.ai 建议卡，按条件渲染：同一张草稿页重载后整块就不出现了（2026-11-09 R6 取证）。
      // 中文原生状态下卡片标题是「建议物品详情」，只认英文标题会整卡漏读（2026-11-12 用户报漏读根因）。
      // 这里同样只抄原文——整块可见文字、每个勾选项的标签原文与选中态、按钮原文；
      // 标题与说明的分界、「属性名: 建议值」的切分、按钮的认法全留给 TS 侧解，可离线跑现网 fixtures。
      // clean 会把整块压成一行，卡片标题与说明的分界就没了；按行抄回，分行判据留给 TS 侧。
      const cleanLines=value=>String(value||'').split('\n').map(clean).filter(Boolean).join('\n');
      const attributeCard={text:'',options:[],buttons:[]};
      const hasCheckbox=node=>Boolean(node.querySelector('input[type=checkbox],[role=checkbox]'));
      const cardTitles=[...document.querySelectorAll('h3,h4,strong,b,p,div,span')].filter(node=>{
        if(!node.getClientRects().length)return false;
        // 只认直接文本节点：抓到把整段包起来的外层容器就没有意义了
        return [...node.childNodes].some(child=>child.nodeType===3&&/suggested item specifics|建议物品详情/i.test(child.textContent||''));
      });
      for(const cardTitle of cardTitles){
        let cardNode=cardTitle;
        // 往上找到第一个「含勾选项、又没把整段属性表包进去」的块，那才是卡片本身
        while(cardNode&&cardNode!==document.body){
          if(hasCheckbox(cardNode)&&!cardNode.querySelector('.summary__attributes'))break;
          cardNode=cardNode.parentElement;
        }
        if(!cardNode||cardNode===document.body)continue;
        attributeCard.text=cleanLines(cardNode.innerText);
        for(const box of cardNode.querySelectorAll('input[type=checkbox],[role=checkbox]')){
          const labelNode=box.labels&&box.labels.length?box.labels[0]:(box.closest('label')||box.parentElement);
          attributeCard.options.push({label:clean(labelNode&&labelNode.innerText),checked:Boolean(box.checked)||/true/i.test(box.getAttribute('aria-checked')||'')});
        }
        for(const action of cardNode.querySelectorAll('button,a')){if(action.getClientRects().length)attributeCard.buttons.push(clean(action.innerText))}
        break;
      }
      // R7 现网（AddItem 草稿页取证 2026-11-09 22:1x）：同容器比 ReviseItem 多四样原文——组标题带说明句、
      // 标签旁 meta 按钮（~ x searches / Trending）、Yes/No 双 pill（ul[aria-label] 里 aria-pressed）、
      // 折叠开关与加属性按钮。这里依旧只抄原文（含 aria-pressed 选中态与行可见性），判据全在 TS 侧。
      const collectAttributes=()=>{
        const groups=[];
        const rows=[];
        const sections=[...attributeBox.querySelectorAll('.summary__attributes--section-container')];
        if(sections.length){
          for(const section of sections){
            const head=section.querySelector('legend h3,h3');
            const blurb=section.querySelector('[class*="--description"]');
            if(head&&head.getClientRects().length)groups.push({text:clean(head.textContent),blurb:clean(blurb?blurb.textContent:''),y:docY(head)});
          }
        }else{
          for(const head of attributeBox.querySelectorAll('h3')){if(head.getClientRects().length)groups.push({text:clean(head.textContent),blurb:'',y:docY(head)})}
        }
        const pushRow=(field,control,pills,pillList)=>{
          const controlName=control?(control.getAttribute('name')||''):(pillList?(pillList.getAttribute('aria-label')||''):'');
          const labelNode=(field&&field.querySelector('[class*="--label"]'))||(control&&control.id?document.querySelector('label[for="'+CSS.escape(control.id)+'"]'):null);
          const metaNode=field&&field.querySelector('button[class*="infotip__host"]');
          // A1：现网必填/附加记号只挂在标签旁提示按钮的 aria-controls / aria-describedby 里（形如 [0[REQUIRED]] / [N[ADDITIONAL]]），
          // 标签文字既没有星号也没有必填类名；控件 aria-invalid 是现网把空着的必填项标出来的另一条线索。
          // 这里只抄原文，认不认得全留给 TS 侧（src/shared/ebayItemSpecificsModel.ts）。
          const markNodes=[control,labelNode,...(field?[...field.querySelectorAll('button[class*="infotip"]')]:[])].filter(Boolean);
          const requirementMarks=clean(markNodes.map(node=>(node.getAttribute('aria-controls')||'')+' '+(node.getAttribute('aria-describedby')||'')).join(' '));
          const valueNode=field&&field.querySelector('[class*="--value"]');
          const panelInput=field&&field.querySelector('[id^="search-box-"],[name^="search-box-"]');
          const anchor=field||control||pillList;
          rows.push({
            name:controlName,
            id:control?(control.id||''):'',
            tag:control?control.tagName:(pills.length?'PILLS':''),
            controlClass:control?String(control.className||''):'',
            labelText:clean(labelNode&&labelNode.innerText),
            labelClass:String((labelNode&&labelNode.className)||''),
            text:control&&(control.tagName==='INPUT'||control.tagName==='TEXTAREA'||control.tagName==='SELECT')?'':clean(control?control.innerText:''),
            value:clean(control?control.value:''),
            placeholder:control?(control.getAttribute('placeholder')||''):'',
            panelPlaceholder:clean(panelInput&&panelInput.getAttribute('placeholder')),
            maxLength:control?(control.getAttribute('maxlength')||''):'',
            valueText:clean(valueNode&&valueNode.innerText),
            metaText:clean(metaNode&&metaNode.textContent),
            requirementMarks,
            ariaInvalid:control?(control.getAttribute('aria-invalid')||''):'',
            pills,
            hidden:anchor?!anchor.getClientRects().length:false,
            y:docY(anchor)
          });
        };
        const handled=new Set();
        for(const field of attributeBox.querySelectorAll('.summary__attributes--field,[data-testid="attribute"]')){
          const control=field.querySelector('[name]');
          const pills=[...field.querySelectorAll('button[class*="--pill"]')].map(pill=>({text:clean(pill.textContent),pressed:pill.getAttribute('aria-pressed')==='true'}));
          const pillList=field.querySelector('ul[aria-label]');
          if(!control&&!pills.length)continue;
          if(control)handled.add(control);
          pushRow(field,control,pills,pillList);
        }
        // 认 name 而不是只认行容器：ReviseItem 现网的 UPC 那一行不带 summary__attributes--field，
        // 没被上面行容器循环收进去的具名控件在这里补抄，形状与行容器路径完全一致。
        for(const control of [...attributeBox.querySelectorAll('[name]')]){
          const controlName=control.getAttribute('name')||'';
          if(!/^attributes[._-]/i.test(controlName)&&controlName!=='universalProductCode')continue;
          if(handled.has(control))continue;
          if(!control.getClientRects().length)continue;
          pushRow(control.closest('.summary__attributes--field')||control.parentElement,control,[],null);
        }
        const toggles=[...attributeBox.querySelectorAll('button')].filter(node=>/show more|show less/i.test(node.innerText||'')).map(node=>({text:clean(node.innerText)}));
        const custom=attributeBox.querySelector('button[class*="--custom-specific"]');
        return {groups,rows,toggles,customAction:clean(custom?custom.textContent:'')};
      };
      // 折叠态现网会把尾巴行整块摘出 DOM：先抄当下这一遍，再最多四遍点 Show more 逐遍抄全量，
      // 两遍都只抄原文；点开关只改页面视觉折叠态，读取收尾不替用户保留展开（由 TS 侧如实回传两遍）。
      // V：单遍展开曾漏掉折叠尾巴行（红框九行），改多遍直至无 Show more。
      let collected=attributeBox?collectAttributes():{groups:[],rows:[],toggles:[],customAction:''};
      let attributeCollapsed=null;
      if(attributeBox){
        const before=collected;
        for(let i=0;i<4;i+=1){
          const scopeNow=document.querySelector('.summary__attributes')||document;
          const showMore=[...scopeNow.querySelectorAll('button')].find(node=>/显示更多内容|show more/i.test(node.innerText||''))||[...document.querySelectorAll('button')].find(node=>/显示更多内容|show more/i.test(node.innerText||''));
          if(!showMore)break;
          showMore.click();
          await new Promise(resolve=>setTimeout(resolve,600));
          collected=collectAttributes();
        }
        if(collected.rows.length!==before.rows.length)attributeCollapsed={rows:before.rows,toggles:before.toggles};
      }
      const attributeGroups=collected.groups;
      const attributeRows=collected.rows;
      const attributeToggles=collected.toggles;
      const attributeCustomAction=collected.customAction;
      const attributeCollapsedRows=attributeCollapsed?attributeCollapsed.rows:[];
      const attributeCollapsedToggles=attributeCollapsed?attributeCollapsed.toggles:[];
      // J1：候选列表在未点开时就已完整挂在 DOM 里（.menu__items 单选 / .filter-menu__items 复选，
      // 大列表虚拟化，头部原文「Rendered 50 out of 10184 options」），所以整段捕获零点击、不改页面状态。
      // 按控件 name 绑行、只读该行 field 里自己的面板：labelText 被 clean 压平后会粘上 meta 行（Color ~ 37.5K searches），
      // 拿它比对首行标签必然认不出行——这正是上一版只有两行捕获成功的根因。
      // 失败只回「按钮找到没/面板在不在」两样原文事实，归类与自行输入判据留在 shared；单行失败绝不拖垮整次读取。
      const captureMenuOptions=rows=>{
        const attrValue=value=>String(value||'').replace(/\\/g,'\\\\').replace(/"/g,'\\"');
        const optionText=el=>{const node=el.querySelector('.filter-menu__text')||el.querySelector('span')||el;const own=[...node.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('');return clean(own)||clean(node.textContent)};
        for(const row of rows){
          if(row.tag!=='BUTTON'||!/se-expand-button/.test(row.controlClass||''))continue;
          row.menuOptions=[];row.menuOptionsTotal=0;row.menuMulti=false;row.menuButtonFound=false;row.menuPanelFound=false;
          try{
            const btn=row.name?document.querySelector('button.se-expand-button__button[name="'+attrValue(row.name)+'"]'):null;
            if(!btn)continue;
            row.menuButtonFound=true;
            const field=btn.closest('.summary__attributes--field');
            const panel=field?field.querySelector('.se-filter-menu-button__menu-container'):null;
            if(!panel)continue;
            row.menuPanelFound=true;
            const multiList=panel.querySelector('.filter-menu__items');
            const list=multiList||panel.querySelector('.menu__items');
            const head=clean(((panel.querySelector('.se-filter-menu-button__list-menu')||panel).textContent)||'');
            // A2：中文界面头部是「显示 50 个选项（共 10187 个所有选项）」，只认英文 out of N options 会读不到总数；
            // 读不到就记 0，绝不拿已渲染条数冒充总数（否则白名单会被假闭合，真值被挡在门外）。
            const total=Number(String((head.match(/out of\s+([\d,]+)\s+options/i)||head.match(/共\s*([\d,]+)\s*个/)||[])[1]||'').replace(/,/g,''))||0;
            const opts=list?[...list.children].map(optionText).filter(t=>t&&t.length<80):[];
            row.menuOptions=opts;
            row.menuOptionsTotal=total;
            row.menuMulti=Boolean(multiList);
          }catch(error){row.menuOptions=[];row.menuOptionsTotal=0;row.menuMulti=false}
        }
      };
      captureMenuOptions(attributeRows);
      return {url:location.href,login,verification,ready:Boolean(titleField),categorySpecifics,policyOptions,policyModels,attributeGroups,attributeRows,attributeToggles,attributeCustomAction,attributeCollapsedRows,attributeCollapsedToggles,attributeCard};
    })()`
  }

  /**
   * R3：作用于「当前已打开的 eBay 刊登页签」的填写（auto=真值档 / fixed=预设档），不新开草稿。
   * URL 只认读回的 ebay.com/lstng 刊登页；其余页签一律点名拒绝，绝不写错页。
   * 固定档只写预设授权的控件；费用项是否写入由 shared 计划裁决（默认关），页内不再自行决定。
   */
  /** AA：只读现网已有设置（政策当前ID+选项、所在地/邮编），供预设打开时预填默认，不写页面。 */
  async readCurrentEbaySettings(accountId:string):Promise<{paymentPolicy:{current:string;options:Array<{id:string;text:string}>};shippingPolicy:{current:string;options:Array<{id:string;text:string}>};returnPolicy:{current:string;options:Array<{id:string;text:string}>};itemLocation:string;postalCode:string}>{
    let tab=this.detailTabs.get(this.activeTabId)
    const isLstng=(u:string)=>/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(u)
    if(!tab||!isLstng(tab.view.webContents.getURL()))tab=[...this.detailTabs.values()].find(t=>isLstng(t.view.webContents.getURL()))
    if(!tab)throw new Error('当前没有打开的 eBay 刊登页，无法读取现网设置')
    const modelRead=await tab.view.webContents.executeJavaScript(READ_EBAY_POLICY_MODELS_SCRIPT,true) as {policyModels?:Record<string,string>}
    const raw=modelRead?.policyModels||{}
    const pick=(field:EbayPolicyModelField)=>{
      let m:{value?:unknown;options?:unknown}
      try{m=JSON.parse(String(raw[field]||'')) as {value?:unknown;options?:unknown}}catch{return {current:'',options:[] as Array<{id:string;text:string}>}}
      if(!m||typeof m!=='object'||!Array.isArray(m.options))return {current:'',options:[] as Array<{id:string;text:string}>}
      const text=(v:unknown)=>{const s=(v as {textSpans?:unknown})?.textSpans;return Array.isArray(s)?s.map(x=>String((x as {text?:unknown})?.text??'')).join(''):''}
      const options:Array<{id:string;text:string}>=[]
      for(const o of m.options as Array<{value?:unknown;label?:unknown;listingCount?:unknown}>){
        const id=String(o?.value??'').trim();const name=text(o?.label).replace(/\s+/g,' ').trim()
        if(!/^\d{4,}$/.test(id)||!name)continue
        const lc=text(o?.listingCount).replace(/\s+/g,' ').trim()
        options.push({id,text:lc?`${name} ${lc}`:name})
      }
      const current=String(m.value??'').trim()
      return {current:options.some(o=>o.id===current)?current:'',options}
    }
    const prefs=await tab.view.webContents.executeJavaScript(`(()=>{const clean=s=>String(s||'').replace(/\\s+/g,' ').trim();const block=[...document.querySelectorAll('div,section')].find(n=>/您的设置|偏好设置/.test(clean(n.textContent))&&/物品所在地/.test(clean(n.textContent))&&clean(n.textContent).length<400);const text=clean(block?block.textContent:'');const loc=(text.match(/物品所在地\\s*([^退]+?)(?:退货政策|$)/)||[])[1]||'';const postal=(loc.match(/\\b(\\d{5})\\b/)||[])[1]||'';return JSON.stringify({location:clean(loc),postal})})()`,true) as string
    let location='',postal=''
    try{const p=JSON.parse(prefs) as {location?:string;postal?:string};location=p.location||'';postal=p.postal||''}catch{}
    return {paymentPolicy:pick('paymentPolicy'),shippingPolicy:pick('shippingPolicy'),returnPolicy:pick('returnPolicy'),itemLocation:location,postalCode:postal}
  }

  /** 后台对账视图：与店铺页签同登录分区，不 attach 到窗口、不发状态，用户正在看的页面不会被拉走 */
  private ensureEbayBackgroundView(accountId:string):WebContentsView{
    const existing=this.ebayBackgroundViews.get(accountId)
    if(existing&&!existing.webContents.isDestroyed())return existing
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(view.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g,'').replace(/\scross-border-sourcing-desktop\/[^\s]+/g,''))
    const allowed=(raw:string)=>{try{const next=new URL(raw);return next.protocol==='https:'&&EBAY_SITE_ROOT_DOMAINS.some(domain=>next.hostname===domain||next.hostname.endsWith('.'+domain))}catch{return false}}
    view.webContents.on('will-navigate',(event,next)=>{if(!allowed(next))event.preventDefault()})
    // 未附着的视图默认 0×0，eBay 列表页不渲染字段；给足尺寸让页面正常渲染
    view.setBounds({x:0,y:0,width:1280,height:900})
    this.ebayBackgroundViews.set(accountId,view)
    return view
  }
  /** 同店铺后台刮取串行化：并发导航同一视图会互相打断（loadURL 被中止），按店铺排队 */
  private runEbayBackgroundScrape<T>(accountId:string,task:()=>Promise<T>):Promise<T>{
    const previous=this.ebayBackgroundScrapeChains.get(accountId)||Promise.resolve()
    const next=previous.catch(()=>undefined).then(task)
    this.ebayBackgroundScrapeChains.set(accountId,next.then(()=>undefined,()=>undefined))
    return next
  }
  /** 店铺作用域会话 id（partition 用）：当前 eBay 页签或任一 eBay 页签 */
  private resolveEbayScopeId():string{
    const isEbayScope=(tab:DetailTab)=>Boolean(tab.scopeId&&tab.scopeId.startsWith('ebay:'))
    const active=this.detailTabs.get(this.activeTabId)
    if(active&&!active.view.webContents.isDestroyed()&&isEbayScope(active))return active.scopeId as string
    const fallback=[...this.detailTabs.values()].find(tab=>isEbayScope(tab)&&!tab.view.webContents.isDestroyed())
    return fallback?.scopeId||''
  }
  /** 标题归一化：与页内扫描脚本同一口径 */
  private ebayTitleKey(title:string):string{return String(title||'').replace(/\s+/g,' ').trim().toLowerCase()}
  /** 在售/草稿批量搜索：列表页只加载一次、一次 DOM 扫描匹配全部标题（走后台视图，用户可见页签不被导航），同店铺串行
   *  options.withDrafts=false 时跳过草稿页：只消费在售 itemId 的调用方（对账）用它省掉一次列表页加载 */
  async findEbayListingIdsByTitles(titles:string[], accountId?:string, options?:{withDrafts?:boolean}):Promise<Map<string,{itemId:string;draftId?:string;url:string}>>{
    const scopeId=accountId||this.resolveEbayScopeId()
    if(!scopeId)throw new Error('当前没有可用的 eBay 页签，无法找回在线商品')
    const found=new Map<string,{itemId:string;draftId?:string;url:string}>()
    const wanted=[...new Set(titles.map(title=>this.ebayTitleKey(title)).filter(Boolean))]
    if(!wanted.length)return found
    await this.runEbayBackgroundScrape(scopeId, async()=>{
      const contents=this.ensureEbayBackgroundView(scopeId).webContents
      const scan=async(listUrl:string,selector:string,pattern:string,key:'itemId'|'draftId',flags='g')=>{
        const pending=new Set(wanted.filter(title=>!found.has(title)))
        if(!pending.size)return
        await contents.loadURL(listUrl).catch(()=>undefined)
        let miss=0
        for(let attempt=0;attempt<7&&pending.size;attempt+=1){
          await this.sleep(900)
          const raw=await contents.executeJavaScript(`(()=>{const norm=v=>String(v||'').replace(/\\s+/g,' ').trim().toLowerCase();const wants=${JSON.stringify([...pending])};const selector=${JSON.stringify(selector)};const re=new RegExp(${JSON.stringify(pattern)},${JSON.stringify(flags)});const rows=[...document.querySelectorAll('tr,li,[role=row],article')];const links=[...document.querySelectorAll(selector)];const out={};for(const want of wants){const row=rows.find(r=>norm(r.textContent).includes(want));const a=row?row.querySelector(selector):links.find(x=>norm(x.textContent).includes(want));if(!a)continue;const m=(a.href||'').match(re);if(m)out[want]=m[1]}return JSON.stringify({found:out,listed:links.length})})()`,true) as string
          let parsed:{found?:Record<string,string>;listed?:number}={}
          try{parsed=JSON.parse(raw||'{}')}catch{parsed={}}
          let added=0
          for(const [title,value] of Object.entries(parsed.found||{})){
            if(!value)continue
            added+=1
            found.set(title,{itemId:key==='itemId'?value:'',draftId:key==='draftId'?value:'',url:contents.getURL()})
            pending.delete(title)
          }
          miss=added?0:miss+1
          if(!pending.size)break
          // 列表已渲染出条目且连续多轮无新增命中：判定本页确无目标，早停不再空等满额轮询
          if((parsed.listed||0)>0&&miss>=3)break
        }
      }
      await scan('https://www.ebay.com/sh/lst/active','a[href*="/itm/"]','\\/itm\\/(?:[^/]+\\/)?(\\d{9,15})','itemId')
      if(options?.withDrafts!==false)await scan('https://www.ebay.com/sh/lst/drafts','a[href*="draft_id="],a[href*="draftId="],a[href*="lstng"]','draft_?id=(\\d{6,})','draftId','gi')
    })
    return found
  }
  /** 在售/草稿搜索（单标题）：走后台视图（用户当前可见页签不被导航），同店铺串行 */
  async findEbayActiveListingIdByTitle(title:string, accountId?:string):Promise<{itemId:string;draftId?:string;url:string}> {
    const scopeId=accountId||this.resolveEbayScopeId()
    if(!scopeId)throw new Error('当前没有可用的 eBay 页签，无法找回在线商品')
    const found=await this.findEbayListingIdsByTitles([title],accountId)
    return found.get(this.ebayTitleKey(title))??{itemId:'',draftId:'',url:''}
  }
  /** 对账兜底：整批标题一次刮在售栏找正向上架证据；全程走后台视图，不拉走用户开着的页 */
  async reconcileEbayPublishedDrafts(accountId:string, rows:Array<{id:string;title:string}>):Promise<Array<{localProductId:string;itemId:string}>> {
    const tabs=[...this.detailTabs.values()].filter(item=>item.scopeId===accountId&&!item.view.webContents.isDestroyed())
    if(!tabs.length)return []
    const out:Array<{localProductId:string;itemId:string}>=[]
    let found=new Map<string,{itemId:string;draftId?:string;url:string}>()
    try{found=await this.findEbayListingIdsByTitles(rows.map(row=>row.title),accountId,{withDrafts:false})}catch{/* 本轮读回失败不阻断，下轮再试 */}
    for(const row of rows){
      const hit=found.get(this.ebayTitleKey(row.title))
      if(hit&&/^\d{6,}$/.test(hit.itemId))out.push({localProductId:row.id,itemId:hit.itemId})
    }
    return out
  }
  /** 刮在售栏指定 itemId 行字段供转出后落线上产品；走后台视图，不拉走用户开着的页
   *  在售栏首页只列前 200 条（新刊登与长期在线物品排在末页），首页没命中就回落物品页直读；
   *  物品页不给库存与刊登价，用 hints（本地行发布用值）回填 */
  async readEbayActiveListingRow(accountId:string, itemId:string, hints?:{quantity?:number;price?:string;currency?:string}):Promise<{title:string;price:string;currency:string;quantity:number;imageUrl:string;viewUrl:string}|null> {
    const tabs=[...this.detailTabs.values()].filter(item=>item.scopeId===accountId&&!item.view.webContents.isDestroyed())
    if(!tabs.length)return null
    return this.runEbayBackgroundScrape(accountId, async()=>{
      const contents=this.ensureEbayBackgroundView(accountId).webContents
      await contents.loadURL('https://www.ebay.com/sh/lst/active').catch(()=>undefined)
      let row:{title:string;price:string;currency:string;quantity:number;imageUrl:string;viewUrl:string}|null=null
      for(let attempt=0;attempt<10;attempt+=1){
        await this.sleep(900)
        row=await contents.executeJavaScript(`(()=>{const id=${JSON.stringify(itemId)};const a=[...document.querySelectorAll('a[href*="/itm/"]')].find(x=>(x.href||'').includes('/itm/'+id));if(!a)return null;const tr=a.closest('tr,[role=row],li,article')||a.parentElement;const clean=v=>(v||'').replace(/\\s+/g,' ').trim();const img=tr?tr.querySelector('img'):null;const cells=tr?[...tr.querySelectorAll('td')]:[];const priceText=clean((cells.find(c=>/\\$|RMB|￥/.test(c.textContent||''))||{}).textContent||'');const m=priceText.match(/\\$\\s*([0-9][0-9,.]*)/);const qtyCell=cells.find(c=>/^\\d+$/.test(clean(c.textContent)));return {title:clean(a.textContent),price:m?m[1].replace(/,/g,''):((priceText.match(/([0-9][0-9,.]*)/)||[])[1]||''),currency:m?'USD':(/RMB|￥/.test(priceText)?'CNY':'USD'),quantity:qtyCell?parseInt(clean(qtyCell.textContent),10):0,imageUrl:img?(img.src||''):'',viewUrl:'https://www.ebay.com/itm/'+id}})()`,true) as {title:string;price:string;currency:string;quantity:number;imageUrl:string;viewUrl:string}|null
        if(row)break
      }
      if(row&&isPlausibleEbayTitle(row.title))return row
      // 在售栏首页没有该 item（新刊登与长期在线物品排在末页）：直接读物品页
      await contents.loadURL(`https://www.ebay.com/itm/${itemId}`).catch(()=>undefined)
      for(let attempt=0;attempt<8;attempt+=1){
        await this.sleep(800)
        const raw=await contents.executeJavaScript(`(()=>{
          const clean=v=>String(v||'').replace(/\\s+/g,' ').trim();
          let structured=null;
          for(const node of document.querySelectorAll('script[type="application/ld+json"]')){
            try{const parsed=JSON.parse(node.textContent||'');for(const item of (Array.isArray(parsed)?parsed:[parsed])){if(item&&item['@type']==='Product'){structured=item;break}}}catch{}
            if(structured)break;
          }
          const domTitle=clean((document.querySelector('.x-item-title__mainTitle')||document.querySelector('h1')||document.querySelector('[data-testid="x-item-title"]')||{}).textContent||'');
          const structuredName=clean((structured&&structured.name)||'');
          const originalOverlayText=clean((document.querySelector('.x-item-title__infoOverlay_content')||{}).textContent||'');
          const titleNodePresent=Boolean(document.querySelector('[data-testid="x-item-title"],.x-item-title__mainTitle'));
          const pageTitle=clean(document.title);
          const body=clean((document.body&&document.body.innerText)||'');
          const usd=(body.match(/US\\s*\\$\\s*([0-9][0-9,.]*)/)||[])[1]||'';
          const offers=structured?(Array.isArray(structured.offers)?structured.offers[0]:structured.offers):null;
          const ldPrice=clean(offers&&offers.price).replace(/,/g,'');
          const ldCurrency=clean(offers&&offers.priceCurrency);
          const rawImage=structured?(Array.isArray(structured.image)?((structured.image[0]&&structured.image[0].url)||''):(typeof structured.image==='string'?structured.image:'')):'';
          const imageUrl=rawImage||clean((document.querySelector('meta[property="og:image"]')||{}).content||'');
          return JSON.stringify({structuredName:structuredName,domTitle:domTitle,originalOverlayText:originalOverlayText,titleNodePresent:titleNodePresent,pageTitle:pageTitle,price:usd||ldPrice,currency:usd?'USD':(ldCurrency||'USD'),quantity:0,imageUrl:imageUrl,viewUrl:'https://www.ebay.com/itm/${itemId}'});
        })()`,true).catch(()=>'') as string
        let parsed:{title:string;structuredName?:string;domTitle?:string;originalOverlayText?:string;titleNodePresent?:boolean;pageTitle?:string;price:string;currency:string;quantity:number;imageUrl:string;viewUrl:string}|null=null
        try{parsed=JSON.parse(raw||'null')}catch{parsed=null}
        if(parsed)parsed.title=pickEbayOriginalTitle({titleNodePresent:parsed.titleNodePresent,documentTitle:parsed.pageTitle,originalOverlayText:parsed.originalOverlayText,structuredName:parsed.structuredName,domText:parsed.domTitle})
        row=parsed
        if(row&&row.title)break
      }
      if(!row||!row.title)return null
      // 物品页没有库存与刊登价：按本地行的发布用值回填
      if(!row.price&&hints?.price){row.price=hints.price;row.currency=hints.currency||row.currency}
      if(!(row.quantity>0)&&hints?.quantity)row.quantity=hints.quantity
      return row
    })
  }
  /** 后台调度/读回用视图保尺寸：未附着视图默认 0×0 会让 eBay 页不渲染字段；只设尺寸不附着 */
  ensureEbayScopeViewBounds(accountId:string){
    for(const tab of this.detailTabs.values()){
      if(tab.scopeId!==accountId||tab.view.webContents.isDestroyed())continue
      const b=tab.view.getBounds()
      if(b.width<320||b.height<240)tab.view.setBounds({x:0,y:0,width:1280,height:900})
    }
  }
  async readEbayActiveSkuMapBackground(accountId:string):Promise<{complete:boolean;reason:string;rows:EbayActiveSkuRow[];expectedTotal:number|null}> {
    return this.runEbayBackgroundScrape(accountId,async()=>{
      const contents=this.ensureEbayBackgroundView(accountId).webContents
      if(!contents.getURL().startsWith('https://www.ebay.com/'))await contents.loadURL('https://www.ebay.com/sh/lst/active').catch(()=>undefined)
      const byId=new Map<string,EbayActiveSkuRow>()
      let expectedTotal:number|null=null
      const limit=EBAY_ACTIVE_SKU_PAGE_SIZE
      for(let page=0;page<100;page+=1){
        const offset=page*limit
        type RawSkuPage={status:number;respUrl:string;login:boolean;risk:boolean;sortStripped:boolean;expectedTotal:number|null;rows:EbayActiveSkuRow[]}
        const raw=await contents.executeJavaScript(buildEbayActiveSkuFetchPageScript(offset,limit),true).catch(()=>null) as RawSkuPage|null
        if(!raw)return {complete:false,reason:'读取 Seller Hub 在售列表异常，已停止 SKU 补抓且未改动任何数据',rows:[],expectedTotal:null}
        if(expectedTotal===null&&typeof raw.expectedTotal==='number')expectedTotal=raw.expectedTotal
        const evaluated=evaluateEbayActiveSkuPage({offset,limit,status:raw.status,respUrl:raw.respUrl,login:raw.login,risk:raw.risk,sortStripped:raw.sortStripped,expectedTotal:raw.expectedTotal,rows:raw.rows})
        if(!evaluated.ok)return {complete:false,reason:evaluated.reason,rows:[],expectedTotal}
        for(const row of evaluated.rows)byId.set(row.listingId,row)
        if(evaluated.done){
          if(expectedTotal!==null&&byId.size<expectedTotal)return {complete:false,reason:`Seller Hub SKU 补抓去重后 ${byId.size} 条少于在售总数 ${expectedTotal}，判定未抓全，未改动任何数据`,rows:[],expectedTotal}
          return {complete:true,reason:'',rows:[...byId.values()],expectedTotal:expectedTotal??byId.size}
        }
        await this.sleep(1200)
      }
      return {complete:false,reason:'Seller Hub SKU 补抓超出 100 页上限仍未完成，未改动任何数据',rows:[],expectedTotal}
    })
  }
  /** 刊登页签解析：指定页签优先（后台调度开草稿的那张页必须贯穿标题门→刊登），否则退回当前活动页 */
  private resolveEbayListingTab(tabId?:string):DetailTab|undefined{
    const isLstng=(u:string)=>/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(u)
    const usable=(tab:DetailTab|undefined):tab is DetailTab=>Boolean(tab&&!tab.view.webContents.isDestroyed()&&isLstng(tab.view.webContents.getURL()))
    const wanted=tabId?this.detailTabs.get(tabId):undefined
    if(usable(wanted))return wanted
    const active=this.detailTabs.get(this.activeTabId)
    if(usable(active))return active
    return [...this.detailTabs.values()].find(t=>usable(t))
  }
  /** 读刊登页正文前段：eBay 点完「刊登」后地址不变（仍是 lstng?draftId=…），只有正文会换成「物品刊登已上线 编号-<上架号>」 */
  private async readEbayPublishBody(tab:DetailTab):Promise<string>{
    const raw=await tab.view.webContents.executeJavaScript(`(()=>{const t=(document.body&&document.body.innerText)||'';return String(t).slice(0,4000)})()`,true).catch(()=>'') as string
    return String(raw||'')
  }
  /** 自动发布专用页签：与店铺页签同登录分区，但不 attach 到窗口（用户正在看的页面不会被拉走），跑完由调度链关闭 */
  private async openEbayRunTab(accountId:string,title:string):Promise<string> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw ebayStoreViewError('请先打开当前 eBay 店铺浏览器')
    const domains=EBAY_SITE_ROOT_DOMAINS
    const id=`ebay-run-${accountId}-${crypto.randomUUID()}`
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false}})
    view.setBackgroundColor('#ffffff')
    // 未附着的视图默认 0×0，eBay 表单不渲染字段；给足尺寸并关掉后台节流（脱离窗口的视图会被降频）
    view.setBounds({x:0,y:0,width:1280,height:900})
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const allowed=(rawUrl:string)=>{try{const next=new URL(rawUrl);return next.protocol==='https:'&&domains.some(domain=>next.hostname===domain||next.hostname.endsWith(`.${domain}`))}catch{return false}}
    view.webContents.setWindowOpenHandler(({url})=>{if(allowed(url))void view.webContents.loadURL(url);return{action:'deny'}})
    view.webContents.on('will-navigate',(event,url)=>{if(!allowed(url))event.preventDefault()})
    const tab:DetailTab={id,platform:'web',title:title||'自动发布',view,generic:true,closable:true,scopeId:accountId,domains,runOwned:true}
    this.detailTabs.set(id,tab)
    this.ebayRunTabIds.add(id)
    view.webContents.on('page-title-updated',(_event,pageTitle)=>{tab.title=pageTitle||tab.title;this.emitTabs()})
    this.emitTabs()
    return id
  }
  /** 标记页签为自动发布专用：只有被标记的页签允许被自动关闭（用户手动开的页签永不被自动关） */
  markEbayRunTab(tabId:string){
    if(!tabId||!this.detailTabs.has(tabId))return
    this.ebayRunTabIds.add(tabId)
    this.emitTabs()
  }
  /** 关掉自动发布专用页签：未标记的一律拒绝自动关闭，用户手动开的 eBay 页签永不被自动关 */
  closeEbayRunTab(tabId:string){
    if(!tabId||!this.ebayRunTabIds.has(tabId))return
    this.ebayRunTabIds.delete(tabId)
    for(const [key,value] of [...this.ebayRunTabByDraft])if(value===tabId)this.ebayRunTabByDraft.delete(key)
    this.closeTab(tabId)
  }
  /** 调度链指定了页签就只认那张页：绝不退回用户正在看的页去读或点 */
  private resolveEbayRunTab(tabId:string):DetailTab {
    const tab=this.detailTabs.get(tabId)
    if(!tab||tab.view.webContents.isDestroyed())throw new Error('自动发布指定的 eBay 页签已不存在，已中止，未触碰其他 eBay 页签')
    return tab
  }
  /** 后台调度开既有草稿：走自动发布专用页签（同登录分区、不 attach 到窗口，用户正在看的页面不被导航），跑完由调度链关闭 */
  async openEbaySavedDraftForRun(accountId:string, draftId:string, draftUrl?:string):Promise<string> {
    // 同一条草稿的上一次续作页（执行链重试残留）先关掉：自动发布越跑窗口越多
    this.closeEbayRunTab(this.ebayRunTabByDraft.get(`${accountId}|${draftId}`)||'')
    const tabId=await this.openEbayRunTab(accountId,`自动发布 · 草稿 ${draftId}`)
    const tab=this.detailTabs.get(tabId)
    if(!tab)throw new Error('自动发布专用页签创建失败，已中止，未触碰其他 eBay 页签')
    this.ebayRunTabByDraft.set(`${accountId}|${draftId}`,tabId)
    await tab.view.webContents.loadURL(draftUrl||buildEbayDraftContinueUrl(draftId)).catch(()=>undefined)
    for(let attempt=0;attempt<20;attempt+=1){
      try{const ready=await this.readEbayCurrentTitle(tab.id);if(ready.title)return tab.id}catch{/* 草稿页尚未就绪 */}
      await this.sleep(750)
    }
    throw new Error('eBay 草稿页尚未加载出标题，轻量自动发布中止，请人工核对草稿')
  }
  async readEbayCurrentTitle(tabId?:string):Promise<{title:string;url:string}> {
    const tab=tabId?this.resolveEbayRunTab(tabId):this.resolveEbayListingTab()
    if(!tab)throw new Error('当前没有打开的 eBay 刊登页，无法读回标题')
    const title=await tab.view.webContents.executeJavaScript(`(()=>{const i=document.querySelector('input[name="title"]');return i?(i.value||''):''})()`,true) as string
    return {title:String(title||'').trim(),url:tab.view.webContents.getURL()}
  }
  async publishEbayCurrentListing(tabId?:string):Promise<{status:'PUBLISHED'|'FAILED';url:string;message:string;publishedAt:string;itemId:string}> {
    const tab=tabId?this.resolveEbayRunTab(tabId):this.resolveEbayListingTab()
    if(!tab)throw new Error('当前没有打开的 eBay 刊登页，无法执行最终刊登')
    const isLstng=(u:string)=>/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(u)
    // 指定了页签就只在该页操作：页签已不在刊登页上时中止，绝不落到别的 eBay 页提交
    if(tabId&&!isLstng(tab.view.webContents.getURL()))throw new Error('自动发布指定的 eBay 页签已不在刊登页上，已中止，未在任何其它页面提交')
    // 幂等：页上已是上架确认面板（草稿此前已刊登）时只取上架号，绝不再点任何提交按钮
    const preUrl=tab.view.webContents.getURL()
    const pre=readEbayPublishedLanding(preUrl,await this.readEbayPublishBody(tab))
    if(pre.published)return {status:'PUBLISHED',url:preUrl,message:'该 eBay 刊登页已是上架成功页（未重复提交）',publishedAt:new Date().toISOString(),itemId:pre.itemId}
    // 仅调度自动发布路径调用（用户 2026-11-17 显式授权到点直接上架）；只认最终提交按钮，排除保存草稿/预览。
    const clicked=await tab.view.webContents.executeJavaScript(String.raw`(()=>{
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const btns=[...document.querySelectorAll('button,[role=button],a')];
      const target=btns.find(b=>{const t=clean(b.textContent||b.getAttribute('aria-label'));return /^(刊登|List item|List your item|Submit|发布)$/i.test(t)&&!/保存草稿|预览|Save draft|Preview/i.test(t)});
      if(!target)return false; target.click(); return true;
    })()`,true) as boolean
    if(!clicked)return {status:'FAILED',url:tab.view.webContents.getURL(),message:'未找到最终「刊登」按钮，未提交',publishedAt:new Date().toISOString(),itemId:''}
    let url=tab.view.webContents.getURL()
    let body=''
    for(let attempt=0;attempt<15;attempt+=1){
      await this.sleep(800)
      url=tab.view.webContents.getURL()
      body=await this.readEbayPublishBody(tab)
      if(readEbayPublishedLanding(url,body).published)break
      if(!isLstng(url))break
    }
    // 成功须有正向上架证据：卖家列表/Item 页，或点完「刊登」后地址不变时的「物品刊登已上线 编号-<上架号>」确认面板；
    // 仅「离开 lstng」会把验证码/错误页误判成已上架
    const {published,itemId}=readEbayPublishedLanding(url,body)
    return {status:published?'PUBLISHED':'FAILED',url,message:published?'已点最终「刊登」，商品已真正上架':(isLstng(url)?'已点刊登但页面未取得上架成功证据，请人工核对是否上架':'已点刊登但落地页非上架成功页（疑似验证码/错误页），未确认上架，请人工核对'),publishedAt:new Date().toISOString(),itemId}
  }
  /** 点掉「物品刊登已上线」确认面板上的红色「完成」：先要正向上架证据才点，
   *  只认文案精确为「完成」/Done 的按钮，绝不误点标题或链接；证据缺失（验证码/错误页）一律不点 */
  async dismissEbayPublishedConfirm(tabId?:string):Promise<{clicked:boolean;panelGone:boolean}> {
    const tab=tabId?this.resolveEbayRunTab(tabId):this.resolveEbayListingTab()
    if(!tab)return {clicked:false,panelGone:false}
    const url=tab.view.webContents.getURL()
    const body=await this.readEbayPublishBody(tab)
    // 没有正向上架证据就不点：验证码页、错误页、未刊登页都不许盲点，更不许关页掩盖问题
    if(!readEbayPublishedLanding(url,body).published)return {clicked:false,panelGone:false}
    const clicked=await tab.view.webContents.executeJavaScript(String.raw`(()=>{
      const clean=v=>String(v||'').replace(/\s+/g,' ').trim();
      const live=/物品刊登已上线|刊登已上线|listing\s+is\s+live/i;
      const isDone=node=>{const text=clean(node.textContent||node.getAttribute('aria-label')||node.value);return text==='完成'||/^done$/i.test(text)};
      const pick=scope=>[...scope.querySelectorAll('button,[role=button],a.ux-btn,input[type=submit]')].find(isDone);
      const scopes=[...document.querySelectorAll('div,section,article,main')].filter(el=>live.test(el.textContent||'')).sort((a,b)=>(a.textContent||'').length-(b.textContent||'').length);
      let hit=null;
      for(const scope of scopes){const found=pick(scope);if(found){hit=found;break}}
      if(!hit){
        const all=[...document.querySelectorAll('button,[role=button],a.ux-btn,input[type=submit]')].filter(isDone);
        if(all.length===1)hit=all[0];
      }
      if(!hit)return false; hit.click(); return true;
    })()`,true).catch(()=>false) as boolean
    if(!clicked)return {clicked:false,panelGone:false}
    for(let attempt=0;attempt<6;attempt+=1){
      await this.sleep(500)
      const after=await this.readEbayPublishBody(tab)
      if(!/物品刊登已上线|刊登已上线|listing\s+is\s+live/i.test(after))return {clicked:true,panelGone:true}
    }
    return {clicked:true,panelGone:false}
  }
  async saveEbayCurrentDraft():Promise<{status:'SAVED'|'FAILED';url:string;message:string;savedAt:string;draftId:string;draftUrl:string}> {
    let tab=(this.lastFillTabId?this.detailTabs.get(this.lastFillTabId):undefined)||this.detailTabs.get(this.activeTabId)
    const isLstng=(u:string)=>/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(u)
    if(!tab||!isLstng(tab.view.webContents.getURL()))tab=[...this.detailTabs.values()].find(t=>isLstng(t.view.webContents.getURL()))
    if(!tab)throw new Error('当前没有打开的 eBay 刊登页，无法保存草稿')
    // 点保存前先记住标题与当前 URL：点完 eBay 会跳草稿栏，页内已取不到这两样
    const beforeRaw=await tab.view.webContents.executeJavaScript(`(()=>{const t=document.querySelector('input[name="title"]');return JSON.stringify({title:t?(t.value||''):'',url:location.href})})()`,true).catch(()=>'') as string
    let before:{title:string;url:string}={title:'',url:''}
    try{before=JSON.parse(beforeRaw||'{}')}catch{before={title:'',url:''}}
    const clicked=await tab.view.webContents.executeJavaScript(String.raw`(()=>{
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const btns=[...document.querySelectorAll('button,[role=button],a')];
      const target=btns.find(b=>{const t=clean(b.textContent||b.getAttribute('aria-label'));return /保存草稿稍后再完成|保存草稿|Save draft/i.test(t)&&!/刊登|预览|List item|Submit/i.test(t)});
      if(!target)return false; target.click(); return true;
    })()`,true) as boolean
    if(!clicked)return {status:'FAILED',url:tab.view.webContents.getURL(),message:'未找到「保存草稿稍后再完成」按钮，未点击任何提交按钮',savedAt:new Date().toISOString(),draftId:'',draftUrl:''}
    let url=tab.view.webContents.getURL()
    for(let attempt=0;attempt<12;attempt+=1){await this.sleep(800);url=tab.view.webContents.getURL();if(/\/sh\/lst\/drafts|drafts/i.test(url))break}
    const saved=/\/sh\/lst\/drafts|drafts/i.test(url)
    // 保存后停在草稿栏：就地读回这条草稿的草稿号与「继续完成草稿」原链接，主进程据此回写去重引用
    let draftId='',draftUrl=''
    if(saved){
      for(let attempt=0;attempt<6;attempt+=1){
        const raw=await tab.view.webContents.executeJavaScript(this.ebayDraftRowsScript(),true).catch(()=>'') as string
        let parsed:{rows?:EbayDraftRow[]}={}
        try{parsed=JSON.parse(raw||'{}')}catch{parsed={}}
        const rows=parsed.rows||[]
        if(rows.length){
          const hit=chooseEbayDraftForReuse(rows,before.title)
          if(hit.action==='reuse'){draftId=hit.draftId;draftUrl=hit.url}
          break
        }
        await this.sleep(800)
      }
      if(!draftId){
        const fromUrl=/[?&]draft_?id=(\d{6,})/i.exec(before.url)
        if(fromUrl)draftId=fromUrl[1]
      }
    }
    const message=saved
      ?(draftId||draftUrl?'已点「保存草稿稍后再完成」，产品已存入 eBay 草稿栏':'已点「保存草稿稍后再完成」，产品已存入 eBay 草稿栏（草稿号未读回，请到草稿栏人工核对）')
      :'已点保存草稿但页面未跳转到草稿栏，请人工核对'
    return {status:saved?'SAVED':'FAILED',url,message,savedAt:new Date().toISOString(),draftId,draftUrl}
  }
  async fillCurrentEbayTab(accountId:string,product:EbayLocalProduct,mode:'auto'|'fixed',preset?:EbayFixedFillPreset,specificsRows?:Array<{name:string;value:string;control:EbayItemSpecificSlot['control'];inferred?:boolean;evidence?:string}>,specificsManual?:Array<{name:string;reason:string}>):Promise<{url:string;mode:string;filledFields:string[];skippedFields:string[];warnings:string[];inferredFields:string[];filledAt:string}> {
    const tab=this.detailTabs.get(this.activeTabId)
    if(!tab)throw new Error('当前没有打开的页签，请先在 eBay 浏览器打开刊登页')
    const url=tab.view.webContents.getURL()
    if(!/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(url))throw new Error(`当前页签不是 eBay 刊登页（${url.slice(0,80)}），填写只作用于刊登页`)
    this.lastFillTabId=tab.id
    const modelRead=await tab.view.webContents.executeJavaScript(READ_EBAY_POLICY_MODELS_SCRIPT,true) as {policyModels?:Record<string,string>}
    const modelRaw=modelRead?.policyModels||{}
    const policyModels:Partial<Record<EbayPolicyModelField,EbayPolicyModelChoices>>={}
    for(const field of EBAY_POLICY_MODEL_FIELDS){
      const parsed=parseEbayPolicyModelChoices(modelRaw[field]||'')
      if(parsed.controlName||parsed.options.length)policyModels[field]=parsed
    }
    const filledFields:string[]=[]
    const skippedFields:string[]=[]
    const warnings:string[]=[]
    const inferredFields:string[]=[]
    if(mode==='auto'){
      const details=product.snapshot.details
      const listing=product.snapshot.sourceListing
      const payload={...ebayLocalFillPayload(details,{title:listing.title,price:listing.price}),localImageCount:product.snapshot.media.filter(item=>item.downloadStatus==='DOWNLOADED'&&item.localPath).length}
      const targets=EBAY_LOCAL_FILL_TARGETS.map(target=>({...target,patterns:target.patterns.map(pattern=>pattern.source)}))
      const policyPlan=ebayPolicyFillPlan(details,policyModels)
      const storePlan=ebayStoreCategoryFillPlan(product)
      const script=this.buildRevisionFillScript(payload,targets,policyPlan,storePlan)
      const result=await tab.view.webContents.executeJavaScript(script,true) as {login:boolean;verification:boolean;errorPage:{detected:boolean;reason:string};ready:boolean;filledFields:string[];skippedFields:string[];policyPending:string[];warnings:string[]}
      if(result.login)throw new Error('eBay 登录会话已失效，请先完成登录')
      if(result.verification)throw new Error('eBay 要求安全验证，请人工完成后重试')
      if(result.errorPage.detected)throw new Error(`eBay 把当前页拒成了错误页（${result.errorPage.reason||'原因未给出'}），未写入任何字段`)
      filledFields.push(...result.filledFields)
      skippedFields.push(...result.skippedFields)
      warnings.push(...result.warnings)
      if(result.policyPending.length)warnings.push(`${result.policyPending.join('、')}：已点选但回读未落定，按未填处理，请在页面人工核对`)
      warnings.push('图片与视频：当前页已有媒体，自动填写不重复上传；如需替换请在页面人工操作')
      // S1：类目属性按产品真值写当前页（值由 main 用 shared 计划算好），逐控件回读落定，落不定逐行点名保留原值。
      if(specificsRows&&specificsRows.length){
        const settle=await tab.view.webContents.executeJavaScript(this.buildSpecificsWriteScript(specificsRows),true).catch(()=>null) as Array<{name:string;settled:boolean;reason:string}>|null
        if(Array.isArray(settle)){
          const ok=settle.filter(row=>row.settled)
          const bad=settle.filter(row=>!row.settled)
          if(ok.length)filledFields.push(`类目属性 ${ok.length}/${specificsRows.length}`)
          for(const row of bad)skippedFields.push(`类目属性 ${row.name}（${row.reason}）`)
          // V：推断行落定后标「待确认+证据原文」，供渲染器上屏；未落定的推断行不标待确认（按跳过点名）。
          for(const row of ok){
            const src=specificsRows.find(item=>item.name===row.name&&item.inferred)
            if(src)inferredFields.push(`${src.name}=${src.value}（待确认·证据：${src.evidence||'描述文字'}）`)
          }
        }else skippedFields.push('类目属性（写页脚本无返回，按未填处理）')
      }
      // V：无源/未填行按人工点名进跳过清单，绝不编造值。
      for(const row of specificsManual||[])skippedFields.push(`${row.name}（${row.reason}）`)
      warnings.push('建议物品详情卡为 eBay.ai 平台建议、非产品真值，未自动应用；如需要请人工点「全部应用」')
    }else{
      const plan=ebayFixedFillPlan(normalizeEbayFixedFillPreset(preset))
      const mapped=ebayFixedFillPageTargets(plan,policyModels)
      for(const item of mapped.skipped)skippedFields.push(`${item.label}（${item.reason}）`)
      const script=this.buildFixedFillScript(mapped.targets)
      const result=await tab.view.webContents.executeJavaScript(script,true) as {login:boolean;verification:boolean;filledFields:string[];skippedFields:string[];warnings:string[]}
      if(result.login)throw new Error('eBay 登录会话已失效，请先完成登录')
      if(result.verification)throw new Error('eBay 要求安全验证，请人工完成后重试')
      filledFields.push(...result.filledFields)
      skippedFields.push(...result.skippedFields)
      warnings.push(...result.warnings)
      // AB：偏好三项（退货/所在地/邮编）若现网已等于预设即判已生效（不谎报跳过）；仅当不一致且写入失败才保留跳过。
      const normPreset=normalizeEbayFixedFillPreset(preset)
      const cur=await this.readCurrentEbaySettings(accountId).catch(()=>null)
      if(cur){
        const checks:Array<[string,string,string]>=[['returnPolicyId','退货政策',cur.returnPolicy.current],['postalCode','邮编',cur.postalCode],['itemLocation','物品所在地',cur.itemLocation]]
        for(const [key,label,now] of checks){
          const want=String(normPreset[key as keyof typeof normPreset]||'').trim()
          if(!want||!now)continue
          const same=now===want||(key==='itemLocation'&&now.replace(/\s/g,'').includes(want.replace(/\s/g,'').split('(')[0]))
          if(same){if(!filledFields.includes(label))filledFields.push(label);for(let i=skippedFields.length-1;i>=0;i--)if(skippedFields[i].startsWith(label))skippedFields.splice(i,1)}
        }
      }
    }
    return {url,mode,filledFields:[...new Set(filledFields)],skippedFields:[...new Set(skippedFields)],warnings,inferredFields,filledAt:new Date().toISOString()}
  }

  /**
   * B2：把「适用性」按用户确认过的计划写进当前 eBay 页面（2026-12-16 用户拍板）。
   * 只作用于当前已打开的刊登页签；页内任一步判失败都点取消不写入，并原样回传中文原因，绝不谎报已写。
   */
  async fillCurrentEbayFitment(accountId:string,plan:EbayFitmentPlan):Promise<{status:'APPLIED'|'SKIPPED';reason:string;selectedTrims:string[];url:string}> {
    const tab=this.detailTabs.get(this.activeTabId)
    if(!tab)throw new Error('当前没有打开的页签，请先在 eBay 浏览器打开刊登页')
    const url=tab.view.webContents.getURL()
    if(!/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(url))throw new Error(`当前页签不是 eBay 刊登页（${url.slice(0,80)}），适用性只写刊登页`)
    const raw=await tab.view.webContents.executeJavaScript(this.buildFitmentWriteScript(plan),true) as {ok?:boolean;reason?:string;selectedTrims?:string[]}|null
    const selectedTrims=Array.isArray(raw&&raw.selectedTrims)?raw!.selectedTrims as string[]:[]
    if(!raw||!raw.ok)return {status:'SKIPPED',reason:(raw&&raw.reason)||'适用性写入脚本没有返回结果，按未写入处理，请在页面人工填写',selectedTrims,url}
    return {status:'APPLIED',reason:'',selectedTrims,url}
  }

  /**
   * B2：读回当前刊登页的「适用性」区块原文，供主进程判「页面已有车辆就不覆盖」。
   * 只读不改：页内一个控件都不点。
   */
  async readEbayCurrentFitment(accountId:string):Promise<{url:string;hasBlock:boolean;empty:boolean;text:string}> {
    const tab=this.detailTabs.get(this.activeTabId)
    if(!tab)throw new Error('当前没有打开的页签，请先在 eBay 浏览器打开刊登页')
    const url=tab.view.webContents.getURL()
    if(!/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(url))throw new Error(`当前页签不是 eBay 刊登页（${url.slice(0,80)}），适用性只读刊登页`)
    const raw=await tab.view.webContents.executeJavaScript(this.buildFitmentReadScript(),true) as {hasBlock?:boolean;empty?:boolean;text?:string}|null
    return {url,hasBlock:Boolean(raw&&raw.hasBlock),empty:raw?Boolean(raw.empty):true,text:(raw&&raw.text)||''}
  }

  /** R3 固定档页内脚本：只按描述符操作现网控件并逐段回读；不点任何最终提交按钮。 */
  private buildSpecificsWriteScript(specificsRows:Array<{name:string;value:string;control:EbayItemSpecificSlot['control'];inferred?:boolean;evidence?:string}>):string{
    return `(async()=>{
        const __yanduSpecificsWrite=${JSON.stringify(specificsRows)};
        const clean=t=>(t||'').replace(/\\s+/g,' ').trim();
        const wait=ms=>new Promise(r=>setTimeout(r,ms));
        const scope=document.querySelector('.summary__attributes')||document;
        const fields=[...scope.querySelectorAll('.summary__attributes--field')];
        const rowOf=name=>{const want=String(name).toLowerCase();const scopeNow=document.querySelector('.summary__attributes')||document;const fieldsNow=[...scopeNow.querySelectorAll('.summary__attributes--field')];return fieldsNow.find(f=>{const control=f.querySelector('[name]');const raw=control?clean(control.getAttribute('name')):'';const own=raw.replace(/^(?:search-box-)?attributes[._-]?/i,'').toLowerCase();if(own&&(own===want||raw.toLowerCase()===want))return true;const label=f.querySelector('.summary__attributes--label');return Boolean(label)&&clean((label.innerText||label.textContent||'').split('\\n')[0]).replace(/\\s*\\*$/,'').toLowerCase()===want})};
        const optionText=el=>{const node=el.querySelector('.filter-menu__text')||el;const own=[...node.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('');return clean(own)||clean(node.textContent)};
        const setNative=(el,value)=>{const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype;const setter=Object.getOwnPropertyDescriptor(proto,'value').set;setter.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
        // 现网 specifics 默认折叠（「显示更多内容」/Show more），写前面行后还可能再折叠；
        // 不展开则靠后行不在 DOM，rowOf 查不到会被误报「页面没有该槽位」。
        const expandAll=async()=>{for(let i=0;i<4;i+=1){const scopeNow=document.querySelector('.summary__attributes')||document;const more=[...scopeNow.querySelectorAll('button,a')].find(el=>/显示更多内容|Show more/i.test(clean(el.textContent)));if(!more)return;more.click();await wait(600)}};
        // 物品详情区块异步分段渲染：刚进刊登页时靠后的行还没进 DOM，开写前先等它出行。
        for(let i=0;i<20;i+=1){if(document.querySelector('.summary__attributes--field'))break;await wait(500)}
        await expandAll();
        const out=[];
        for(const row of __yanduSpecificsWrite){
          let field=rowOf(row.name);
          // 查不到不等于页面没有：区块还在渲染时会短暂缺行，展开并重试多轮仍没有才报缺槽位。
          if(!field){for(let i=0;i<6&&!field;i+=1){await expandAll();await wait(800);field=rowOf(row.name)}}
          if(!field){out.push({name:row.name,settled:false,reason:'页面没有该槽位'});continue}
          try{
            if(row.control==='YESNO'){
              // V：推断行（inferred）若已有人工选中（任一 pill aria-pressed=true）不覆盖——五硬要求·不被覆盖。
              if(row.inferred&&[...field.querySelectorAll('button')].some(b=>b.getAttribute('aria-pressed')==='true')){out.push({name:row.name,settled:false,reason:'已有人工选中，不覆盖'});continue}
              const pillOf=()=>[...field.querySelectorAll('button')].find(b=>clean(b.textContent).toLowerCase()===row.value.toLowerCase());
              const pill=pillOf();
              if(!pill){out.push({name:row.name,settled:false,reason:'页面没有该 Yes/No 选项'});continue}
              // 药丸选中态异步落定（实测可超过 400ms）：已选中直接判落定；点击后轮询回读，不再单读一次判死。
              let pressed=pill.getAttribute('aria-pressed')==='true';
              if(!pressed){
                pill.click();
                for(let i=0;i<10;i+=1){await wait(400);const now=pillOf();if(now&&now.getAttribute('aria-pressed')==='true'){pressed=true;break}}
              }
              out.push({name:row.name,settled:pressed,reason:pressed?'':'点击后未落定'})
            } else if(row.control==='TEXT'||row.control==='TEXTAREA'){
              const input=field.querySelector('input.textbox__control,textarea.textbox__control');
              if(!input){out.push({name:row.name,settled:false,reason:'页面没有输入框'});continue}
              setNative(input,row.value);await wait(300);
              const same=clean(input.value)===clean(row.value);
              out.push({name:row.name,settled:same,reason:same?'':'回读不一致'})
            } else {
              // I5：先在面板已渲染的候选里按原文点（读取时捕获的那一页），点不到再走面板检索框按名搜；
              // 多选形（MENU_MULTI）把值按逗号拆成多段逐段点选；写完关面板并回读落定。
              // J3：面板与候选都认本行 field 里的那一个；列表未点开就已挂好，所以自行输入项（没有列表）
              // 连面板都不开，直接点名跳过——绝不在 eBay 页里派发回车，避免误触整页提交。
              const menu=field.querySelector('button.se-expand-button__button');
              if(!menu){out.push({name:row.name,settled:false,reason:'页面没有菜单控件'});continue}
              // 面板按实际开合状态判断：已开就不要再 click（否则会把它关掉，点到隐藏选项无效）。
              const ensureOpen=async()=>{let p=field.querySelector('.se-filter-menu-button__menu-container');if(!p||!p.getClientRects().length){menu.click();await wait(700);p=field.querySelector('.se-filter-menu-button__menu-container')}return p};
              const panel=await ensureOpen();
              if(!panel){out.push({name:row.name,settled:false,reason:'菜单面板没读到'});continue}
              const list=panel.querySelector('.filter-menu__items')||panel.querySelector('.menu__items');
              // 自行输入项（如 MPN）初始没有候选列表，但输入值后 eBay 动态给出「添加自定义值」候选；
              // 有输入框就交给下方 pick 的检索+自定义值路径，既无列表又无输入框才点名人工。
              if(!list&&!panel.querySelector('input[type="text"],input')){out.push({name:row.name,settled:false,reason:'此项无预设候选（eBay 自行输入），请在页面人工填写'});continue}
              const parts=row.control==='MENU_MULTI'?row.value.split(',').map(part=>clean(part)).filter(Boolean):[row.value];
              const findIn=(l,part)=>l?[...l.children].find(el=>optionText(el).toLowerCase()===part.toLowerCase())||null:null;
              const pick=async part=>{
                for(let attempt=0;attempt<2;attempt+=1){
                  const p=await ensureOpen();
                  const l=p?(p.querySelector('.filter-menu__items')||p.querySelector('.menu__items')):null;
                  let target=findIn(l,part);
                  if(!target&&p){
                    // 列表截断/搜索残留时靠检索框驱动：先清空再搜，等足远程检索再重查。
                    const inp=p.querySelector('input[type="text"],input[role="combobox"],input');
                    if(inp){setNative(inp,'');await wait(300);setNative(inp,part);await wait(1300);target=findIn(p.querySelector('.filter-menu__items')||p.querySelector('.menu__items'),part)}
                  }
                  if(target){
                    // 现网选项是 div[role=menuitemradio/menuitemcheckbox]，直接点选项节点；点完验 aria-checked，未选中重试。
                    target.click();await wait(400);
                    if(target.getAttribute('aria-checked')==='true')return {ok:true,custom:false};
                  }
                  // A3：候选里真没有这个值时（典型是品牌不在 eBay 品牌库里），面板会给出「添加自定义值<值>」按钮，
                  // 点它即可把原文真值落进去。全程不派发回车——回车会误触整页提交。
                  if(p){
                    const custom=[...p.querySelectorAll('button,a,[role="button"]')].find(el=>el.getClientRects().length&&/添加自定义值|add custom value/i.test(clean(el.textContent)));
                    if(custom){
                      custom.click();await wait(700);
                      const lAfter=p.querySelector('.filter-menu__items')||p.querySelector('.menu__items');
                      const added=lAfter?findIn(lAfter,part):null;
                      if(added&&added.getAttribute('aria-checked')==='true')return {ok:true,custom:false};
                      // 自定义值不在候选列表里，落定只认菜单按钮回读出的原文。
                      if(clean(menu.textContent).toLowerCase()===part.toLowerCase())return {ok:true,custom:true};
                    }
                  }
                }
                return {ok:false,custom:false};
              };
              let done=0;
              const customDone=[];
              for(const part of parts){const picked=await pick(part);if(!picked.ok)break;done+=1;if(picked.custom)customDone.push(part.toLowerCase())}
              // 落定读开面板时选项的 aria-checked（现网真选中态），绝不用整 field 文本 includes。
              const pNow=await ensureOpen();
              const lNow=pNow?(pNow.querySelector('.filter-menu__items')||pNow.querySelector('.menu__items')):null;
              const selected=lNow?[...lNow.children].filter(el=>el.getAttribute('aria-checked')==='true').map(optionText):[];
              if(pNow&&pNow.getClientRects().length){menu.click();await wait(300)}
              const settled=done===parts.length&&parts.every(part=>customDone.includes(part.toLowerCase())||selected.some(s=>s.toLowerCase()===part.toLowerCase()));
              out.push({name:row.name,settled,reason:settled?'':(done<parts.length?'候选里没有该值，且未能添加自定义值，请在页面人工填写':'回读未选中该值')})
            }
          }catch(error){out.push({name:row.name,settled:false,reason:'写入异常：'+(error&&error.message?error.message:'unknown')})}
        }
        return out;
      })()`
  }

  /**
   * B2：适用性写入页内脚本——同源 iframe 里的三个级联下拉（品牌/车型/年份）＋车款树勾选＋保存。
   * 任一步认不准就点取消（不写入）并回中文原因；只点适用性面板自己的按钮，绝不碰页面的最终提交。
   */
  private buildFitmentWriteScript(plan:EbayFitmentPlan):string{
    return String.raw`(async()=>{
      const __yanduFitment=${JSON.stringify(plan)};
      const clean=t=>(t||'').replace(/\s+/g,' ').trim();
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const frameOf=()=>document.querySelector('iframe[name="fitmentFrame"],div[data-testid="fitment-frame"] iframe');
      const cancelOut=async()=>{try{const frame=frameOf();const doc=frame&&frame.contentDocument;const cancel=doc&&doc.querySelector('button[name="cancel"]');if(cancel){cancel.click();await wait(400)}}catch(error){}};
      const fail=async reason=>{await cancelOut();return {ok:false,reason,selectedTrims:[]}};
      const entry=[...document.querySelectorAll('button[aria-label]')].find(el=>/适用性|compatib/i.test(el.getAttribute('aria-label')||''));
      if(!entry)return await fail('页面没有「适用性」编辑入口，请确认该类目支持适用性后人工填写');
      entry.click();
      let frame=null;
      for(let i=0;i<25;i+=1){await wait(400);frame=frameOf();if(frame&&frame.contentDocument&&frame.contentDocument.querySelector('button[role="combobox"]'))break}
      const doc=frame&&frame.contentDocument;
      if(!doc)return await fail('适用性面板没有打开（内嵌框架未就绪），请在页面人工填写适用性');
      const combos=()=>[...doc.querySelectorAll('button[role="combobox"]')].filter(el=>el.getClientRects().length);
      const comboFor=key=>{const all=combos();return all.find(el=>new RegExp('filter'+key+'-','i').test(el.id||''))||all[key-1]||null};
      const panelNode=combo=>{const root=combo&&combo.closest('.enhanced-select');return root?root.querySelector('.enhanced-select-options'):null};
      const panelFor=combo=>{const p=panelNode(combo);return p&&p.getClientRects().length?p:null};
      // 上一级选完后本下拉要异步拉候选才启用，一 disabled 就判失败会误报「下拉里没有该值」。
      const waitEnabled=async key=>{for(let i=0;i<25;i+=1){const c=comboFor(key);if(c&&!c.disabled)return c;await wait(400)}return comboFor(key)};
      const optionNodes=panel=>[...panel.querySelectorAll('li[data-index],li[title],[role="option"]')];
      const textOf=el=>clean(el.getAttribute('title')||el.textContent||'');
      const marked=el=>el.getAttribute('aria-selected')==='true'||el.getAttribute('aria-checked')==='true'||/\b(selected|checked|is-selected)\b/i.test(String(el.className||''));
      const pickOption=async(key,label)=>{
        const combo=await waitEnabled(key);
        if(!combo||combo.disabled)return false;
        // 面板只认本下拉自己的：选完上一级它那块面板不会自动关，取文档里第一个会把值输进上一层面板。
        let panel=panelFor(combo);
        if(!panel){combo.click();await wait(800);panel=panelFor(combo)}
        if(!panel)return false;
        const inp=panel.querySelector('input[type="text"],input[role="combobox"],input');
        if(inp){
          const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
          setter.call(inp,'');inp.dispatchEvent(new Event('input',{bubbles:true}));await wait(300);
          setter.call(inp,String(label));inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));await wait(1300);
        }
        const want=String(label).toLowerCase();
        const hit=optionNodes(panel).find(el=>textOf(el).toLowerCase()===want);
        if(!hit)return false;
        hit.click();await wait(600);
        // 勾选态与按钮文本都是异步落定的（实测 1500ms 后才回读得到），单读一次会把已选误判成没选上。
        let settled=false;
        for(let i=0;i<12;i+=1){
          const after=panelNode(combo);
          const again=after?optionNodes(after).find(el=>textOf(el).toLowerCase()===want):null;
          settled=Boolean(again&&marked(again))||clean(combo.textContent).toLowerCase().includes(want);
          if(settled)break;
          await wait(400);
        }
        // 选完关掉本下拉自己的面板，下一级才不会把值输进这一层。
        const pNow=panelFor(combo);if(pNow){combo.click();await wait(400)}
        return settled;
      };
      const makeApplied=await pickOption(1,__yanduFitment.make);
      if(!makeApplied)return await fail('eBay 品牌下拉里没有「'+__yanduFitment.make+'」，请在页面人工填写适用性');
      await wait(600);
      const modelApplied=await pickOption(2,__yanduFitment.model);
      if(!modelApplied)return await fail('eBay 车型下拉里没有「'+__yanduFitment.model+'」，请在页面人工填写适用性');
      await wait(600);
      const yearsApplied=[];
      for(const year of __yanduFitment.years){
        const ok=await pickOption(3,String(year));
        if(!ok)return await fail('eBay 年份下拉里没有「'+year+'」，请在页面人工填写适用性');
        yearsApplied.push(year);
        await wait(300);
      }
      // 年份选完后车款树异步拉取：没有展开按钮不等于加载完（0 节点时也没有按钮），先等节点出现。
      let allNodes=[];
      for(let i=0;i<25;i+=1){
        allNodes=[...doc.querySelectorAll('span.node-text[role="checkbox"]')].filter(el=>el.getClientRects().length);
        if(allNodes.length)break;
        await wait(600);
      }
      for(let pass=0;pass<6;pass+=1){
        const collapsed=[...doc.querySelectorAll('button.expand-collapse-button[aria-expanded="false"]')].filter(el=>el.getClientRects().length);
        if(!collapsed.length)break;
        for(const el of collapsed){el.click();await wait(250)}
        await wait(500);
      }
      allNodes=[...doc.querySelectorAll('span.node-text[role="checkbox"]')].filter(el=>el.getClientRects().length);
      // l1-text 是父节点（如 Jeep Wrangler 2018），可勾选的车款叶子是不带 l1-text 的 node-text。
      const leaves=allNodes.filter(el=>!String(el.className||'').includes('l1-text'));
      const pool=leaves.length?leaves:allNodes;
      const keywords=(__yanduFitment.trimKeywords||[]).map(k=>String(k).toLowerCase()).filter(Boolean);
      const targets=keywords.length?pool.filter(el=>keywords.every(k=>clean(el.textContent).toLowerCase().includes(k))):pool;
      const selectedTrims=[];
      for(const el of targets){
        if(el.getAttribute('aria-checked')!=='true'){el.click();await wait(250)}
        if(el.getAttribute('aria-checked')==='true')selectedTrims.push(clean(el.textContent));
      }
      if(!selectedTrims.length){
        const hint=keywords.length?'名称同时含「'+__yanduFitment.trimKeywords.join('」与「')+'」的':'可勾选的';
        return await fail('车款树里没有'+hint+'车款，请人工勾选后保存');
      }
      const save=doc.querySelector('button[name="save-vehicles"]');
      if(!save||save.disabled)return await fail('车款没有落定（保存按钮不可用），请人工勾选后保存');
      save.click();await wait(1500);
      const still=frameOf();
      if(still&&still.getClientRects().length&&still.contentDocument&&still.contentDocument.querySelector('button[name="save-vehicles"]'))return await fail('点了保存但适用性面板没有关闭，按未写入处理，请在页面人工核对');
      return {ok:true,reason:'',selectedTrims,makeApplied:__yanduFitment.make,modelApplied:__yanduFitment.model,yearsApplied};
    })()`
  }

  /**
   * B2：适用性读回页内脚本——只抄主页面「适用性」区块原文，一个控件都不点。
   * 有没有车辆只认区块里出现年份这一条线索，方向偏向「已有车辆」：宁可不动，也绝不覆盖页面已有选择。
   */
  private buildFitmentReadScript():string{
    return String.raw`(async()=>{
      const clean=t=>(t||'').replace(/\s+/g,' ').trim();
      const entry=[...document.querySelectorAll('button[aria-label]')].find(el=>/适用性|compatib/i.test(el.getAttribute('aria-label')||''));
      const host=document.querySelector('div[data-testid="fitment-frame"]');
      // 现网区块是 .smry.summary--fitments；summary__section/section 匹配不到时退 parentElement 只会拿到标题行。
      let block=entry?(entry.closest('.summary--fitments,[class*="summary__section"],section')||entry.parentElement):null;
      if(!block&&host)block=host.closest('.summary--fitments,[class*="summary__section"],section')||host.parentElement;
      if(!block)return {hasBlock:false,empty:true,text:''};
      const text=clean(block.innerText||block.textContent||'').slice(0,2000);
      // 已有车辆摘要只有计数没有年份（已添加 10 款适用车辆 / 10 compatible vehicles added.），计数与年份都认。
      const hasVehicles=/\b(?:19|20)\d{2}\b/.test(text)||/已添加\s*\d+\s*款适用车辆/.test(text)||/\d+\s+compatible vehicles added/i.test(text);
      return {hasBlock:true,empty:!hasVehicles,text};
    })()`
  }

  private buildFixedFillScript(targets:unknown[]):string{
    return String.raw`(async () => {
      const targets=${JSON.stringify(targets)};
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const visible=n=>Boolean(n&&n.getClientRects().length);
      const filledFields=[],skippedFields=[],warnings=[];
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'));
      const verification=/captcha|security check|verify it's you/i.test(clean(document.body?.innerText).slice(0,20000));
      const readSwitch=el=>el?(el.checked===true||el.getAttribute('aria-checked')==='true'):null;
      for(const t of targets){
        if(t.control==='condition-pill'){
          const summaryOk=()=>{const head=[...document.querySelectorAll('h2,h3,h4')].find(h=>clean(h.textContent)==='物品状况'||/^Condition$/i.test(clean(h.textContent)));if(!head)return false;let n=head;for(let i=0;i<6&&n;i++){n=n.parentElement;if(n&&[...n.querySelectorAll('.smry--value,[class*=fake-link]')].map(x=>clean(x.textContent)).includes(t.matcher))return true}return false};
          const pill=[...document.querySelectorAll('button.condition-recommendation-value')].find(b=>clean(b.textContent)===t.matcher&&visible(b));
          if(!pill){if(summaryOk())filledFields.push(t.label);else skippedFields.push(t.label+'（页面没有该状况选项）');continue}
          const on=pill.getAttribute('aria-pressed')==='true'||/selected|active/.test(pill.className);
          if(!on)pill.click();
          await wait(300);
          const now=[...document.querySelectorAll('button.condition-recommendation-value')].find(b=>clean(b.textContent)===t.matcher);
          const onNow=now&&(now.getAttribute('aria-pressed')==='true'||/selected|active/.test(now.className));
          if(onNow||summaryOk())filledFields.push(t.label);else skippedFields.push(t.label+'（点选后回读未确认）');
          continue;
        }
        if(t.control==='text-name'){
          let el=document.querySelector('input[name="'+CSS.escape(t.matcher)+'"]')||document.querySelector('input[name="quantity"]');
          if(!el){const lab=[...document.querySelectorAll('label,[class*="--label"]')].find(n=>clean(n.textContent)==='数量'||/^Quantity$/i.test(clean(n.textContent)));if(lab){el=lab.querySelector('input')||(lab.htmlFor?document.getElementById(lab.htmlFor):null)||((lab.closest('[class*="field"]')||lab.parentElement||document).querySelector('input'))}}
          if(!el||!visible(el)){skippedFields.push(t.label+'（当前页没有该输入框，保留原值）');continue}
          const want=clean(String(t.desired));
          // eBay 数量等自定义 textbox 只在 focus/blur 同步内部模型：只写 DOM value 会被保存草稿序列化回旧值
          const write=()=>{el.focus();Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set?.call(el,want);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('focusout',{bubbles:true}));el.blur()};
          write();
          await wait(300);
          if(clean(el.value)!==want){write();await wait(300)}
          if(clean(el.value)===want)filledFields.push(t.label);else skippedFields.push(t.label+'（写入后回读不一致）');
          continue;
        }
        if(t.control==='volume-pricing'){
          const el=document.querySelector('input[name="'+CSS.escape(t.matcher)+'"][role="switch"],input[name="'+CSS.escape(t.matcher)+'"][type="checkbox"]');
          if(!el||!visible(el)){skippedFields.push(t.label+'（当前页没有批量折扣开关，保留原值）');continue}
          const want=Boolean(t.desired);
          if(readSwitch(el)!==want)el.click();
          await wait(400);
          const onNow=readSwitch(el)===true;
          if(onNow!==want){skippedFields.push(t.label+'（开关回读未落定）');continue}
          if(!want){filledFields.push(t.label);continue}
          const tiers=t.tiers||{};
          const tierNames=['tierRate2','tierRate3','tierRate4'];
          let tierOk=true;
          for(let i=0;i<tierNames.length;i++){
            const name=tierNames[i];
            const sel=document.querySelector('select[name="'+name+'"]');
            if(!sel)continue;
            const wantV=String(tiers[String(i+2)]||'');
            if(!wantV||clean(sel.value)===wantV)continue;
            // eBay 批量折扣是自定义 listbox（select 仅 listbox__native fallback）：合成写原生 select
            // 不更新组件状态与下一档可选区间，须点可见按钮+选项，按 2→3→4 顺序联动刷新
            let root=sel;for(let d=0;d<5&&root;d++){root=root.parentElement;if(root&&/listbox-button/.test(root.className))break}
            let clicked=false;
            if(root){const btn=root.querySelector('button');if(btn){btn.click();await wait(250);const opt=[...root.querySelectorAll('[role="option"]')].find(o=>o.textContent.replace(/selected/gi,'').replace(/%/g,'').trim()===wantV);if(opt){opt.click();await wait(300);clicked=true}}}
            if(!clicked){Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value')?.set?.call(sel,wantV);sel.dispatchEvent(new Event('change',{bubbles:true}));await wait(200)}
            const after=clean((document.querySelector('select[name="'+name+'"]')||{}).value);
            if(after!==wantV)tierOk=false;
          }
          if(tierOk)filledFields.push(t.label);else skippedFields.push(t.label+'（开关已开但折扣档位未落定）');
          continue;
        }
        if(t.control==='switch-name'||t.control==='switch-aria'||t.control==='switch-section'){
          let el=null;
          if(t.control==='switch-name')el=document.querySelector('input[name="'+CSS.escape(t.matcher)+'"][role="switch"],input[name="'+CSS.escape(t.matcher)+'"][type="checkbox"]');
          else if(t.control==='switch-aria')el=document.querySelector('input[role="switch"][aria-label="'+CSS.escape(t.matcher)+'"]');
          else{const head=[...document.querySelectorAll('h2,h3,h4')].find(h=>clean(h.textContent)===t.matcher&&visible(h));if(head){let n=head;for(let i=0;i<6&&n&&!el;i++){n=n.parentElement;if(n)el=[...n.querySelectorAll('input[role="switch"]')].find(visible)}}}
          if(!el||!visible(el)){skippedFields.push(t.label+'（当前页没有该开关，保留原值）');continue}
          const want=Boolean(t.desired);
          if(readSwitch(el)!==want)el.click();
          await wait(300);
          if(readSwitch(el)===want){
            let rateOk=true;
            if(t.control==='switch-aria'&&t.matcher==='切换为常规'&&want&&t.rate){
              await wait(400);
              const rateEl=document.querySelector('input[name="adRate"]');
              if(rateEl){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set?.call(rateEl,String(t.rate));rateEl.dispatchEvent(new Event('input',{bubbles:true}));rateEl.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);rateOk=clean(rateEl.value)===clean(String(t.rate))}
            }
            if(rateOk)filledFields.push(t.label);else skippedFields.push(t.label+'（开关已开但广告费率未落定）');
          }else skippedFields.push(t.label+'（开关回读未落定）');
          continue;
        }
        if(t.control==='combobox'){
          const combo=document.querySelector('input[role="combobox"][name="'+CSS.escape(t.matcher)+'"]');
          if(!combo||!visible(combo)){skippedFields.push(t.label+'（当前页没有该政策控件）');continue}
          const want=clean(t.optionText||'');
          const listId=clean(combo.getAttribute('aria-controls')||'');
          combo.click();await wait(300);
          const list=listId?document.getElementById(listId):null;
          const hit=list?[...list.querySelectorAll('[role="option"]')].filter(n=>clean(n.textContent)===want):[];
          if(hit.length!==1){skippedFields.push(t.label+'（选项未唯一命中，保留原值）');continue}
          hit[0].click();await wait(450);
          const listNow=listId?document.getElementById(listId):null;
          const sel=listNow?[...listNow.querySelectorAll('[role="option"]')].filter(n=>n.getAttribute('aria-selected')==='true').map(n=>clean(n.textContent)):[];
          if(clean(combo.value)===want&&sel.includes(want))filledFields.push(t.label);else skippedFields.push(t.label+'（点选后回读未落定）');
          continue;
        }
        if(t.control==='preferences'){
          const nodes=[...document.querySelectorAll('h2,h3,h4,button')];
          const hi=nodes.findIndex(n=>/^H[234]$/.test(n.tagName)&&clean(n.textContent)==='偏好设置');
          let edit=null;
          if(hi>=0){for(let i=hi+1;i<nodes.length;i++){const n=nodes[i];if(/^H[234]$/.test(n.tagName)&&clean(n.textContent)!=='您的设置')break;if(n.tagName==='BUTTON'&&(/编辑/.test(clean(n.textContent))||/编辑/.test(clean(n.getAttribute('aria-label')))||/summary__header-edit-button/.test(String(n.className)))){edit=n;break}}}
          if(!edit){skippedFields.push(t.label+'（偏好设置编辑入口不在当前页，保留原值）');continue}
          edit.click();await wait(800);
          const dlg=[...document.querySelectorAll('[role="dialog"],[class*=lightbox],[class*=modal]')].find(d=>visible(d)&&/物品所在地|退货政策|您的设置/.test(clean(d.textContent)));
          if(!dlg){skippedFields.push(t.label+'（偏好弹窗未打开，保留原值）');continue}
          let ok=false;
          if(t.matcher==='returnPolicyId'){
            const combo=dlg.querySelector('input[role="combobox"][name="returnPolicyId"]')||[...dlg.querySelectorAll('input[role="combobox"]')].find(visible);
            if(combo){combo.click();await wait(300);const lid=clean(combo.getAttribute('aria-controls')||'');const list=lid?document.getElementById(lid):null;const hit=list?[...list.querySelectorAll('[role="option"]')].filter(n=>clean(n.textContent).includes('('+t.desired+')')):[];if(hit.length===1){hit[0].click();ok=true}}
          }else{
            const byLabel=(re)=>[...dlg.querySelectorAll('input')].find(el=>visible(el)&&re.test(clean(el.getAttribute('aria-label')||'')+clean(el.closest('label,[class*=field]')?.textContent||'')+clean(el.name)));
            const setVal=(el,v)=>{if(!el)return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set?.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return clean(el.value)===clean(v)};
            if(t.matcher==='postalCode'){ok=setVal(byLabel(/邮政编码|邮编|postal|zip/i),String(t.desired))}
            else{
              const inner=(String(t.desired).match(/\(([^)]+)\)/)||[])[1]||String(t.desired);
              const country=inner.split(/，|,/).pop().trim();
              const idx=inner.lastIndexOf(country);
              const city=(idx>=0?inner.slice(0,idx):inner).replace(/[，,]\s*$/,'').trim();
              const cityEl=byLabel(/县\/市\/州\/省|县\/市|城市|city/i);const countryEl=byLabel(/国家或地区|国家|country/i);
              let okc=true;
              if(cityEl)okc=setVal(cityEl,city)&&okc;
              if(countryEl)okc=setVal(countryEl,country)&&okc;
              ok=okc&&Boolean(cityEl||countryEl);
              if(!ok)ok=setVal(byLabel(/所在地|location/i),String(t.desired));
            }
          }
          const save=[...dlg.querySelectorAll('button')].find(b=>/保存|Save|应用|Apply|完成|Done/.test(clean(b.textContent)));
          if(save)save.click();
          await wait(600);
          if(ok)filledFields.push(t.label);else skippedFields.push(t.label+'（偏好弹窗内未写入成功，保留原值）');
          continue;
        }
        skippedFields.push(t.label+'（未知控件形）');
      }
      document.getElementById('__cross_border_local_revision_guard')?.remove();
      return {url:location.href,login,verification,filledFields:[...new Set(filledFields)],skippedFields:[...new Set(skippedFields)],warnings};
    })()`
  }

  private buildRevisionFillScript(payload:Record<string,unknown>,targets:unknown[],policyPlan:unknown[],storePlan:unknown=null):string{
    return String.raw`(async () => {
      const desired=${JSON.stringify(payload)};
      const targets=${JSON.stringify(targets)};
      const policyPlan=${JSON.stringify(policyPlan)};
      const storePlan=${JSON.stringify(storePlan)};
      const clean=value=>(value||'').replace(/\s+/g,' ').trim();
      const wait=ms=>new Promise(resolve=>setTimeout(()=>resolve(),ms));
      const namesOf=list=>{const unique=[...new Set(list)];return unique.length?unique.join('、'):'无'};
      const visible=node=>Boolean(node&&node.getClientRects().length&&!node.disabled);
      const bodyText=clean(document.body?.innerText).slice(0,40000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      const allFields=[...document.querySelectorAll('input,textarea,select,[contenteditable="true"]')];
      const fields=allFields.filter(visible);
      const labelFor=field=>{const explicit=field.id?document.querySelector('label[for="'+CSS.escape(field.id)+'"]'):null;return clean(explicit?.textContent||field.closest('label')?.textContent||field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||field.id)};
      const find=(patterns,selectors='')=>{if(selectors){const direct=document.querySelector(selectors);if(visible(direct))return direct}return fields.find(field=>patterns.some(pattern=>pattern.test(labelFor(field)+' '+(field.name||'')+' '+(field.id||''))))};
      const setValue=(field,value)=>{if(!field||value===undefined||value===null||value==='')return false;if(field.type==='checkbox'){const checked=Boolean(value);if(field.checked!==checked){field.click()}return true}if(field.tagName==='SELECT'){const normalized=clean(String(value)).toLowerCase();const option=[...field.options].find(item=>clean(item.value).toLowerCase()===normalized||clean(item.textContent).toLowerCase()===normalized);if(!option)return false;field.value=option.value}else if(field.isContentEditable){field.textContent=String(value);field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:String(value)}))}else{const proto=field.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')?.set?.call(field,String(value))}field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));field.dispatchEvent(new Event('blur',{bubbles:true}));return true};
      const filledFields=[],skippedFields=[],policyPending=[],warnings=[];
      const fill=(label,field,value)=>{if(setValue(field,value))filledFields.push(label);else if(value!==undefined&&value!==null&&String(value).trim())skippedFields.push(label)};
      const titleField=find([/^(item |listing )?title\b/i,/物品标题|商品标题|刊登标题/], 'input[name="title"],input[id="title"]');
      const selectByPolicyId=(field,policyId)=>{if(!field||field.tagName!=='SELECT')return false;const want=clean(String(policyId||''));if(!/^\d+$/.test(want))return false;const option=[...field.options].find(item=>clean(item.value)===want||clean(item.textContent).includes('('+want+')'));if(!option)return false;field.value=option.value;field.dispatchEvent(new Event('change',{bubbles:true}));field.dispatchEvent(new Event('blur',{bubbles:true}));return true};
      for(const target of targets){
        if(desired[target.key]===undefined)continue;
        if(target.key==='description'){
          const field=allFields.find(node=>node.tagName==='TEXTAREA'&&/description|详情|描述/i.test(labelFor(node)))||fields.find(node=>node.isContentEditable&&/description|详情|描述/i.test(labelFor(node)));
          fill('描述',field,desired.description);
          continue;
        }
        // 政策三项只走主进程算好的计划：编号→本页选项显示文本已在 TS 侧比对，页内不再拿编号去猜下拉。
        // 现网控件是 input[role=combobox]（框里显示「名称 + 在架数」，编号既写不进去也不算选中），所以按模型的控件名定位 combobox，
        // 在它 aria-controls 的列表里找整串文本唯一命中的 [role=option] 并点它；命中 0 条或多条一律终局跳过（歧义时点中哪条是赌）。
        // A4 真机取证（2026-11-08，草稿 5304902945021）：点完当场读 value 一定为真，但页面加载期的重渲染会在几百毫秒后
        // 把控件按草稿原值刷回去，当场回读就是把没改的政策报成已填。现网时序是 value 同步变、aria-selected 300–400ms 后落定，
        // 所以这里等一次再从 DOM 重查「当前选中项」，两项都对得上才算填上；对不上记 skipped 并记 policyPending，交给主进程重跑。
        // 若这页仍是老式 <select> 就按编号走既有路径（该路径点不上就是终局跳过，绝不进 pending 让主进程空转）。最终提交按钮一律不碰。
        if(target.byPolicyId){
          const plan=policyPlan.find(item=>item.key===target.key);
          if(!plan)continue;
          const combo=document.querySelector('input[role="combobox"][name="'+CSS.escape(plan.anchor)+'"]');
          if(combo){const want=clean(plan.optionText);const listId=clean(combo.getAttribute('aria-controls')||'');const list=listId?document.getElementById(listId):null;const hit=list?[...list.querySelectorAll('[role="option"]')].filter(node=>clean(node.textContent)===want):[];if(hit.length===1){hit[0].click();await wait(450);const listNow=listId?document.getElementById(listId):null;const selectedNow=listNow?[...listNow.querySelectorAll('[role="option"]')].filter(node=>node.getAttribute('aria-selected')==='true').map(node=>clean(node.textContent)):[];if(clean(combo.value)===want&&selectedNow.includes(want))filledFields.push(target.label);else{skippedFields.push(target.label);policyPending.push(target.label)}}else skippedFields.push(target.label)}
          else if(!selectByPolicyId(document.querySelector('select[name="'+CSS.escape(plan.anchor)+'"]'),plan.policyId))skippedFields.push(target.label);
          else filledFields.push(target.label);
          continue;
        }
        const field=find(target.patterns.map(source=>new RegExp(source,'i')),target.selectors);
        // 命中的是勾选框一律算「跳过」绝不点击：eBay 的「按现状出售 / 同意条款」类复选框标签可能正撞中 数量/所在地/自定义编号 的模式，而计划只授权写文本与下拉值，改动页面勾选态属未经授权的变更（重试 20 次还会把勾上去的框永远留在页面上）。
        if(field&&field.type==='checkbox'){skippedFields.push(target.label);continue}
        fill(target.label,field,desired[target.key]);
      }
      // 店铺类别：值按钮开 #dialog-sidepane 弹窗，radio 组按本地类目ID唯一命中才点，点「完成」后回读值按钮落定才算填；
      // 命不中/回读不落定一律关闭弹窗保留原值并点名跳过（2026-11-24 隔离克隆现网取证：radio value=类目ID、label=类目名）。
      if(storePlan){
        const band=document.querySelector('button[name="primaryStoreCategoryId"]');
        if(!band)skippedFields.push('店铺类别（本页没有店铺类别控件）');
        else if(clean(band.textContent)===clean(storePlan.categoryName))filledFields.push('店铺类别');
        else{
          band.click();await wait(700);
          let dialog=document.getElementById('dialog-sidepane');
          if(!dialog||dialog.getAttribute('aria-hidden')!=='false'){await wait(700);dialog=document.getElementById('dialog-sidepane')}
          const open=dialog&&dialog.getAttribute('aria-hidden')==='false'?dialog:null;
          const radio=open?[...open.querySelectorAll('input[type="radio"][name="primaryStoreCategoryId"]')].find(node=>clean(node.value)===clean(storePlan.categoryId)):null;
          if(!radio){open?.querySelector('button.lightbox-dialog__close')?.click();skippedFields.push('店铺类别（本页选项没有类目ID '+storePlan.categoryId+'，保留原值）')}
          else{
            radio.click();await wait(350);
            const done=[...open.querySelectorAll('button')].find(node=>clean(node.textContent)==='完成'||clean(node.textContent)==='Done');
            done?.click();await wait(700);
            const bandNow=document.querySelector('button[name="primaryStoreCategoryId"]');
            if(bandNow&&clean(bandNow.textContent)===clean(storePlan.categoryName))filledFields.push('店铺类别');
            else{document.getElementById('dialog-sidepane')?.querySelector('button.lightbox-dialog__close')?.click();skippedFields.push('店铺类别（已点选但回读未落定，按未填处理）')}
          }
        }
      }
      const submitButtonDetected=[...document.querySelectorAll('button,input[type="submit"],a[role="button"]')].filter(visible).some(node=>/^(submit|publish|list it|revise it|update listing|save changes|modify|提交|发布|修改|确认修改|更新刊登)/i.test(clean(node.textContent||node.value||node.getAttribute('aria-label'))));
      if(desired.localImageCount)warnings.push('本地已保存 '+desired.localImageCount+' 张图片；为防止误覆盖线上媒体，图片仍需在本页人工核对。');
      warnings.push('本次填写：'+namesOf(filledFields)+'；未写入：'+namesOf(skippedFields)+'。图片、类目与业务政策内容仍需在页面人工核对，且本次尚未提交，最终修改仍由您在 eBay 页面点击确认。');
      document.getElementById('__cross_border_local_revision_guard')?.remove();
      const reason=/(?:lstng|sl)\/error\?reason=([^&]*)/.exec(location.href)?.[1]||'';
      const errorPage={detected:Boolean(reason)||/well, this is embarrassing/i.test(bodyText),reason:(()=>{try{return decodeURIComponent(reason.replace(/%25/g,'%'))}catch{return reason}})()};
      return {url:location.href,login,verification,errorPage,ready:Boolean(titleField),filledFields:[...new Set(filledFields)],skippedFields:[...new Set(skippedFields)],policyPending:[...new Set(policyPending)],warnings,submitButtonDetected};
    })()`
  }

  async prepareEbayLocalProductRevision(accountId:string,product:EbayLocalProduct,specificsSection?:EbayItemSpecificsSection|null,reuseTabId?:string):Promise<EbayLocalRevisionPreparationResult> {
    const snapshot=product.snapshot
    const listing=snapshot.sourceListing
    const details=snapshot.details
    // 路由判定交给 shared 纯函数：货盘来源的 listingId 是 PALLET-<warehouseProductId>（本地溯源标记，不是 eBay 编号），
    // 拼进 ReviseItem 只会被 eBay 拒成 lstng/error?reason=createOrGetDraft:…:XS_PROMISE_REJECTED。
    // 三条 URL 形态（修改页 / 按真叶类目直入首次刊登 / 新建刊登首页）都来自 2026-11-08 现网取证。
    const target=resolveEbayListingTargetForProduct(product)
    const routeLabel=target.kind==='revise'?'本地版本待确认':target.kind==='add'?'首次刊登待确认':'新建刊登'
    // 重建续作复用第一次的页签：一次「eBay保存发布」只留一个刊登页签，不残留空的新草稿页（2026-12-12 双页签根因）
    const reuse=reuseTabId?this.detailTabs.get(reuseTabId):undefined
    let tabId:string
    if(reuse&&!reuse.view.webContents.isDestroyed()&&reuse.scopeId===accountId){
      tabId=reuse.id
      reuse.title=`${product.title.slice(0,42)} · ${routeLabel}`
      this.browserVisible=true;this.active='web';this.activeTabId=tabId;this.credentialDomains=EBAY_SITE_ROOT_DOMAINS;this.attachView(reuse.view);this.emitTabs()
      await this.loadEbayWithDirectFallback(reuse.view.webContents,target.toString(),'eBay 新标签页')
    }else{
      tabId=await this.newEbayTab(accountId,`${product.title.slice(0,42)} · ${routeLabel}`,target.url)
    }
    const tab=this.detailTabs.get(tabId)
    if(!tab)throw new Error('未能创建 Seller Hub 修改页面')
    if(target.kind==='prelist') {
      // 「List an item」首页本来就没有刊登字段：只确认落地，绝不跑灌字段脚本，也不谎报填了几项。
      const probe=String.raw`(() => {
        const clean=value=>(value||'').replace(/\s+/g,' ').trim();
        const bodyText=clean(document.body?.innerText).slice(0,20000);
        const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
        const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
        const reason=/(?:lstng|sl)\/error\?reason=([^&]*)/.exec(location.href)?.[1]||'';
        const errorPage={detected:Boolean(reason)||/well, this is embarrassing/i.test(bodyText),reason:decode(reason)};
        const searchBox=[...document.querySelectorAll('input')].some(input=>/brand, model|enter brand|关键词|商品词/i.test(clean(input.placeholder+' '+input.name+' '+input.id)));
        return {url:location.href,login,verification,errorPage,ready:searchBox||/list an item|start listing|新建刊登/i.test(clean(document.title)+' '+bodyText)};
        function decode(raw){try{return decodeURIComponent(raw.replace(/%25/g,'%'))}catch{return raw}}
      })()`
      let probeResult:{url:string;login:boolean;verification:boolean;ready:boolean;errorPage:{detected:boolean;reason:string}}={url:target.url,login:false,verification:false,ready:false,errorPage:{detected:false,reason:''}}
      for(let attempt=0;attempt<20;attempt+=1){
        probeResult=await tab.view.webContents.executeJavaScript(probe,true) as typeof probeResult
        if(probeResult.login)throw new Error('eBay 登录会话已失效，请先完成登录')
        if(probeResult.errorPage.detected)throw new Error(`eBay 把这次打开拒成了错误页（${probeResult.errorPage.reason||'原因未给出'}），未写入任何字段。${target.note}`)
        if(probeResult.ready)break
        await this.sleep(750)
      }
      if(!probeResult.ready)throw new Error(`eBay「List an item」新建刊登首页尚未加载出来。${target.note}`)
      return {reviseUrl:probeResult.url,routeKind:target.kind,routeNote:target.note,filledFields:[],skippedFields:[],warnings:[target.note],submitButtonDetected:false,preparedAt:new Date().toISOString(),tabId}
    }
    // 缺陷 (a)：现网政策控件是 input[role=combobox]，框里只认「名称 + 在架数」，把政策编号写进去既显示不对也不算选中。
    // 所以先把 APP 存的政策编号换成本页模型里那条选项的显示文本（映射全在 TS 侧，见 ebayPolicyFillPlan），
    // 页面只按文本点中唯一的 [role=option]。模型原文跟页面 HTML 一起来，读一次就有；
    // 读不到就放弃这条路：政策一项都不动，并如实点名要人工核对，绝不抛错打断「准备发布」，也不空转重试把这一步拖成 4 秒。
    const modelRead = await tab.view.webContents.executeJavaScript(READ_EBAY_POLICY_MODELS_SCRIPT,true) as {policyModels?:Record<string,string>}
    const modelRaw = modelRead?.policyModels||{}
    const policyModels:Partial<Record<EbayPolicyModelField,EbayPolicyModelChoices>>={}
    for(const field of EBAY_POLICY_MODEL_FIELDS){
      const parsed=parseEbayPolicyModelChoices(modelRaw[field]||'')
      if(parsed.controlName||parsed.options.length)policyModels[field]=parsed
    }
    const policyPlan=ebayPolicyFillPlan(details,policyModels)
    const policyWarnings=(()=>{
      const unmatched=EBAY_LOCAL_FILL_TARGETS.filter(item=>{
        if(!item.byPolicyId||policyPlan.some(plan=>plan.key===item.key))return false
        return /^\d+$/.test(String(details[item.key as EbayPolicyModelField]||'').trim())
      }).map(item=>item.label)
      return unmatched.length?[`${unmatched.join('、')}：APP 记的政策编号在本次页面的政策选项里没找到（政策可能已删除或换了店铺），该字段保留 eBay 线上原值，请在页面人工核对`] : []
    })()
    // 标题/价格沿用「存档 details 优先、线上刊登原值兜底」的既有口径（主进程完成度读数同方向）；
    // 其余字段只认 snapshot.details：APP 没记录就不进 payload，页面保留 eBay 线上原值（Task 8 裁定）。
    const payload={
      ...ebayLocalFillPayload(details,{title:listing.title,price:listing.price}),
      localImageCount:snapshot.media.filter(item=>item.downloadStatus==='DOWNLOADED'&&item.localPath).length
    }
    // 目标表序列化：RegExp 过不去 executeJavaScript，只带 .source 源串，页内再用 new RegExp(source,'i') 重建（标志位丢了就是真页面静默不命中）
    const targets=EBAY_LOCAL_FILL_TARGETS.map(target=>({...target,patterns:target.patterns.map(pattern=>pattern.source)}))
    const storePlan=ebayStoreCategoryFillPlan(product)
    const script=this.buildRevisionFillScript(payload,targets,policyPlan,storePlan)

    let result:{url:string;login:boolean;verification:boolean;errorPage:{detected:boolean;reason:string};ready:boolean;filledFields:string[];skippedFields:string[];policyPending:string[];warnings:string[];submitButtonDetected:boolean}={url:target.url,login:false,verification:false,errorPage:{detected:false,reason:''},ready:false,filledFields:[],skippedFields:[],policyPending:[],warnings:[],submitButtonDetected:false}
    // 政策点了没落定（policyPending 非空）时把同一段脚本再跑一遍：越晚的页面越不会再被重渲染刷回去，这是 A2 真机取证到的失效窗口。
    // 上限 6 轮（约 4 秒）后按「未填」收单并如实点名，绝不为等一个控件把「准备发布」拖成无限轮询，也绝不因为点过就当已填。
    const POLICY_SETTLE_MAX_ATTEMPTS=6
    for(let attempt=0;attempt<20;attempt+=1){result=await tab.view.webContents.executeJavaScript(script,true) as typeof result;if(result.login)throw new Error('eBay 登录会话已失效，请先完成登录');if(result.verification)throw new Error('eBay 要求安全验证，请人工完成后重试');if(result.errorPage.detected){if(product.publishRef)return {reviseUrl:result.url,routeKind:target.kind,routeNote:target.note,filledFields:[],skippedFields:[],warnings:[],submitButtonDetected:false,preparedAt:new Date().toISOString(),tabId,publishRef:null,reusedRef:true,refDeleted:true};throw new Error(`eBay 把这次打开拒成了错误页（${result.errorPage.reason||'原因未给出'}），未写入任何字段。${target.note}`);}if(result.ready&&result.submitButtonDetected&&(!result.policyPending.length||attempt+1>=POLICY_SETTLE_MAX_ATTEMPTS))break;await this.sleep(750)}
    // 草稿在 eBay 侧被删除后 continue URL 会重定向到在售/草稿列表/概览页（非错误页），旧探测只认错误页漏判→
    // 二次点击「草稿发布」停在列表页不重发。列表页落地＋复用 draft ref 即判 refDeleted，交 main 清引用后重建新草稿。
    if(!result.ready && product.publishRef?.kind==='draft' && /\/sh\/lst\/(?:active|drafts|unsold)|\/sh\/ovw/.test(result.url)) {
      return {reviseUrl:result.url,routeKind:target.kind,routeNote:target.note,filledFields:[],skippedFields:[],warnings:['eBay 侧草稿已删除（落地为列表页），清引用后重建新草稿'],submitButtonDetected:false,preparedAt:new Date().toISOString(),tabId,publishRef:null,reusedRef:true,refDeleted:true}
    }
    if(!result.ready)throw new Error(target.kind==='revise'?'Seller Hub 修改页尚未加载出标题字段，请确认商品仍在线后重试':`eBay 首次刊登页尚未加载出标题字段，请稍后重试或在页面人工填写。${target.note}`)
    // 续作校验：既有草稿号必须还在。落地成另一条草稿说明这次开页另起了新草稿——立即中止，
    // 不让它在 eBay 草稿栏长成第二条同标题草稿（2026-12-03 重复草稿根因）。
    const landedRef=ebayPublishRefFromUrl(result.url)
    if(product.publishRef?.kind==='draft'&&product.publishRef.id&&landedRef?.kind==='draft'&&landedRef.id!==product.publishRef.id){
      this.closeTab(tabId)
      throw new Error(`eBay 没有续作既有草稿 ${product.publishRef.id}（本次落地为另一条草稿 ${landedRef.id}）。为避免同一产品在草稿栏出现重复草稿，已中止本次发布；请到 eBay 草稿栏人工确认并清理重复草稿后再重试。`)
    }
    const policyPendingWarnings=result.policyPending.length?[`${result.policyPending.join('、')}：已在页面点选该政策，但回读时控件又回到了草稿原值（eBay 在页面加载完成时重渲染了政策控件），已按未填处理、未计入已填，请在页面人工核对后重做`] : []
    // E 批其一：本地媒体写进 PHOTOS & VIDEO 上传控件（与视频链路同款的 debugger 选文件通道，零新 API）。
    // 写完回读现网缩略图计数落定才记 filled；setFileInputFiles 返回不等于 eBay 收下了图。
    const mediaPlan=planEbayUploadMedia((snapshot?.media??[]) as EbayUploadMediaPlanRow[])
    let mediaCount=0
    // 清单为空但快照确有图片行时必须点名：整段跳过会让刊登页停在 0/25 而用户看不到任何原因
    const pendingImageRows=((snapshot?.media??[]) as EbayUploadMediaPlanRow[]).filter(row=>row.mediaType==='IMAGE')
    if(!mediaPlan.images.length&&!mediaPlan.videos.length&&pendingImageRows.length){
      result.warnings.push(`图片未写入：${pendingImageRows.length} 张商品图还没有可用的本机文件（下载未完成或已失败），请在发布编辑器点「重新下载失败图片」或手工上传后再点「eBay保存发布」`)
      result.skippedFields.push('图片与视频')
    }
    const debuggerApi=tab.view.webContents.debugger
    if((mediaPlan.images.length||mediaPlan.videos.length)&&debuggerApi&&typeof debuggerApi.isAttached==='function'){
      const attachedHere=!debuggerApi.isAttached()
      try{
        if(attachedHere)debuggerApi.attach('1.3')
        const readCount=async()=>Number(await tab.view.webContents.executeJavaScript(`(()=>{const m=(document.body&&document.body.innerText||'').match(/(\\d+)\\s*\\/\\s*25/);return m?Number(m[1]):0})()`,true))||0
        // 幂等同步：草稿已有媒体先清空再写。重复 prepare 曾把媒体累积到 42/25，超上限后 eBay 撤掉
        // 图片输入框、只剩 video-only 口，旧逻辑把图片灌进视频口 → 破图＋视频失败。清空后按 accept 分流。
        const sync=planEbayMediaSync(await readCount(),mediaPlan.images.length)
        if(sync.clearExisting){
          for(let round=0;round<6;round+=1){
            const removed=await tab.view.webContents.executeJavaScript(`(()=>{const btns=[...document.querySelectorAll('button,[role=button],a')].filter(n=>/删除第\\s*\\d+\\s*(张图片|个视频)/.test((n.getAttribute&&n.getAttribute('aria-label'))||''));btns.forEach(b=>b.click());return btns.length})()`,true) as number
            await this.sleep(900)
            if(!removed)break
            if(await readCount()===0)break
          }
        }
        const documentResult=await debuggerApi.sendCommand('DOM.getDocument',{depth:-1,pierce:true}) as {root:{nodeId:number}}
        const inputs=await debuggerApi.sendCommand('DOM.querySelectorAll',{nodeId:documentResult.root.nodeId,selector:'input[type="file"]'}) as {nodeIds:number[]}
        let imageNodeId=0
        let videoNodeId=0
        for(const nodeId of inputs.nodeIds||[]){
          const described=await debuggerApi.sendCommand('DOM.describeNode',{nodeId}) as {node:{attributes?:string[]}}
          const attrs=described.node.attributes||[]
          const acceptIndex=attrs.indexOf('accept')
          const kind=classifyMediaInputAccept(acceptIndex>=0?attrs[acceptIndex+1]:'')
          if(!imageNodeId&&(kind==='image'||kind==='both'))imageNodeId=nodeId
          if(!videoNodeId&&(kind==='video'||kind==='both'))videoNodeId=nodeId
        }
        if(mediaPlan.images.length&&imageNodeId){
          await debuggerApi.sendCommand('DOM.setFileInputFiles',{nodeId:imageNodeId,files:mediaPlan.images.map(item=>item.localPath)})
        }else if(mediaPlan.images.length){
          result.warnings.push('图片未写入：当前刊登页没有图片上传口（可能媒体超上限或页面未就绪），请先在页面移除多余媒体后重试')
        }
        if(mediaPlan.videos.length&&videoNodeId){
          await debuggerApi.sendCommand('DOM.setFileInputFiles',{nodeId:videoNodeId,files:mediaPlan.videos.map(item=>item.localPath)})
        }else if(mediaPlan.videos.length){
          result.warnings.push('视频未写入：当前刊登页没有视频上传口')
        }
        for(let attempt=0;attempt<15;attempt+=1){
          await this.sleep(1000)
          mediaCount=await readCount()
          if(mediaCount>=mediaPlan.images.length)break
        }
      }catch(error){
        console.warn('[ebay-fill-media] 图片自动选择失败：',error instanceof Error?error.message:error)
        result.warnings.push(`图片未写入：写入刊登页媒体控件失败（${error instanceof Error?error.message:'未知错误'}），请在页面媒体区确认后重试`)
      }finally{
        if(attachedHere&&debuggerApi.isAttached())debuggerApi.detach()
      }
      result.filledFields=result.filledFields.filter(label=>label!=='图片与视频')
      result.skippedFields=result.skippedFields.filter(label=>label!=='图片与视频')
      if(mediaCount>0)result.filledFields.push(`图片与视频 ${mediaCount}/${mediaPlan.images.length+mediaPlan.videos.length}`)
      else{
        result.skippedFields.push('图片与视频')
        if(mediaPlan.images.length)result.warnings.push(`图片未写入：已选 ${mediaPlan.images.length} 张本机图片，但刊登页计数仍为 0（上传口未就绪或 eBay 未收下），请在页面媒体区确认后重试`)
      }
      for(const drop of mediaPlan.dropped)result.warnings.push(`媒体未写入 ${drop.localPath||'（无本地路径）'}：${drop.reason}`)
    }
    // E 批其二：AddItem 页描述是同源 iframe 富文本编辑器（#se-rte-frame__summary），通用 setValue 只认
    // textarea/contenteditable，会谎报已填；这里按「先回读、缺了重写」落定，有上限重试，写不进记 skipped 并点名。
    // RTE 是纯文本编辑器：优先纯文本详情；只有 HTML 时剥标签再写，不把 <p> 原文糊进编辑器。
    const stripTags=(value:string)=>String(value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
    const wantedDescription=(String(details.descriptionText||'').trim()||stripTags(details.descriptionHtml||''))
    if(wantedDescription){
      let descriptionSettled=false
      for(let attempt=0;attempt<4&&!descriptionSettled;attempt+=1){
        descriptionSettled=await tab.view.webContents.executeJavaScript(String.raw`(()=>{
          const clean=value=>(value||'').replace(/\s+/g,' ').trim();
          const want=${JSON.stringify(wantedDescription)};
          const probe=clean(want).slice(0,60);
          const editors=[...document.querySelectorAll('textarea,[contenteditable="true"]')].filter(node=>node.getClientRects().length);
          const frame=document.getElementById('se-rte-frame__summary')||[...document.querySelectorAll('iframe')].find(node=>node.getClientRects().length&&/rte/i.test(node.id+' '+node.className));
          const frameBody=frame&&frame.contentDocument?(frame.contentDocument.querySelector('[contenteditable="true"]')||frame.contentDocument.body):null;
          const nodes=frameBody?[...editors,frameBody]:editors;
          const hit=nodes.find(node=>clean(node.innerText||node.value||'').includes(probe));
          if(hit)return true;
          const writeTarget=frameBody||editors.find(node=>/description|详情|描述/i.test((node.getAttribute&&node.getAttribute('aria-label')||'')+node.id+node.className));
          if(!writeTarget)return false;
          writeTarget.innerText=want;
          writeTarget.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:want}));
          return clean(writeTarget.innerText||'').includes(probe);
        })()`,true) as boolean
        if(!descriptionSettled)await this.sleep(1200)
      }
      result.filledFields=result.filledFields.filter(label=>label!=='描述')
      result.skippedFields=result.skippedFields.filter(label=>label!=='描述')
      if(descriptionSettled)result.filledFields.push('描述')
      else result.skippedFields.push('描述')
    }
    // H5：类目属性写页。值来自本地草稿（保存后的 details.itemSpecifics），槽位形状来自类目/产品级缓存清单；
    // 三种控件各走各的写法（输入直写、Yes/No 点 pill、菜单开面板检索点选），一律回读落定才记已填，
    // 落不定的逐条点名进 warnings——写一个没落定的值比不写更糟。
    const specificsRows=(details.itemSpecifics||[])
      .filter(row=>row&&row.name&&String(row.value||'').trim())
      .map(row=>{
        const slot=(specificsSection?.slots||[]).find(item=>item.name.trim().toLowerCase()===row.name.trim().toLowerCase())
        return slot?{name:slot.name,value:String(row.value).trim(),control:slot.control}:null
      })
      .filter((row):row is {name:string;value:string;control:EbayItemSpecificSlot['control']}=>Boolean(row))
    if(specificsRows.length){
      const specificsScript=this.buildSpecificsWriteScript(specificsRows)

      const settle=await tab.view.webContents.executeJavaScript(specificsScript,true).catch(()=>null) as Array<{name:string;settled:boolean;reason:string}>|null
      const okCount=Array.isArray(settle)?settle.filter(row=>row.settled).length:0
      result.filledFields=result.filledFields.filter(label=>!label.startsWith('类目属性'))
      result.skippedFields=result.skippedFields.filter(label=>label!=='类目属性')
      if(okCount>0)result.filledFields.push(`类目属性 ${okCount}/${specificsRows.length}`)
      if(okCount<specificsRows.length){
        const bad=Array.isArray(settle)?settle.filter(row=>!row.settled):specificsRows.map(row=>({name:row.name,reason:'写入结果缺失'}))
        result.skippedFields.push('类目属性')
        result.warnings.push(`类目属性 ${bad.length} 项未能写入 eBay 页面：${bad.slice(0,6).map(row=>`${row.name}（${row.reason}）`).join('；')}${bad.length>6?' 等':''}；请在页面人工补齐。`)
      }
    }
    await tab.view.webContents.executeJavaScript(`(()=>{document.getElementById('__cross_border_local_revision_guard')?.remove()})()`,true).catch(()=>undefined)
return {reviseUrl:result.url,routeKind:target.kind,routeNote:target.note,filledFields:result.filledFields,skippedFields:result.skippedFields,warnings:[target.note,...policyWarnings,...policyPendingWarnings,...result.warnings],submitButtonDetected:result.submitButtonDetected,preparedAt:new Date().toISOString(),tabId,publishRef:ebayPublishRefFromUrl(result.url),reusedRef:Boolean(product.publishRef)}
  }

  async prepareEbayListingRevision(accountId:string,draft:EbayOptimizationDraft):Promise<{reviseUrl:string;categorySpecifics:EbayCategorySpecificRequirement[];filledFields:string[];warnings:string[];submitButtonDetected:boolean}> {
    const reviseUrl=`https://www.ebay.com/sl/list?mode=ReviseItem&itemId=${encodeURIComponent(draft.listingId)}&ReturnURL=${encodeURIComponent('https://www.ebay.com/sh/lst/active')}`
    const tabId=await this.newEbayTab(accountId,`${draft.selectedTitle.slice(0,42)} · 待确认发布`,reviseUrl)
    const tab=this.detailTabs.get(tabId)
    if(!tab)throw new Error('未能创建 Seller Hub 修改页面')
    const view=tab.view
    let result:{url:string;login:boolean;verification:boolean;ready:boolean;categorySpecifics:EbayCategorySpecificRequirement[];filledFields:string[];warnings:string[];submitButtonDetected:boolean}={url:reviseUrl,login:false,verification:false,ready:false,categorySpecifics:[],filledFields:[],warnings:[],submitButtonDetected:false}
    const script=String.raw`(() => {
      const clean=value=>(value||'').replace(/\s+/g,' ').trim();
      const visible=node=>Boolean(node&&node.getClientRects().length&&!node.disabled);
      const bodyText=clean(document.body?.innerText).slice(0,30000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      const allFields=[...document.querySelectorAll('input,textarea,select,[contenteditable="true"]')];const fields=allFields.filter(visible);
      const labelFor=field=>{const attributeName=(field.name||'').match(/^(?:search-box-)?attributes[._]?(.+)$/i)?.[1];if(attributeName)return clean(attributeName.replace(/([a-z])([A-Z])/g,'$1 $2'));const explicit=field.id?document.querySelector('label[for="'+CSS.escape(field.id)+'"]'):null;return clean(explicit?.textContent||field.closest('label')?.textContent||field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||field.id)};
      const setValue=(field,value)=>{if(!field||!value)return false;if(field.tagName==='SELECT'){const option=[...field.options].find(item=>clean(item.value).toLowerCase()===clean(value).toLowerCase()||clean(item.textContent).toLowerCase()===clean(value).toLowerCase());if(!option)return false;field.value=option.value}else if(field.isContentEditable){field.textContent=value;field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:value}))}else{const proto=field.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value')?.set?.call(field,value)}field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));field.dispatchEvent(new Event('blur',{bubbles:true}));return true};
      const titleField=fields.find(field=>/^(title|listing title|商品标题|刊登标题)/i.test(labelFor(field))||/title/i.test(field.name||field.id||''));
      const descriptionField=allFields.find(field=>field.tagName==='TEXTAREA'&&/description|详情|描述/i.test(labelFor(field)))||fields.find(field=>field.isContentEditable&&/description|详情|描述/i.test(labelFor(field)));
      const filledFields=[];if(setValue(titleField,${JSON.stringify(draft.selectedTitle)}))filledFields.push('标题');if(setValue(descriptionField,${JSON.stringify(draft.description)}))filledFields.push('英文详情');
      const desired=new Map(${JSON.stringify(draft.itemSpecifics.map(item=>[item.name.toLowerCase(),item.value]))});const categorySpecifics=[];
      const specificFields=allFields.filter(field=>/attributes/i.test((field.name||'')+' '+(field.id||'')));
      for(const field of specificFields){const label=labelFor(field);if(!label||label.length>120||/title|标题|description|描述|price|价格|quantity|数量|sku/i.test(label))continue;const normalized=label.replace(/\*|required|必填/ig,'').replace(/[:：]$/,'').trim();const options=field.tagName==='SELECT'?[...field.options].map(item=>clean(item.textContent)).filter(Boolean).slice(0,80):[];const required=Boolean(field.required||field.getAttribute('aria-required')==='true'||/\[ESSENTIAL\]/i.test(field.id||'')||/\*|required|必填/i.test(label));const current=clean(field.value||field.textContent);if(required||options.length||desired.has(normalized.toLowerCase())){categorySpecifics.push({name:normalized,required,value:current,options,source:'SELLER_HUB'});const value=desired.get(normalized.toLowerCase());if(value&&visible(field)&&setValue(field,value))filledFields.push('属性：'+normalized)}}
      const actions=[...document.querySelectorAll('button,input[type="submit"],a[role="button"]')].filter(visible);const submitButtonDetected=actions.some(node=>/^(submit|publish|list it|revise it|update listing|save changes|modify|提交|发布|修改|确认修改|更新刊登)/i.test(clean(node.textContent||node.value||node.getAttribute('aria-label'))));
      document.getElementById('__cross_border_publish_guard')?.remove();
      const warnings=[];if(!titleField)warnings.push('未识别标题输入框');if(!descriptionField)warnings.push('未识别描述输入框，可能位于独立编辑器');if(!submitButtonDetected)warnings.push('尚未识别最终提交按钮，请确认页面已完整加载');warnings.push('图片、价格、库存和业务政策保留 Seller Hub 线上原值，最终提交前需人工核对');
      return {url:location.href,login,verification,ready:Boolean(titleField&&descriptionField&&submitButtonDetected),categorySpecifics,filledFields:[...new Set(filledFields)],warnings,submitButtonDetected};
    })()`
    let previousSpecificCount=-1,stableReads=0
    for(let attempt=0;attempt<20;attempt+=1){result=await view.webContents.executeJavaScript(script,true) as typeof result;if(result.login)throw new Error('eBay登录会话已失效，请先完成登录');if(result.verification)throw new Error('eBay要求安全验证，请人工完成后重试');if(result.ready){if(result.categorySpecifics.length===previousSpecificCount)stableReads+=1;else stableReads=0;previousSpecificCount=result.categorySpecifics.length;if(stableReads>=2&&attempt>=5)break}await this.sleep(750)}
    if(!result.ready)throw new Error('Seller Hub 修改页尚未加载出可填写字段，请确认商品仍在线并重试')
    return {reviseUrl:result.url,categorySpecifics:result.categorySpecifics,filledFields:result.filledFields,warnings:result.warnings,submitButtonDetected:result.submitButtonDetected}
  }

  async prepareEbayVideoUpload(accountId:string,draft:EbayOptimizationDraft,videoPath:string):Promise<{status:'FILE_SELECTED'|'MANUAL_SELECTION_REQUIRED'|'FAILED';reviseUrl:string;fileInputDetected:boolean;preparedAt:string;message:string}> {
    const expected=`itemId=${encodeURIComponent(draft.listingId)}`
    let tab=[...this.detailTabs.values()].find(item=>item.scopeId===accountId&&item.view.webContents.getURL().includes(expected))
    if(!tab){
      const reviseUrl=`https://www.ebay.com/sl/list?mode=ReviseItem&itemId=${encodeURIComponent(draft.listingId)}&ReturnURL=${encodeURIComponent('https://www.ebay.com/sh/lst/active')}`
      const tabId=await this.newEbayTab(accountId,`${draft.selectedTitle.slice(0,38)} · 视频待上传`,reviseUrl)
      tab=this.detailTabs.get(tabId)
    }
    if(!tab)throw new Error('未能打开 Seller Hub 视频上传页面')
    const view=tab.view
    const inspect=String.raw`(() => {
      const clean=value=>(value||'').replace(/\s+/g,' ').trim();
      const visible=node=>Boolean(node&&node.getClientRects().length&&!node.disabled);
      const bodyText=clean(document.body?.innerText).slice(0,30000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      const selector='input[type="file"][accept*="video"],input[type="file"][id*="video"],input[type="file"][name*="video"]';
      let input=document.querySelector(selector);
      if(!input){const action=[...document.querySelectorAll('button,[role="button"],a')].find(node=>visible(node)&&/^(add video|upload video|video|添加视频|上传视频)$/i.test(clean(node.textContent||node.getAttribute('aria-label'))));if(action)action.click()}
      input=document.querySelector(selector);
      document.getElementById('__cross_border_publish_guard')?.remove();
      return {url:location.href,login,verification,fileInputDetected:Boolean(input)};
    })()`
    let state:{url:string;login:boolean;verification:boolean;fileInputDetected:boolean}={url:view.webContents.getURL(),login:false,verification:false,fileInputDetected:false}
    for(let attempt=0;attempt<16;attempt+=1){
      state=await view.webContents.executeJavaScript(inspect,true) as typeof state
      if(state.login)throw new Error('eBay登录会话已失效，请先完成登录')
      if(state.verification)throw new Error('eBay要求安全验证，请人工完成后重试')
      if(state.fileInputDetected)break
      await this.sleep(750)
    }
    if(!state.fileInputDetected)return {status:'MANUAL_SELECTION_REQUIRED',reviseUrl:state.url,fileInputDetected:false,preparedAt:new Date().toISOString(),message:'Seller Hub 当前页面未暴露视频文件控件，已打开修改页，请人工点击“添加视频”并选择已生成文件；系统未提交'}
    const debuggerApi=view.webContents.debugger
    const attachedHere=!debuggerApi.isAttached()
    try {
      if(attachedHere)debuggerApi.attach('1.3')
      const documentResult=await debuggerApi.sendCommand('DOM.getDocument',{depth:-1,pierce:true}) as {root:{nodeId:number}}
      const selected=await debuggerApi.sendCommand('DOM.querySelector',{nodeId:documentResult.root.nodeId,selector:'input[type="file"][accept*="video"],input[type="file"][id*="video"],input[type="file"][name*="video"]'}) as {nodeId:number}
      if(!selected.nodeId)throw new Error('视频上传控件已变化，请人工选择文件')
      await debuggerApi.sendCommand('DOM.setFileInputFiles',{nodeId:selected.nodeId,files:[videoPath]})
      await this.sleep(1000)
      const processing=await view.webContents.executeJavaScript(`(()=>/正在审查|processing|reviewing|uploading|正在上传/i.test(document.body?.innerText||''))()`,true) as boolean
      await view.webContents.executeJavaScript(`(()=>{document.getElementById('__cross_border_publish_guard')?.remove()})()`,true).catch(()=>undefined)
      return {status:'FILE_SELECTED',reviseUrl:state.url,fileInputDetected:true,preparedAt:new Date().toISOString(),message:`已选择本地视频文件，eBay ${processing?'已开始审查':'可能正在上传或处理'}；尚未提交，请人工确认处理结果`}
    } catch(error) {
      return {status:'MANUAL_SELECTION_REQUIRED',reviseUrl:state.url,fileInputDetected:true,preparedAt:new Date().toISOString(),message:`已定位视频区域，但自动选择文件失败：${error instanceof Error?error.message:'未知错误'}；请人工选择，系统未提交`}
    } finally {
      if(attachedHere&&debuggerApi.isAttached())debuggerApi.detach()
    }
  }

  async inspectEbayListingAcceptance(accountId:string,draft:EbayOptimizationDraft):Promise<EbaySellerHubAcceptanceSnapshot> {
    const expected=`mode=ReviseItem`
    let tab=[...this.detailTabs.values()].find(item=>item.scopeId===accountId&&item.view.webContents.getURL().includes(expected))
    if(!tab){
      const reviseUrl=`https://www.ebay.com/sl/list?mode=ReviseItem&itemId=${encodeURIComponent(draft.listingId)}&ReturnURL=${encodeURIComponent('https://www.ebay.com/sh/lst/active')}`
      const tabId=await this.newEbayTab(accountId,`${draft.selectedTitle.slice(0,38)} · 第三阶段验收`,reviseUrl)
      tab=this.detailTabs.get(tabId)
    }
    if(!tab)throw new Error('未能打开 Seller Hub 验收页面')
    const view=tab.view
    const script=String.raw`(() => {
      const clean=value=>(value||'').replace(/\s+/g,' ').trim();
      const visible=node=>Boolean(node&&node.getClientRects().length&&!node.disabled);
      const bodyText=clean(document.body?.innerText).slice(0,40000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      const fields=[...document.querySelectorAll('input,textarea,select,[contenteditable="true"]')];
      const labelFor=field=>{const explicit=field.id?document.querySelector('label[for="'+CSS.escape(field.id)+'"]'):null;return clean(explicit?.textContent||field.closest('label')?.textContent||field.getAttribute('aria-label')||field.getAttribute('placeholder')||field.name||field.id)};
      const titleField=fields.find(field=>visible(field)&&/^(title|listing title|item title|物品标题|商品标题|刊登标题)(?:\s|$)/i.test(labelFor(field)))||document.querySelector('input[name="title"],input[id="title"]');
      const descriptionField=fields.find(field=>field.tagName==='TEXTAREA'&&/description|详情|描述/i.test(labelFor(field)))||fields.find(field=>field.isContentEditable&&/description|详情|描述/i.test(labelFor(field)));
      const specifics=[];for(const field of fields.filter(field=>/attributes/i.test((field.name||'')+' '+(field.id||'')))){const rawKey=((field.name||field.id||'').match(/^(?:search-box-)?attributes[._-]?(.+)$/i)||[])[1]||'';const inferredName=clean(rawKey.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[._-]+/g,' '));const label=labelFor(field);const name=(inferredName||label).replace(/\*|required|必填/ig,'').replace(/[:：]$/,'').trim();if(!name||name.length>120)continue;const required=Boolean(field.required||field.getAttribute('aria-required')==='true'||/\[ESSENTIAL\]/i.test(field.id||'')||/\*|required|必填/i.test(label)||/^search-box-attributes/i.test(field.name||''));let value=clean(field.value||field.textContent);if(!value){let node=field.parentElement;for(let depth=0;node&&depth<6;depth+=1,node=node.parentElement){const text=clean(node.innerText);if(!text||text.length>220)continue;const escapedName=name.replace(/[\\^$.*+?()[\]{}|]/g,'\\$&');const candidate=text.replace(new RegExp(escapedName,'ig'),'').replace(/\*|required|必填|recommended|建议/ig,'').replace(/搜索或输入您自己的内容。?|search or enter your own/ig,'').replace(/\s+/g,' ').trim();if(candidate&&candidate.length<120){value=candidate;break}}}if(required&&!specifics.some(item=>item.name.toLowerCase()===name.toLowerCase()))specifics.push({name,value})}
      const actions=[...document.querySelectorAll('button,input[type="submit"],a[role="button"]')].filter(visible);const submitButtonDetected=actions.some(node=>/^(submit|publish|list it|revise it|update listing|save changes|modify|提交|发布|修改|确认修改|更新刊登)/i.test(clean(node.textContent||node.value||node.getAttribute('aria-label'))));
      const videoStatus=bodyText.match(/00:15\s*(正在审查|processing|reviewing|ready|已就绪)?/i)?.[0]||'';
      return {url:location.href,login,verification,title:clean(titleField?.value||titleField?.textContent),descriptionLength:clean(descriptionField?.value||descriptionField?.textContent).length,requiredSpecifics:specifics,submitButtonDetected,videoStatus,fieldsReady:Boolean(titleField&&submitButtonDetected)};
    })()`
    let result:{url:string;login:boolean;verification:boolean;title:string;descriptionLength:number;requiredSpecifics:Array<{name:string;value:string}>;submitButtonDetected:boolean;videoStatus:string;fieldsReady:boolean}={url:view.webContents.getURL(),login:false,verification:false,title:'',descriptionLength:0,requiredSpecifics:[],submitButtonDetected:false,videoStatus:'',fieldsReady:false}
    for(let attempt=0;attempt<18;attempt+=1){
      result=await view.webContents.executeJavaScript(script,true) as typeof result
      if(result.login||result.verification||result.fieldsReady)break
      await this.sleep(750)
    }
    const pageStatus:EbaySellerHubAcceptanceSnapshot['pageStatus']=result.login?'LOGIN_EXPIRED':result.verification?'VERIFICATION_REQUIRED':result.fieldsReady?'READY':'FIELDS_UNAVAILABLE'
    return {...result,pageStatus,inspectedAt:new Date().toISOString()}
  }

  async readEbayMarketResearch(accountId:string,input:{query:string;categoryId:string;condition:string;marketplaceId:string;periodDays:number}):Promise<Pick<EbayMarketResearchSnapshot,'source'|'sourceUrl'|'metrics'|'samples'>&{note?:string}> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw new Error('请先在「店铺采集」打开当前 eBay 店铺并完成登录，再回到这里检索已成交市场数据')
    const query=input.query.replace(/\s+/g,' ').trim()
    if(!query)throw new Error('请先填写市场调研核心商品词')
    const marketplace=input.marketplaceId==='EBAY_US'?'EBAY-US':input.marketplaceId.replace('_','-')
    const endDate=Date.now(),startDate=endDate-Math.max(1,input.periodDays)*86_400_000
    const researchUrl=new URL('https://www.ebay.com/sh/research')
    researchUrl.searchParams.set('marketplace',marketplace)
    researchUrl.searchParams.set('keywords',query)
    researchUrl.searchParams.set('dayRange',String(input.periodDays))
    researchUrl.searchParams.set('endDate',String(endDate))
    researchUrl.searchParams.set('startDate',String(startDate))
    researchUrl.searchParams.set('categoryId',input.categoryId||'0')
    const conditionText=input.condition.toLowerCase().trim()
    const conditionId=/^(?:new other|全新其他)\b/.test(conditionText)?'1500':/^(?:new|brand[- ]new|全新)\b/.test(conditionText)?'1000':/certified refurbished|认证翻新/.test(conditionText)?'2000':/seller refurbished|卖家翻新/.test(conditionText)?'2500':/for parts|not working|零件|无法使用/.test(conditionText)?'7000':/acceptable|尚可/.test(conditionText)?'6000':/very good|很好/.test(conditionText)?'4000':/\bgood\b|良好/.test(conditionText)?'5000':/\bused\b|pre-owned|二手/.test(conditionText)?'3000':''
    if(conditionId)researchUrl.searchParams.set('condition',`Condition:::${conditionId}`)
    researchUrl.searchParams.set('offset','0')
    researchUrl.searchParams.set('limit','50')
    researchUrl.searchParams.set('tabName','SOLD')
    researchUrl.searchParams.set('tz',Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Shanghai')
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const extractScript=`(()=>{
      const clean=value=>(value||'').replace(/\\s+/g,' ').trim();
      const parseResearchFn=${parseEbayResearchRows.toString()};
      const parseMetricsFn=${parseEbayAggregateMetrics.toString()};
      const bodyText=clean(document.body?.innerText);const lower=bodyText.toLowerCase();
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname.toLowerCase());
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      // Seller Hub「Research products」结果表用稳定 BEM 列名；此处按列直读，避免落到下方公开搜索卡片解析上（那套选择器在本页取到的是价格单元格当标题）
      const researchRows=[...document.querySelectorAll('tr.research-table-row')].map(row=>{
        const cell=name=>clean(row.querySelector('td.research-table-row__'+name)?.innerText);
        const info=row.querySelector('td.research-table-row__product-info');
        const link=info?.querySelector('a[href*="/itm/"]');
        const image=info?.querySelector('img');
        return {title:clean(link?.innerText),listing:clean(info?.innerText),url:link?new URL(link.href,location.href).toString():'',image:clean(image?.currentSrc||image?.src),price:cell('avgSoldPrice'),shipping:cell('avgShippingCost'),sold:cell('totalSoldCount'),date:cell('dateLastSold')}
      });
      const aggregateEntries=[...document.querySelectorAll('[class*="aggregate-metric"]')].map(node=>({title:clean(node.querySelector('.metric-title')?.innerText),value:clean(node.querySelector('.metric-value')?.innerText)}));
      const researchSamples=parseResearchFn(researchRows);
      const aggregateMetrics=parseMetricsFn(aggregateEntries);
      const moneyOf=text=>{const match=clean(text).match(/(RMB|CNY|USD|US\\s*\\$|\\$)\\s*([\\d,.]+)/i);if(!match)return {price:'',currency:'USD'};const token=match[1].toUpperCase();return {price:match[2].replace(/,/g,''),currency:/RMB|CNY/.test(token)?'CNY':'USD'}};
      const dateOf=text=>clean(text).match(/(?:date last sold|last sold|sold|售出日期|成交日期)[:：]?\\s*([A-Za-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,4}[\\/-]\\d{1,2}[\\/-]\\d{1,4})/i)?.[1]||'';
      const soldQuantityOf=text=>{const match=clean(text).match(/(?:qty|quantity)\\s*sold[:：]?\\s*([\\d,.]+)|\\bsold[:：]?\\s*([\\d,.]+)|([\\d,.]+)\\s+(?:sold|已售)/i);return match?match.slice(1).find(Boolean)?.replace(/,/g,'')||'':''};
      const shippingOf=text=>clean(text).match(/(?:shipping|运费)\\s*[:：]?\\s*((?:RMB|CNY|USD|US\\s*\\$|\\$)?\\s*[\\d,.]+|free|包邮)/i)?.[1]||'';
      const samples=[],seen=new Set();
      [...document.querySelectorAll('a[href*="/itm/"]')].forEach(anchor=>{try{const url=new URL(anchor.href,location.href);const id=url.pathname.match(/\\/itm\\/(?:[^/]+\\/)?(\\d{9,15})/)?.[1]||url.pathname;if(seen.has(id))return;const row=anchor.closest('li.s-card,li.s-item')||anchor.closest('tr,[role="row"],article')||anchor.parentElement;const rowText=clean(row?.innerText);const titleNode=row?.querySelector('.s-card__title,.s-item__title,[data-testid*="title"],h3,[role="heading"],[class*="title"]');const candidates=[titleNode?.textContent,anchor.textContent,anchor.getAttribute('title')].map(value=>clean(value).replace(/^new listing\\s*/i,'').replace(/opens? in (?:a )?new window or tab/ig,'').trim());const title=candidates.find(value=>value.length>=5&&!/^(?:shop on ebay|sign in|register|see all|view item|research|new window|window|tab)$/i.test(value))||'';if(title.length<5||rowText.length<10)return;const image=row?.querySelector('img');const money=moneyOf(rowText);seen.add(id);samples.push({title:title.slice(0,240),price:money.price,currency:money.currency,soldDate:dateOf(rowText),url:url.toString(),imageUrl:image?.currentSrc||image?.src||'',itemId:id,shipping:shippingOf(rowText),condition:rowText.match(/\\b(Brand New|New|Pre-Owned|Used|Very Good|Good|Acceptable)\\b/i)?.[1]||'',listingFormat:rowText.match(/\\b(Buy It Now|Best Offer|Auction|\\d+ bids?)\\b/i)?.[1]||'',soldQuantity:soldQuantityOf(rowText)})}catch{}});
      const metric=(key,label,patterns)=>{for(const pattern of patterns){const match=bodyText.match(pattern);if(match?.[1])return {key,label,value:clean(match[1]),available:true}}return {key,label,value:'页面未提供',available:false}};
      const pageMetrics=[
        metric('TOTAL_SOLD','总成交量',[/total items sold[:：]?\\s*([\\d,.]+)/i,/items sold[:：]?\\s*([\\d,.]+)/i,/总成交量[:：]?\\s*([\\d,.]+)/i]),
        metric('AVERAGE_SOLD_PRICE','平均成交价',[/average sold price[:：]?\\s*((?:US\\s*)?\\$[\\d,.]+)/i,/avg sold price[:：]?\\s*((?:US\\s*)?\\$[\\d,.]+)/i,/平均成交价[:：]?\\s*([^ ]+)/i]),
        metric('SOLD_PRICE_RANGE','成交价区间',[/sold price range[:：]?\\s*((?:US\\s*)?\\$[\\d,.]+\\s*(?:-|to|–)\\s*(?:US\\s*)?\\$[\\d,.]+)/i,/成交价区间[:：]?\\s*([^ ]+\\s*[-–至]\\s*[^ ]+)/i]),
        metric('AVERAGE_SHIPPING','平均运费',[/average shipping[:：]?\\s*((?:US\\s*)?\\$[\\d,.]+)/i,/avg shipping[:：]?\\s*((?:US\\s*)?\\$[\\d,.]+)/i,/平均运费[:：]?\\s*([^ ]+)/i]),
        metric('SELL_THROUGH_RATE','售罄率',[/sell.through rate[:：]?\\s*([\\d.]+%)/i,/售罄率[:：]?\\s*([\\d.]+%)/i]),
        metric('SELLER_COUNT','成交卖家数',[/total sellers[:：]?\\s*([\\d,.]+)/i,/number of sellers[:：]?\\s*([\\d,.]+)/i,/成交卖家数[:：]?\\s*([\\d,.]+)/i]),
        metric('FREE_SHIPPING_RATE','包邮率',[/free shipping rate[:：]?\\s*([\\d.]+%)/i,/包邮率[:：]?\\s*([\\d.]+%)/i])
      ];
      // 研究页顶部指标带是「数值在前、标签在后」，正则按「标签：数值」取不到，优先用 aggregate-metric 节点
      const metrics=aggregateMetrics.some(item=>item.available)?aggregateMetrics:pageMetrics;
      const merged=researchSamples.length?researchSamples:samples;
      return {url:location.href,login,verification,bodyText:bodyText.slice(0,500),samples:merged.slice(0,240),metrics,researchRows:researchSamples.length,ready:merged.length>0||metrics.some(item=>item.available),blocked:/access denied|temporarily unavailable|not available/i.test(lower)};
    })()`
    const load=async(url:string)=>{
      await view.webContents.loadURL(url)
      let result:{url:string;login:boolean;verification:boolean;bodyText:string;samples:EbayMarketResearchSample[];metrics:EbayMarketResearchMetric[];researchRows:number;ready:boolean;blocked:boolean}={url,samples:[],metrics:[],researchRows:0,login:false,verification:false,bodyText:'',ready:false,blocked:false}
      for(let attempt=0;attempt<20;attempt+=1){
        result=await view.webContents.executeJavaScript(extractScript) as typeof result
        if(result.login)throw new Error('eBay登录会话已失效，请先返回店铺采集完成登录')
        if(result.verification)throw new Error('eBay要求安全验证，请先在店铺采集浏览器中完成人工验证')
        if(result.ready)break
        await this.sleep(750)
      }
      return result
    }
    try {
      const researchSamples:EbayMarketResearchSample[]=[]
      const seenItemIds=new Set<string>()
      let researchMetrics:EbayMarketResearchMetric[]=[]
      let researchSourceUrl='',researchReady=false
      for(const offset of [0,50,100]){
        if(offset>0)await this.sleep(1000)
        const pageUrl=new URL(researchUrl.toString())
        pageUrl.searchParams.set('offset',String(offset))
        const page=await load(pageUrl.toString())
        if(offset===0){researchMetrics=page.metrics;researchSourceUrl=page.url}
        if(page.researchRows>0||page.ready)researchReady=true
        const fresh=page.samples.filter(sample=>{const key=sample.itemId||sample.url;if(seenItemIds.has(key))return false;seenItemIds.add(key);return true})
        researchSamples.push(...fresh)
        if(page.samples.length<50||fresh.length===0)break
      }
      if(researchReady&&researchSamples.length)return {source:'EBAY_PRODUCT_RESEARCH',sourceUrl:researchSourceUrl,metrics:researchMetrics,samples:researchSamples}
      // 研究页在当前条件下没有成交表体时，仍可退回公开成交搜索，但来源与原因要随快照落库并在结果卡显示，不再静默替换
      const soldUrl=new URL('https://www.ebay.com/sch/i.html')
      soldUrl.searchParams.set('_nkw',query);soldUrl.searchParams.set('LH_Sold','1');soldUrl.searchParams.set('LH_Complete','1');soldUrl.searchParams.set('_ipg','200')
      if(input.categoryId)soldUrl.searchParams.set('_sacat',input.categoryId)
      if(conditionId)soldUrl.searchParams.set('LH_ItemCondition',conditionId)
      let sold:{url:string;samples:EbayMarketResearchSample[];metrics:EbayMarketResearchMetric[]}
      try {
        sold=await load(soldUrl.toString())
      } catch(error) {
        const reason=error instanceof Error?error.message:String(error)
        throw new Error(`eBay「Research products」在本页未显示任何已成交记录，改用 eBay 公开成交搜索时又失败：${reason}`)
      }
      if(!sold.samples.length)throw new Error(`eBay「Research products」与公开成交搜索在当前条件下都没有成交记录。请把核心商品词换成更通用的英文品名（例如去掉品牌与尺寸前缀），或把时间范围放宽到近 365 天后重新检索`)
      return {source:'EBAY_SOLD_SEARCH',sourceUrl:sold.url,metrics:sold.metrics,samples:sold.samples,note:'eBay「Research products」在当前条件下未返回成交记录，本次已改用 eBay 公开成交搜索（Sold & Completed）'}
    } finally {
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }

  /** 平台类目候选：加载 eBay prelist「Find a match」页，解析推荐类目完整路径（多级面包屑），按 Best match 优先返回 */
  /** 库存读回：店铺已打开页签真值——草稿/刊登页读 quantity 输入；草稿栏读「库存数量」列（按 draftId/标题定位行） */
  private ebayDraftsQuantityScript(listingId:string,title:string):string {
    return String.raw`(() => {
      const ID=${JSON.stringify(listingId)};const TITLE=${JSON.stringify(title)};
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const compact=v=>(v||'').replace(/\s+/g,'');
      const hit=(row,idx,cells)=>{
        if(cells.length<=idx)return null;
        const hrefs=[...row.querySelectorAll('a')].map(a=>a.getAttribute('href')||'').join(' ');
        if(!((ID&&hrefs.includes(ID))||(TITLE&&clean(row.textContent).includes(TITLE))))return null;
        const n=parseInt(clean(cells[idx].textContent).replace(/[^0-9]/g,''),10);
        return Number.isFinite(n)?n:null;
      };
      let quantity=null;
      for(const table of [...document.querySelectorAll('table')]){
        const headers=[...table.querySelectorAll('thead th, tr:first-child th, tr:first-child td')].map(cell=>compact(cell.textContent));
        const idx=headers.findIndex(h=>/库存数量|quantity/i.test(h));
        if(idx<0)continue;
        for(const row of [...table.querySelectorAll('tbody tr')]){
          const n=hit(row,idx,[...row.querySelectorAll('td')]);
          if(n!==null){quantity=n;break}
        }
        if(quantity!==null)break;
      }
      if(quantity===null){
        const leaves=[...document.querySelectorAll('th,[role="columnheader"],div,span')].filter(el=>/^(库存数量|Quantity)$/i.test(compact(el.textContent)));
        const deepest=leaves.filter(el=>!leaves.some(other=>other!==el&&el.contains(other)));
        for(const h of deepest){
          const headerRow=h.closest('tr,[role="row"]')||h.parentElement;
          if(!headerRow)continue;
          const idx=[...headerRow.children].indexOf(h.closest('th,[role="columnheader"]')||h);
          if(idx<0)continue;
          const body=headerRow.parentElement;
          if(!body)continue;
          for(const row of [...body.children]){
            if(row===headerRow)continue;
            const n=hit(row,idx,[...row.children]);
            if(n!==null){quantity=n;break}
          }
          if(quantity!==null)break;
        }
      }
      return quantity===null?'':String(quantity);
    })()`
  }
  async readEbayActiveTabQuantity(accountId:string, listingId='', title=''):Promise<{quantity:number|null;at:string;url:string}> {
    const tabs=[...this.detailTabs.values()].filter(item=>item.scopeId===accountId&&!item.view.webContents.isDestroyed())
    const tab=tabs.find(item=>item.view===this.attached)||tabs[0]
    const at=new Date().toISOString()
    if(!tab)return {quantity:null,at,url:''}
    const url=tab.view.webContents.getURL()
    const atDrafts=/ebay\.com\/sh\/lst\/drafts/.test(url)
    const atEdit=/ebay\.com\/(lstng|sl\/list)/.test(url)
    if(!atDrafts&&!atEdit)return {quantity:null,at,url}
    const script=atEdit?String.raw`(() => {
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const field=document.querySelector('input[name="quantity"]')||[...document.querySelectorAll('input')].find(el=>/quantity|库存数量|数量/i.test((el.getAttribute('aria-label')||'')+(el.name||'')+(el.id||'')));
      return field?clean(field.value):'';
    })()`:this.ebayDraftsQuantityScript(listingId,title)
    const value=await tab.view.webContents.executeJavaScript(script,true) as string
    const n=parseInt(String(value).replace(/[^0-9]/g,''),10)
    return {quantity:Number.isFinite(n)?n:null,at,url}
  }

  /** 草稿栏逐行读回脚本：标题/草稿号/续作原链接/库存数量/上次更新；表格式与卡片式两种版式都兜住 */
  private ebayDraftRowsScript():string {
    return String.raw`(() => {
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const bodyText=clean(document.body&&document.body.innerText).slice(0,6000);
      const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'));
      const verification=/captcha|security verification|verify your account|验证码/i.test(bodyText);
      const errorPage=/well, this is embarrassing|页面出错|出错了|系统错误/i.test(bodyText);
      const titleHeader=/标题|商品标题|名称|title|item name/i;
      const skipHeader=/库存数量|数量|quantity|价格|price|日期|date|更新|updated|创建|created|状态|status|图片|image/i;
      const draftIdIn=scope=>{
        for(const href of [...scope.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')||'')){
          const m=href.match(/draft_?id=(\d{6,})/i);
          if(m)return m[1];
        }
        const fallback=((scope.outerHTML||'').slice(0,30000)).match(/draft_?id[=":&\s]+(\d{6,})/i);
        return fallback?fallback[1]:'';
      };
      const hrefIn=scope=>{
        const hrefs=[...scope.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')||'');
        return hrefs.find(href=>/draft_?id=\d{6,}/i.test(href))||hrefs.find(href=>/\/lstng/i.test(href))||'';
      };
      const rows=[];
      const seen=new Set();
      const push=(title,quantity,updatedText,scope)=>{
        const key=title+'|'+String(quantity);
        if(!title||seen.has(key))return;
        seen.add(key);
        rows.push({draftId:draftIdIn(scope),title,quantity,href:hrefIn(scope),updatedText,order:rows.length});
      };
      for(const table of [...document.querySelectorAll('table')]){
        const head=table.querySelector('thead tr')||table.querySelector('tr');
        if(!head)continue;
        const headers=[...head.querySelectorAll('th,td')].map(cell=>clean(cell.textContent));
        const idxTitle=headers.findIndex(h=>titleHeader.test(h)&&!skipHeader.test(h));
        const idxQty=headers.findIndex(h=>/库存数量|数量|quantity/i.test(h)&&!/价格|price/i.test(h));
        const idxUpdated=headers.findIndex(h=>/上次更新|更新|updated/i.test(h));
        for(const tr of [...table.querySelectorAll('tbody tr')]){
          const cells=[...tr.querySelectorAll('td')];
          if(!cells.length)continue;
          let title=idxTitle>=0&&cells[idxTitle]?clean(cells[idxTitle].textContent):'';
          if(!title)title=cells.map(cell=>clean(cell.textContent)).filter(text=>text.length>12&&!/^[\d\s.,:¥$€£/-]+$/.test(text)).sort((a,b)=>b.length-a.length)[0]||'';
          if(!title)continue;
          const qty=idxQty>=0&&cells[idxQty]?parseInt(clean(cells[idxQty].textContent).replace(/[^0-9]/g,''),10):NaN;
          push(title,Number.isFinite(qty)?qty:null,idxUpdated>=0&&cells[idxUpdated]?clean(cells[idxUpdated].textContent):'',tr);
        }
      }
      if(!rows.length){
        for(const row of [...document.querySelectorAll('[role="row"],li.s-item,article')]){
          const node=row.querySelector('[class*="title"],h1,h2,h3,h4')||row.querySelector('a[href*="/itm/"],a[href*="draft"]');
          const title=clean((node&&node.textContent)||'');
          if(title.length<8)continue;
          const qtyMatch=clean(row.textContent).match(/(\d+)\s*(?:件|个|available|quantity)/i);
          push(title,qtyMatch?parseInt(qtyMatch[1],10):null,'',row);
        }
      }
      const table=document.querySelector('table');
      const headText=clean(table?((table.querySelector('thead')||table).textContent||''):'').slice(0,400);
      const emptyText=/没有草稿|暂无草稿|没有任何草稿|尚无草稿|you have no drafts|no drafts|0\s*个草稿/i.test(bodyText);
      const emptyTable=Boolean(table)&&!rows.length&&/标题|商品标题|名称|title|item name/i.test(headText);
      const isDisabled=el=>Boolean(el.disabled)||el.getAttribute('aria-disabled')==='true'||/\bdisabled\b/i.test(String(el.className||''));
      const label=el=>clean((el.textContent||'')+' '+(el.getAttribute('aria-label')||'')+' '+(el.getAttribute('title')||''));
      const pageControls=[...document.querySelectorAll('[class*="pagin" i] a,[class*="pagin" i] button,nav[aria-label*="分页"] a,nav[aria-label*="分页"] button,nav[aria-label*="pagin" i] a,nav[aria-label*="pagin" i] button')]
        .filter(el=>!/ipp|size|per-?page|每页/i.test(String(el.className||'')+' '+(el.getAttribute('aria-label')||'')));
      const nextControl=pageControls.find(el=>/下一页|下页|next|›|»|→/i.test(label(el)));
      const hasNext=Boolean(nextControl&&!isDisabled(nextControl));
      // 有分页控件却认不出「下一页」：无法判断是否还有下一页，一律算没读完
      const unknownPaging=pageControls.length>0&&!nextControl;
      // 骨架/转圈还在渲染时不能当空列表：只有可见的加载标记才算加载中
      const loading=Boolean([...document.querySelectorAll('[aria-busy="true"],[class*="loading" i],[class*="spinner" i],[class*="skeleton" i]')].find(el=>el.getClientRects().length>0));
      const pageShell=/drafts|草稿/i.test(clean(document.title)+' '+bodyText.slice(0,600));
      // 空列表要有据可依才算读到：明确空态文案、空表格、或草稿栏外壳已渲染且没有分页可翻；
      // 读成空时自愈一律不动数据（见 planStaleDraftHeal），不会因此误删任何本地行
      const emptyState=!rows.length&&!loading&&(emptyText||emptyTable||(pageShell&&!pageControls.length));
      const listReady=rows.length>0||emptyState;
      const stableCandidate=document.readyState==='complete'&&!loading&&rows.length>0;
      return JSON.stringify({rows,login,verification,errorPage,listReady,emptyState,hasNext,unknownPaging,stableCandidate,url:location.href});
    })()`
  }
  /** 草稿栏翻页：只点分页区里认得出的「下一页」，认不出就不点（由调用方判为没读完） */
  private ebayDraftNextPageScript():string {
    return String.raw`(() => {
      const clean=v=>(v||'').replace(/\s+/g,' ').trim();
      const isDisabled=el=>Boolean(el.disabled)||el.getAttribute('aria-disabled')==='true'||/\bdisabled\b/i.test(String(el.className||''));
      const label=el=>clean((el.textContent||'')+' '+(el.getAttribute('aria-label')||'')+' '+(el.getAttribute('title')||''));
      const controls=[...document.querySelectorAll('[class*="pagin" i] a,[class*="pagin" i] button,nav[aria-label*="分页"] a,nav[aria-label*="分页"] button,nav[aria-label*="pagin" i] a,nav[aria-label*="pagin" i] button')]
        .filter(el=>!/ipp|size|per-?page|每页/i.test(String(el.className||'')+' '+(el.getAttribute('aria-label')||'')));
      const next=controls.find(el=>/下一页|下页|next|›|»|→/i.test(label(el))&&!isDisabled(el));
      if(!next)return false;
      next.click();
      return true;
    })()`
  }
  /** 草稿栏后台读回：逐页取标题/草稿号/续作原链接/库存数量；隐藏视图，不拉走用户可见页签。
   *  complete＝确认逐页读完：翻不动、翻页后没有新行、分页控件看不懂、页数超上限一律为 false，调用方据此不做任何删除。 */
  async readEbayDraftRowsBackground(accountId:string):Promise<{rows:EbayDraftRow[];pageOk:boolean;reason:string;url:string;complete:boolean}> {
    return this.runEbayBackgroundScrape(accountId, async()=>{
      const contents=this.ensureEbayBackgroundView(accountId).webContents
      await contents.loadURL('https://www.ebay.com/sh/lst/drafts').catch(()=>undefined)
      type DraftPage={rows?:EbayDraftRow[];login?:boolean;verification?:boolean;errorPage?:boolean;listReady?:boolean;emptyState?:boolean;hasNext?:boolean;unknownPaging?:boolean;stableCandidate?:boolean;url?:string}
      const keyOf=(row:EbayDraftRow)=>row.draftId||`${row.title}|${row.quantity}`
      const signatureOf=(parsed:DraftPage)=>(parsed.rows||[]).map(row=>`${row.draftId}|${row.title}|${row.quantity}`).join('~')+(parsed.emptyState?'#empty':'')
      const sample=async():Promise<DraftPage>=>{
        const raw=await contents.executeJavaScript(this.ebayDraftRowsScript(),true).catch(()=>'') as string
        try{return JSON.parse(raw||'{}')}catch{return {}}
      }
      const readPage=async(allowFast=false):Promise<DraftPage>=>{
        if(allowFast){
          const first=await sample()
          if(first.login||first.verification||first.errorPage)return first
          if(first.stableCandidate){
            await this.sleep(300)
            const second=await sample()
            if(second.login||second.verification||second.errorPage)return second
            if(second.stableCandidate&&signatureOf(first)===signatureOf(second))return second
            // 快速样本变化后从零开始走原双样本，避免把变化前的读数计入稳定性。
          }
        }
        let parsed:DraftPage={}
        let signature=''
        let stable=0
        for(let attempt=0;attempt<10;attempt+=1){
          await this.sleep(900)
          parsed=await sample()
          if(parsed.login||parsed.verification||parsed.errorPage)break
          // 行或空态连续两次读数一致才认定渲染完成：骨架刚加载完的那一轮不算
          if((parsed.rows||[]).length||parsed.emptyState){
            const next=signatureOf(parsed)
            stable=next===signature?stable+1:0
            signature=next
            if(stable>=1)break
          }
        }
        return parsed
      }
      const first=await readPage(true)
      if(first.login||first.verification||first.errorPage||!first.listReady){
        const reason=first.login?'eBay 店铺登录会话已失效':first.verification?'eBay 要求安全验证':first.errorPage?'eBay 草稿栏返回错误页':'eBay 草稿栏未加载出草稿列表'
        return {rows:[],pageOk:false,reason,url:first.url||contents.getURL(),complete:false}
      }
      const rows:EbayDraftRow[]=[...(first.rows||[])]
      const seen=new Set(rows.map(keyOf))
      let current=first
      let complete=!current.hasNext&&!current.unknownPaging
      let pages=1
      while(current.hasNext&&pages<20){
        const clicked=await contents.executeJavaScript(this.ebayDraftNextPageScript(),true).catch(()=>false) as boolean
        if(!clicked){complete=false;break}
        const next=await readPage()
        if(next.login||next.verification||next.errorPage||!next.listReady){complete=false;break}
        const fresh=(next.rows||[]).filter(row=>{const key=keyOf(row);if(seen.has(key))return false;seen.add(key);return true})
        // 翻页后一条新行都没有：分页没真的翻动，不能当作读完
        if(!fresh.length){complete=false;break}
        for(const row of fresh)rows.push({...row,order:rows.length})
        current=next
        pages+=1
        complete=!current.hasNext&&!current.unknownPaging
      }
      if(current.hasNext)complete=false
      return {rows,pageOk:true,reason:'',url:current.url||contents.getURL(),complete}
    })
  }
  /** 后台库存读回：隐藏视图刮草稿栏「库存数量」列，不附着不拉走用户页签；用完即关 */
  async readEbayDraftQuantityBackground(accountId:string, listingId='', title=''):Promise<{quantity:number|null;at:string;url:string}> {
    const base=this.detailTabs.get(`login-${accountId}`)
    const at=new Date().toISOString()
    if(!base||base.view.webContents.isDestroyed())return {quantity:null,at,url:''}
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const url='https://www.ebay.com/sh/lst/drafts'
    try{
      await view.webContents.loadURL(url)
      let value=''
      for(let attempt=0;attempt<8;attempt+=1){
        await this.sleep(900)
        value=await view.webContents.executeJavaScript(this.ebayDraftsQuantityScript(listingId,title),true) as string
        if(value)break
      }
      const n=parseInt(String(value).replace(/[^0-9]/g,''),10)
      return {quantity:Number.isFinite(n)?n:null,at,url}
    }catch{
      return {quantity:null,at,url}
    }finally{
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }
  async readEbayPlatformCategories(accountId:string,query:string):Promise<EbayPlatformCategoryOption[]> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw new Error('请先在「店铺采集」打开当前 eBay 店铺并完成登录，再获取平台类目')
    const term=query.replace(/\s+/g,' ').trim()
    if(!term)throw new Error('请先填写核心商品词')
    const url=`https://www.ebay.com/sl/prelist/identify?sr=sug&title=${encodeURIComponent(term)}&isUid=false&sssr=shListingsTopNav`
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    const extractScript=`(()=>{
      const clean=value=>(value||'').replace(/\\s+/g,' ').trim();
      const bodyText=clean(document.body?.innerText);
      const verification=${challengeRegexSource('VERIFY')}.test(bodyText+' '+location.href);
      // 页面脚本只回传脚本文本片段，候选解析全部留在主进程（src/shared/ebayPlatformCategoryParse.ts）
      const scriptText=[...document.querySelectorAll('script')].map(node=>node.textContent||'').join('\\n');
      const recIndex=scriptText.indexOf('"categoryRecommendation"');
      const legacyIndex=scriptText.indexOf('"CategoryViewModel"');
      const known=[recIndex,legacyIndex].filter(index=>index>=0);
      const recommendationChunk=known.length?scriptText.slice(Math.min(...known),Math.max(...known)+200000):'';
      return {recommendationChunk,verification,login:Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(location.pathname.toLowerCase())};
    })()`
    try {
      await view.webContents.loadURL(url.toString())
      for(let attempt=0;attempt<20;attempt+=1){
        const result=await view.webContents.executeJavaScript(extractScript) as {recommendationChunk:string;login:boolean;verification:boolean}
        if(result.login)throw new Error('eBay登录会话已失效，请先返回店铺采集完成登录')
        if(result.verification)throw new Error('eBay要求安全验证，请先在店铺采集浏览器中完成人工验证')
        const options=toEbayPlatformCategoryOptions(parseEbayPlatformCategoryRecommendations(result.recommendationChunk))
        if(options.length)return options
        await this.sleep(750)
      }
      throw new Error('未能从 eBay 识别出可用的推荐类目。请点「重新获取」重试。')
    } finally {
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }

  async setEbayDeliveryCountry(country:EbayDeliveryCountry):Promise<EbayDeliveryCountryResult> {
    const view=this.attached
    const current=view&&!view.webContents.isDestroyed()?view.webContents.getURL():''
    let hasEbayView=false
    try{hasEbayView=Boolean(view)&&isEbayDotComHost(new URL(current).hostname)}catch{hasEbayView=false}
    if(!view||!hasEbayView)return resolveEbayDeliveryCountry({requested:country,hasEbayView:false})
    const listingForm=isEbayListingFormUrl(current)
    const currentPostal=readEbayDeliveryPostal(await view.webContents.executeJavaScript(`((window.GHpre&&window.GHpre.shipToLocation)||'')`,true) as string)
    const session=view.webContents.session
    const retention=resolvePostalRetention({currentPostal,rememberedPostal:this.ebayDeliveryPostalSnapshots.get(session)?.postal})
    if(retention.shouldSnapshot){
      const cookie=(await view.webContents.session.cookies.get({name:'nonsession'})).find(item=>item.domain==='.ebay.com')
      if(cookie)this.ebayDeliveryPostalSnapshots.set(session,{postal:currentPostal,cookie})
    }
    const postalBefore=retention.postalBefore
    const postalSnapshot=this.ebayDeliveryPostalSnapshots.get(session)?.cookie
    const postRaw=await view.webContents.executeJavaScript(`(async()=>{
      try{
        const res=await fetch('/gh/setuserpreference',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({userPreferedCountry:${JSON.stringify(ebayDeliveryAlpha3(country))}})});
        const text=await res.text();
        let accepted=false;
        try{accepted=JSON.parse(text).status==='success'}catch{}
        return JSON.stringify({status:res.status,accepted});
      }catch{return JSON.stringify({status:0,accepted:false})}
    })()`,true) as string
    const post=parseEbayPreferencePost(postRaw)
    if(!post.accepted)return resolveEbayDeliveryCountry({requested:country,hasEbayView:true,postAccepted:false,postStatus:post.status||undefined})
    const lang=ebayNativeLanguage(country)
    const dp1=(await session.cookies.get({name:'dp1'})).find(item=>item.domain==='.ebay.com')
    const nativeDp1=dp1?buildNativeLanguageDp1(dp1.value,country,Date.now()):null
    if(nativeDp1&&dp1){
      await session.cookies.set({url:'https://www.ebay.com/',name:'dp1',value:nativeDp1,domain:dp1.domain,path:dp1.path,secure:dp1.secure,httpOnly:dp1.httpOnly,sameSite:dp1.sameSite==='unspecified'?undefined:dp1.sameSite,expirationDate:dp1.expirationDate})
    }
    if(listingForm){
      await session.fetch('https://my.ebay.com/ws/eBayISAPI.dll?UpdateUserInfo',{credentials:'include'}).catch(()=>undefined)
      return resolveEbayDeliveryCountry({requested:country,hasEbayView:true,postAccepted:true,postStatus:post.status,listingForm:true,postalBefore,languageTarget:lang})
    }
    const langUrl=new URL(current)
    langUrl.searchParams.set('lang',lang)
    let header=await this.reloadAndReadShipToLocation(view,langUrl.toString())
    if(country==='US'&&postalBefore&&postalSnapshot&&readEbayDeliveryPostal(header.shipToLocation)===''){
      await session.cookies.set({
        url:'https://www.ebay.com/',
        name:postalSnapshot.name,
        value:postalSnapshot.value,
        domain:postalSnapshot.domain,
        path:postalSnapshot.path,
        secure:postalSnapshot.secure,
        httpOnly:postalSnapshot.httpOnly,
        sameSite:postalSnapshot.sameSite==='unspecified'?undefined:postalSnapshot.sameSite,
        expirationDate:postalSnapshot.expirationDate
      })
      header=await this.reloadAndReadShipToLocation(view)
    }
    await session.fetch('https://my.ebay.com/ws/eBayISAPI.dll?UpdateUserInfo',{credentials:'include'}).catch(()=>undefined)
    header=await this.reloadAndReadShipToLocation(view)
    return resolveEbayDeliveryCountry({requested:country,hasEbayView:true,postAccepted:true,postStatus:post.status,shipToLocation:header.shipToLocation,postalBefore,language:header.lng,languageTarget:lang})
  }

  async getEbayDeliveryLanguage():Promise<string|null> {
    const view=this.attached
    if(!view||view.webContents.isDestroyed())return null
    let hostname=''
    try{hostname=new URL(view.webContents.getURL()).hostname}catch{return null}
    if(!isEbayDotComHost(hostname))return null
    const lng=await view.webContents.executeJavaScript(`(((window.GH||{}).C||{}).lng||'')`,true) as string
    return lng||null
  }

  private async reloadAndReadShipToLocation(view:WebContentsView,url?:string):Promise<{shipToLocation:string|null;lng:string|null}> {
    await view.webContents.executeJavaScript(`window.__crossBorderDeliveryProbe=1`,true)
    if(url)await view.webContents.loadURL(url)
    else view.webContents.reload()
    let header:{shipToLocation:string|null;lng:string|null}={shipToLocation:null,lng:null}
    await pollUntil(async()=>{
      if(view.webContents.isDestroyed())return false
      const value=await view.webContents.executeJavaScript(`window.__crossBorderDeliveryProbe?'':JSON.stringify({ship:((window.GHpre&&window.GHpre.shipToLocation)||''),lng:(((window.GH||{}).C||{}).lng||'')})`,true) as string
      if(!value)return false
      const parsed=JSON.parse(value) as {ship:string;lng:string}
      header={shipToLocation:parsed.ship||null,lng:parsed.lng||null}
      return true
    },{intervalMs: 600, timeoutMs: 15000})
    return header
  }

  private async injectEbayScrollbars(view:WebContentsView) {
    if(view.webContents.isDestroyed())return
    const current=view.webContents.getURL()
    let hostname=''
    try{hostname=new URL(current).hostname}catch{return}
    if(!(hostname==='ebay.com'||hostname.endsWith('.ebay.com')))return
    await view.webContents.executeJavaScript(`(() => {
      const id='__cross_border_ebay_scrollbars';
      let style=document.getElementById(id);
      if(!style){
        style=document.createElement('style');
        style.id=id;
        style.textContent=\`
        html { overflow:scroll!important; scrollbar-gutter:stable both-edges; }
        body { min-width:1600px!important; }
        html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar { width:12px!important; height:12px!important; }
        html::-webkit-scrollbar-track, body::-webkit-scrollbar-track, *::-webkit-scrollbar-track { background:#eef1f2!important; }
        html::-webkit-scrollbar-thumb, body::-webkit-scrollbar-thumb, *::-webkit-scrollbar-thumb { min-width:42px; min-height:42px; background:#b7bec1!important; border:2px solid #eef1f2!important; border-radius:8px!important; }
        html::-webkit-scrollbar-thumb:hover, body::-webkit-scrollbar-thumb:hover, *::-webkit-scrollbar-thumb:hover { background:#8f999d!important; }
        html::-webkit-scrollbar-corner, body::-webkit-scrollbar-corner, *::-webkit-scrollbar-corner { background:#eef1f2!important; }
      \`;
        document.documentElement.appendChild(style);
      }
      return true;
    })()`,true)
  }

  async fillActiveLogin(username: string, password: string, submit = false, targetView?: WebContentsView) {
    const view = targetView || this.attached
    if (!view) throw new Error('当前没有可用的平台浏览器')
    const currentUrl = new URL(view.webContents.getURL())
    if (currentUrl.protocol !== 'https:') throw new Error('仅允许在HTTPS平台页面填充凭据')
    const attachedGroup = [...this.detailTabs.values()].find(entry => entry.view === view)?.group || ''
    const viewDomains = this.viewPlatformDomains(view)
    const allowedDomains = this.active === '1688' ? (this.supplyPlatformCode==='GIGACLOUD'?['gigab2b.com']:['1688.com']) : viewDomains.length ? viewDomains : this.active === 'web' ? this.credentialDomains : this.marketplaceDomains
    const allowed = hostAllowedForDomains(currentUrl.hostname, allowedDomains)
    if (!allowed) throw new Error(`当前页面不是已允许的平台域名：${attachedGroup?`当前货盘平台 ${attachedGroup} `:''}仅允许 ${allowedDomains.join('、')||'（无）'}，请先打开对应平台页面`)
    // 登录页门卫：刊登/草稿页与登录页同域，username 兜底 input[type=text] 会命中标题框把用户名写进标题
    // （现网取证：草稿标题被覆盖成店铺用户名）。非登录页一律拒绝填充，绝不把凭据写进刊登/草稿表单。
    const isLoginPage = await view.webContents.executeJavaScript(`(()=>Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||/\\/signin|\\/login|\\/reg/i.test(location.pathname))()`, true) as boolean
    if(!isLoginPage)throw new Error('当前页面不是登录页，已拒绝填充凭据，避免把账号/密码写进刊登或草稿表单；请先打开平台登录页再填写。')
    const fillOnce = () => view.webContents.executeJavaScript(`(async () => {
      const visible = element => element && element.getClientRects().length > 0 && !element.disabled;
      const usernameSelectors = ['input[type="email"]','input[name*="login" i]','input[name*="user" i]','input[name*="account" i]','input[autocomplete="username"]','input[type="tel"]','input[type="text"]'];
      const passwordSelectors = ['input[type="password"]','input[autocomplete="current-password"]'];
      const find = selectors => selectors.map(selector => [...document.querySelectorAll(selector)].find(visible)).find(Boolean);
      const set = (element, value) => { if (!element || !value) return false; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set; setter?.call(element,value); element.dispatchEvent(new Event('input',{bubbles:true})); element.dispatchEvent(new Event('change',{bubbles:true})); return true; };
      const usernameFilled=set(find(usernameSelectors),${JSON.stringify(username)}); const passwordFilled=set(find(passwordSelectors),${JSON.stringify(password)});
      let submitted=false;
      if (${JSON.stringify(submit)} && (usernameFilled || passwordFilled)) {
        const candidates=[...document.querySelectorAll('button,input[type="submit"]')].filter(element=>element.getClientRects().length>0);
        const label=element => (element.textContent || element.value || '').trim();
        const login=candidates.find(element => /^(login|log in|sign in|登录|登入)( now)?$/i.test(label(element)));
        const next=candidates.find(element => /^(continue|next|继续|下一步)$/i.test(label(element)));
        const enabledSubmit=candidates.find(element=>element.type==='submit'&&!element.disabled);
        const anySubmit=candidates.find(element=>element.type==='submit');
        const action=passwordFilled?(login || enabledSubmit || anySubmit):(next || login || enabledSubmit || anySubmit);
        // 站点要求先勾条款才放开登录按钮（大健云仓 Login Now 未勾条款时 disabled）：
        // 仅在动作按钮被禁用时勾选文案含条款/隐私/协议的未勾复选框，按钮仍被禁用就绝不点击
        if (action && action.disabled) {
          const termsBox=[...document.querySelectorAll('input[type="checkbox"]')].find(box => !box.checked && /terms|privacy|agree|条款|隐私|协议/i.test(box.closest('label')?.textContent || (box.id ? document.querySelector('label[for="'+box.id+'"]')?.textContent : '') || box.parentElement?.textContent || ''));
          if (termsBox) {
            (termsBox.closest('.el-checkbox')?.querySelector('.el-checkbox__inner') || termsBox).click();
            if (!termsBox.checked) termsBox.click();
            await new Promise(resolve=>setTimeout(resolve,200));
          }
        }
        if (action && !action.disabled) { action.click(); submitted=true; }
      }
      const verificationRequired=[...document.querySelectorAll('[class*="captcha" i],[class*="verify" i],input[placeholder*="code" i]')].some(visible);
      return { usernameFilled, passwordFilled, submitted, verificationRequired, url:location.origin };
    })()`, true) as Promise<{usernameFilled:boolean;passwordFilled:boolean;submitted:boolean;verificationRequired:boolean;url:string}>
    let result=await fillOnce()
    if (submit && result.usernameFilled && !result.passwordFilled && result.submitted && !result.verificationRequired) {
      const deadline=Date.now()+15000
      while(Date.now()<deadline) {
        await new Promise(resolve=>setTimeout(resolve,500))
        try {
          const next=await fillOnce()
          result={usernameFilled:result.usernameFilled||next.usernameFilled,passwordFilled:result.passwordFilled||next.passwordFilled,submitted:result.submitted||next.submitted,verificationRequired:next.verificationRequired,url:next.url}
          if(next.passwordFilled||next.verificationRequired)break
        } catch {
          // eBay 正在切换账号页和密码页时执行上下文会短暂销毁，继续等待新页面。
        }
      }
    }
    return result
  }

  // 挂载后先注入加载占位，首载期间用户看到的是加载态而非纯白空白。
  // 真机新建 WebContentsView 初始 getURL() 是空串（CDP 目标却显示 about:blank），守卫必须两者都认
  private splashEbayLoading(view:WebContentsView){
    const url=view.webContents.getURL()
    if(url!=='about:blank'&&url!=='')return Promise.resolve()
    return view.webContents.executeJavaScript(`(()=>{document.body.innerHTML='<div style="position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#ffffff;font:14px/1.6 -apple-system,PingFang SC,sans-serif;color:#5f6b70"><div style="width:34px;height:34px;border:3px solid #d8e6e4;border-top-color:#0f766e;border-radius:50%;animation:ebSpin .9s linear infinite"></div><div>正在打开 eBay 店铺…</div><style>@keyframes ebSpin{to{transform:rotate(360deg)}}</style></div>';return true})()`,true).catch(()=>undefined)
  }

  /** eBay 主框架被风控拦截（4xx/5xx 且文档为空）时在页面内出完整中文诊断卡，避免 431 空文档被静默渲染成「一片空白」 */
  private bindEbayBlockedNotice(view:WebContentsView){
    const contents=view.webContents
    contents.on('did-navigate', (_event, _url, httpStatusCode) => { this.ebayMainFrameStatus.set(contents, httpStatusCode) })
    contents.on('did-stop-loading', () => { void this.showEbayBlockedNotice(contents) })
    contents.on('did-navigate-in-page', (_event, url) => { this.handleEbayBlockedAction(contents, url) })
  }

  private async showEbayBlockedNotice(contents:WebContents){
    const status=this.ebayMainFrameStatus.get(contents)
    if(!status||!isEbayBlockedStatus(status)||contents.isDestroyed())return
    try { await contents.executeJavaScript(buildEbayBlockedNoticeScript(status),true) } catch { /* 页面已销毁或正在导航，本次不注入 */ }
  }

  private handleEbayBlockedAction(contents:WebContents,url:string){
    if(!url.includes(EBAY_CLEAR_CHALLENGE_HASH))return
    void this.clearEbayChallengeCookiesAndReload(contents)
  }

  private async clearEbayChallengeCookiesAndReload(contents:WebContents){
    if(contents.isDestroyed())return
    try {
      const removed=await this.clearEbayChallengeCookies(contents.session)
      console.info(`[ebay-blocked] 已清理 ${removed} 个 eBay 风控验证 Cookie，正在重新加载`)
    } catch(error) {
      console.error('[ebay-blocked] 清理 eBay 风控验证 Cookie 失败：', error)
    }
    if(!contents.isDestroyed())contents.reload()
  }

  private async clearEbayChallengeCookies(session:Session){
    const cookies=await session.cookies.get({})
    const removals=pickEbayChallengeCookies(cookies)
    let removed=0
    for(const item of removals){
      try { await session.cookies.remove(item.url,item.name); removed+=1 } catch { /* 单条删除失败不阻断其余清理 */ }
    }
    return removed
  }

  private async waitEbayViewReady(view:WebContentsView){
    const failure=this.credentialLoadFailures.get(view)
    if(failure&&view.webContents.getURL()==='about:blank')return failure
    for(let attempt=0;attempt<60&&view.webContents.isLoading();attempt+=1)await this.sleep(250)
    return ''
  }

  private async inspectEbayLogin(view:WebContentsView) {
    return view.webContents.executeJavaScript(`(() => {
      const visible=element=>Boolean(element&&element.getClientRects().length&&!element.disabled);
      const first=selectors=>selectors.map(selector=>[...document.querySelectorAll(selector)].find(visible)).find(Boolean);
      const username=first(['#userid','input[name="userid"]','input[autocomplete="username"]','input[type="email"]','input[type="text"]']);
      const password=first(['#pass','input[name="pass"]','input[autocomplete="current-password"]','input[type="password"]']);
      const oneTimeCode=first(['input[autocomplete="one-time-code"]','input[name*="otp" i]','input[name*="securityCode" i]','input[id*="securityCode" i]','input[name*="verification" i]']);
      const captcha=first(['iframe[src*="captcha" i]','iframe[src*="recaptcha" i]','iframe[src*="hcaptcha" i]','[class*="captcha" i] canvas','[id*="captcha" i] canvas']);
      const text=(document.body?.innerText||'').replace(/\\s+/g,' ').slice(0,30000);
      const url=location.href;
      const lowerUrl=url.toLowerCase();
      const signedInLink=Boolean(document.querySelector('a[href*="SignOut" i],a[href*="signout" i],a[href*="mye/myebay" i],a[href*="/sh/ovw" i]'));
      const sellerHub=!lowerUrl.includes('signin')&&!lowerUrl.includes('login')&&/\\/sh\\//i.test(new URL(url).pathname);
      const passwordError=/password.{0,30}(incorrect|invalid|doesn't match|wrong)|incorrect password|密码.{0,12}(错误|不正确)|账号或密码/i.test(text);
      const securityPage=Boolean(oneTimeCode||captcha)||(!password&&!username&&/security code|verification code|verify (?:it'?s|your)|验证码|安全验证|短信验证|邮箱验证|确认是您本人|confirm your identity/i.test(text));
      const passkey=!password&&/passkey|安全密钥|通行密钥/i.test(text);
      const listingForm=!lowerUrl.includes('signin')&&!lowerUrl.includes('login')&&!securityPage&&/\\/(lstng|sl\\/list)/i.test(new URL(url).pathname);
      let phase='UNKNOWN';
      if(sellerHub||signedInLink||listingForm)phase='ONLINE';
      else if(passwordError)phase='ERROR';
      else if(securityPage||passkey)phase='VERIFICATION';
      else if(password)phase='PASSWORD';
      else if(username)phase='USERNAME';
      else if(lowerUrl.includes('signin')||lowerUrl.includes('login'))phase='OFFLINE';
      return {phase,url,errorMessage:passwordError?'eBay提示密码不正确':''};
    })()`,true) as Promise<{phase:'ONLINE'|'ERROR'|'VERIFICATION'|'PASSWORD'|'USERNAME'|'OFFLINE'|'UNKNOWN';url:string;errorMessage:string}>
  }

  private async submitEbayLoginStep(view:WebContentsView,username:string,password:string,phase:'USERNAME'|'PASSWORD') {
    return view.webContents.executeJavaScript(`(() => {
      const visible=element=>Boolean(element&&element.getClientRects().length&&!element.disabled);
      const first=selectors=>selectors.map(selector=>[...document.querySelectorAll(selector)].find(visible)).find(Boolean);
      const setValue=(element,value)=>{if(!element||!value)return false;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;setter?.call(element,value);element.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:value}));element.dispatchEvent(new Event('change',{bubbles:true}));element.dispatchEvent(new Event('blur',{bubbles:true}));return true};
      const usernameInput=first(['#userid','input[name="userid"]','input[autocomplete="username"]','input[type="email"]','input[type="text"]']);
      const passwordInput=first(['#pass','input[name="pass"]','input[autocomplete="current-password"]','input[type="password"]']);
      const usernameFilled=${JSON.stringify(phase)}==='USERNAME'&&setValue(usernameInput,${JSON.stringify(username)});
      const passwordFilled=${JSON.stringify(phase)}==='PASSWORD'&&setValue(passwordInput,${JSON.stringify(password)});
      if(passwordFilled){const keep=first(['#kmsi-checkbox','input[name*="keep" i][type="checkbox"]','input[id*="keep" i][type="checkbox"]']);if(keep&&!keep.checked)keep.click()}
      const buttons=[...document.querySelectorAll('button,input[type="submit"]')].filter(visible);
      const label=element=>((element.textContent||element.value||element.getAttribute('aria-label')||'').replace(/\\s+/g,' ').trim());
      const action=${JSON.stringify(phase)}==='PASSWORD'
        ? first(['#sgnBt','button[name="sgnBt"]','button[type="submit"]','input[type="submit"]'])||buttons.find(element=>/^(sign in|log in|login|登录|登入)$/i.test(label(element)))
        : first(['#signin-continue-btn','button[name="signin-continue-btn"]','button[type="submit"]','input[type="submit"]'])||buttons.find(element=>/^(continue|next|继续|下一步)$/i.test(label(element)));
      let submitted=false;
      if(action&&(usernameFilled||passwordFilled)){action.click();submitted=true}
      return {usernameFilled,passwordFilled,submitted,url:location.href};
    })()`,true) as Promise<{usernameFilled:boolean;passwordFilled:boolean;submitted:boolean;url:string}>
  }

  // DOM 判登录态会把陈旧 signin 页签误判成未登录（分区 cookie 其实有效）：先查会话 cookie，
  // 有效只刷新复检、绝不重填凭据；cookie 缺失/过期或刷新后仍 signin 才回落自动填写
  private async ebaySessionCookiesAlive(view:WebContentsView):Promise<boolean>{
    try{
      const cookies=await view.webContents.session.cookies.get({name:'nonsession'})
      const now=Date.now()/1000
      return cookies.some(cookie=>/(^|\.)ebay\.com$/.test(cookie.domain||'')&&(!cookie.expirationDate||cookie.expirationDate>now))
    }catch{return false}
  }

  // 登录成功后把同分区仍停在 signin.ebay.com 的其它页签刷回 Seller Hub；
  // splashui 验证页签可能正在人工验证，不动；他店页签不动
  private reviveStaleEbaySigninTabs(accountId:string,except:WebContentsView){
    for(const tab of this.detailTabs.values()){
      if(tab.scopeId!==accountId||tab.view===except||tab.view.webContents.isDestroyed())continue
      if(!/^https:\/\/signin\.ebay\.com\//i.test(tab.view.webContents.getURL()))continue
      void tab.view.webContents.loadURL('https://www.ebay.com/sh/ovw').catch(()=>undefined)
    }
  }

  async ensureEbayLogin(accountId:string,username:string,password:string,allowAutoLogin:boolean):Promise<EbayLoginResult> {
    const activeTab=this.detailTabs.get(this.activeTabId)
    const view=(activeTab?.scopeId===accountId?activeTab:this.detailTabs.get(`login-${accountId}`))?.view
    if(!view||view.webContents.isDestroyed())throw new Error('eBay店铺浏览器尚未初始化')
    const runVersion=this.activationVersion
    const active=()=>this.browserVisible&&this.attached===view&&runVersion===this.activationVersion
    const result=(status:EbayLoginResult['status'],message:string,url:string,autoLoginAttempted=false):EbayLoginResult=>({status,message,url,autoLoginAttempted})
    const loadFailure=await this.waitEbayViewReady(view)
    if(loadFailure)return result('ERROR',`eBay页面打开失败：${loadFailure}。请检查网络后重试`,view.webContents.getURL())
    const first=await this.inspectEbayLogin(view).catch(()=>null)
    if(!first)return result('ERROR','eBay页面尚未就绪，请重试',view.webContents.getURL())
    let state=first
    if(state.phase==='ONLINE'){this.reviveStaleEbaySigninTabs(accountId,view);return result('ONLINE','eBay会话有效，已直接进入店铺',state.url)}
    if(state.phase==='VERIFICATION')return result('VERIFICATION_REQUIRED','需要人工完成eBay验证，完成后将自动继续',state.url)
    if(state.phase==='ERROR')return result('ERROR',state.errorMessage||'eBay登录失败',state.url)
    // 首载刚落地＝服务端新鲜判定：signin+cookie 有效也无需再重导航复检，直接回落自动填写
    const freshLoad=(this.ebayFreshLoadUntil.get(view)||0)>Date.now()
    if(!freshLoad&&(state.phase==='USERNAME'||state.phase==='PASSWORD'||state.phase==='OFFLINE')&&await this.ebaySessionCookiesAlive(view)){
      try{await view.webContents.loadURL('https://www.ebay.com/sh/ovw')}catch{/* 刷新失败回落原自动填写流程 */}
      let settledFormStreak=0
      for(let attempt=0;attempt<20;attempt+=1){
        if(!active())return result('OFFLINE','已停止过期的eBay登录任务',view.webContents.getURL())
        try{state=await this.inspectEbayLogin(view)}catch{await this.sleep(500);continue}
        if(state.phase==='ONLINE'){this.reviveStaleEbaySigninTabs(accountId,view);return result('ONLINE','已恢复原有eBay登录会话',state.url)}
        if(state.phase==='VERIFICATION')return result('VERIFICATION_REQUIRED','需要人工完成eBay验证，完成后将自动继续',state.url)
        // 刷新后连续两次落登录表单＝服务端会话真失效，立即回落自动填写，不再空转满 20 轮
        if(state.phase==='USERNAME'||state.phase==='PASSWORD'){settledFormStreak+=1;if(settledFormStreak>=2)break}else settledFormStreak=0
        await this.sleep(500)
      }
    }
    if(!allowAutoLogin)return result('OFFLINE','eBay会话已失效；请开启“会话失效时允许安全自动填写”',state.url)
    if(!username||!password)return result('CREDENTIALS_REQUIRED','请先保存完整的eBay登录凭据',state.url)
    const recent=this.ebayAutoLoginAttemptedAt.get(accountId)||0
    let usernameSubmitted=false
    let passwordSubmitted=false
    for(let attempt=0;attempt<40;attempt+=1) {
      if(!active())return result('OFFLINE','已停止过期的eBay登录任务',view.webContents.getURL(),passwordSubmitted)
      // 提交后 eBay 导航会短暂销毁执行上下文，抛错时继续等下一轮，不中断整链
      try{state=await this.inspectEbayLogin(view)}catch{await this.sleep(500);continue}
      if(state.phase==='ONLINE'){this.reviveStaleEbaySigninTabs(accountId,view);return result('ONLINE',passwordSubmitted?'自动登录成功，已进入eBay店铺':'已恢复原有eBay登录会话',state.url,passwordSubmitted)}
      if(state.phase==='VERIFICATION')return result('VERIFICATION_REQUIRED','凭据已填写，请人工完成验证；完成后将自动继续',state.url,passwordSubmitted)
      if(state.phase==='ERROR')return result('ERROR',state.errorMessage||'eBay登录失败，请检查凭据',state.url,passwordSubmitted)
      if(state.phase==='USERNAME'&&!usernameSubmitted) {
        const action=await this.submitEbayLoginStep(view,username,password,'USERNAME')
        usernameSubmitted=action.submitted
      } else if(state.phase==='PASSWORD'&&!passwordSubmitted) {
        if(Date.now()-recent<5*60_000)return result('OFFLINE','5分钟内已尝试过自动登录，为避免触发eBay保护暂不重复提交',state.url)
        const action=await this.submitEbayLoginStep(view,username,password,'PASSWORD')
        passwordSubmitted=action.submitted
        if(passwordSubmitted)this.ebayAutoLoginAttemptedAt.set(accountId,Date.now())
      }
      await this.sleep(500)
    }
    state=await this.inspectEbayLogin(view)
    return result(passwordSubmitted?'OFFLINE':'ERROR',passwordSubmitted?'已提交eBay登录，但尚未确认成功，系统不会重复提交':'未能识别当前eBay登录页面',state.url,passwordSubmitted)
  }

  async readEbayStoreCategories(accountId:string):Promise<EbayStoreCategory[]> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw ebayStoreViewError('请先打开当前eBay店铺并完成登录')
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    try {
      await this.loadEbayWithDirectFallback(view.webContents, 'https://www.ebay.com/sh/str/category', '店铺类目目录')
      let ready=false
      for(let attempt=0;attempt<40;attempt+=1) {
        const state=await view.webContents.executeJavaScript(`(() => {
          const text=(document.body?.innerText||'').replace(/\\s+/g,' ');
          const url=location.href.toLowerCase();
          const table=[...document.querySelectorAll('table')].find(node=>/类别编号|category number/i.test(node.innerText||''));
          const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(url);
          const verification=${challengeRegexSource('VERIFY')}.test(text+' '+url);
          return {table:Boolean(table),login,verification};
        })()`,true) as {table:boolean;login:boolean;verification:boolean}
        if(state.verification)throw new Error('eBay要求安全验证，请先在店铺采集浏览器中完成人工验证')
        if(state.login)throw new Error('eBay登录会话已失效，请先返回店铺采集完成登录')
        if(state.table){ready=true;break}
        await this.sleep(500)
      }
      if(!ready)throw new Error('未识别到eBay店铺类别表格，请确认页面已正常加载')
      await view.webContents.executeJavaScript(`(() => { const button=[...document.querySelectorAll('button,a')].find(node=>/展开所有类别|expand all categor/i.test((node.textContent||'').trim()));if(button)button.click(); })()`)
      await this.sleep(800)
      const parsed=await view.webContents.executeJavaScript(`(() => {
        const text=(document.body?.innerText||'').replace(/\\s+/g,' ');
        const countMatch=text.match(/已创建类别[：:]\\s*(\\d+)|created categor(?:y|ies)[^\\d]*(\\d+)/i);
        const expected=Number(countMatch?.[1]||countMatch?.[2]||0);
        const table=[...document.querySelectorAll('table')].find(node=>/类别编号|category number/i.test(node.innerText||''));
        if(!table)return {expected,rows:[]};
        const headers=[...table.querySelectorAll('thead th, tr:first-child th')].map(node=>(node.textContent||'').replace(/\\s+/g,' ').trim());
        const index=(pattern,fallback)=>{const found=headers.findIndex(value=>pattern.test(value));return found>=0?found:fallback};
        const nameIndex=index(/类别(?!编号)|category(?! number| id)/i,1),levelIndex=index(/级别|level/i,2),childIndex=index(/子类别|subcategor/i,3),listingIndex=index(/物品刊登|listing/i,4),idIndex=index(/类别编号|category (?:number|id)/i,5);
        const number=value=>Number(String(value||'').replace(/[^\\d]/g,''))||0;
        const rows=[...table.querySelectorAll('tbody tr, tr')].slice(1).map((row,sortOrder)=>{const cells=[...row.querySelectorAll('td,th')].map(cell=>(cell.textContent||'').replace(/\\s+/g,' ').trim());return {categoryId:(cells[idIndex]||'').replace(/\\D/g,''),name:cells[nameIndex]||'',level:Math.max(1,number(cells[levelIndex])),childCount:number(cells[childIndex]),listingCount:number(cells[listingIndex]),sortOrder}}).filter(row=>/^\\d{5,}$/.test(row.categoryId)&&row.name);
        return {expected,rows};
      })()`,true) as {expected:number;rows:Array<{categoryId:string;name:string;level:number;childCount:number;listingCount:number;sortOrder:number}>}
      const unique=new Set(parsed.rows.map(item=>item.categoryId))
      if(!parsed.expected)throw new Error('无法确认eBay线上类别总数，已取消本次同步')
      if(parsed.rows.length!==parsed.expected||unique.size!==parsed.expected)throw new Error(`eBay目录读取不完整：线上${parsed.expected}个，当前读取${unique.size}个；已保留原目录`)
      const stack:Array<{categoryId:string}> = []
      const syncedAt=new Date().toISOString()
      return parsed.rows.map(item=>{
        const parentCategoryId=item.level>1?(stack[item.level-2]?.categoryId||''):''
        stack[item.level-1]=item
        stack.length=item.level
        return {storeId:accountId.replace(/^ebay:/,''),categoryId:item.categoryId,name:item.name,parentCategoryId,level:item.level,childCount:item.childCount,listingCount:item.listingCount,sortOrder:item.sortOrder,status:'ACTIVE' as const,syncedAt}
      })
    } finally {
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }

  private async ebayStoreIdentityFromView(view:WebContentsView):Promise<{storeUrl:string;sellerId:string}> {
    if(view.webContents.isDestroyed())return {storeUrl:'',sellerId:''}
    try {
      return await view.webContents.executeJavaScript(`(() => {
        const canonical=value=>String(value||'').match(/^https:\\/\\/(?:www\\.)?ebay\\.com\\/str\\/[^/?#]+/i)?.[0]||'';
        const links=[...document.querySelectorAll('a[href]')].map(node=>node.href).filter(Boolean);
        const sources=[location.href,document.querySelector('link[rel="canonical"]')?.href,document.querySelector('meta[property="og:url"]')?.content,...links];
        let storeUrl=sources.map(canonical).find(Boolean)||'';
        if(!storeUrl){
          const html=document.documentElement?.innerHTML||'';
          const match=html.match(/https:\\\\?\\/\\\\?\\/(?:www\\.)?ebay\\.com\\\\?\\/str\\\\?\\/[^"'\\\\/?#<]+/i);
          if(match)storeUrl=canonical(match[0].replace(/\\\\\\//g,'/'));
        }
        const sellerLink=links.find(value=>/https:\\/\\/(?:www\\.)?ebay\\.com\\/usr\\/[^/?#]+/i.test(value));
        const sellerId=decodeURIComponent(sellerLink?.match(/\\/usr\\/([^/?#]+)/i)?.[1]||'');
        return {storeUrl,sellerId};
      })()`,true) as {storeUrl:string;sellerId:string}
    } catch { return {storeUrl:'',sellerId:''} }
  }

  private async loadEbayStoreIdentity(view:WebContentsView,url:string,expectedSellerId='') {
    try { await view.webContents.loadURL(url) } catch { return {storeUrl:'',sellerId:''} }
    for(let attempt=0;attempt<30;attempt+=1) {
      const state=await view.webContents.executeJavaScript(`(() => {
        const text=(document.body?.innerText||'').replace(/\\s+/g,' ').slice(0,30000);
        const url=location.href.toLowerCase();
        const login=Boolean(document.querySelector('#userid,#pass,input[type="password"]'))||${loginRegexSource('EBAY_PATH')}.test(url);
        const verification=${challengeRegexSource('VERIFY')}.test(text+' '+url);
        const missing=/page not found|we looked everywhere|该页面不存在|找不到页面/i.test(text);
        return {login,verification,missing,ready:document.readyState==='complete'};
      })()`,true) as {login:boolean;verification:boolean;missing:boolean;ready:boolean}
      if(state.verification)throw new Error('安全验证：eBay要求人工验证，请前往“店铺采集”完成验证后重试')
      if(state.login)throw new Error('登录检查：eBay会话已失效，请前往“店铺采集”恢复登录后重试')
      if(state.missing)return {storeUrl:'',sellerId:''}
      const identity=await this.ebayStoreIdentityFromView(view)
      if(identity.storeUrl) {
        if(expectedSellerId&&identity.sellerId&&identity.sellerId.toLowerCase()!==expectedSellerId.toLowerCase())throw new Error(`店铺身份校验：当前公开店铺属于 ${identity.sellerId}，与已绑定卖家 ${expectedSellerId} 不一致`)
        return identity
      }
      if(state.ready&&attempt>=5)break
      await this.sleep(300)
    }
    return {storeUrl:'',sellerId:''}
  }

  async readEbayDirectoryProducts(accountId:string,categories:EbayStoreCategory[],options:{publicStoreUrl?:string;sellerId?:string;loginUsername?:string;listingUrls?:string[];waitIfPaused?:()=>Promise<void>;onProgress?:(input:{stage:'STORE'|'CATEGORY'|'PAGE';message:string;categoryId:string;categoryName:string;categoryIndex:number;categoryCount:number;expected:number;found:number})=>void|Promise<void>;onCategoryComplete?:(scan:EbayDirectoryProductScanCategory,products:EbayCollectedProduct[],storeUrl:string)=>void|Promise<void>}={}):Promise<{products:EbayCollectedProduct[];categories:EbayDirectoryProductScanCategory[];errors:string[];storeUrl:string;sellerId:string}> {
    const base=this.detailTabs.get(`login-${accountId}`)
    if(!base||base.view.webContents.isDestroyed())throw ebayStoreViewError('请先打开当前eBay店铺并完成登录')
    if(!categories.length)throw new Error('请选择至少一个有商品的店铺目录')
    let identity={storeUrl:'',sellerId:''}
    for(const tab of this.detailTabs.values()) {
      if(tab.scopeId!==accountId)continue
      identity=await this.ebayStoreIdentityFromView(tab.view)
      if(identity.storeUrl)break
    }
    const view=new WebContentsView({webPreferences:{partition:`persist:login:${accountId}`,nodeIntegration:false,contextIsolation:true,sandbox:true}})
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(base.view.webContents.getUserAgent())
    try {
      const expectedSellerId=options.sellerId&&options.sellerId!=='待同步'?options.sellerId:''
      if(!identity.storeUrl&&options.publicStoreUrl)identity=await this.loadEbayStoreIdentity(view,options.publicStoreUrl,expectedSellerId)
      if(!identity.storeUrl)identity=await this.loadEbayStoreIdentity(view,'https://www.ebay.com/sh/ovw',expectedSellerId)
      if(!identity.storeUrl) {
        const itemUrl=await view.webContents.executeJavaScript(`([...document.querySelectorAll('a[href*="/itm/"]')].map(node=>node.href).find(Boolean)||'')`,true) as string
        if(itemUrl)identity=await this.loadEbayStoreIdentity(view,itemUrl,expectedSellerId)
      }
      const identifiers=[expectedSellerId,options.loginUsername&&!options.loginUsername.includes('@')?options.loginUsername:''].filter(Boolean)
      for(const identifier of identifiers) {
        if(identity.storeUrl)break
        identity=await this.loadEbayStoreIdentity(view,`https://www.ebay.com/usr/${encodeURIComponent(identifier)}`,expectedSellerId)
      }
      for(const listingUrl of options.listingUrls||[]) {
        if(identity.storeUrl)break
        identity=await this.loadEbayStoreIdentity(view,listingUrl,expectedSellerId)
      }
      for(const identifier of identifiers) {
        if(identity.storeUrl)break
        identity=await this.loadEbayStoreIdentity(view,`https://www.ebay.com/str/${encodeURIComponent(identifier)}`,expectedSellerId)
      }
      if(!identity.storeUrl)throw new Error('店铺定位：系统已检查 Seller Hub、卖家资料和现有商品，但仍未识别到公开店铺主页。请在同步窗口填写形如 https://www.ebay.com/str/店铺名 的地址后重试')
      const storeUrl=identity.storeUrl
      await options.onProgress?.({stage:'STORE',message:'店铺身份验证完成，开始逐目录读取',categoryId:'',categoryName:'',categoryIndex:0,categoryCount:categories.length,expected:0,found:0})
      const products=new Map<string,EbayCollectedProduct>()
      const errors:string[]=[]
      const categoryResults:EbayDirectoryProductScanCategory[]=[]
      const targets=[...categories].filter(item=>item.status==='ACTIVE'&&item.listingCount>0).sort((left,right)=>right.level-left.level||left.sortOrder-right.sortOrder)
      for(let categoryIndex=0;categoryIndex<targets.length;categoryIndex+=1) {
        const category=targets[categoryIndex]
        await options.waitIfPaused?.()
        await options.onProgress?.({stage:'CATEGORY',message:`正在读取目录：${category.name}`,categoryId:category.categoryId,categoryName:category.name,categoryIndex:categoryIndex+1,categoryCount:targets.length,expected:category.listingCount,found:0})
        const expectedPages=Math.max(1,Math.ceil(category.listingCount/60))
        const maxPages=Math.min(30,expectedPages+2)
        let categoryFound=0
        let categoryError=''
        const categoryListingIds=new Set<string>()
        for(let page=1;page<=maxPages;page+=1) {
          await options.waitIfPaused?.()
          const url=new URL(storeUrl)
          url.searchParams.set('_sacat','0')
          url.searchParams.set('store_cat',category.categoryId)
          if(page>1)url.searchParams.set('_pgn',String(page))
          try {
            await view.webContents.loadURL(url.toString())
            for(let step=0;step<5;step+=1) {
              await view.webContents.executeJavaScript(`window.scrollTo(0,Math.max(document.body.scrollHeight,document.documentElement.scrollHeight))`,true)
              await this.sleep(350)
            }
            const snapshot=await view.webContents.executeJavaScript(`(() => {
              const bodyText=(document.body?.innerText||'').replace(/\\s+/g,' ');
              const pageUrl=location.href.toLowerCase();
              if(${challengeRegexSource('VERIFY')}.test(bodyText+' '+pageUrl))return {issue:'eBay要求安全验证，请在店铺浏览器完成验证后重试',products:[]};
              if(/too many requests|access denied|temporarily blocked|unusual traffic|访问频繁|请求过多|稍后再试/i.test(bodyText))return {issue:'eBay检测到访问频繁，任务已自动暂停，请稍后继续',products:[]};
              if(document.querySelector('#userid,#pass,input[type="password"]')||${loginRegexSource('EBAY_PATH')}.test(pageUrl))return {issue:'eBay登录会话已失效，请重新登录后重试',products:[]};
              const clean=value=>(value||'').replace(/\\s+/g,' ').trim();
              const a11yFreeText=node=>{if(!node)return '';const clone=node.cloneNode(true);clone.querySelectorAll('.clipped,[class*="clipped"],[class*="a11y"],[class*="visually-hidden"],[class*="sr-only"]').forEach(element=>element.remove());return clean(clone.textContent)};
              const usable=value=>value&&value.length>3&&!/^(shop now|view item|sponsored)$/i.test(value)?value:'';
              const normalize=raw=>{try{const value=new URL(raw,location.href);const match=value.pathname.match(/\\/itm\\/(?:[^/]+\\/)?(\\d+)/);return match?{url:value.origin+'/itm/'+match[1],listingId:match[1]}:null}catch{return null}};
              const grouped=new Map();
              for(const anchor of document.querySelectorAll('a[href*="/itm/"]')) {
                const normalized=normalize(anchor.href);if(!normalized)continue;
                const card=anchor.closest('article.str-item-card,li.s-item,article,li,[data-testid*="item"],div[class*="item-card"],div[class*="listing"]')||anchor.parentElement;
                if(!card)continue;
                const image=anchor.querySelector('img')||card.querySelector('img');
                const titleCandidates={cardTitleText:usable(a11yFreeText(card.querySelector('h1,h2,h3,[class*="title"]'))),imageAlt:usable(clean(image?.getAttribute('alt'))),anchorText:usable(a11yFreeText(anchor)),anchorTitleAttribute:usable(clean(anchor.getAttribute('title')))};
                const imageUrl=[image?.currentSrc,image?.getAttribute?.('src'),image?.getAttribute?.('data-src')].find(value=>/^https?:\\/\\//i.test(value||'')&&!/(placeholder|loading|blank|transparent)/i.test(value||''))||'';
                const text=clean(card.textContent);const priceText=text.match(/(?:US\\s*)?\\$\\s*[\\d,.]+|(?:RMB|USD|CNY|GBP|EUR)\\s*[\\d,.]+|[\\d,.]+\\s*(?:RMB|USD|CNY|GBP|EUR)/i)?.[0]||'';
                const currency=/GBP|£/i.test(priceText)?'GBP':/EUR|€/i.test(priceText)?'EUR':/RMB/i.test(priceText)?'RMB':/CNY|¥|￥/i.test(priceText)?'CNY':'USD';
                const price=priceText.replace(/[^0-9.,-]/g,'').replace(/,/g,'');
                const previous=grouped.get(normalized.listingId);
                const candidate={...normalized,titleCandidates,imageUrl,price,currency};
                const score=item=>Math.max(item.titleCandidates.cardTitleText.length,item.titleCandidates.imageAlt.length,item.titleCandidates.anchorText.length,item.titleCandidates.anchorTitleAttribute.length)+(item.imageUrl?30:0)+(item.price?15:0);
                if(!previous||score(candidate)>score(previous))grouped.set(normalized.listingId,candidate);
              }
              return {issue:'',products:[...grouped.values()]};
            })()`,true) as {issue:string;products:Array<{url:string;listingId:string;titleCandidates:EbayGridTitleCandidates;imageUrl:string;price:string;currency:string}>}
            if(snapshot.issue)throw new Error(snapshot.issue)
            let added=0
            for(const product of snapshot.products) {
              const {titleCandidates,...rest}=product
              const title=pickEbayGridOriginalTitle(titleCandidates)
              if(!title)continue
              categoryListingIds.add(product.listingId)
              if(products.has(product.listingId))continue
              products.set(product.listingId,{...rest,title,originalTitle:title,translatedTitle:'',originalTitleVerified:true,titleSource:'EBAY_STORE_LINK',categoryId:category.categoryId,categoryName:category.name})
              added+=1
            }
            categoryFound=categoryListingIds.size
            await options.onProgress?.({stage:'PAGE',message:`${category.name}：第 ${page} 页，已识别 ${categoryFound}/${category.listingCount}`,categoryId:category.categoryId,categoryName:category.name,categoryIndex:categoryIndex+1,categoryCount:targets.length,expected:category.listingCount,found:categoryFound})
            if(!snapshot.products.length||(!added&&page>1)||categoryFound>=category.listingCount)break
            await this.sleep(550+Math.floor(Math.random()*650))
          } catch(error) {
            categoryError=error instanceof Error?error.message:String(error)
            errors.push(`${category.name}：${categoryError}`)
            break
          }
        }
        const complete=!categoryError&&categoryFound>=category.listingCount
        if(!complete&&!categoryError) {
          categoryError=`读取不完整：目录显示 ${category.listingCount} 个，实际识别 ${categoryFound} 个；已跳过下架判断`
          errors.push(`${category.name}：${categoryError}`)
        }
        const scan={categoryId:category.categoryId,categoryName:category.name,expected:category.listingCount,found:categoryFound,complete,listingIds:[...categoryListingIds],error:categoryError}
        categoryResults.push(scan)
        await options.onCategoryComplete?.(scan,[...products.values()].filter(item=>item.categoryId===category.categoryId),storeUrl)
        if(categoryError&&/验证|登录会话|访问频繁|too many requests|access denied|blocked/i.test(categoryError))throw new Error(categoryError)
        if(categoryIndex<targets.length-1)await this.sleep(800+Math.floor(Math.random()*900))
      }
      if(!products.size&&errors.length)throw new Error(errors[0])
      if(!products.size)throw new Error('所选目录未读取到商品，请确认目录中存在在线商品')
      return {products:[...products.values()],categories:categoryResults,errors,storeUrl,sellerId:identity.sellerId}
    } finally {
      if(!view.webContents.isDestroyed())view.webContents.close()
    }
  }

  private async inspectGigaCloudLogin(view:WebContentsView):Promise<{status:SupplyActivationResult['loginStatus'];message:string;url:string;loginUrl:string}> {
    return view.webContents.executeJavaScript(`(() => {
      const url=location.href;const text=(document.body?.innerText||'').replace(/\\s+/g,' ').slice(0,30000);
      const visible=element=>element&&element.getClientRects().length>0&&!element.disabled;
      const password=[...document.querySelectorAll('input[type="password"],input[autocomplete="current-password"]')].find(visible);
      const verification=/captcha|verify|security check|verification code|验证码|安全验证|邮箱验证|短信验证|访问频繁|too many requests/i.test(text+' '+url)||[...document.querySelectorAll('[class*="captcha" i],[class*="verify" i],input[placeholder*="code" i]')].some(visible);
      const online=/log\\s*out|sign\\s*out|my\\s+account|my\\s+orders|account\\s+center|我的账户|退出登录|订单中心/i.test(text)||Boolean(document.querySelector('a[href*="account/logout" i],a[href*="account/account" i],a[href*="account/order" i]'));
      const loginLinks=[...document.querySelectorAll('a[href],button')].filter(visible).map(element=>({text:(element.textContent||'').trim(),href:element instanceof HTMLAnchorElement?element.href:''}));
      const loginLink=loginLinks.find(item=>/log\\s*in|sign\\s*in|登录/i.test(item.text)&&item.href.toLowerCase().startsWith('https://'));
      const lowerUrl=url.toLowerCase();const offline=Boolean(password)||lowerUrl.includes('route=account/login')||lowerUrl.includes('/login')||lowerUrl.includes('/signin')||/supplier fulfilled retailing|join now|sign\\s*in|log\\s*in/i.test(text);
      if(verification)return{status:'VERIFICATION_REQUIRED',message:'需要人工完成验证码或安全验证',url,loginUrl:loginLink?.href||''};
      if(online)return{status:'ONLINE',message:'大健云仓会话有效，无需重复登录',url,loginUrl:''};
      if(offline)return{status:'OFFLINE',message:'检测到大健云仓登录状态已失效',url,loginUrl:loginLink?.href||''};
      return{status:'UNKNOWN',message:'暂时无法确认登录状态，未执行自动登录',url,loginUrl:loginLink?.href||''};
    })()`) as Promise<{status:SupplyActivationResult['loginStatus'];message:string;url:string;loginUrl:string}>
  }

  async ensureGigaCloudLogin(username:string,password:string,allowAutoLogin:boolean,activationVersion:number):Promise<SupplyActivationResult | null> {
    // 并发去重仅在同一激活版本内有效：hide()/重激活会 bump 版本，旧 run 注定返回 null，不可复用
    if (this.gigaLoginInFlight && this.gigaLoginInFlight.version === activationVersion) return this.gigaLoginInFlight.promise
    const run = this.runEnsureGigaCloudLogin(username,password,allowAutoLogin,activationVersion).then(result => {
      if (result) { this.gigaLoginOk = result.loginStatus === 'ONLINE'; this.gigaLoginChecked = true }
      return result
    }).finally(() => {
      if (this.gigaLoginInFlight?.version === activationVersion) this.gigaLoginInFlight = null
    })
    this.gigaLoginInFlight = { version: activationVersion, promise: run }
    return run
  }

  // 站点会话失效后的凭据恢复：会话仍在线时只报在线（页面令牌过期只需刷新页面），
  // 确已失效才按已存凭据重登一次。
  async restoreGigaSession(username: string, password: string, allowAutoLogin: boolean): Promise<boolean> {
    const view = this.supplyViews.get('GIGACLOUD')
    if (!view || view.webContents.isDestroyed()) return false
    try {
      const state = await this.inspectGigaCloudLogin(view)
      if (state.status === 'ONLINE') return true
      if (state.status === 'VERIFICATION_REQUIRED') return false
    } catch { /* 探测失败按需重登 */ }
    const result = await this.runEnsureGigaCloudLogin(username, password, allowAutoLogin, this.activationVersion)
    return result?.loginStatus === 'ONLINE'
  }

  // AI采集挂载自愈：视图缺失或当前供应平台不是大健云仓才走重激活（会关明细 TAB），否则仅做登录检查
  async ensureGigaSupplyView(): Promise<number | null> {
    const view = this.supplyViews.get('GIGACLOUD')
    const hasLiveView = view ? !view.webContents.isDestroyed() : false
    if (shouldActivateSupplyView(hasLiveView, this.supplyPlatformCode)) return this.activateSupplyPlatform('GIGACLOUD')
    return this.activationVersion
  }

  private async runEnsureGigaCloudLogin(username:string,password:string,allowAutoLogin:boolean,activationVersion:number):Promise<SupplyActivationResult | null> {
    const view=this.supplyViews.get('GIGACLOUD')
    if(!view||view.webContents.isDestroyed())throw new Error('大健云仓浏览器尚未初始化')
    if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
    if(!isGigaCloudPageUrl(view.webContents.getURL())) {
      await view.webContents.loadURL('https://www.gigab2b.com/')
      if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
    }
    let state=await this.inspectGigaCloudLogin(view)
    for(let attempt=0;attempt<6;attempt+=1) {
      await this.sleep(1000)
      if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
      state=await this.inspectGigaCloudLogin(view)
      if(!isGigaCloudPageUrl(state.url)) {
        if(!isGigaCloudPageUrl(view.webContents.getURL())) {
          await view.webContents.loadURL('https://www.gigab2b.com/')
          if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
        }
        continue
      }
      const cookies=await view.webContents.session.cookies.get({url:'https://www.gigab2b.com/'})
      const hasStoredSession=cookies.some(cookie=>cookie.name==='login_flag'&&Boolean(cookie.value))&&cookies.some(cookie=>cookie.name==='OCSESSID'&&Boolean(cookie.value))
      const lowerUrl=state.url.toLowerCase(),explicitLoginPage=lowerUrl.includes('route=account/login')||lowerUrl.includes('/login')||lowerUrl.includes('/signin')
      if(state.status==='ONLINE'||(hasStoredSession&&!explicitLoginPage&&state.status!=='VERIFICATION_REQUIRED'))return{platformCode:'GIGACLOUD',loginStatus:'ONLINE',message:'已恢复原有登录会话，未重复登录',url:state.url,autoLoginAttempted:false}
      if(state.status==='VERIFICATION_REQUIRED')return{platformCode:'GIGACLOUD',loginStatus:state.status,message:state.message,url:state.url,autoLoginAttempted:false}
    }
    if(state.status==='ONLINE'||state.status==='VERIFICATION_REQUIRED'||state.status==='UNKNOWN'||!allowAutoLogin||!username||!password) {
      const message=!allowAutoLogin&&state.status==='OFFLINE'?'登录已失效；自动填写未开启，请人工登录':!password&&state.status==='OFFLINE'?'登录已失效；请先保存登录凭据':state.message
      return{platformCode:'GIGACLOUD',loginStatus:state.status,message,url:state.url,autoLoginAttempted:false}
    }
    const now=Date.now()
    if(now-this.gigaAutoLoginAttemptedAt<5*60_000)return{platformCode:'GIGACLOUD',loginStatus:'OFFLINE',message:'近期已尝试自动登录，为避免触发平台保护暂不重复提交',url:state.url,autoLoginAttempted:false}
    this.gigaAutoLoginAttemptedAt=now
    let loginUrl=state.loginUrl
    try { const target=new URL(loginUrl);if(target.protocol!=='https:'||!(target.hostname==='gigab2b.com'||target.hostname.endsWith('.gigab2b.com')))loginUrl='' } catch { loginUrl='' }
    if(!loginUrl)loginUrl='https://www.gigab2b.com/index.php?route=account/login'
    if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
    const hasPasswordInput=await view.webContents.executeJavaScript(`Boolean(document.querySelector('input[type="password"]'))`) as boolean
    if(!hasPasswordInput)await view.webContents.loadURL(loginUrl)
    if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
    const filled=await this.fillActiveLogin(username,password,true,view)
    if(filled.verificationRequired)return{platformCode:'GIGACLOUD',loginStatus:'VERIFICATION_REQUIRED',message:'已填写凭据，当前需要人工完成安全验证',url:view.webContents.getURL(),autoLoginAttempted:true}
    if(!filled.usernameFilled||!filled.passwordFilled)return{platformCode:'GIGACLOUD',loginStatus:'UNKNOWN',message:'登录页面已打开，但未识别到完整账号密码输入框',url:view.webContents.getURL(),autoLoginAttempted:true}
    for(let attempt=0;attempt<8;attempt+=1) {
      await this.sleep(1000)
      if(!this.isActivationCurrent(activationVersion,'GIGACLOUD'))return null
      state=await this.inspectGigaCloudLogin(view)
      if(state.status==='ONLINE'||state.status==='VERIFICATION_REQUIRED')break
    }
    return{platformCode:'GIGACLOUD',loginStatus:state.status,message:state.status==='ONLINE'?'自动登录成功，大健云仓会话已恢复':state.status==='VERIFICATION_REQUIRED'?'已提交凭据，需要人工完成安全验证':'已提交登录，请等待页面响应；系统不会重复提交',url:state.url,autoLoginAttempted:true}
  }

  private async configureNetworkAndLoad(platform: Platform, view: WebContentsView) {
    const contents = view.webContents
    if (!contents || contents.isDestroyed()) return
    if (platform === 'ozon') {
      await contents.session.setProxy({ mode: 'direct' })
      if (contents.isDestroyed()) return
      await contents.session.closeAllConnections()
    }
    const home = platform === '1688' && this.supplyPlatformCode === 'GIGACLOUD'
      ? 'https://www.gigab2b.com/index.php?route=common/home'
      : HOME[platform]
    if (!contents.isDestroyed()) await contents.loadURL(home)
  }

  private isAllowedUrl(platform: Platform, rawUrl: string) {
    try {
      const { protocol, hostname } = new URL(rawUrl)
      if (!['http:', 'https:'].includes(protocol)) return false
      if (platform === 'web' || platform === 'ie') return true
      return platform === 'ozon'
        ? this.marketplaceDomains.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
        : [
            '1688.com', 'alicdn.com',
            'pinduoduo.com', 'yangkeduo.com',
            'yiwugo.com', 'yiwugou.com', 'yiwugocn.com',
            'gigab2b.com'
          ].some(domain => hostname === domain || hostname.endsWith(`.${domain}`))
    } catch {
      return false
    }
  }

  async show(platform: Platform, tabId?: string) {
    this.browserVisible = true
    // 栏目保活后切回来仍要看到自己上次那枚页签：页签归属由调用方给出，这里只按 id 精确附着。
    if (tabId) {
      const own = this.detailTabs.get(tabId)
      if (own?.platform === platform) {
        this.switchTab(tabId)
        return
      }
    }
    // 采集工作台/文章采集复用 'web' 罐：IE浏览 迁到独立 'ie' 后不再替它们持有页签，缺页签时自建空白页
    // 只认无归属页签：仅有 eBay 店铺会话页签时不得顶用别人的会话，自建空白页保采集独立
    if (platform === 'web' && ![...this.detailTabs.values()].some(item => item.platform === 'web' && !item.scopeId)) {
      await this.newTab('web')
      return
    }
    const view = this.get(platform)
    this.attachView(view)
    this.active = platform
    if (platform === 'web' || platform === 'ie') {
      const tab = [...this.detailTabs.values()].find(item => item.view === view)
      if (tab) this.activeTabId = tab.id
    } else {
      this.activeTabId = `home-${platform}`
      if (platform === 'ozon') this.marketplaceTabVisible = true
    }
    this.emitState(platform)
    this.emitTabs()
  }

  hide() {
    this.browserVisible = false
    this.rendererAllowsBrowser = false
    this.activationVersion += 1
    if (this.attached) {
      this.window.contentView.removeChildView(this.attached)
      this.attached = null
    }
    if ((this.modalSuppressionIds?.size ?? 0) > 0) {
      this.modalRestoreCancelled = true
      this.modalPreAttachedView = null
    }
  }

  setModalSuppression(id: string, suppressed: boolean) {
    if (typeof id !== 'string' || !id) return
    if (suppressed) {
      if (this.modalSuppressionIds.has(id)) return
      if (this.modalSuppressionIds.size === 0) {
        this.modalPreAttachedView = this.attached
        this.modalPreBrowserVisible = this.browserVisible
        this.modalRestoreCancelled = false
        if (this.attached) {
          this.window.contentView.removeChildView(this.attached)
          this.attached = null
        }
        if (this.aiEmployeeAttached && this.aiEmployeeView) {
          this.window.contentView.removeChildView(this.aiEmployeeView)
          this.aiEmployeeAttached = false
        }
      }
      this.modalSuppressionIds.add(id)
      return
    }
    if (!this.modalSuppressionIds.delete(id)) return
    if (this.modalSuppressionIds.size === 0) this.releaseModalSuppression()
  }

  resetModalSuppression() {
    if (this.modalSuppressionIds.size === 0) return
    this.modalSuppressionIds.clear()
    this.releaseModalSuppression()
  }

  getModalSuppressionCount() {
    return this.modalSuppressionIds.size
  }

  private releaseModalSuppression() {
    const restoreView = this.modalPreAttachedView
    const preBrowserVisible = this.modalPreBrowserVisible
    const cancelled = this.modalRestoreCancelled
    this.modalPreAttachedView = null
    this.modalPreBrowserVisible = false
    this.modalRestoreCancelled = false
    if (!cancelled && restoreView && !this.attached && !restoreView.webContents.isDestroyed()) {
      const alive = [...this.detailTabs.values()].some(tab => tab.view === restoreView)
        || [...this.views.values()].includes(restoreView)
      if (alive) {
        this.browserVisible = preBrowserVisible
        this.attachView(restoreView)
      }
    }
    if (this.aiEmployeeDesired && !this.aiEmployeeAttached && this.lastAiEmployeeBounds) {
      this.showAiEmployeeBrowser(this.lastAiEmployeeBounds)
    }
  }

  allowRendererBrowser() {
    this.rendererAllowsBrowser = true
  }

  setBounds(bounds: BrowserBounds) {
    this.bounds = {
      x: Math.max(0, Math.round(bounds.x)),
      y: Math.max(0, Math.round(bounds.y)),
      width: Math.max(320, Math.round(bounds.width)),
      height: Math.max(240, Math.round(bounds.height))
    }
    this.attached?.setBounds(this.bounds)
  }

  navigate(platform: Platform, rawUrl: string) {
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    const currentTab=platform==='web'||platform==='ie'?this.detailTabs.get(this.activeTabId):undefined
    const isAllowed=(target:string)=>currentTab?.domains?.length
      ? (()=>{try{const parsed=new URL(target);return parsed.protocol==='https:'&&currentTab.domains!.some(domain=>parsed.hostname===domain||parsed.hostname.endsWith(`.${domain}`))}catch{return false}})()
      : this.isAllowedUrl(platform,target)
    if (!isAllowed(url)) throw new Error('当前标签只允许访问对应平台域名')
    if (platform === 'web' || platform === 'ie') {
      const tab = this.detailTabs.get(this.activeTabId)
      if (tab?.generic) {
        try { tab.title = new URL(url).hostname.replace(/^www\./, '') || '新标签页' } catch { tab.title = '新标签页' }
        this.emitTabs()
      }
    }
    const view=this.getCurrentView(platform)
    return view.webContents.loadURL(url).catch(async error=>{
      const loadError=error as Error & {code?:string;errno?:number}
      // 目标页自身跳转或被下一次导航取代时，Electron 以 ERR_ABORTED(-3) 拒绝 loadURL；
      // 只有「落地页与请求同目标」才算成功，停在首页/类目等其它允许页必须重试一次再报错，
      // 否则地址栏停留请求 URL 而视图停在旧页（11-29 脱同步根因）。
      const aborted=(loadError.code==='ERR_ABORTED'||loadError.errno===-3)&&!view.webContents.isDestroyed()
      if(aborted&&isExpectedLanding(view.webContents.getURL(),url))return
      if(aborted){
        await view.webContents.loadURL(url).catch(()=>undefined)
        if(isExpectedLanding(view.webContents.getURL(),url))return
      }
      this.emitState(platform)
      const reason=error instanceof Error?error.message:String(error)
      throw new Error(`打开「${url}」失败：${reason}；视图实际停在 ${view.webContents.getURL()||'空白页'}，地址栏已回落实际页面`)
    })
  }

  // 站点失效看门狗（响应头口径）：
  // 站点会话失效时，服务端在 XHR 响应头回 X-ORI-Redirect / X-ORI-Redirect-Msg，页面随即弹原生 alert 挡住采集。
  // 那个弹窗是 Electron 原生对话框（不是页内 DOM 卡片），会阻塞渲染进程，Electron 43 又没有 dialog 事件可拦，
  // 所以弹窗由 webPreferences.disableDialogs 掐掉，失效识别只能落在响应头上。
  private gigaExpiryWatchedSessions = new WeakSet<Session>()
  private gigaExpiryWatchedContents = new Map<number, WebContents>()
  private gigaExpiryStates = new Map<number, { attempts: number; recovering: boolean; generation: number; restoreTimer: NodeJS.Timeout | null }>()
  private gigaRecoveryHandler: ((payload: { platform: Platform; url: string; attempt: number }) => Promise<boolean>) | null = null

  /** 主进程注入的恢复动作：第 1 轮只刷新页面换新令牌，第 2 轮才按已存凭据重登 */
  onGigaRecovery(handler: (payload: { platform: Platform; url: string; attempt: number }) => Promise<boolean>) {
    this.gigaRecoveryHandler = handler
  }

  /** 在承载大健云仓的会话上挂响应头看门狗；过滤后其它站点的请求不受影响 */
  private ensureGigaExpiryHeaderWatch(contents: WebContents) {
    const target = contents.session
    if (!target) return
    this.gigaExpiryWatchedContents.set(contents.id, contents)
    contents.once('destroyed', () => this.gigaExpiryWatchedContents.delete(contents.id))
    if (this.gigaExpiryWatchedSessions.has(target)) return
    this.gigaExpiryWatchedSessions.add(target)
    target.webRequest.onHeadersReceived({ urls: ['https://*.gigab2b.com/*'] }, (details, callback) => {
      const signal = readGigaExpirySignal(details.responseHeaders)
      if (signal) void this.handleGigaExpirySignal(details, signal)
      callback({})
    })
  }

  private async handleGigaExpirySignal(details: OnHeadersReceivedListenerDetails, signal: GigaExpirySignal) {
    const kind = classifyGigaExpirySignal(signal)
    if (!kind) return
    const contents = details.webContents ?? this.gigaExpiryWatchedContents.get(details.webContentsId ?? -1)
    if (!contents || contents.isDestroyed()) return
    const webContentsId = contents.id
    const state = this.gigaExpiryStates.get(webContentsId) ?? { attempts: 0, recovering: false, generation: 0, restoreTimer: null }
    this.gigaExpiryStates.set(webContentsId, state)
    state.generation += 1
    if (state.restoreTimer) {
      clearTimeout(state.restoreTimer)
      state.restoreTimer = null
    }
    if (state.recovering) return
    const targetUrl = contents.getURL()
    if (state.attempts >= 2) {
      // 自动恢复已用尽：只保留中文提示与「重新登录大健云仓」动作，等用户人工处理
      this.emitGigaExpiry(kind, targetUrl, targetUrl, false)
      return
    }
    state.attempts += 1
    state.recovering = true
    this.emitGigaExpiry(kind, targetUrl, targetUrl, false)
    try {
      const recovered = await this.gigaRecoveryHandler?.({ platform: '1688', url: targetUrl, attempt: state.attempts }) ?? false
      if (!recovered || contents.isDestroyed()) return
      // 恢复动作期间的信号不计入，刷新之后再来的信号才算「刷新没救回来」
      const generation = state.generation
      contents.reload()
      const timer = setTimeout(() => {
        const current = this.gigaExpiryStates.get(webContentsId)
        if (!current) return
        current.restoreTimer = null
        if (current.generation !== generation) return
        current.attempts = 0
        this.emitGigaExpiry(kind, targetUrl, contents.getURL(), true)
      }, GIGA_RESTORE_SETTLE_MS)
      timer.unref?.()
      state.restoreTimer = timer
    } catch {
      // 恢复动作失败：保留失效提示与「重新登录大健云仓」动作
    } finally {
      state.recovering = false
    }
  }

  private emitGigaExpiry(kind: GigaExpiryKind, targetUrl: string, actualUrl: string, restored: boolean) {
    this.shellContents.send('browser:giga-page-expired', {
      code: GIGA_PAGE_EXPIRED_CODE,
      kind,
      targetUrl,
      actualUrl,
      message: restored ? buildGigaSessionRestoredMessage() : buildGigaExpiryMessage(kind, targetUrl, actualUrl),
      restored
    })
  }

  goBack(platform: Platform) {
    const navigation = this.getCurrentView(platform).webContents.navigationHistory
    if (navigation.canGoBack()) navigation.goBack()
  }

  goForward(platform: Platform) {
    const navigation = this.getCurrentView(platform).webContents.navigationHistory
    if (navigation.canGoForward()) navigation.goForward()
  }

  reload(platform: Platform) {
    this.getCurrentView(platform).webContents.reload()
  }

  // 站内链接与供应会话视图必须同 cookie 罐：否则同窗口首页标签已登录、深链标签未登录
  private partitionForTab(platform: Platform, url: string): string {
    if (platform === 'ozon') return this.marketplacePartition
    if (platform === '1688') return 'persist:supply:1688:default'
    // IE浏览 独立 cookie 罐：与 AI跨境 店铺会话(persist:login:*)、采集通用罐(persist:web-general)互不相通
    if (platform === 'ie') return 'persist:ie-browser:default'
    if (platform === 'web') {
      const supplyPartition = supplySessionPartitionForUrl(url)
      if (supplyPartition) return supplyPartition
      return 'persist:web-general'
    }
    return `persist:${platform}`
  }

  // 跨货盘/外部链接转 IE浏览 通用页签：不占货盘页签、不抢占当前货盘视图
  private openInGeneralBrowser(url: string) {
    void this.openTab('ie', url, undefined, undefined, false).catch(reason => console.warn('[browser] 跨域链接转通用浏览器失败:', reason))
  }

  async openTab(platform: Platform, url: string, initialTitle?: string, group?: string, activate = true) {
    this.assertTabCapacity(platform)
    if (!this.isAllowedUrl(platform, url)) throw new Error('链接不属于当前平台，已阻止打开')
    let targetUrl = url
    try {
      const parsed = new URL(targetUrl)
      const gigaHost = parsed.hostname === 'gigab2b.com' || parsed.hostname.endsWith('.gigab2b.com')
      const gigaHome = 'https://www.gigab2b.com/index.php?route=common/home'
      // 只有真的查过登录态且确认失效才改落首页；从未查过就按用户给的深链直开，失效交给响应头侦测与重登入口自愈
      if (gigaHost && this.gigaLoginChecked && !this.gigaLoginOk && targetUrl !== gigaHome) {
        console.info('[browser] 大健云仓会话已确认失效，深链改落首页以免站点弹 Page expired：', targetUrl)
        targetUrl = gigaHome
      }
    } catch { /* 解析失败保留原链接 */ }
    const id = crypto.randomUUID()
    const view = new WebContentsView({
      webPreferences: {
        partition: this.partitionForTab(platform, targetUrl),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        // 站点自己的 alert 是 Electron 原生对话框，会把渲染进程整个卡住（采集直接停摆），一律掐掉
        disableDialogs: true
      }
    })
    if (platform !== 'ozon') this.ensureGigaExpiryHeaderWatch(view.webContents)
    view.setBackgroundColor('#ffffff')
    const cleanUserAgent = view.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g, '')
    if (platform === 'ozon') {
      view.webContents.session.setUserAgent(cleanUserAgent, 'ru-RU,ru;q=0.9,en;q=0.8')
      await view.webContents.session.setProxy({ mode: 'direct' })
      await view.webContents.session.closeAllConnections()
    } else {
      view.webContents.setUserAgent(cleanUserAgent)
    }

    const tab: DetailTab = { id, platform, title: initialTitle || (platform === 'ozon' ? 'Ozon 详情' : platform === 'web' || platform === 'ie' ? '新标签页' : '1688 搜款'), view, generic: platform === 'web' || platform === 'ie', group }
    this.detailTabs.set(id, tab)
    const ownDomains = platform === 'web' && group ? platformDomainsForCode(group) : []
    if (ownDomains.length) tab.domains = ownDomains
    view.webContents.setWindowOpenHandler(({ url: nextUrl }) => {
      const disposition = palletNavigationTarget(nextUrl, platform === 'web' ? group : undefined)
      if (disposition === 'own') void this.openTab(platform, nextUrl, undefined, group)
      else if (disposition === 'general') this.openInGeneralBrowser(nextUrl)
      else if (this.isAllowedUrl(platform, nextUrl)) void this.openTab(platform, nextUrl)
      return { action: 'deny' }
    })
    view.webContents.on('will-navigate', (event, nextUrl) => {
      const disposition = palletNavigationTarget(nextUrl, platform === 'web' ? group : undefined)
      if (disposition === 'general') { event.preventDefault(); this.openInGeneralBrowser(nextUrl); return }
      if (disposition !== 'own' && !this.isAllowedUrl(platform, nextUrl)) event.preventDefault()
    })
    const emit = () => {
      if (this.activeTabId === id) this.emitState(platform)
    }
    view.webContents.on('did-navigate', (_event, url) => {
      if (url !== 'about:blank' && tab.title === '新标签页') {
        try { tab.title = new URL(url).hostname.replace(/^www\./, '') || tab.title } catch { /* 保留现有标题 */ }
      }
      emit()
    })
    view.webContents.on('did-navigate-in-page', () => { emit(); if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined) })
    view.webContents.on('did-start-loading', emit)
    view.webContents.on('dom-ready', () => { if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined) })
    view.webContents.on('did-stop-loading', () => { emit(); if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined) })
    view.webContents.on('page-title-updated', (_event, title) => {
      tab.title = title || tab.title
      emit()
      this.emitTabs()
    })
    if (activate) {
      this.active = platform
      this.activeTabId = id
      this.attachView(view)
    }
    this.emitTabs()
    await view.webContents.loadURL(targetUrl)
    return id
  }

  // 冷启动时如果还没有 IEBrowserPanel 使用的通用 web tab（无 scopeId），自动打开默认 nav 站点。
  // 调用点：
  //   1. main.ts createWindow 末尾的 shell 'did-finish-load' 回调（冷启动）
  //   2. IPC 'browser:ensure-default-nav'（IEBrowserPanel 每次挂载时自愈调用，
  //      覆盖冷启动钩子失效、以及用户把 IE 页签全部关掉的场景）
  // 特点：
  //   - 查 detailTabs 中所有 platform==='web' && !scopeId 的 tab（与 IEBrowserPanel 的 onTabs filter 一致）
  //   - 已有就不动（remount/重启 electron 但 tab 仍在）→ 实现 IE 浏览页的“保留原状”语义
  //   - 没有就开一个，导航到默认 IP 站点
  // 并发去重：React StrictMode 双 mount 会并发调两次，共享同一个 in-flight Promise 防重复建 tab。
  private defaultNavOpenPromise: Promise<string | null> | null = null
  openDefaultNavIfNeeded(url = 'http://114.55.149.192/nav/'): Promise<string | null> {
    if (this.defaultNavOpenPromise) return this.defaultNavOpenPromise
    this.defaultNavOpenPromise = this.doOpenDefaultNavIfNeeded(url).finally(() => {
      this.defaultNavOpenPromise = null
    })
    return this.defaultNavOpenPromise
  }

  private async doOpenDefaultNavIfNeeded(url: string): Promise<string | null> {
    const genericWebTabs = [...this.detailTabs.values()].filter(tab => tab.platform === 'ie' && !tab.scopeId)
    if (genericWebTabs.length > 0) {
      // 已有 tab：补推一次快照，让刚挂载订阅的面板立即拿到 tab 列表
      this.emitTabs()
      return genericWebTabs[0].id
    }
    try {
      return await this.openTab('ie', url, '跨境导航')
    } catch (reason) {
      console.warn('[BrowserWorkspace] 自动打开默认 nav 站点失败：', reason instanceof Error ? reason.message : String(reason))
      return null
    }
  }

  async newTab(platform: 'web' | 'ie' = 'web', group?: string) {
    this.assertTabCapacity(platform)
    const id = crypto.randomUUID()
    const view = new WebContentsView({ webPreferences: { partition: platform === 'ie' ? 'persist:ie-browser:default' : group ? supplyPartitionForGroup(group) : 'persist:web-general', nodeIntegration: false, contextIsolation: true, sandbox: true, disableDialogs: true } })
    this.ensureGigaExpiryHeaderWatch(view.webContents)
    view.setBackgroundColor('#ffffff')
    view.webContents.setUserAgent(view.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/g, '').replace(/\scross-border-sourcing-desktop\/[^\s]+/g, ''))
    const tab: DetailTab = { id, platform, title: '新标签页', view, generic: true, group }
    this.detailTabs.set(id, tab)
    const ownDomains = platform === 'web' && group ? platformDomainsForCode(group) : []
    if (ownDomains.length) tab.domains = ownDomains
    view.webContents.setWindowOpenHandler(({ url: nextUrl }) => {
      const disposition = palletNavigationTarget(nextUrl, platform === 'web' ? group : undefined)
      if (disposition === 'own') void this.openTab(platform, nextUrl, undefined, group)
      else if (disposition === 'general') this.openInGeneralBrowser(nextUrl)
      else if (this.isAllowedUrl(platform, nextUrl)) void this.openTab(platform, nextUrl)
      return { action: 'deny' }
    })
    view.webContents.on('will-navigate', (event, nextUrl) => {
      const disposition = palletNavigationTarget(nextUrl, platform === 'web' ? group : undefined)
      if (disposition === 'general') { event.preventDefault(); this.openInGeneralBrowser(nextUrl); return }
      if (disposition !== 'own' && !this.isAllowedUrl(platform, nextUrl)) event.preventDefault()
    })
    const emit = () => { if (this.activeTabId === id) this.emitState(platform); this.emitTabs() }
    view.webContents.on('did-navigate', (_event, url) => {
      if (url !== 'about:blank' && tab.title === '新标签页') {
        try { tab.title = new URL(url).hostname.replace(/^www\./, '') || tab.title } catch { /* 保留现有标题 */ }
      }
      emit()
    })
    view.webContents.on('did-navigate-in-page', () => { emit(); if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined) })
    view.webContents.on('did-start-loading', () => this.emitState(platform))
    view.webContents.on('dom-ready', () => { if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined) })
    view.webContents.on('did-stop-loading', () => { emit(); if (this.builtInCollectorActive) void this.injectBuiltInCollector(view).catch(() => undefined) })
    view.webContents.on('page-title-updated', (_event, title) => { tab.title = title || tab.title; emit() })
    this.active = platform
    this.activeTabId = id
    this.attachView(view)
    await view.webContents.loadURL('about:blank')
    this.emitState(platform)
    this.emitTabs()
    return id
  }

  switchTab(tabId: string) {
    if (tabId === 'home-ozon') return this.show('ozon')
    if (tabId === 'home-1688') return this.show('1688')
    const tab = this.detailTabs.get(tabId)
    if (!tab) return
    this.active = tab.platform
    this.activeTabId = tab.id
    if(tab.domains)this.credentialDomains=tab.domains
    this.attachView(tab.view)
    this.emitState(tab.platform)
    this.emitTabs()
  }

  closeTab(tabId: string) {
    if (tabId === 'home-ozon') {
      this.marketplaceTabVisible = false
      if (this.activeTabId === tabId) this.show('1688')
      else this.emitTabs()
      return
    }
    const tab = this.detailTabs.get(tabId)
    if (!tab) return
    const wasActive = this.activeTabId === tabId
    if (this.attached === tab.view) {
      this.window.contentView.removeChildView(tab.view)
      this.attached = null
    }
    this.detailTabs.delete(tabId)
    tab.view.webContents.close()
    if (wasActive&&tab.scopeId) {
      const fallback=[...this.detailTabs.values()].find(item=>item.scopeId===tab.scopeId)
      if(fallback)this.switchTab(fallback.id)
      else this.showVisibleHome()
    }
    else if (wasActive) this.showVisibleHome()
    else this.emitTabs()
  }

  async extractTranslationTexts(limit = 80): Promise<Array<{ id: string; text: string }>> {
    const contents = this.attached?.webContents
    if (!contents) return []
    return contents.executeJavaScript(String.raw`(() => {
      const result = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode() && nodes.length < ${Math.max(1,Math.min(limit,200))}) {
        const node = walker.currentNode;
        const parent = node.parentElement;
        if (!parent || parent.closest('script,style,noscript,textarea,input,select,option,code,pre,[data-codex-translated]')) continue;
        const text = (node.nodeValue || '').replace(/\s+/g,' ').trim();
        if (text.length < 2 || text.length > 320) continue;
        if (!/[A-Za-zА-Яа-яЁёÀ-ÿĀ-ž\u0600-\u06ff\u3040-\u30ff]/.test(text)) continue;
        if (/^(https?:\/\/|www\.)/i.test(text) || /^[\d\s.,:%+\-/$€¥₽£]+$/.test(text)) continue;
        const style = getComputedStyle(parent);
        const rect = parent.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 || rect.width === 0 || rect.height === 0) continue;
        nodes.push({node,text});
      }
      for (const item of nodes) {
        const wrapper = document.createElement('span');
        const id = 'ct-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        wrapper.dataset.codexTranslated = id;
        wrapper.dataset.codexOriginal = item.text;
        wrapper.textContent = item.text;
        item.node.replaceWith(wrapper);
        result.push({id,text:item.text});
      }
      return result;
    })()`)
  }

  async applyTranslations(items: Array<{ id: string; translated: string }>, mode: 'BILINGUAL'|'CHINESE') {
    const contents = this.attached?.webContents
    if (!contents || !items.length) return
    await contents.executeJavaScript(`(() => {
      const items = ${JSON.stringify(items)};
      const mode = ${JSON.stringify(mode)};
      if (!document.getElementById('codex-translation-style')) {
        const style = document.createElement('style'); style.id='codex-translation-style';
        style.textContent='[data-codex-translation]{display:block!important;margin:2px 0!important;padding:2px 5px!important;color:#075955!important;background:rgba(223,246,244,.92)!important;border-radius:4px!important;font-size:.82em!important;line-height:1.35!important;font-weight:500!important;}';
        document.head.appendChild(style);
      }
      for (const item of items) {
        const wrapper = document.querySelector('[data-codex-translated="'+item.id+'"]');
        if (!wrapper) continue;
        wrapper.dataset.codexTranslation = item.translated;
        const original = wrapper.dataset.codexOriginal || wrapper.textContent || '';
        wrapper.textContent = mode === 'CHINESE' ? item.translated : original;
        if (mode === 'BILINGUAL') { const translation=document.createElement('small'); translation.dataset.codexTranslation=''; translation.textContent=item.translated; wrapper.appendChild(translation); }
      }
    })()`)
  }

  async setTranslationMode(mode: 'BILINGUAL'|'CHINESE') {
    const contents = this.attached?.webContents
    if (!contents) return
    await contents.executeJavaScript(`(() => { for (const wrapper of document.querySelectorAll('[data-codex-translated]')) { const original=wrapper.dataset.codexOriginal||''; const translated=wrapper.dataset.codexTranslation||original; wrapper.textContent=${JSON.stringify(mode)}==='CHINESE'?translated:original; if (${JSON.stringify(mode)}==='BILINGUAL') { const small=document.createElement('small'); small.dataset.codexTranslation=''; small.textContent=translated; wrapper.appendChild(small); } } })()`)
  }

  async restoreTranslations() {
    const contents = this.attached?.webContents
    if (!contents) return
    await contents.executeJavaScript(`(() => { for (const wrapper of [...document.querySelectorAll('[data-codex-translated]')]) wrapper.replaceWith(document.createTextNode(wrapper.dataset.codexOriginal||wrapper.textContent||'')); document.getElementById('codex-translation-style')?.remove(); })()`)
  }

  async collectOzonList(
    keyword: string,
    maxProducts: number,
    task: SelectionTask,
    onProgress: (message: string, collected: number) => void
  ): Promise<CollectedOzonProduct[]> {
    const view = this.get('ozon')
    this.show('ozon')
    const searchUrl = `https://www.ozon.ru/search/?text=${encodeURIComponent(keyword)}`
    onProgress(`正在打开 Ozon 搜索：${keyword}`, 0)
    await view.webContents.loadURL(searchUrl)
    const startedAt=Date.now()

    for (let index = 0; index < 6; index += 1) {
      await this.protectCollectionStep(view,task,index,onProgress,startedAt)
      await view.webContents.executeJavaScript('window.scrollBy(0, Math.max(700, window.innerHeight * 0.8))')
      onProgress(`正在加载商品列表（${index + 1}/6）`, 0)
    }

    const products = await view.webContents.executeJavaScript(`(() => {
      const seen = new Set();
      const result = [];
      const anchors = [...document.querySelectorAll('a[href*="/product/"]')];
      for (const anchor of anchors) {
        const url = new URL(anchor.getAttribute('href'), location.origin).href.split('?')[0];
        if (seen.has(url)) continue;
        const card = anchor.closest('.tile-root') || anchor;
        const image = card.querySelector('a[href*="/product/"] img') || card.querySelector('img');
        const text = (card.innerText || '').trim();
        const linkedTitles = [...card.querySelectorAll('a[href*="/product/"]')]
          .map(link => (link.innerText || link.getAttribute('title') || '').trim())
          .filter(Boolean)
          .sort((left, right) => right.length - left.length);
        const title = (linkedTitles[0] || image?.alt || text.split('\\n').find(line => line.length > 12) || '').trim();
        const priceMatches = [...text.matchAll(/[\\d\\s ]+₽/g)].map(match => match[0].trim());
        const productId = url.match(/-(\\d+)\\/$/)?.[1] || '';
        if (!title) continue;
        seen.add(url);
        result.push({
          productId,
          url,
          title,
          priceText: priceMatches[0] || '',
          originalPriceText: priceMatches[1] || '',
          imageUrl: image?.currentSrc || image?.src || '',
          brand: '',
          attributeCount: null
        });
        if (result.length >= ${Math.max(1, Math.min(maxProducts, 500))}) break;
      }
      return result;
    })()` ) as CollectedOzonProduct[]

    onProgress(`Ozon 列表采集完成，共 ${products.length} 个商品`, products.length)
    return products
  }

  async collect1688List(
    startUrl: string,
    task: SelectionTask,
    onProgress: (message: string, collected: number) => void
  ): Promise<CollectedSupplyProduct[]> {
    const view = this.get('1688')
    this.show('1688')
    onProgress('正在打开1688搜索结果', 0)
    if (view.webContents.getURL() !== startUrl) await view.webContents.loadURL(startUrl)
    const startedAt = Date.now()
    const scrollRounds = Math.max(4, Math.min(10, Math.ceil(task.maxProducts / 10)))
    for (let index = 0; index < scrollRounds; index += 1) {
      await this.protectCollectionStep(view,task,index,onProgress,startedAt)
      await view.webContents.executeJavaScript('window.scrollBy(0, Math.max(800, window.innerHeight * 0.85))')
      onProgress(`正在加载1688商品（${index + 1}/${scrollRounds}）`, 0)
    }
    const rawProducts = await view.webContents.executeJavaScript(String.raw`(() => {
      const result = [];
      const seen = new Set();
      const anchors = [...document.querySelectorAll('a[href*="offer/"], a[href*="offerId="]')];
      for (const anchor of anchors) {
        const href = anchor.href || anchor.getAttribute('href');
        if (!href) continue;
        const absoluteUrl = new URL(href, location.href).href;
        const productId = absoluteUrl.match(/offer\/(\d+)\.html?/)?.[1] || absoluteUrl.match(/[?&]offerId=(\d+)/)?.[1] || '';
        if (!productId) continue;
        const url = absoluteUrl.includes('/offer/') ? absoluteUrl.split('?')[0] : 'https://detail.1688.com/offer/' + productId + '.html';
        if (seen.has(url)) continue;
        let card = anchor.closest('[class*="offer-card"], [class*="offer-item"], [class*="card"], [class*="item"]');
        if (!card || (card.innerText || '').length < 15) card = anchor.parentElement?.parentElement?.parentElement || anchor;
        const image = card.querySelector('img') || anchor.querySelector('img');
        const styledImage = [...card.querySelectorAll('*')].map(node => getComputedStyle(node).backgroundImage)
          .find(value => value && value !== 'none' && value.includes('url(')) || '';
        const backgroundImageUrl = styledImage.match(/url\(["']?(.*?)["']?\)/)?.[1] || '';
        const text = (card.innerText || anchor.innerText || '').replace(/\s+/g, ' ').trim();
        const candidates = [anchor.getAttribute('title'), image?.alt, anchor.getAttribute('aria-label'), anchor.innerText, text]
          .filter(Boolean).map(value => value.trim()).filter(value => value.length > 4);
        const title = candidates.sort((a,b) => b.length - a.length)[0] || text.slice(0, 80);
        if (!title) continue;
        const priceText = text.match(/(?:¥|￥)\s*[\d.]+/)?.[0] || text.match(/[\d.]+\s*元/)?.[0] || '';
        const salesText = text.match(/[\d.]+\s*万\+?件|[\d]+\+?件|成交[^ ]{0,12}/)?.[0] || '';
        const supplierName = [...card.querySelectorAll('a,span')].map(node => (node.innerText || '').trim())
          .find(value => /公司|工厂|商行|经营部|旗舰店|品类店铺/.test(value) && value.length < 40) || '';
        seen.add(url);
        result.push({ productId, url, title, imageUrl: image?.currentSrc || image?.src || backgroundImageUrl, priceText, salesText, supplierName, text });
        if (result.length >= ${Math.max(1, Math.min(task.maxProducts, 300))}) break;
      }
      return result;
    })()` ) as Array<{ productId: string; url: string; title: string; imageUrl: string; priceText: string; salesText: string; supplierName: string; text: string }>

    const parseSales = (value: string) => {
      const number = Number(value.match(/[\d.]+/)?.[0] || 0)
      return value.includes('万') ? number * 10000 : number
    }
    const products = rawProducts.map(raw => {
      const text = raw.text
      const sales = parseSales(raw.salesText)
      const returnMatch = text.match(/回头率\s*([\d.]+)%/)
      const returnRate = returnMatch ? Number(returnMatch[1]) : null
      const rankMatch = text.match(/品类店铺\s*TOP\s*(\d+)/i)
      const categoryTopRank = rankMatch ? Number(rankMatch[1]) : null
      const supplierBadges = [text.includes('超级工厂') ? 'SUPER_FACTORY' : '', text.includes('源头旗舰') ? 'SOURCE_FLAGSHIP' : '', categoryTopRank !== null ? 'CATEGORY_TOP' : ''].filter(Boolean)
      const serviceMatch = text.match(/综合服务\s*([0-5](?:\.[0-9])?)/)
      const starMatch = text.match(/综合服务\s*(★+)/)
      const serviceRating = serviceMatch ? Number(serviceMatch[1]) : starMatch ? starMatch[1].length : null
      const serviceDetails: Record<string, number> = {}
      for (const [code, label] of [['purchaseConsult','采购咨询'],['returns','退换体验'],['qualityExperience','品质体验'],['dispute','纠纷解决'],['logistics','物流时效']] as const) {
        const match = text.match(new RegExp(`${label}\\s*([0-5](?:\\.[0-9])?)`))
        if (match) serviceDetails[code] = Number(match[1])
      }
      const qualificationScore = supplierBadges.includes('SUPER_FACTORY') ? 100 : supplierBadges.includes('SOURCE_FLAGSHIP') ? 95 : categoryTopRank !== null ? Math.max(45, 100 - (categoryTopRank - 1) * 3) : 40
      const rankScore = categoryTopRank === null ? 55 : categoryTopRank <= 1 ? 100 : categoryTopRank <= 3 ? 95 : categoryTopRank <= 10 ? 85 : categoryTopRank <= 20 ? 70 : categoryTopRank <= 50 ? 55 : 40
      const returnScore = returnRate === null ? 60 : returnRate >= 70 ? 100 : returnRate >= 50 ? 90 : returnRate >= 40 ? 80 : returnRate >= 30 ? 65 : returnRate >= 20 ? 45 : 25
      const salesScore = sales >= 100000 ? 100 : sales >= 50000 ? 90 : sales >= 10000 ? 80 : sales >= 5000 ? 65 : sales >= 1000 ? 50 : sales > 0 ? 30 : 45
      const serviceScore = serviceRating === null ? 65 : serviceRating >= 5 ? 100 : serviceRating >= 4.8 ? 95 : serviceRating >= 4.5 ? 85 : serviceRating >= 4 ? 70 : serviceRating >= 3.5 ? 50 : 25
      const dimensionScores: Record<string, number> = {
        supplier_badge: qualificationScore,
        category_rank: rankScore,
        return_rate: returnScore,
        network_sales: salesScore,
        service_rating: serviceScore
      }
      const weights: Record<string, Record<string, number>> = {
        BALANCED: { supplier_badge: 25, category_rank: 15, return_rate: 20, network_sales: 20, service_rating: 20 },
        QUALITY_FIRST: { supplier_badge: 35, category_rank: 10, return_rate: 15, network_sales: 15, service_rating: 25 },
        SALES_FIRST: { supplier_badge: 15, category_rank: 10, return_rate: 25, network_sales: 35, service_rating: 15 },
        SUPPLY_FIRST: { supplier_badge: 10, category_rank: 30, return_rate: 15, network_sales: 25, service_rating: 20 },
        LOW_RISK: { supplier_badge: 15, category_rank: 5, return_rate: 35, network_sales: 20, service_rating: 25 }
      }
      const activeWeights = weights[task.selectionRulePreset] || weights.BALANCED
      const score = Math.round(Object.entries(activeWeights).reduce((sum, [code, weight]) => sum + dimensionScores[code] * weight, 0) / 100)
      const badgePass = !task.requiredSupplierBadges?.length || supplierBadges.some(badge => task.requiredSupplierBadges.includes(badge))
      const rankPass = categoryTopRank === null || categoryTopRank <= (task.maxCategoryTopRank || 20)
      const returnPass = returnRate === null || returnRate >= (task.minimumReturnRate || 0)
      const salesPass = !sales || sales >= (task.minimumNetworkSales || 0)
      const servicePass = serviceRating === null || serviceRating >= (task.minimumServiceRating || 0)
      const selected = badgePass && rankPass && returnPass && salesPass && servicePass && score >= task.minimumSelectionScore
      const grade: CollectedSupplyProduct['grade'] = !selected ? 'REJECTED' : score >= 80 ? 'A' : score >= 65 ? 'B' : 'C'
      const dataCompleteness = Math.round([supplierBadges.length > 0, categoryTopRank !== null, returnRate !== null, sales > 0, serviceRating !== null].filter(Boolean).length / 5 * 100)
      const strengths = [supplierBadges.includes('SUPER_FACTORY') ? '超级工厂' : '', supplierBadges.includes('SOURCE_FLAGSHIP') ? '源头旗舰' : '', categoryTopRank !== null && categoryTopRank <= 20 ? `品类TOP${categoryTopRank}` : '', returnRate !== null && returnRate >= 50 ? `回头率${returnRate}%` : '', sales >= 10000 ? `全网销量${raw.salesText}` : '', serviceRating !== null && serviceRating >= 4.5 ? `综合服务${serviceRating}星` : ''].filter(Boolean).slice(0, 3)
      const riskFlags = [!badgePass ? '供应商资质未达标' : '', !rankPass ? '品类排名未达标' : '', !returnPass ? '回头率未达标' : '', !salesPass ? '全网销量未达标' : '', !servicePass ? '综合服务未达标' : '', serviceDetails.qualityExperience !== undefined && serviceDetails.qualityExperience < 3.5 ? '品质体验偏低' : '', serviceRating === null ? '综合服务待补采' : ''].filter(Boolean)
      const rejectionReason = riskFlags[0] || `综合得分低于${task.minimumSelectionScore}`
      return { platformCode: '1688' as const, productId: raw.productId, url: raw.url, title: raw.title, imageUrl: raw.imageUrl, priceText: raw.priceText, salesText: raw.salesText, supplierName: raw.supplierName, supplierBadges, categoryTopRank, returnRate, networkSalesCount: sales || null, serviceRating, serviceDetails, dataCompleteness, score, grade, dimensionScores, recommendation: selected ? strengths.join('、') || '达到当前入选要求' : rejectionReason, riskFlags, selected }
    }).sort((a, b) => b.score - a.score)
    onProgress(`已解析${products.length}个商品，AI优选入选${products.filter(item => item.selected).length}个`, products.length)
    return products
  }

  /** 名录货盘平台当前页采集：适配器按各平台页面结构提取商品卡，走既有候选入链 */
  async collectRegistryList(task: SelectionTask, onProgress: (message: string, collected: number) => void): Promise<CollectedSupplyProduct[]> {
    const code = task.supplyPlatforms[0]
    const adapter = adapterForCode(code)
    if (!adapter) throw new Error(`当前供应链平台（${code}）仅完成浏览器接入，商品采集器尚未接入`)
    const targetUrl = adapter.listUrl || PALLET_HOME_URLS[code] || `https://${adapter.domains[0]}/`
    let view = this.attached || null
    let attachedHost = ''
    try { attachedHost = view ? new URL(view.webContents.getURL()).hostname : '' } catch { attachedHost = '' }
    if (!view || adapterForHost(attachedHost)?.family !== adapter.family) {
      const id = await this.openTab('web', targetUrl, code, code)
      view = this.detailTabs.get(id)?.view || null
    } else if (view.webContents.getURL() !== targetUrl) {
      // 入口首页无商品卡的平台（西之月 SPA 壳）：切到取证过的列表页再提取
      await view.webContents.loadURL(targetUrl)
      await this.sleep(2000)
    }
    if (!view) throw new Error('货盘浏览器尚未初始化')
    this.show('web')
    onProgress(`正在打开 ${code} 商品页面`, 0)
    const startedAt = Date.now()
    const scrollRounds = Math.max(2, Math.min(task.maxPages || 4, 8))
    for (let index = 0; index < scrollRounds; index += 1) {
      await this.protectCollectionStep(view, task, index, onProgress, startedAt)
      await view.webContents.executeJavaScript('window.scrollBy(0, Math.max(700, window.innerHeight * 0.8))')
      onProgress(`正在加载 ${code} 商品（${index + 1}/${scrollRounds}）`, 0)
    }
    const raw = await view.webContents.executeJavaScript(buildRegistryExtractScript(adapter, code)) as CollectedSupplyProduct[]
    const products = (Array.isArray(raw) ? raw : []).filter(item => item && item.url && item.title).map(item => ({
      ...item,
      selected: false,
      score: 0,
      grade: 'C' as const,
      dataCompleteness: 0,
      dimensionScores: {},
      recommendation: '',
      riskFlags: item.priceText ? [] : ['价格待补采'],
      supplierBadges: [],
      categoryTopRank: null,
      returnRate: null,
      networkSalesCount: null,
      serviceRating: null,
      serviceDetails: {}
    }))
    if (!products.length) throw new Error(`${code} 页面已打开，但没有解析到商品卡片。请确认商品列表已加载后重试`)
    onProgress(`已解析 ${products.length} 个 ${code} 商品`, products.length)
    return products
  }

  async collectGigaList(
    startUrl: string,
    task: SelectionTask,
    onProgress: (message: string, collected: number) => void
  ): Promise<CollectedSupplyProduct[]> {
    const view = this.get('1688')
    this.show('1688')
    onProgress('正在打开大健云仓产品页面', 0)
    if (startUrl && view.webContents.getURL() !== startUrl) await view.webContents.loadURL(startUrl)
    const startedAt = Date.now()
    const scrollRounds = Math.max(2, Math.min(task.maxPages || 4, 8))
    for (let index = 0; index < scrollRounds; index += 1) {
      await this.protectCollectionStep(view,task,index,onProgress,startedAt)
      await view.webContents.executeJavaScript('window.scrollBy(0, Math.max(700, window.innerHeight * 0.8))')
      onProgress(`正在加载大健云仓商品（${index + 1}/${scrollRounds}）`, 0)
    }
    const rawProducts = await view.webContents.executeJavaScript(String.raw`(() => {
      const result = [], seen = new Set();
      const knownCategoryPaths=${JSON.stringify(GIGA_CATEGORY_PATHS)};
      const categoryIdsOf = rawUrl => { try { const parsed=new URL(rawUrl,location.href);return (parsed.searchParams.get('path')||parsed.searchParams.get('product_category_id')||parsed.searchParams.get('category_id')||'').split(/[_>,\-]+/).filter(value=>/^\d+$/.test(value)); } catch { return []; } };
      const categoryAnchors=[...document.querySelectorAll('a[href]')].map(node=>({node,ids:categoryIdsOf(node.href||'')})).filter(item=>item.ids.length);
      const rawPageIds=(categoryIdsOf(location.href).length?categoryIdsOf(location.href):(categoryAnchors.map(item=>item.ids).sort((a,b)=>b.length-a.length)[0]||[])).slice(0,3);
      const knownPagePath=[...rawPageIds].reverse().map(id=>knownCategoryPaths[id]).find(Boolean);
      const pageIds=knownPagePath?knownPagePath.map(item=>item.id):rawPageIds;
      const namesById=new Map(categoryAnchors.map(item=>[item.ids[item.ids.length-1],(item.node.textContent||'').replace(/\s+/g,' ').trim()]));
      const categoryLevel=index=>pageIds[index]?{id:pageIds[index],name:knownPagePath?.[index]?.name||namesById.get(pageIds[index])||''}:undefined;
      const sourceCategory={platformCode:'GIGACLOUD',catalogVersion:${JSON.stringify(GIGA_CATALOG_VERSION)},level1:categoryLevel(0),level2:categoryLevel(1),level3:categoryLevel(2),pathIds:pageIds,pathNames:pageIds.map((id,index)=>knownPagePath?.[index]?.name||namesById.get(id)||'').filter(Boolean),capturedFrom:categoryAnchors.length?'BREADCRUMB':'PAGE_CONTEXT',status:knownPagePath||pageIds.length>=2?'EXACT':pageIds.length?'PARTIAL':'NEEDS_REVIEW',capturedAt:new Date().toISOString()};
      const anchors = [...document.querySelectorAll('a[href*="route=product/product"][href*="product_id="]')];
      for (const anchor of anchors) {
        const href = anchor.href || anchor.getAttribute('href');
        if (!href) continue;
        const url = new URL(href, location.href).href;
        const productId = new URL(url).searchParams.get('product_id') || '';
        if (!productId || seen.has(productId)) continue;
        let card = anchor.closest('[class*="product-item"], [class*="product-card"], [class*="goods-item"], [class*="card"]');
        if (!card || (card.innerText || '').length < 20) card = anchor.parentElement?.parentElement?.parentElement || anchor;
        const image = anchor.querySelector('img') || card.querySelector('img');
        const text = (card.innerText || anchor.innerText || '').replace(/\s+/g, ' ').trim();
        const title = anchor.getAttribute('title') || image?.alt || anchor.innerText.trim() || text.slice(0, 120);
        const priceText = text.match(/\$\s*[\d,.]+(?:\s*-\s*\$?\s*[\d,.]+)?\s*\/件?/)?.[0] || text.match(/\$\s*[\d,.]+(?:\s*-\s*\$?\s*[\d,.]+)?/)?.[0] || '';
        const stockText = text.match(/可售库存\s*\d+/)?.[0] || '';
        const sellableInventory = Number(stockText.match(/[\d,]+/)?.[0]?.replace(/,/g,'') || 0) || null;
        const shippingFeeText = text.match(/(?:Shipping(?:\s*Fee)?|物流费)\s*[:：]?\s*((?:US)?\$\s*[\d,.]+(?:\s*-\s*(?:US)?\$?\s*[\d,.]+)?(?:\s*\/件)?)/i)?.[1] || '';
        const promotionText = text.match(/\d+(?:\.\d+)?%\s*OFF/i)?.[0] || '';
        const supplierName = [...card.querySelectorAll('[title],a,span')].map(node => node.getAttribute('title') || node.textContent || '').map(value => value.trim()).find(value => value && value.length < 60 && /Furniture|Home|Garden|Supply|Seller|家具|家居|公司/.test(value)) || '';
        const gigaRaw = (text.match(/GIGA Index:\s*([<>≤≥]?\s*\d+(?:\.\d+)?)/i)?.[1] || '').replace(/\s+/g, '')
        const gigaBadge = (text.match(/(新Seller|New\s*Seller)/i)?.[1] || '').replace(/\s+/g, '').slice(0, 60)
        const gigaIndex = /^[<>≤≥]/.test(gigaRaw) ? null : (Number(gigaRaw || 0) || null)
        const gigaIndexText = gigaRaw || gigaBadge
        seen.add(productId);
        const productIds=categoryIdsOf(url).slice(0,3);const productCategory=productIds.length>=pageIds.length&&productIds.length?{...sourceCategory,pathIds:productIds,level1:{id:productIds[0],name:namesById.get(productIds[0])||''},level2:productIds[1]?{id:productIds[1],name:namesById.get(productIds[1])||''}:undefined,level3:productIds[2]?{id:productIds[2],name:namesById.get(productIds[2])||''}:undefined,pathNames:productIds.map(id=>namesById.get(id)||'').filter(Boolean),capturedFrom:'PRODUCT_URL',status:productIds.length>=3?'EXACT':'PARTIAL'}:sourceCategory;
        result.push({productId,url,title,imageUrl:image?.currentSrc || image?.src || '',priceText,salesText:stockText,shippingFeeText,sellableInventory,promotionText,supplierName,gigaIndex,gigaIndexText,text,sourceCategory:productCategory});
        if (result.length >= ${Math.max(1, Math.min(task.maxProducts, 300))}) break;
      }
      return result;
    })()` ) as Array<{productId:string;url:string;title:string;imageUrl:string;priceText:string;salesText:string;shippingFeeText:string;sellableInventory:number|null;promotionText:string;supplierName:string;gigaIndex:number|null;gigaIndexText:string;text:string;sourceCategory:CollectedSupplyProduct['sourceCategory']}>
    const products = rawProducts.map(raw => {
      const score = raw.gigaIndex === null ? 0 : Math.round(raw.gigaIndex)
      const selected = raw.gigaIndex !== null && score >= task.minimumSelectionScore
      const sellerFilterText = ({ ANY:'不限', NEW:'新Seller', GE90:'≥90', GE80:'≥80', GE70:'≥70', GE60:'≥60', LT60:'＜60' } as const)[task.gigaSellerIndexFilter || 'GE80']
      const returnRateFilterText = ({ ANY:'不限', LOW:'低', MEDIUM:'中', HIGH:'高' } as const)[task.gigaReturnRateFilter || 'LOW']
      const dimensionScores = { inventory:raw.sellableInventory !== null ? Math.min(100,Math.round(45+Math.log10(Math.max(1,raw.sellableInventory))*18)) : 0, logistics:raw.shippingFeeText ? 70 : 0, supplier:raw.gigaIndex === null ? 0 : score }
      const riskFlags = [!raw.priceText ? '价格待补采' : '', !raw.salesText ? '库存待补采' : '', !raw.gigaIndexText ? 'GIGA Index待补采' : '', raw.sourceCategory?.status !== 'EXACT' ? '类目待核实' : ''].filter(Boolean)
      return { platformCode:'GIGACLOUD' as const, productId:raw.productId, url:raw.url, title:raw.title, imageUrl:raw.imageUrl, priceText:raw.priceText, salesText:raw.salesText, shippingFeeText:raw.shippingFeeText, sellableInventory:raw.sellableInventory, promotionText:raw.promotionText, gigaIndex:raw.gigaIndex, gigaIndexText:raw.gigaIndexText, supplierName:raw.supplierName, supplierBadges:raw.gigaIndex !== null ? ['GIGA_INDEX'] : [], categoryTopRank:null, returnRate:null, networkSalesCount:null, serviceRating:null, serviceDetails:{}, dataCompleteness:Math.round([raw.imageUrl,raw.priceText,raw.shippingFeeText,raw.sellableInventory !== null,Boolean(raw.gigaIndexText),raw.sourceCategory?.pathIds.length].filter(Boolean).length / 6 * 100), score, grade:(!selected ? 'REJECTED' : score >= 80 ? 'A' : score >= 65 ? 'B' : 'C') as CollectedSupplyProduct['grade'], dimensionScores, recommendation:raw.gigaIndex === null ? (raw.gigaIndexText ? `GIGA Index ${raw.gigaIndexText} · 非数值不评分` : 'GIGA Index待补采，暂不评分') : selected ? `GIGA Index ${raw.gigaIndex} · 筛选${sellerFilterText} · 店铺退货率${returnRateFilterText}` : `GIGA Index低于${task.minimumSelectionScore}`, riskFlags, selected, sourceCategory:raw.sourceCategory }
    }).sort((a,b)=>b.score-a.score)
    onProgress(`大健云仓采集完成，共${products.length}个商品`, products.length)
    return products
  }

  private readonly viewLoading=new WeakMap<object,boolean>()
  /** eBay 主框架最近一次导航的 HTTP 状态码（did-navigate 口径；原地导航不覆盖） */
  private readonly ebayMainFrameStatus=new WeakMap<WebContents,number>()

  // 加载芯片信号：isLoading() 会被挂起的子框架/子资源拖成长真（现网取证：内容已可见、readyState complete 仍转圈整天）。
  // 改为主框架生命周期口径：仅主框架非原地导航置真（did-start-loading 含子框架启动噪声会复置），dom-ready/finish/stop/fail 清假并立即发射。
  private bindLoadingSignal(view:WebContentsView,emit:()=>void){
    const wc=view.webContents
    wc.on('did-start-navigation',(_event,_url,isInPlace,isMainFrame)=>{if(isMainFrame&&!isInPlace){this.viewLoading.set(wc,true);emit()}})
    wc.on('dom-ready',()=>{this.viewLoading.set(wc,false);emit()})
    wc.on('did-finish-load',()=>{this.viewLoading.set(wc,false);emit()})
    wc.on('did-stop-loading',()=>{this.viewLoading.set(wc,false);emit()})
    wc.on('did-fail-load',()=>{this.viewLoading.set(wc,false);emit()})
  }

  getState(platform: Platform): BrowserState {
    const view = this.getCurrentView(platform)
    const contents = view.webContents
    return {
      platform,
      url: contents.getURL(),
      title: contents.getTitle(),
      loading: this.viewLoading.get(contents) ?? contents.isLoading(),
      canGoBack: contents.navigationHistory.canGoBack(),
      canGoForward: contents.navigationHistory.canGoForward(),
      viewAttached: this.browserVisible && this.attached === view
    }
  }

  private emitState(platform: Platform) {
    if (platform !== this.active) return
    // 容忍通用页签缺失：后台加载（凭据登录等）可能在通用页签建立前发射状态，
    // getState 抛错会经 webContents 事件冒泡成主进程未捕获异常弹框；缺失即跳过本次发射。
    let state: BrowserState
    try { state = this.getState(platform) } catch { return }
    this.shellContents.send('browser:state', state)
  }

  private emitTabs() {
    const supplyHomeView = this.supplyViews.get(this.supplyPlatformCode) ?? this.views.get('1688')
    const ozonHomeView = this.views.get('ozon')
    const tabs: BrowserTab[] = [
      ...(this.supplyTabVisible ? [{ id: 'home-1688', platform: '1688' as const, title: this.supplyTitle, faviconUrl: supplyHomeView ? this.viewFavicons.get(supplyHomeView) : undefined, closable: false, active: this.activeTabId === 'home-1688' }] : []),
      ...(this.marketplaceTabVisible ? [{ id: 'home-ozon', platform: 'ozon' as const, title: this.marketplaceTitle, faviconUrl: ozonHomeView ? this.viewFavicons.get(ozonHomeView) : undefined, closable: false, active: this.activeTabId === 'home-ozon' }] : []),
      ...[...this.detailTabs.values()].map(tab => ({
        id: tab.id,
        platform: tab.platform,
        title: this.ebayRunTabIds.has(tab.id)?`自动发布 · ${tab.title}`:tab.title,
        faviconUrl: tab.faviconUrl,
        siteLogoUrl: tab.siteLogoUrl,
        closable: tab.closable ?? true,
        active: this.activeTabId === tab.id,
        generic: tab.generic,
        scopeId: tab.scopeId,
        group: tab.group
      }))
    ]
    this.shellContents.send('browser:tabs', tabs)
  }

  private attachView(view: WebContentsView) {
    if ((this.modalSuppressionIds?.size ?? 0) > 0) return
    if (!this.browserVisible || !this.rendererAllowsBrowser) return
    if (this.attached === view) {
      view.setBounds(this.bounds)
      return
    }
    if (this.attached) this.window.contentView.removeChildView(this.attached)
    this.window.contentView.addChildView(view)
    this.attached = view
    view.setBounds(this.bounds)
  }

  private isActivationCurrent(activationVersion:number,platformCode:'1688'|'GIGACLOUD') {
    return activationVersion===this.activationVersion&&platformCode===this.supplyPlatformCode
  }

  private getCurrentView(platform: Platform) {
    if (this.active === platform && this.attached) return this.attached
    return this.get(platform)
  }

  private get(platform: Platform) {
    if (platform === 'web' || platform === 'ie') {
      const activeTab = this.detailTabs.get(this.activeTabId)
      if (activeTab?.platform === platform && !activeTab.scopeId) return activeTab.view
      // 带 scopeId 的页签属于它自己的栏目（如 eBay 店铺会话），不带 id 的默认附着不得顶用别人的会话。
      const generic = [...this.detailTabs.values()].find(item => item.platform === platform && !item.scopeId)
      if (generic) return generic.view
      throw new Error('通用网页标签不存在')
    }
    const view = this.views.get(platform)
    return view || this.createView(platform)
  }

  private tabGroupKey(platform: Platform, scopeId?: string) {
    return scopeId ? `scope:${scopeId}` : `platform:${platform}`
  }

  private groupTabCount(platform: Platform, scopeId?: string) {
    const key = this.tabGroupKey(platform, scopeId)
    let count = 0
    for (const tab of this.detailTabs.values()) if (this.tabGroupKey(tab.platform, tab.scopeId) === key) count += 1
    if (key === 'platform:1688' && this.supplyTabVisible) count += 1
    if (key === 'platform:ozon' && this.marketplaceTabVisible) count += 1
    return count
  }

  private totalTabCount() {
    return Number(this.supplyTabVisible) + Number(this.marketplaceTabVisible) + this.detailTabs.size
  }

  private tabCensus() {
    const counts = new Map<string, number>()
    const bump = (label: string) => counts.set(label, (counts.get(label) || 0) + 1)
    for (const tab of this.detailTabs.values()) bump(tabGroupLabel(tab.platform, tab.scopeId))
    if (this.supplyTabVisible) bump('1688 采购')
    if (this.marketplaceTabVisible) bump('Ozon')
    return [...counts.entries()].map(([label, count]) => `${label} ${count} 枚`).join('、')
  }

  private assertTabCapacity(platform: Platform, scopeId?: string) {
    if (this.groupTabCount(platform, scopeId) >= TAB_LIMIT_PER_GROUP) throw new Error(`当前栏目最多同时打开${TAB_LIMIT_PER_GROUP}个浏览标签，请先关闭不需要的标签`)
    if (this.totalTabCount() >= TAB_LIMIT_TOTAL) throw new Error(`全部栏目合计已打开${TAB_LIMIT_TOTAL}个浏览标签（${this.tabCensus()}），请先关闭不需要的标签`)
  }

  private showVisibleHome() {
    if (this.marketplaceTabVisible) this.show('ozon')
    else this.show('1688')
  }

  // ---------- AI员工工作台内嵌浏览器（1688 商品页浏览 + 一键提取分析） ----------
  // 与 1688 采购浏览器共享持久分区，复用登录/验证状态；页面在本机加载，绕开数据中心 IP 风控
  private aiEmployeeView: WebContentsView | null = null
  private aiEmployeeAttached = false
  private aiEmployeeDesired = false
  private aiEmployeeLoadStarted = false

  private ensureAiEmployeeView() {
    if (this.aiEmployeeView && !this.aiEmployeeView.webContents.isDestroyed()) return this.aiEmployeeView
    this.aiEmployeeAttached = false
    this.aiEmployeeLoadStarted = false
    const view = new WebContentsView({
      webPreferences: {
        partition: 'persist:supply:1688:default',
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        disableDialogs: true
      }
    })
    this.ensureGigaExpiryHeaderWatch(view.webContents)
    view.setBackgroundColor('#ffffff')
    const browserUserAgent = view.webContents
      .getUserAgent()
      .replace(/\sElectron\/[^\s]+/g, '')
      .replace(/\scross-border-sourcing-desktop\/[^\s]+/g, '')
    view.webContents.setUserAgent(browserUserAgent)
    view.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//i.test(url)) {
        this.aiEmployeeLoadStarted = true
        view.webContents.loadURL(url).catch(() => undefined)
      }
      return { action: 'deny' }
    })
    const emitUrl = () => this.shellContents.send('ai-employee:browser:url', view.webContents.getURL())
    view.webContents.on('did-navigate', emitUrl)
    view.webContents.on('did-navigate-in-page', emitUrl)
    view.webContents.on('did-start-loading', () => this.shellContents.send('ai-employee:browser:loading', true))
    view.webContents.on('did-stop-loading', () => {
      this.shellContents.send('ai-employee:browser:loading', false)
      emitUrl()
    })
    this.aiEmployeeView = view
    return view
  }

  showAiEmployeeBrowser(bounds: BrowserBounds) {
    this.lastAiEmployeeBounds = { ...bounds }
    this.aiEmployeeDesired = true
    if ((this.modalSuppressionIds?.size ?? 0) > 0) return
    const view = this.ensureAiEmployeeView()
    if (!this.aiEmployeeAttached) {
      this.window.contentView.addChildView(view)
      this.aiEmployeeAttached = true
    }
    view.setBounds({
      x: Math.max(0, Math.round(bounds.x)),
      y: Math.max(0, Math.round(bounds.y)),
      width: Math.max(320, Math.round(bounds.width)),
      height: Math.max(240, Math.round(bounds.height))
    })
    // 地址栏收起回车已先发起 loadURL 时，getURL() 在 commit 前仍为空；只按是否已发起加载判断，避免默认首页覆盖目标网址
    if (!this.aiEmployeeLoadStarted && !view.webContents.getURL()) {
      this.aiEmployeeLoadStarted = true
      view.webContents.loadURL('https://www.1688.com/').catch(() => undefined)
    }
  }

  hideAiEmployeeBrowser() {
    this.aiEmployeeDesired = false
    if (this.aiEmployeeAttached && this.aiEmployeeView) {
      this.window.contentView.removeChildView(this.aiEmployeeView)
    }
    this.aiEmployeeAttached = false
  }

  async aiEmployeeNavigate(rawUrl: string): Promise<{ ok: boolean; message?: string }> {
    const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : ''
    if (!trimmed) return { ok: false, message: '请输入要访问的网址' }
    if (/^(?:javascript|data|file|vbscript|about|blob):/i.test(trimmed) || (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && !/^https?:\/\//i.test(trimmed))) {
      return { ok: false, message: '仅支持 http 或 https 网页地址' }
    }
    const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      return { ok: false, message: '网址格式不正确，请输入有效的网页地址' }
    }
    if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname) {
      return { ok: false, message: '网址格式不正确，请输入有效的网页地址' }
    }
    const view = this.ensureAiEmployeeView()
    this.aiEmployeeLoadStarted = true
    try {
      await view.webContents.loadURL(parsed.toString())
      return { ok: true }
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason || '')
      if (message.includes('ERR_ABORTED')) return { ok: true }
      return { ok: false, message: '网页打开失败，请检查网址或网络连接后重试' }
    }
  }

  aiEmployeeBack() {
    const view = this.aiEmployeeView
    if (!view || view.webContents.isDestroyed()) return
    if (view.webContents.navigationHistory.canGoBack()) view.webContents.navigationHistory.goBack()
  }

  aiEmployeeForward() {
    const view = this.aiEmployeeView
    if (!view || view.webContents.isDestroyed()) return
    if (view.webContents.navigationHistory.canGoForward()) view.webContents.navigationHistory.goForward()
  }

  aiEmployeeReload() {
    const view = this.aiEmployeeView
    if (!view || view.webContents.isDestroyed()) return
    view.webContents.reload()
  }

  aiEmployeeGetUrl() {
    const view = this.aiEmployeeView
    return view && !view.webContents.isDestroyed() ? view.webContents.getURL() : ''
  }

  // 提取当前 1688 商品页信息（复用 Chrome 扩展 content-script-1688 的提取逻辑）
  async aiEmployeeExtractInfo(): Promise<{ ok: boolean; info?: Record<string, unknown>; prompt?: string; message?: string }> {
    const view = this.aiEmployeeView
    if (!view || view.webContents.isDestroyed()) {
      return { ok: false, message: '请先打开「商品」页签的 1688 浏览器并进入商品详情页，再提取' }
    }
    const url = view.webContents.getURL()
    if (!/1688\.com\/offer\//.test(url) && !/detail\.1688\.com/.test(url)) {
      return { ok: false, message: '请先在「商品」页签的 1688 浏览器中打开商品详情页（1688.com/offer/），再提取' }
    }
    const result = await view.webContents
      .executeJavaScript(String.raw`(() => {
        const clean = (text) => (text || '').replace(/\s+/g, ' ').trim()
        const firstText = (els) => {
          for (const el of els) {
            const t = clean(el?.textContent)
            if (t) return t
          }
          return ''
        }
        function extractInfo() {
          const info = {}
          const $ = (sel) => document.querySelector(sel)
          const $$ = (sel) => Array.from(document.querySelectorAll(sel))
          info.title = firstText([
            $('.title-content'), $('.d-title'), $('.title-text'),
          ]) || (() => {
            const h1s = $$('h1').map(h => clean(h.textContent)).filter(Boolean)
            return h1s.length ? h1s[h1s.length - 1] : ''
          })() || document.title.replace(/\s*[-_|].*$/, '').trim()
          info.url = location.href
          info.analysisDate = new Date().toLocaleDateString('en-CA')
          info.price = firstText([
            $('.price-info'), $('.price-comp'), $('.price-text'), $('.price'),
          ]) || (document.querySelector('meta[property="og:price:amount"]')?.content || '')
          const attrs = []
          const seen = new Set()
          const seenKeys = new Set()
          const push = (k, v) => {
            k = clean(k); v = clean(v)
            if (k && v && !seen.has(k + v) && !seenKeys.has(k) && attrs.length < 40) {
              seen.add(k + v); seenKeys.add(k); attrs.push(k + '：' + v)
            }
          }
          const bodyText = document.body.innerText || ''
          const bodyLines = bodyText.split(/\n+/).map(clean).filter(Boolean)
          const detailCandidates = [
            '#detail', '#detail-desc', '#mod-detail-description', '.detail-desc', '.desc-content', '.offer-detail',
            '[data-module*="detail"]', '[class*="detail-desc"]', '[class*="detail-content"]', '[class*="description"]'
          ]
          const detailNodes = detailCandidates.flatMap(sel => $$(sel)).filter(node => clean(node.innerText).length >= 40)
          const detailParts = []
          const detailSources = []
          const addDetail = (source, value) => {
            const text = clean(value)
            if (!text || text.length < 20 || detailParts.some(part => part.includes(text) || text.includes(part))) return
            detailParts.push(text)
            detailSources.push(source)
          }
          detailNodes.forEach(node => addDetail('详情模块DOM', node.innerText))
          addDetail('页面描述Meta', $('meta[name="description"]')?.content || $('meta[property="og:description"]')?.content)
          for (const script of $$('script[type="application/ld+json"]')) {
            try {
              const parsed = JSON.parse(script.textContent || '{}')
              const rows = Array.isArray(parsed) ? parsed : [parsed]
              rows.forEach(row => addDetail('结构化商品描述', row?.description))
            } catch { /* 页面结构化数据不是有效JSON时跳过 */ }
          }
          if (!detailParts.length) {
            const marker = bodyLines.findIndex(line => /^(?:产品详情|商品详情|产品描述|商品描述|详细信息|产品参数)$/.test(line))
            if (marker >= 0) addDetail('详情区正文', bodyLines.slice(marker + 1, marker + 81).join(' '))
          }
          if (detailParts.length) {
            info.detailText = detailParts.join('\n').slice(0, 8000)
            info.detailSource = [...new Set(detailSources)].join(' + ')
          }
          const knownLabels = ['材质', '品牌', '包装数量(片)', '货号', '是否进口', '是否专利货源', '规格', '是否跨境出口专供货源', '主要销售地区', '主要下游平台', '有可授权的自有品牌', '适用对象']
          for (const label of knownLabels) {
            const index = bodyLines.indexOf(label)
            if (index >= 0 && bodyLines[index + 1]) push(label, bodyLines[index + 1])
          }
          // 只在同一属性项内配对标签和值。页面中还存在导航、店铺等多个
          // 无关 dl，按全页面 dt/dd 序号配对会把品牌、材质、货号串位。
          $$('dt').forEach(dt => {
            const sibling = dt.nextElementSibling
            if (sibling?.tagName === 'DD') push(dt.textContent, sibling.textContent)
          })
          const trEls = $$('tr')
          trEls.forEach(tr => {
            const cells = tr.querySelectorAll('th, td')
            if (cells.length >= 2) push(cells[0].textContent, cells[cells.length - 1].textContent)
          })
          info.attributes = attrs
          // 图片按商品主图/详情图优先级筛选，排除Logo、头像、图标和广告，避免全页前10张造成产品失真。
          const imageCandidates = []
          const seenImageKeys = new Set()
          const addImage = (raw, node, role, source, baseScore) => {
            let src = clean(raw)
            if (!src || src.startsWith('data:image/svg') || src.startsWith('blob:')) return
            if (src.startsWith('//')) src = 'https:' + src
            try { src = new URL(src, location.href).toString() } catch { return }
            if (!/^https?:/i.test(src) || !/\.(?:jpe?g|png|webp)(?:\?|$)/i.test(src)) return
            const alt = clean(node?.getAttribute?.('alt') || node?.getAttribute?.('title'))
            const context = clean(src + ' ' + alt + ' ' + (node?.className || '') + ' ' + (node?.parentElement?.className || ''))
            if (/logo|avatar|icon|sprite|qrcode|qr-code|banner|advert|loading|placeholder/i.test(context)) return
            const key = src.replace(/^http:/i, 'https:').replace(/\?.*$/, '')
            if (seenImageKeys.has(key)) return
            const width = Number(node?.naturalWidth || node?.width || 0)
            const height = Number(node?.naturalHeight || node?.height || 0)
            if (width && height && (width < 100 || height < 100)) return
            let score = baseScore
            if (width >= 500 || height >= 500) score += 35
            else if (width >= 240 || height >= 240) score += 18
            if (info.title && alt && info.title.split(/\s+/).some(word => word.length >= 2 && alt.includes(word))) score += 20
            seenImageKeys.add(key)
            imageCandidates.push({ url: src, role, source, alt, score })
          }
          const ogImage = $('meta[property="og:image"]')?.content
          if (ogImage) addImage(ogImage, null, '主图', '页面主图Meta', 220)
          const gallerySelectors = ['[class*="gallery"]', '[class*="image-list"]', '[class*="img-list"]', '[class*="preview"]', '[class*="main-image"]']
          gallerySelectors.forEach(sel => $$(sel + ' img').forEach(img => addImage(img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-lazyload'), img, '主图', '商品主图区域', 160)))
          detailNodes.forEach(node => Array.from(node.querySelectorAll('img')).forEach(img => addImage(img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-lazyload'), img, '详情图', '商品详情区域', 130)))
          $$('img[src], img[data-src], img[data-lazyload]').forEach(img => addImage(img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-lazyload'), img, '详情图', '页面候选图片', 20))
          const selectedImages = imageCandidates.sort((a, b) => b.score - a.score).filter(item => item.score >= 50).slice(0, 10)
          info.images = selectedImages.map(item => item.url)
          info.imageEvidence = selectedImages.map(({ url, role, source, alt }) => ({ url, role, source, alt }))
          info.seller = firstText([
            $('.seller-name'), $('.company-name'), $('[class*="seller-name"]'),
            $('[class*="company"]'), $('[class*="shop-name"]'), $('[class*="ShopName"]'),
          ])
          const moqMatch = bodyText.match(/起订量[：:\s]*(\d+\s*[件个套箱]?)/)
          const shipMatch = bodyText.match(/(?:发货地|所在地|发货城市)[：:\s]*([^\n，。;；]{2,20})/)
          const dealMatch = bodyText.match(/(\d[\d,]*)\s*(?:件)?成交/) || bodyText.match(/成交[：:\s]*(\d[\d,]*)/)
          if (moqMatch) info.moq = clean(moqMatch[1])
          if (shipMatch) info.shipFrom = clean(shipMatch[1])
          if (dealMatch) info.deals = clean(dealMatch[1])
          return info
        }
        function toPromptText(info) {
          const lines = ['我在1688看到一款商品，商品信息如下：']
          if (info.url) lines.push('- 1688商品URL：' + info.url)
          if (info.analysisDate) lines.push('- 分析日期：' + info.analysisDate)
          if (info.title) lines.push('- 标题：' + info.title)
          if (info.price) lines.push('- 价格：' + info.price)
          if (info.seller) lines.push('- 供应商/店铺：' + info.seller)
          if (info.moq) lines.push('- 起订量：' + info.moq)
          if (info.shipFrom) lines.push('- 发货地：' + info.shipFrom)
          if (info.deals) lines.push('- 成交：' + info.deals + ' 件')
          if (info.attributes.length) lines.push('- 规格属性：\n' + info.attributes.map(a => '  * ' + a).join('\n'))
          if (info.images.length) lines.push('- 图片：' + info.images.length + ' 张')
          if (info.detailText) lines.push('- 详情页文字（页面DOM）：\n' + info.detailText)
          lines.push('请帮我分析这款产品在亚马逊是否有机会，按方法论文档输出完整评估报告。')
          return lines.join('\n')
        }
        try {
          const info = extractInfo()
          return { ok: true, info, prompt: toPromptText(info) }
        } catch (error) {
          return { ok: false, message: '提取失败：' + ((error && error.message) || '未知错误') }
        }
      })()`)
      .catch(() => ({ ok: false, message: '提取失败，请确认页面已完整加载' }))
    if (!result || !result.ok) return result || { ok: false, message: '提取失败，请确认页面已完整加载' }
    return result
  }

  // ---------- Amazon 竞品链接真实结果解析（隐藏视图后台解析搜索首结果，为报告竞品链接提供 dp 升级） ----------
  private amazonResolverView: WebContentsView | null = null
  private amazonResolveQueue: Promise<unknown> = Promise.resolve()

  /** 串行解析品牌 Amazon 搜索首结果（并发会触发风控）；失败返回 null，渲染进程兑底搜索链接 */
  resolveAmazonTopResult(keyword: string): Promise<{ asin: string; title: string } | null> {
    const task = (): Promise<{ asin: string; title: string } | null> => this.doResolveAmazonTopResult(keyword)
    const run = this.amazonResolveQueue.then(task, task)
    this.amazonResolveQueue = run.catch(() => undefined)
    return run
  }

  private ensureAmazonResolverView(): WebContentsView {
    if (this.amazonResolverView && !this.amazonResolverView.webContents.isDestroyed()) return this.amazonResolverView
    const view = new WebContentsView({
      webPreferences: {
        partition: 'persist:market:AMAZON:default',
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true
      }
    })
    // 干净 UA：与其余内置浏览器一致，避免 Electron 标识被机器人检测拦截
    const browserUserAgent = view.webContents
      .getUserAgent()
      .replace(/\sElectron\/[^\s]+/g, '')
      .replace(/\scross-border-sourcing-desktop\/[^\s]+/g, '')
    view.webContents.setUserAgent(browserUserAgent)
    view.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    this.amazonResolverView = view
    return view
  }

  private async doResolveAmazonTopResult(keyword: string): Promise<{ asin: string; title: string } | null> {
    const brand = (keyword || '').trim()
    if (!brand) return null
    const contents = this.ensureAmazonResolverView().webContents
    const url = `https://www.amazon.com/s?k=${encodeURIComponent(brand)}`
    await Promise.race([
      new Promise<void>(resolve => {
        contents.once('did-stop-loading', () => resolve())
        void contents.loadURL(url).catch(() => resolve())
      }),
      new Promise<void>(resolve => setTimeout(resolve, 20000))
    ])
    try {
      const result = (await contents.executeJavaScript(String.raw`(() => {
        if (/captcha|robot check/i.test(document.title) || document.querySelector('form[action*="validateCaptcha"]')) return null;
        const card = Array.from(document.querySelectorAll('div[data-component-type="s-search-result"]')).find(el => (el.getAttribute('data-asin') || '').trim());
        if (!card) return null;
        const asin = (card.getAttribute('data-asin') || '').trim();
        const h2 = card.querySelector('h2');
        const title = (h2 ? h2.textContent : '').replace(/\s+/g, ' ').trim();
        return { asin: asin, title: title };
      })()`) as { asin: string; title: string } | null) ?? null
      return result && result.asin ? result : null
    } catch {
      return null
    }
  }

  // ---------- Amazon 市场样本抓取（隐藏视图加载搜索页 1–2 页，为报告大盘表提供真实数据） ----------
  private amazonStatsCache = new Map<string, { at: number; samples: AmazonMarketSample[] }>()
  private amazonListingEvidenceCache = new Map<string, { at: number; evidence: AmazonListingEvidence }>()
  private amazonReviewEvidenceCache = new Map<string, { at: number; evidence: AmazonReviewEvidence }>()

  /** 串行抓取 Amazon 搜索样本（与品牌解析共用防风控队列）；24h 缓存；失败返回 null，调用方静默降级 */
  collectAmazonMarketSamples(keyword: string, options: { pages?: number; maxSamples?: number; cacheHours?: number } = {}): Promise<AmazonMarketSample[] | null> {
    const pages = Math.min(2, Math.max(1, Math.floor(Number(options.pages) || 2)))
    const maxSamples = Math.min(48, Math.max(1, Math.floor(Number(options.maxSamples) || 48)))
    const cacheHours = Math.min(168, Math.max(1, Math.floor(Number(options.cacheHours) || 24)))
    const term = (keyword || '').trim()
    if (!term) return Promise.resolve(null)
    const key = `${term.toLowerCase()}|${pages}|${maxSamples}`
    const cached = this.amazonStatsCache.get(key)
    if (cached && cached.samples.length && Date.now() - cached.at < cacheHours * 3600 * 1000) return Promise.resolve(cached.samples)
    const task = (): Promise<AmazonMarketSample[] | null> => this.doCollectAmazonMarketSamples(keyword, pages, maxSamples)
    const run = this.amazonResolveQueue.then(task, task)
    this.amazonResolveQueue = run.catch(() => undefined)
    return run.then(samples => {
      if (samples && samples.length) this.amazonStatsCache.set(key, { at: Date.now(), samples })
      return samples
    })
  }

  private async doCollectAmazonMarketSamples(keyword: string, pages: number, maxSamples: number): Promise<AmazonMarketSample[] | null> {
    const term = (keyword || '').trim()
    if (!term) return null
    const contents = this.ensureAmazonResolverView().webContents
    const all: AmazonMarketSample[] = []
    for (let page = 1; page <= pages && all.length < maxSamples; page++) {
      const url = `https://www.amazon.com/s?k=${encodeURIComponent(term)}&page=${page}`
      await Promise.race([
        new Promise<void>(resolve => {
          contents.once('did-stop-loading', () => resolve())
          void contents.loadURL(url).catch(() => resolve())
        }),
        new Promise<void>(resolve => setTimeout(resolve, 20000))
      ])
      let pageSamples: AmazonMarketSample[] | null = null
      try {
        pageSamples = (await contents.executeJavaScript(AMAZON_SAMPLES_SCRIPT) as AmazonMarketSample[] | null) ?? null
      } catch {
        pageSamples = null
      }
      // captcha/解析失败：已有首页样本则返回已有部分，否则视为失败
      if (!pageSamples) return all.length ? all : null
      const known = new Set(all.map(item => item.asin))
      for (const sample of pageSamples) {
        if (!known.has(sample.asin)) all.push({ ...sample, page, source: 'browser' })
        if (all.length >= maxSamples) break
      }
      if (pageSamples.length < 5) break
    }
    return all.length ? all : null
  }

  /**
   * 对已判定为 DIRECT 的样本逐个进入详情页取证。仅返回页面实际可见字段；
   * 验证码、空页或解析失败的商品不伪造记录，交由后续报告明确为待验证。
   */
  collectAmazonListingEvidence(asins: string[], options: { maxListings?: number; cacheHours?: number } = {}): Promise<AmazonListingEvidence[]> {
    const maxListings = Math.min(8, Math.max(1, Math.floor(Number(options.maxListings) || 8)))
    const cacheHours = Math.min(168, Math.max(1, Math.floor(Number(options.cacheHours) || 24)))
    const uniqueAsins = Array.from(new Set(asins.map(asin => String(asin || '').trim().toUpperCase()).filter(asin => /^[A-Z0-9]{10}$/.test(asin)))).slice(0, maxListings)
    if (!uniqueAsins.length) return Promise.resolve([])
    const task = (): Promise<AmazonListingEvidence[]> => this.doCollectAmazonListingEvidence(uniqueAsins, cacheHours)
    const run = this.amazonResolveQueue.then(task, task)
    this.amazonResolveQueue = run.catch(() => undefined)
    return run
  }

  private async doCollectAmazonListingEvidence(asins: string[], cacheHours: number): Promise<AmazonListingEvidence[]> {
    const contents = this.ensureAmazonResolverView().webContents
    const evidence: AmazonListingEvidence[] = []
    for (const asin of asins) {
      const cached = this.amazonListingEvidenceCache.get(asin)
      if (cached && Date.now() - cached.at < cacheHours * 3600 * 1000) {
        evidence.push(cached.evidence)
        continue
      }
      const url = `https://www.amazon.com/dp/${encodeURIComponent(asin)}`
      await Promise.race([
        new Promise<void>(resolve => {
          contents.once('did-stop-loading', () => resolve())
          void contents.loadURL(url).catch(() => resolve())
        }),
        new Promise<void>(resolve => setTimeout(resolve, 20_000))
      ])
      try {
        const item = (await contents.executeJavaScript(AMAZON_LISTING_EVIDENCE_SCRIPT) as AmazonListingEvidence | null) ?? null
        if (item?.asin) {
          const normalized = { ...item, asin: item.asin.toUpperCase(), url: item.url || url }
          evidence.push(normalized)
          this.amazonListingEvidenceCache.set(normalized.asin, { at: Date.now(), evidence: normalized })
        }
      } catch {
        // 单一详情页失败不阻断其余 DIRECT 取证。
      }
    }
    return evidence
  }

  /** 读取 DIRECT 商品评论页的少量可见原文，供报告展示样本，不做评论量或情绪比例外推。 */
  collectAmazonReviewEvidence(asins: string[], options: { maxListings?: number; cacheHours?: number } = {}): Promise<AmazonReviewEvidence[]> {
    const maxListings = Math.min(5, Math.max(1, Math.floor(Number(options.maxListings) || 5)))
    const cacheHours = Math.min(168, Math.max(1, Math.floor(Number(options.cacheHours) || 24)))
    const uniqueAsins = Array.from(new Set(asins.map(asin => String(asin || '').trim().toUpperCase()).filter(asin => /^[A-Z0-9]{10}$/.test(asin)))).slice(0, maxListings)
    if (!uniqueAsins.length) return Promise.resolve([])
    const task = (): Promise<AmazonReviewEvidence[]> => this.doCollectAmazonReviewEvidence(uniqueAsins, cacheHours)
    const run = this.amazonResolveQueue.then(task, task)
    this.amazonResolveQueue = run.catch(() => undefined)
    return run
  }

  private async doCollectAmazonReviewEvidence(asins: string[], cacheHours: number): Promise<AmazonReviewEvidence[]> {
    const contents = this.ensureAmazonResolverView().webContents
    const evidence: AmazonReviewEvidence[] = []
    for (const asin of asins) {
      const cached = this.amazonReviewEvidenceCache.get(asin)
      if (cached && Date.now() - cached.at < cacheHours * 3600 * 1000) {
        evidence.push(cached.evidence)
        continue
      }
      const url = `https://www.amazon.com/product-reviews/${encodeURIComponent(asin)}?reviewerType=all_reviews&pageNumber=1`
      await Promise.race([
        new Promise<void>(resolve => {
          contents.once('did-stop-loading', () => resolve())
          void contents.loadURL(url).catch(() => resolve())
        }),
        new Promise<void>(resolve => setTimeout(resolve, 20_000))
      ])
      try {
        const item = (await contents.executeJavaScript(AMAZON_REVIEW_EVIDENCE_SCRIPT) as AmazonReviewEvidence | null) ?? null
        if (item?.asin && item.snippets.length) {
          const normalized = { ...item, asin: item.asin.toUpperCase(), url: item.url || url }
          evidence.push(normalized)
          this.amazonReviewEvidenceCache.set(normalized.asin, { at: Date.now(), evidence: normalized })
        }
      } catch {
        // 单一评论页不可用时继续下一条，不把未抓取的评论内容写入报告。
      }
    }
    return evidence
  }
}
