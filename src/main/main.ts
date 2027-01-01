import { app, BaseWindow, BrowserWindow, dialog, ipcMain, net, protocol, session, shell, WebContentsView } from 'electron'
import iconv from 'iconv-lite'
import fs from 'node:fs'
import path from 'node:path'
import nodeNet from 'node:net'
import https from 'node:https'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg'
import { hotFile, hotRoot, hotEnabled } from './hotPaths'
import { decryptSecret, encryptSecret, secretStorageAvailable, tryDecryptSecret, warmSecretStorage } from './secureVault'
import { BrowserWorkspace, EBAY_STORE_VIEW_REQUIRED } from './browser/BrowserWorkspace'
import { AppDatabase } from './database/AppDatabase'
import { BailianImageService } from './services/BailianImageService'
import { VolcImageService } from './services/VolcImageService'
import { OpenAIImageService } from './services/OpenAIImageService'
import { LinduoImageService } from './services/LinduoImageService'
import { LinduoLoginService } from './services/LinduoLoginService'
import { LinduoChatModelService } from './services/LinduoChatModelService'
import { BailianTranslationService } from './services/BailianTranslationService'
import { SupplyProductDownloadService } from './services/SupplyProductDownloadService'
import { buildSupplyDownloadBackfill } from './services/serverProductPageSync'
import { AiAssetAuthError, recoverGeneratedMediaUrls, rehostVideoFileToServer } from './services/AiAssetRehostService'
import { generatePersistedImage, savePersistedOptimizationDraft } from './services/AiImagePersistence'
import { requireInboundEditPermission } from './services/InboundPermissionGuard'
import { mergeOrgAiSettingsIntoEnv, ORG_AI_SETTING_KEYS } from '../shared/aiSettingsEnv'
import { SharedCandidateCoordinator } from './services/SharedCandidateCoordinator'
import { SharedWorkflowCoordinator } from './services/SharedWorkflowCoordinator'
import { registerSharedCandidateIpc } from './ipc/sharedCandidateIpc'
import { registerDevRulesIpc } from './ipc/devRulesIpc'
import { findRepoRootFrom } from './services/DevRulesService'
import { resolveMacUpdaterZipPath } from './macUpdaterCache'
import { hasFreeSpaceForUpdate, UPDATE_REQUIRED_FREE_BYTES } from './updateFreeSpace'
import { attachUpdaterDiagnostics, formatDownloadProgress } from './updateDiagnostics'
import { FeishuBotService } from './services/FeishuBotService'
import { RealShiftService } from './services/RealShiftService'
import { EbayService } from './services/EbayService'
import { EbayCloudClient } from './services/EbayCloudClient'
import { EbayCloudSyncService, type EbayCloudDbPort } from './services/EbayCloudSyncService'
import { EbayOptimizationService } from './services/EbayOptimizationService'
import { EbayVideoService } from './services/EbayVideoService'
import { ArkVideoService } from './services/ArkVideoService'
import { EbayImageComplianceVisionService } from './services/EbayImageComplianceVisionService'
import { EbayImageGroundingService } from './services/EbayImageGroundingService'
import { importProductUrl } from './services/ImageSourceService'
import { downloadUrlsToLocalMedia, type LocalMediaDownloadResult } from './ebayLocalMediaFiles'
import { EBAY_IMAGE_LIMIT } from '../shared/ebayUploadMediaPlan'
import { applyLlmSpecificAnswers, ebaySpecificsLlmOptions, ebaySpecificsUnfilledRows, inferEbaySpecificsYesNo, planEbaySpecificsFill } from '../shared/ebaySpecificsFillPlan'
import { planEbayFitment, type EbayFitmentPlan } from '../shared/ebayFitmentPlan'
import { DEFAULT_SCHEDULE_PLAN, dueScheduledPublish, markScheduleFailure, normalizeSchedulePlan, normalizeScheduledPublish, type EbaySchedulePlan, type EbayScheduledPublishMap } from '../shared/ebayScheduledPublish'
import { runScheduledPublishChain } from '../shared/scheduledPublishRun'
import { verifyEbayPublishDrafts, chooseEbayDraftForReuse, createEbayDraftReadCache, createEbaySingleFlight, listEbayDuplicateDrafts, withEbayDraftUrl } from '../shared/ebayDraftDedup'
import { buildEbayDraftContinueUrl, type EbayPublishRef } from '../shared/ebayListingTarget'
import { redundantEbayFlowTabIds } from '../shared/ebayFlowTabs'
import { adapterForCode } from '../shared/collectorAdapters'
import { planStaleDraftHeal } from '../shared/staleDraftHeal'
import { planOrphanPublishDrafts } from '../shared/ebayOrphanDrafts'
import { planPalletSendDraft } from '../shared/palletSendDraftReturn'
import type { EbayItemSpecificSlot } from '../shared/ebayItemSpecificsModel'
import { PUBLIC_IP_PROBE_TIMEOUT_MS, PUBLIC_IP_PROBE_URL, PUBLIC_IP_TRANSPORTS, parsePublicIpBody, type PublicIpInfo } from '../shared/publicIpProbe'
import { UPDATE_POLL_INTERVAL_MS, UPDATE_RETRY_DELAY_MS } from '../shared/appUpdatePolicy'
import { imageHashService, confinedLocalMediaPath, imageContentTypeForPath } from './services/ImageHashService'
import { mapWithConcurrency } from '../shared/mapWithConcurrency'
import { isDefinitelyDeadImage } from '../shared/ebayDeadImage'
import { isPlausibleEbayTitle } from '../shared/ebayOriginalTitle'
import { parseEbayListingsReport } from './services/EbayReportService'
import { ServerProcessManager } from './services/ServerProcessManager'
import { MaxkbKnowledgeService } from './services/MaxkbKnowledgeService'
import type { KbAgentKey } from './services/MaxkbKnowledgeService'
import { KbGuardianService } from './services/KbGuardianService'
import { SampleLibraryKbIngestor } from './services/SampleLibraryKbIngestor'
import { SampleLibraryKbGuardianLauncher, buildSampleLibraryCategoryResolver } from './services/SampleLibraryKbGuardianLauncher'
import { ArticleCrawlerService } from './services/ArticleCrawlerService'
import { MyPalletSyncService, myPalletAccountKeyFromToken } from './services/MyPalletSyncService'
import type { GuardianSkillInput } from '../shared/kbGuardian'
import type { AmazonDataSourceSearchResult } from '../shared/amazonScraper'
import { describeOmkarCloudError } from '../shared/omkarCloud'
import { isAlreadyConfirmedInboundError } from '../shared/inboundConfirmRecovery'
import type { InboundConfirmResult } from '../shared/contracts'
import { computeEbayNonAppListingCleanupDiff } from '../shared/ebayLibrarySyncScope'
import { palletItemToEbayLocalInput, palletWarehouseIdFromListingId } from '../shared/palletToEbayLocal'
import { buildEbayPremiumLocalSeed } from '../shared/ebayPremiumLocalSeed'
import { applyServerAssetBatch, isStaleProductPageAsset } from '../shared/ebayProductPageAssets'
import { applyEbayDownloadedMedia, ebayImageRuleRows, mergeEbaySavedMedia } from '../shared/ebayLocalMedia'
import { matchPalletCategory } from '../shared/palletCategoryMatch'
import { ebayMarketResearchChannelLabel, isEbayResearchCategoryUsable } from '../shared/ebayMarketResearchParse'
import { applyEbayMarketTermTranslations, isEbayMarketTermNumericSpec, isReliableChineseTranslation, markEbayMarketTermsUnavailable } from '../shared/ebayMarketTermTranslation'
import { describeEbayGlossFailure } from '../shared/ebayGlossFailure'
import { ebayTitleFactsKey } from '../shared/ebayTitleFacts'
import { describeEbayTitleFactsFailure } from '../shared/ebayTitleFactsSource'
import type { EbayOriginalInfoPreview, EbayTitleFactsFailure, EbayTitleFactsPreview, EbayTitleFactsSource } from '../shared/contracts'
import { selectEbayMarketResearchBackfillTargets } from '../shared/ebayMarketResearchBackfill'
import { parseResearchQueryReply } from '../shared/ebayResearchQueryLlm'
import { parseCoreTermTranslationReply, parseCoreTermsReply, type LocalCoreTerms } from '../shared/localCoreTerms'
import { buildCategoryPromptTree, parseInboundCategorySuggestionReply, type CatalogBranch, type InboundCategorySuggestion } from '../shared/inboundCategorySuggestion'
import { backCoreTermVariants, parseCoreTermVariants } from '../shared/ebayMarketVariants'
import { parseEstimatedTotal } from '../shared/supplyEstimatedTotal'
import { EBAY_SITE_ROOT_DOMAINS } from '../shared/ebaySites'
import { mergeEbayLocalDetailsEdit } from '../shared/ebayListingForm'
import { pruneSemanticFallbackMark } from '../shared/semanticFallback'
import { MARKETING_FACTS_VERSION, cleanMarketingFeatureLines, pickMarketingSpecifications } from '../shared/ebayImageCategoryPlan'

const execFileAsync = promisify(execFile)
const bundledToolsRoot = () => app.isPackaged ? path.join(process.resourcesPath,'.tools') : path.join(app.getAppPath(),'.tools')
const watchSkillRoot = () => path.join(bundledToolsRoot(), 'watch-skill')
type WatchSkillTask = { id:string; videoPath:string; createdAt:string; status:'COMPLETED'|'FAILED'; report:string; framePaths:string[]; error?:string }
const watchSkillTasksPath = () => path.join(app.getPath('userData'), 'watch-skill-tasks.json')
const watchSkillVisionOcrPath = () => path.join(app.getPath('userData'), 'watch-skill-runtime', 'vision-ocr')
const ensureWatchSkillVisionOcr = async () => {
  if(process.platform!=='darwin')return ''
  const bundled=path.join(watchSkillRoot(),'vision-ocr')
  if(fs.existsSync(bundled))return bundled
  const binary=watchSkillVisionOcrPath(),source=path.join(app.getAppPath(),'src','main','advisor','vision-ocr.swift')
  if(fs.existsSync(binary))return binary
  fs.mkdirSync(path.dirname(binary),{recursive:true})
  await execFileAsync('xcrun',['swiftc',source,'-o',binary],{timeout:2*60_000,maxBuffer:2*1024*1024})
  return binary
}
const readWatchSkillTasks = (): WatchSkillTask[] => { try { return JSON.parse(fs.readFileSync(watchSkillTasksPath(),'utf8')) } catch { return [] } }
const saveWatchSkillTasks = (tasks: WatchSkillTask[]) => fs.writeFileSync(watchSkillTasksPath(), JSON.stringify(tasks.slice(0,20), null, 2))
type ResourceSkillDraft = { id:string; sourceTaskId:string; name:string; content:string; createdAt:string; updatedAt:string }
const resource2SkillRoot = () => path.join(bundledToolsRoot(), 'Resource2Skill')
const resource2SkillPython311 = () => path.join(bundledToolsRoot(), 'python-official-expanded-3119', 'Python_Framework.pkg', 'Payload', 'Versions', '3.11', 'bin', 'python3.11')
const resourceSkillLibraryPath = () => path.join(app.getPath('userData'), 'resource2skill-library.json')
const resource2SkillSettingsPath = () => path.join(app.getPath('userData'), 'resource2skill-settings.json')
const readResource2SkillSettings = (): { encryptedGeminiKey?: string; baseUrl:string } => { try { const value=JSON.parse(fs.readFileSync(resource2SkillSettingsPath(),'utf8'));return {...value,baseUrl:value.baseUrl||'https://api000.com'} } catch { return {baseUrl:'https://api000.com'} } }
const readResourceSkillLibrary = ():ResourceSkillDraft[] => { try { return JSON.parse(fs.readFileSync(resourceSkillLibraryPath(),'utf8')) } catch { return [] } }
const saveResourceSkillLibrary = (items:ResourceSkillDraft[]) => fs.writeFileSync(resourceSkillLibraryPath(),JSON.stringify(items.slice(0,100),null,2))
const fileStem = (value:string) => path.basename(value,path.extname(value)).replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-|-$/g,'')||'video-skill'
const makeResourceSkillDraft = (task:WatchSkillTask, domain:string, domainPrompt:string):ResourceSkillDraft => {
  const name=`${fileStem(task.videoPath)}-skill`, now=new Date().toISOString()
  const content=`---\nname: ${name}\ndescription: 从视频 ${path.basename(task.videoPath)} 提取的可编辑操作技能草稿\nresource2skill_domain: ${domain}\n---\n\n# ${name}\n\n> 状态：Watch Skill 本地报告适配草稿，未调用官方 Gemini 视频分析。\n> 官方领域：${domain}（配置与蒸馏提示词已校验）\n> 来源任务：${task.id}\n> 来源视频：${task.videoPath}\n> 生成时间：${now}\n\n## 适用场景\n\n根据来源视频复现其中展示的 ${domain} 操作流程。\n\n## 输入要求\n\n- 待处理对象或任务目标\n- 来源视频中要求的账号、素材与权限\n\n## 执行步骤\n\n1. 阅读下方来源证据，识别操作目标和前置条件。\n2. 按时间顺序整理视频中的动作与判断条件。\n3. 按 ${domain} 官方蒸馏提示词的结构补齐工具、参数和验证。\n4. 对高风险提交、发布、删除或付款动作请求人工确认。\n5. 执行后按照验证标准检查结果。\n\n## 来源证据\n\n${task.report||'暂无可用转录；请结合关键帧人工补充步骤。'}\n\n## 官方蒸馏约束\n\n${domainPrompt.slice(0,1800)}\n\n## 验证标准\n\n- 输出结果与来源视频目标一致。\n- 关键步骤可追溯到来源报告或关键帧。\n- 失败时停止后续操作并记录错误。\n\n## 待人工补充\n\n- [ ] 精确操作步骤与时间戳\n- [ ] 条件分支和异常处理\n- [ ] 工具调用参数\n- [ ] 最终结果截图或状态证明\n`
  return {id:`${Date.now()}-${createHash('sha1').update(task.id).digest('hex').slice(0,8)}`,sourceTaskId:task.id,name,content,createdAt:now,updatedAt:now}
}
const assertResourceSkillQuality = (analysis:string,domain:string) => {
  if(analysis.trim().length<800)throw new Error('质量门禁：蒸馏结果过短')
  const timestamps=analysis.match(/\[\d{2}:\d{2}\]/g)||[]
  if(timestamps.length<5)throw new Error(`质量门禁：来源时间戳不足（${timestamps.length}/5）`)
  if(domain==='general'){
    const unsupported=['CSS','HTML','glow border','color palette','layout reproduction','UI component']
    const found=unsupported.filter(term=>analysis.toLowerCase().includes(term.toLowerCase()))
    if(found.length)throw new Error(`质量门禁：疑似虚构未见视觉细节（${found.join('、')}）`)
  }
  return {timestampCount:timestamps.length}
}

type AmazonDataSourceSettings = { encryptedApiKey?: string; site: string; pages: number; maxSamples: number; cacheHours: number }
const amazonDataSourcePath = () => path.join(app.getPath('userData'), 'amazon-data-source.json')
const amazonDataSourceCache = new Map<string, { at: number; result: AmazonDataSourceSearchResult }>()
let cnyUsdExchangeRateCache: { at: number; usdPerCny: number; source: string } | null = null
const amazonScraperSearchEndpoint = () => process.env.AMAZON_SCRAPER_API_URL || 'https://amazon-scraper-api.omkar.cloud/amazon/search'
const ebayScraperSearchEndpoint = () => process.env.EBAY_SCRAPER_API_URL || 'https://ebay-scraper.omkar.cloud/ebay/items/search'
function readAmazonDataSource(): AmazonDataSourceSettings {
  try {
    const value = JSON.parse(fs.readFileSync(amazonDataSourcePath(), 'utf8')) as Partial<AmazonDataSourceSettings>
    return {
      encryptedApiKey: value.encryptedApiKey,
      site: 'US',
      pages: Math.min(2, Math.max(1, Math.floor(Number(value.pages) || 1))),
      maxSamples: Math.min(48, Math.max(1, Math.floor(Number(value.maxSamples) || 24))),
      cacheHours: Math.min(168, Math.max(1, Math.floor(Number(value.cacheHours) || 24)))
    }
  } catch { return { site: 'US', pages: 1, maxSamples: 24, cacheHours: 24 } }
}
/** Omkar/Amazon 抓取 Key：组织 env 优先（成员继承 owner），本机 safeStorage 密文兜底（owner 本机保存） */
function resolveOmkarApiKey(): string {
  const orgKey = String(process.env.OMKAR_API_KEY || '').trim()
  if (orgKey) return orgKey
  const settings = readAmazonDataSource()
  return settings.encryptedApiKey && secretStorageAvailable() ? decryptSecret(settings.encryptedApiKey) : ''
}
function publicAmazonDataSource(value = readAmazonDataSource()) {
  return { configured: Boolean(resolveOmkarApiKey()), site: value.site, pages: value.pages, maxSamples: value.maxSamples, cacheHours: value.cacheHours }
}
import { AiEmployeeChatService } from './services/AiEmployeeChatService'
import type { ExecutionEvent } from '../shared/executionEvent'
import { materializeGeneratedMarkdownReply } from './services/generatedReportArtifact'
import { isLocalServerUrl, readServerUrl, writeServerUrl } from './serverConfig'
import { resolveInspectionFetch } from './services/imageInspectionTransport'
import { autoUpdater } from 'electron-updater'
import { reloadLinduoChatModels, shutdownAdvisorRuntime } from './advisor/AdvisorRuntime'
import { auditEbayTitle } from '../shared/ebayTitleAudit'
import { confirmedEbayMarketTerms } from '../shared/ebayMarketDecision'
import { cleanPageDescriptionText, parseProductPageFacts, pickProductPageOriginalInfo } from '../shared/productPageFacts'
import { mergeMissingItemSpecifics, resolveContentPlanSource } from '../shared/contentPlanSource'
import type { BrowserBounds, BrowserTranslationMode, CandidateUpdateRequest, CollectedOzonProduct, CollectedSupplyProduct, CollectionPreviewConfirmRequest, CollectionPreviewResult, CollectorPluginImportResult, CollectorPluginProduct, ComparisonImportRequest, ComparisonPromotionRequest, ComparisonUpdateRequest, ComplianceCategoryTemplateDraft, ComplianceCheckRequest, ComplianceDocumentDraft, ComplianceEnforcementStatus, ComplianceProductProfileDraft, ComplianceRecall, ComplianceReviewStatus, ComplianceRuleDraft, ComplianceSourceChangeDecision, ComplianceTaskStatus, EbayAcceptanceBatch, EbayAcceptanceCheck, EbayAcceptanceItemResult, EbayAcceptanceRunRequest, EbayAcceptanceScenarioResult, EbayBusinessPolicyKind, EbayContentOptimizationRecordInput, EbayContentOptimizationRequest, EbayContentTranslationRequest, EbayContentTranslationResult, EbayDirectoryProductSyncRequest, EbayDirectoryProductSyncResult, EbayImageCandidateReviewRequest, EbayImageGroundingRequest, EbayImageInspection, EbayImageInspectionReport, EbayImageRoleSuggestionRequest, EbayImageStage, EbayImageVisualInspectionReport, EbayImageVisualReviewInput, EbayListing, EbayLocalProduct, EbayLocalProductMedia, EbayLocalProductMediaUploadInput, EbayLocalProductSnapshotInput, EbayLocalProductUpdateInput, EbayLocalRevisionPreparationResult, EbayMarketKeywordStat, EbayMarketResearchDecisionRequest, EbayMarketResearchFinding, EbayMarketResearchRequest, EbayMarketResearchSnapshot, EbayOptimizationDraft, EbayOptimizationDraftInput, EbayOptimizationExportInput, EbayProductDetails, EbayPublishAuditEvent, EbayPublishComparisonItem, EbayPublishTask, EbaySellerHubAcceptanceSnapshot, EbayStageGroundingRequest, EbayStageStoryboardRequest, EbayTitleDecisionInput, EbayTitleOptimizationRequest, EbayTitleStageDraftInput, EbayVideoStudioRequest, EliminateRequest, ImageGenerationRequest, ImageGenerationResult, ImageModelProfile, ImportedProductImage, ImportedProductSource, InboundErpIntakeInput, InboundSnapshot, MarketplaceCredentialInput, MarketplaceMediaAssetType, MarketplacePlatformCode, MarketplacePublishDraftUpdate, NetworkStrategy, Platform, RealShiftRequest, SelectionDecision, SelectionImportRequest, SelectionTask, SelectionTaskDraft, SupplyPlatformCode, TaskProgress, WorkflowHistoryExport } from '../shared/contracts'

import type { EbayDeliveryCountry, EbayStore, EbayStoreCategory, EbayVideoCapabilityVerificationRequest } from '../shared/contracts'
import type { AiEmployeeAskRequest } from '../shared/aiEmployee'
import { buildListingCsv } from '../shared/listingArchive'
import { escapeHtml, renderMarkdownForWord, wordDocumentCss } from '../shared/wordExport'
import { reportMarkdownToDocxFile, reportMarkdownToDocxBuffer } from '../shared/reportWordExport'
import { buildSampleLibraryListPayload } from './services/sampleLibraryList'
import type { ImageMarketingTranslationRequest, ImageMarketingTranslationResult } from '../shared/contracts'
import { validateMarketingTranslation } from '../shared/imageProduction'

protocol.registerSchemesAsPrivileged([{scheme:'cross-media',privileges:{standard:true,secure:true,stream:true,supportFetchAPI:true}}])

let mainWindow: BaseWindow | null = null
let shellWebContents: Electron.WebContents | null = null
let workspace: BrowserWorkspace | null = null
let database: AppDatabase | null = null
let sharedCandidates: SharedCandidateCoordinator | null = null
let sharedWorkflow: SharedWorkflowCoordinator | null = null
let feishuBot: FeishuBotService | null = null
let runningTaskId: string | null = null
let complianceSyncScheduled = false
let complianceSyncTimer:NodeJS.Timeout|null = null
const tasks = new Map<string, SelectionTask>()
const ebayDirectorySyncControls = new Map<string,{taskId:string;paused:boolean;cancelled:boolean}>()

function createCollectorTask(platformCode: SupplyPlatformCode): SelectionTask {
  return {
    id: `collector-plugin-${platformCode.toLowerCase()}`,
    stage: 'SUPPLY_LIST_COMPLETED',
    createdAt: new Date().toISOString(),
    selectionMode: 'FORWARD_SUPPLY', marketplacePlatform: 'OZON', marketplaceAccountId: 'ozon-default', networkStrategy: 'LOCAL_DIRECT',
    selectionRulePreset: 'BALANCED', minimumSelectionScore: 65, selectionDimensions: ['supplier','quality','risk'], requiredSupplierBadges: [],
    maxCategoryTopRank: 20, minimumReturnRate: 0, minimumNetworkSales: 0, minimumServiceRating: 0,
    collectionMethod: 'PRODUCT_URL', sourceUrl: '', maxPages: 1, supplyPlatforms: [platformCode], maxMoq: 100, minSupplierYears: 0,
    onlyVerifiedSupplier: false, gigaSellerIndexFilter: 'ANY', gigaReturnRateFilter: 'ANY', name: `${platformCode} 内置选择采集`,
    ozonUrl: 'https://www.ozon.ru/', keyword: '', targetQuantity: 100, minPrice: 0, maxPrice: 10000, minRating: 0, minReviews: 0,
    maxProducts: 100, collectionProtectionEnabled: true, collectionProtectionMode: 'STANDARD', collectionBatchSize: 12,
    collectionRestMinSeconds: 20, collectionRestMaxSeconds: 45, collectionMaxRunMinutes: 20, collectionAutoPause: true,
    exchangeRate: 0.09, targetMargin: 25
  }
}

function importCollectorProducts(products: CollectorPluginProduct[]) {
  if (!database) throw new Error('候选商品数据库尚未初始化')
  let imported = 0
  let updated = 0
  let total = 0
  let blocked = 0
  const duplicates:CollectorPluginImportResult['duplicates'] = []
  const mappedAll:CollectedSupplyProduct[] = []
  for (const platformCode of [...new Set(products.map(item => item.platformCode))]) {
    const group = products.filter(item => item.platformCode === platformCode)
    const mapped: CollectedSupplyProduct[] = group.map(item => {
      const hasGigaIndex = item.gigaIndex !== null && item.gigaIndex !== undefined
      const score = hasGigaIndex ? Math.max(0, Math.min(100, Math.round(item.gigaIndex!))) : 0
      return {
        platformCode: item.platformCode, productId: item.productId, url: item.url, title: item.title, imageUrl: item.imageUrl,
        priceText: item.priceText, salesText: item.salesText, shippingFeeText:item.shippingFeeText, sellableInventory:item.sellableInventory, promotionText:item.promotionText, gigaIndex:item.gigaIndex, gigaIndexText:item.gigaIndexText, supplierName: item.supplierName, supplierBadges: hasGigaIndex ? ['GIGA_INDEX'] : [],
        categoryTopRank: null, returnRate: null, networkSalesCount: null, serviceRating: null, serviceDetails: {},
        dataCompleteness: Math.round([item.imageUrl,item.priceText,item.shippingFeeText,item.sellableInventory !== null && item.sellableInventory !== undefined,hasGigaIndex,item.sourceCategory?.pathIds.length].filter(Boolean).length / 6 * 100),
        score, grade: hasGigaIndex ? score >= 80 ? 'A' : score >= 65 ? 'B' : 'C' : 'REJECTED', dimensionScores: { supplier: score, inventory:item.sellableInventory === null || item.sellableInventory === undefined ? 0 : Math.min(100,Math.round(45+Math.log10(Math.max(1,item.sellableInventory))*18)), logistics:item.shippingFeeText?70:0 },
        recommendation: hasGigaIndex ? `GIGA Index ${item.gigaIndex} · 内置选择采集 · ${item.capturedFrom === 'DETAIL' ? '详情页' : '列表页'}${item.storeReturnRate ? ` · 退货率${item.storeReturnRate}` : ''}` : item.gigaIndexText ? `GIGA Index ${item.gigaIndexText} · 非数值不评分` : 'GIGA Index待补采，暂不评分',
        riskFlags: [!item.priceText ? '价格待补采' : '', !item.supplierName ? '供应商待补采' : '', item.sourceCategory?.status !== 'EXACT' ? '类目待核实' : ''].filter(Boolean),
        selected: false, sourceCategory: item.sourceCategory
      }
    })
    const result = database.importPluginSupplyCandidates(createCollectorTask(platformCode as SupplyPlatformCode), mapped)
    mappedAll.push(...mapped)
    imported += result.imported
    updated += result.updated
    blocked += result.blocked
    duplicates.push(...result.duplicates)
    total = Math.max(total, result.total)
  }
  const shareStamp = database.collectorStampForShare()
  const stampedMapped = mappedAll.map(product => ({ ...product, collectedAt: product.collectedAt || shareStamp.collectedAt, collectedBy: product.collectedBy || shareStamp.collectedBy }))
  return { imported, updated, total, blocked, duplicates, mapped: stampedMapped }
}

function validateBuiltInCollectorProducts(products: CollectorPluginProduct[]) {
  if (products.length < 1) throw new Error('请先在右侧页面选择商品')
  if (products.length > 100) throw new Error('每次最多确认采集 100 个商品')
  return products.map(item => {
    const url = new URL(item.url)
    if (url.protocol !== 'https:' || !(url.hostname === 'gigab2b.com' || url.hostname.endsWith('.gigab2b.com'))) throw new Error('发现非大健云仓商品链接，已停止采集')
    const title = String(item.title || '').trim().slice(0, 500)
    if (!title) throw new Error('有商品未识别到标题，请取消后重新选择')
    const source = item.sourceCategory
    const pathIds = source?.pathIds.slice(0, 3).map(value => String(value).trim().slice(0, 80)).filter(Boolean) || []
    const pathNames = source?.pathNames.slice(0, 3).map(value => String(value).trim().slice(0, 120)).filter(Boolean) || []
    const level = (index: number) => pathIds[index] ? { id: pathIds[index], name: String([source?.level1, source?.level2, source?.level3][index]?.name || pathNames[index] || '').trim().slice(0, 120) } : undefined
    const sourceCategory = source ? {
      platformCode: 'GIGACLOUD' as const,
      catalogVersion: String(source.catalogVersion || 'gigab2b-2026-07-13').slice(0, 80),
      level1: level(0), level2: level(1), level3: level(2), pathIds, pathNames,
      capturedFrom: source.capturedFrom === 'PRODUCT_URL' ? 'PRODUCT_URL' as const : source.capturedFrom === 'BREADCRUMB' ? 'BREADCRUMB' as const : 'PAGE_CONTEXT' as const,
      status: pathIds.length >= 2 ? 'EXACT' as const : pathIds.length ? 'PARTIAL' as const : 'NEEDS_REVIEW' as const,
      capturedAt: String(source.capturedAt || new Date().toISOString()).slice(0, 80)
    } : undefined
    return { ...item, platformCode: 'GIGACLOUD' as const, url: url.href, title, sourceCategory }
  })
}

// 打包态 asar 内无 .env.local 且双击启动 cwd 不可控，userData 是唯一可读写位置；开发态仓库根 .env.local 优先，保持开发行为不变
function envLocalCandidates(): string[] {
  const userData = path.join(app.getPath('userData'), '.env.local')
  const appPath = path.join(app.getAppPath(), '.env.local')
  const cwdPath = path.join(process.cwd(), '.env.local')
  return app.isPackaged ? [userData, appPath, cwdPath] : [cwdPath, appPath, userData]
}

function loadLocalEnvironment() {
  const file = envLocalCandidates().find(candidate => fs.existsSync(candidate))
  if (!file) return
  for (const line of fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2')
  }
}

loadLocalEnvironment()
let imageService = new BailianImageService(
  process.env.BAILIAN_API_KEY || '',
  process.env.BAILIAN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
)
let volcImageService = new VolcImageService(
  process.env.ARK_API_KEY || '',
  process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3'
)
let openaiImageService = new OpenAIImageService(
  process.env.OPENAI_IMAGE_API_KEY || '',
  process.env.IMAGE_PROXY_URL || ''
)
let linduoImageService = new LinduoImageService(
  process.env.LINDUO_API_KEY || '',
  process.env.LINDUO_BASE_URL || 'https://api000.com/v1',
  undefined,
  path.join(app.getPath('userData'), 'ebay-local-products', 'generated')
)
// 零度API 价格抓取 + 登录态 IPC 桥（转发到 Fastify 服务端 /api/linduo/*；playwright 跑在服务端）
const linduoLoginService = new LinduoLoginService()
// 零度API 聊天模型选用 + 用户授权 IPC 桥（M1，转发到 Fastify /api/linduo/{chat-models,grants,preferred-model}）
const linduoChatModelService = new LinduoChatModelService()
let ebayImageComplianceVisionService = new EbayImageComplianceVisionService(
  process.env.BAILIAN_API_KEY || '',
  process.env.BAILIAN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  process.env.BAILIAN_VISION_MODEL || 'qwen3.6-flash'
)
let ebayImageGroundingService = new EbayImageGroundingService(
  process.env.BAILIAN_API_KEY || '',
  process.env.BAILIAN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  process.env.BAILIAN_IMAGE_GROUNDING_MODEL || process.env.BAILIAN_VISION_MODEL || 'qwen3.6-flash'
)
const translationService = new BailianTranslationService()
const ebayService = new EbayService(
  process.env.EBAY_CLIENT_ID || '',
  process.env.EBAY_CLIENT_SECRET || '',
  process.env.EBAY_RUNAME || ''
)
let ebayOptimizationService = new EbayOptimizationService(
  process.env.DEEPSEEK_API_KEY || '',
  process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash'
)
// P2-27①：llm-keys:save 保存后热重建绑定该 Key 的服务实例（旧实例构造参数持有旧 Key 快照，此前需重启才生效）。
// 所有 IPC handler 均在调用时读模块级变量，故 let 重赋值即可传播。
function refreshLlmBoundServices(envName: string): void {
  if (envName === 'BAILIAN_API_KEY') {
    const key = process.env.BAILIAN_API_KEY || ''
    const base = process.env.BAILIAN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
    imageService = new BailianImageService(key, base)
    ebayImageComplianceVisionService = new EbayImageComplianceVisionService(key, base, process.env.BAILIAN_VISION_MODEL || 'qwen3.6-flash')
    ebayImageGroundingService = new EbayImageGroundingService(key, base, process.env.BAILIAN_IMAGE_GROUNDING_MODEL || process.env.BAILIAN_VISION_MODEL || 'qwen3.6-flash')
  } else if (envName === 'DEEPSEEK_API_KEY') {
    ebayOptimizationService = new EbayOptimizationService(process.env.DEEPSEEK_API_KEY || '', process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com', process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash')
  } else if (envName === 'ARK_API_KEY') {
    volcImageService = new VolcImageService(process.env.ARK_API_KEY || '', process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3')
  } else if (envName === 'OPENAI_IMAGE_API_KEY') {
    openaiImageService = new OpenAIImageService(process.env.OPENAI_IMAGE_API_KEY || '', process.env.IMAGE_PROXY_URL || '')
  } else if (envName === 'LINDUO_API_KEY') {
    linduoImageService = new LinduoImageService(process.env.LINDUO_API_KEY || '', process.env.LINDUO_BASE_URL || 'https://api000.com/v1', undefined, path.join(app.getPath('userData'), 'ebay-local-products', 'generated'))
  }
}

const aiEmployeeChatService = new AiEmployeeChatService()
// 阶段 3.1：知识库服务已完全切到 MaxKB v2.10.5-lts CE
// - MaxkbKnowledgeService 复用 KbListView/KbDocView/KbDocsView 接口供前端 KnowledgeHub / 守卫调度统一
// - .env.local 的 MAXKB_* 变量由 .vite 注入后即可使用
// - 阶段 5 完成 RAGFlow 残留全部清洗（llm-keys:list / preset-language 通道已删除）
const maxkbKnowledgeService = new MaxkbKnowledgeService()
const articleCrawlerService = new ArticleCrawlerService()
void articleCrawlerService.load().catch(error => console.warn('[article-crawler] 初始化失败：', (error as Error).message))
const kbGuardianService = new KbGuardianService(maxkbKnowledgeService, event => shellWebContents?.send('kbGuardian:run-event', event))
// I.2 阶段新增：注入报告样例库的文件名→分类映射器（按文件名走不同分类）
kbGuardianService.setCategoryResolver(buildSampleLibraryCategoryResolver())

const configuredModels=(value:string|undefined) => [...new Set((value||'').split(',').map(item=>item.trim()).filter(Boolean))]
const arkVideoService=()=>new ArkVideoService(
  process.env.ARK_API_KEY||'',
  (process.env.ARK_BASE_URL||'https://ark.cn-beijing.volces.com/api/v3').replace(/\/+$/,''),
  process.env.ARK_VIDEO_MODEL||'',
  path.join(app.getPath('userData'),'ebay-videos'),
  {
    configuredVideoModels:configuredModels(process.env.ARK_VIDEO_MODELS),
    configuredTextModels:configuredModels(process.env.ARK_TEXT_MODELS),
    ttsAppId:process.env.VOLC_TTS_APP_ID||'',
    ttsAccessToken:process.env.VOLC_TTS_ACCESS_TOKEN||'',
    ttsBaseUrl:process.env.VOLC_TTS_BASE_URL||'',
    ttsResourceId:process.env.VOLC_TTS_RESOURCE_ID||'seed-tts-2.0',
    ttsVoices:{
      NATURAL_FEMALE:process.env.VOLC_TTS_VOICE_NATURAL_FEMALE||'',
      NATURAL_MALE:process.env.VOLC_TTS_VOICE_NATURAL_MALE||'',
      PROFESSIONAL_FEMALE:process.env.VOLC_TTS_VOICE_PROFESSIONAL_FEMALE||'',
      PROFESSIONAL_MALE:process.env.VOLC_TTS_VOICE_PROFESSIONAL_MALE||''
    }
  }
)

const ebayContentTranslationModel='qwen-mt-flash' as const

function ebayContentTranslationSource(englishDescription:string) {
  return englishDescription.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map((english,index)=>({id:`P${String(index+1).padStart(3,'0')}`,english}))
}

async function translateEbayContent(request:EbayContentTranslationRequest):Promise<EbayContentTranslationResult> {
  const translatedAt=new Date().toISOString()
  const source=request.segments.map(item=>({id:item.id,english:item.english.trim()})).filter(item=>item.english)
  try {
    const translated=await translationService.translateTexts(source.map(item=>item.english))
    return {model:ebayContentTranslationModel,translatedAt,segments:source.map(item=>{const chinese=(translated.get(item.english)||'').trim();return {id:item.id,english:item.english,chinese,sourceHash:createHash('sha256').update(item.english).digest('hex'),status:chinese?'SYNCED':'FAILED'}})}
  } catch(error) {
    const message=error instanceof Error?error.message:String(error)
    return {model:ebayContentTranslationModel,translatedAt,error:message,segments:source.map(item=>({id:item.id,english:item.english,chinese:'',sourceHash:createHash('sha256').update(item.english).digest('hex'),status:'FAILED'}))}
  }
}

function openEbaySellerHub(storeId:string) {
  const store=database?.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.openCredentialLogin(`ebay:${store.id}`,`${store.name} · eBay`,'https://www.ebay.com/sh/ovw',EBAY_SITE_ROOT_DOMAINS)
}

function newEbayBrowserTab(storeId:string) {
  const store=database?.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.newEbayTab(`ebay:${store.id}`,store.name)
}

/** 店铺浏览视图未打开 → 自动开 Seller Hub 后重试。用 code 判定，不要再用消息子串（抛出点文案有两种） */
const isEbayStoreViewRequired=(error:unknown)=>error instanceof Error&&(error as Error&{code?:string}).code===EBAY_STORE_VIEW_REQUIRED

async function openEbayProductTab(storeId:string,url:string,title:string) {
  const store=database?.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const open=async()=>{
    const id=await workspace!.newEbayTab(`ebay:${store.id}`,title.trim().slice(0,60)||'eBay 原商品',url)
    const landed=await workspace!.ensureEbayProductTabLanded(`ebay:${store.id}`,id)
    if(!landed.landed&&!landed.verification)throw new Error('eBay 商品页多次刷新仍返回错误页（Something went wrong on our end），请稍后重试或人工刷新。')
    return id
  }
  try {
    return await open()
  } catch(error) {
    if(!isEbayStoreViewRequired(error))throw error
    await openEbaySellerHub(storeId)
    return open()
  }
}

async function openEbayMarketResearch(storeId:string,request:EbayMarketResearchRequest) {
  const store=database?.getEbayStores().find(item=>item.id===storeId)
  const listing=database?.getEbayListings(storeId).find(item=>item.listingId===request.listingId)
  if(!store||!listing)throw new Error('eBay 店铺或线上产品不存在')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const marketplace=listing.marketplaceId==='EBAY_US'?'EBAY-US':listing.marketplaceId.replace('_','-')
  const researchUrl=new URL('https://www.ebay.com/sh/research')
  researchUrl.searchParams.set('marketplace',marketplace)
  researchUrl.searchParams.set('keywords',request.query.replace(/\s+/g,' ').trim())
  researchUrl.searchParams.set('dayRange',String(request.periodDays))
  researchUrl.searchParams.set('categoryId',listing.categoryId||'0')
  researchUrl.searchParams.set('tabName','SOLD')
  const open=()=>workspace!.newEbayTab(`ebay:${store.id}`,'eBay 已成交市场研究',researchUrl.toString())
  try { return await open() }
  catch(error) {
    if(!isEbayStoreViewRequired(error))throw error
    await openEbaySellerHub(storeId)
    return open()
  }
}

function ebayMarketplaceCurrency(marketplaceId:string) {
  const code=marketplaceId.trim().toUpperCase()
  if(code==='EBAY_GB')return 'GBP'
  if(['EBAY_DE','EBAY_FR','EBAY_IT','EBAY_ES','EBAY_AT','EBAY_IE','EBAY_NL','EBAY_BE'].includes(code))return 'EUR'
  if(code==='EBAY_CA')return 'CAD'
  if(code==='EBAY_AU')return 'AUD'
  return 'USD'
}

async function resolveEbayOriginalCore(store:{id:string;marketplaceId:string},listing:EbayListing,details:EbayProductDetails) {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const expectedCurrency=ebayMarketplaceCurrency(store.marketplaceId||listing.marketplaceId)
  try {
    const original=await workspace.readEbayRevisionCore(`ebay:${store.id}`,listing.listingId,expectedCurrency)
    return {...details,price:original.price,currency:original.currency,descriptionText:original.descriptionText,descriptionHtml:original.descriptionHtml}
  } catch(error) {
    const message=error instanceof Error?error.message:'未能读取原刊登核心资料'
    throw new Error(`无法从 Seller Hub 修改页完整读取 ${expectedCurrency} 原价和真实描述：${message}`)
  }
}

async function syncEbayProductDetails(storeId:string,listingId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  const listing=database.getEbayListings(storeId).find(item=>item.listingId===listingId)
  if(!store||!listing)throw new Error('eBay 店铺或线上产品不存在')
  const read=()=>workspace!.readEbayProductDetails(`ebay:${store.id}`,`${listing.title} · 原商品`,listing.viewUrl)
  let details
  try { details=await read() }
  catch(error) {
    if(!isEbayStoreViewRequired(error))throw error
    await openEbaySellerHub(storeId)
    details=await read()
  }
  const normalizedDetails=await resolveEbayOriginalCore(store,listing,details)
  return database.updateEbayListingDetails(storeId,listingId,normalizedDetails)
}

function safeLocalSegment(value:string) {
  return value.replace(/[^a-z0-9._-]+/gi,'-').replace(/^-+|-+$/g,'').slice(0,100)||'unknown'
}

function completeEbayLocalSnapshot(input:Omit<EbayLocalProductSnapshotInput,'completeness'|'missingFields'|'contentHash'>):EbayLocalProductSnapshotInput {
  const {listing,details,media}=input
  const expectedCurrency=ebayMarketplaceCurrency(listing.marketplaceId)
  const trustedPrice=(details.currency||'').trim().toUpperCase()===expectedCurrency
    ?details.price
    :listing.currency.trim().toUpperCase()===expectedCurrency?listing.price:''
  const checks=[
    {label:'图片',ok:media.some(item=>item.downloadStatus==='DOWNLOADED'&&item.localPath),weight:25},
    {label:'标题',ok:Boolean(details.title||listing.title),weight:25},
    {label:'描述',ok:Boolean(details.descriptionText||details.descriptionHtml),weight:30},
    {label:`${expectedCurrency} 原价`,ok:Boolean(trustedPrice),weight:20}
  ]
  const completeness=checks.reduce((total,item)=>total+(item.ok?item.weight:0),0)
  const missingFields=checks.filter(item=>!item.ok).map(item=>item.label)
  const contentHash=createHash('sha256').update(JSON.stringify({
    listing,
    details,
    media:media.map(item=>({remoteUrl:item.remoteUrl,localPath:item.localPath,fileSize:item.fileSize,sha256:item.sha256,downloadStatus:item.downloadStatus}))
  })).digest('hex')
  return {...input,completeness,missingFields,contentHash}
}

// 本地/货盘产品没有 eBay 原图链路：原图图集改读服务器已下载产品页的 assets 图集并合并进本地快照
async function enrichLocalSnapshotWithProductPageImages(store:EbayStore,product:EbayLocalProduct):Promise<EbayLocalProduct> {
  if(!database)return product
  const warehouseProductId=palletWarehouseIdFromListingId(product.listingId)
  const record=warehouseProductId?database.getSupplyDownload(warehouseProductId):null
  if(!record||record.status!=='DOWNLOADED'||!record.pageUrl)return product
  const pageId=(record.pageUrl.match(/\/product-pages\/([A-Za-z0-9_-]+)/)||[])[1]||''
  if(!pageId)return product
  const bundle=await fetchProductPageFacts(record.pageUrl,warehouseProductId,'')
  const assets=bundle?.imageAssets||[]
  const videoAssets=record.videoAssets||[]
  if(!assets.length&&!videoAssets.length)return product
  const serverUrl=readServerUrl().replace(/\/+$/,'')
  const existingSha=new Set(product.snapshot.media.map(item=>item.sha256).filter(Boolean))
  const addedSha=new Set<string>()
  const existingUrls=new Set(product.snapshot.media.map(item=>item.remoteUrl).filter(Boolean))
  const added:EbayLocalProductMedia[]=[]
  const capturedAt=new Date().toISOString()
  const directory=path.join(app.getPath('userData'),'ebay-local-products',safeLocalSegment(store.id),safeLocalSegment(product.listingId),capturedAt.replace(/[:.]/g,'-'))
  fs.mkdirSync(directory,{recursive:true})
  const hasVideo=videoAssets.length>0&&!product.snapshot.media.some(item=>item.mediaType==='VIDEO')
  for(const name of assets.slice(0,24)){
    const remoteUrl=`${serverUrl}/product-pages/${pageId}/assets/${name}`
    if(existingUrls.has(remoteUrl))continue
    const imageIndex=added.filter(item=>item.mediaType==='IMAGE').length
    const sortOrder=imageIndex+(hasVideo&&imageIndex>=1?1:0)
    try{
      const response=await fetch(remoteUrl,{signal:AbortSignal.timeout(20_000),headers:{'User-Agent':'Mozilla/5.0'}})
      if(!response.ok)throw new Error(`HTTP ${response.status}`)
      const buffer=Buffer.from(await response.arrayBuffer())
      if(!buffer.length)throw new Error('图片内容为空')
      const mimeType=(response.headers.get('content-type')||'').split(';')[0].toLowerCase()
      const selected=ebayImageFormat(mimeType)
      if(!selected)throw new Error(`不支持的图片类型：${mimeType||'未知'}`)
      const dimensions=imageDimensions(buffer,selected.format)
      if(!dimensions.width||!dimensions.height)throw new Error('无法识别图片尺寸')
      const sha256=createHash('sha256').update(buffer).digest('hex')
      if(existingSha.has(sha256)||addedSha.has(sha256))continue
      addedSha.add(sha256)
      const localPath=path.join(directory,`${String(sortOrder+1).padStart(2,'0')}.${selected.extension}`)
      fs.writeFileSync(localPath,buffer)
      added.push({id:crypto.randomUUID(),mediaType:'IMAGE',sortOrder,remoteUrl,localPath,mimeType,width:dimensions.width,height:dimensions.height,fileSize:buffer.length,sha256,downloadStatus:'DOWNLOADED'})
    }catch{
      added.push({id:crypto.randomUUID(),mediaType:'IMAGE',sortOrder,remoteUrl,localPath:'',mimeType:'',width:0,height:0,fileSize:0,sha256:'',downloadStatus:'FAILED'})
    }
  }
  if(hasVideo){
    const videoName=videoAssets[0]
    const videoRemoteUrl=`${serverUrl}/product-pages/${pageId}/assets/${videoName}`
    const videoId=crypto.randomUUID()
    console.log(`[enrichLocalSnapshot] 尝试下载视频：${videoRemoteUrl}`)
    try{
      const response=await fetch(videoRemoteUrl,{signal:AbortSignal.timeout(120_000),headers:{'User-Agent':'Mozilla/5.0'}})
      if(!response.ok)throw new Error(`HTTP ${response.status}`)
      const buffer=Buffer.from(await response.arrayBuffer())
      if(!buffer.length)throw new Error('视频内容为空')
      const mimeType=(response.headers.get('content-type')||'').split(';')[0].toLowerCase()
      if(!mimeType.startsWith('video/'))throw new Error(`不支持的视频类型：${mimeType||'未知'}`)
      const localPath=path.join(directory,'02.mp4')
      fs.writeFileSync(localPath,buffer)
      console.log(`[enrichLocalSnapshot] 视频下载成功：${localPath} (${buffer.length} bytes)`)
      added.push({id:videoId,mediaType:'VIDEO',sortOrder:1,remoteUrl:videoRemoteUrl,localPath,mimeType,width:0,height:0,fileSize:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),downloadStatus:'DOWNLOADED'})
    }catch(error){
      console.error(`[enrichLocalSnapshot] 视频下载失败：${error instanceof Error?error.message:'未知错误'}`)
      added.push({id:videoId,mediaType:'VIDEO',sortOrder:1,remoteUrl:videoRemoteUrl,localPath:'',mimeType:'',width:0,height:0,fileSize:0,sha256:'',downloadStatus:'FAILED'})
    }
  }
  const downloaded=added.filter(item=>item.downloadStatus==='DOWNLOADED')
  const hasVideoFailure=added.some(item=>item.mediaType==='VIDEO'&&item.downloadStatus==='FAILED')
  // 服务器当前批次是原图唯一口径：旧快照里指向已被替换掉的资产先剔除，再按当前批次补齐（重下同名换扩展名时不留破图）
  // 仅在产品页清单确实取到时才对齐；取不到时保持旧记录原样，避免把整批原图误判成失效
  const currentBatch=bundle?[...assets,...videoAssets]:[]
  const staleOptions={serverUrl,pageId,assets:currentBatch}
  const keptMedia=product.snapshot.media.filter(item=>!isStaleProductPageAsset(item.remoteUrl,staleOptions))
  const previousUrls=product.snapshot.sourceListing.imageUrls||[]
  const mergedUrls=applyServerAssetBatch([...new Set([...previousUrls,...downloaded.filter(item=>item.mediaType==='IMAGE').map(item=>item.remoteUrl)])],{serverUrl,pageId,assets:currentBatch})
  const aligned=Boolean(downloaded.length)||hasVideoFailure
    ||keptMedia.length!==product.snapshot.media.length
    ||mergedUrls.length!==previousUrls.length
    ||mergedUrls.some((url,index)=>url!==previousUrls[index])
  if(!aligned)return product
  const mergedMedia=[...keptMedia,...added].map((item,index)=>({...item,sortOrder:index}))
  const updatedListing={...product.snapshot.sourceListing,imageUrls:mergedUrls,imageUrl:product.snapshot.sourceListing.imageUrl||mergedUrls[0]||''}
  return database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({listing:updatedListing,details:product.snapshot.details,media:mergedMedia,capturedAt}))
}

async function downloadEbayLocalProduct(storeId:string,listingId:string):Promise<EbayLocalProduct> {
  if(!database)throw new Error('数据库尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  const listing=database.getEbayListings(storeId).find(item=>item.listingId===listingId)
  // 「重新读取/详情同步」要把编辑器刚保存的属性、状况、政策、数量等字段保住，先取本地已存快照作为合并基线
  const existing=database.getEbayLocalProducts(storeId).find(item=>item.listingId===listingId)
  if(!store)throw new Error('eBay 店铺不存在')
  if(!listing){
    if(existing)return enrichLocalSnapshotWithProductPageImages(store,existing)
    throw new Error('线上与本地产品库都没有这条记录，本操作未执行；请先从我的货盘送入，或同步线上产品后再更新快照')
  }
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const details:EbayProductDetails={
    url:listing.viewUrl,
    itemSpecifics:listing.itemSpecifics||[],
    condition:listing.condition||'',
    imageUrls:listing.imageUrls||[],
    title:listing.originalTitle||listing.title,
    price:listing.price,
    currency:listing.currency
  }
  const read=()=>workspace!.readEbayProductDetails(`ebay:${store.id}`,`${listing.title} · 本地快照`,listing.viewUrl)
  let liveDetails:EbayProductDetails
  try { liveDetails=await read() }
  catch(error) {
    if(!isEbayStoreViewRequired(error))throw error
    await openEbaySellerHub(storeId)
    liveDetails=await read()
  }
  const expectedCurrency=ebayMarketplaceCurrency(store.marketplaceId||listing.marketplaceId)
  let originalCoreReady=true
  try {
    liveDetails=await resolveEbayOriginalCore(store,listing,liveDetails)
  } catch {
    originalCoreReady=false
  }
  const updated=database.updateEbayListingDetails(storeId,listingId,liveDetails)
  const imageUrls=[...new Set([...(liveDetails.imageUrls||[]),...(updated.imageUrls||[]),updated.imageUrl].filter(Boolean))].slice(0,24)
  const videoUrl=liveDetails.videoUrl||''
  // 详情同步只刷新线上确实会变的标题、描述、价格与币种；属性、状况、政策、数量、SKU、所在地、邮编、处理时间
  // 一律以本地已存快照为基线合并，编辑器刚保存的这些字段不再被这次重新读取抹掉。
  // 首次下载还没有本地快照时，用刚刚按线上读取刷新过的产品记录（含真实属性与状况）打底。
  const baselineDetails:EbayProductDetails=existing?.snapshot.details||{...details,itemSpecifics:updated.itemSpecifics||[],condition:updated.condition||''}
  const resyncChanges:EbayLocalProductUpdateInput={
    title:liveDetails.title||updated.title,
    descriptionText:liveDetails.descriptionText||'',
    descriptionHtml:liveDetails.descriptionHtml||'',
    price:originalCoreReady?liveDetails.price||updated.price:updated.currency.trim().toUpperCase()===expectedCurrency?updated.price:'',
    currency:expectedCurrency,
    // 此刻本地媒体还没下载完，图片清单走下面 liveDetails+线上记录去重合并的结果，故这里传空媒体行、随后显式覆盖
    media:[]
  }
  const mergedDetails:EbayProductDetails={
    ...mergeEbayLocalDetailsEdit(baselineDetails,resyncChanges),
    url:liveDetails.url||details.url,
    imageUrls,
    videoUrl
  }
  // 基线标记描述的是上一次读取的值，直接沿用会把旧兜底标签挂到本次实测值上（或反过来让兜底值冒充实测）
  mergedDetails.semanticFallback=pruneSemanticFallbackMark(liveDetails.semanticFallback,mergedDetails,liveDetails)
  if(!mergedDetails.imageUrls.length)throw new Error('原商品页没有识别到可下载图片，请确认商品图片正常显示后重试')
  const capturedAt=new Date().toISOString()
  const directory=path.join(app.getPath('userData'),'ebay-local-products',safeLocalSegment(storeId),safeLocalSegment(listingId),capturedAt.replace(/[:.]/g,'-'))
  fs.mkdirSync(directory,{recursive:true})
  const hasVideo=Boolean(videoUrl)
  const media:EbayLocalProductMedia[]=new Array(mergedDetails.imageUrls.length+(hasVideo?1:0))
  const failures:string[]=[]
  let nextImageIndex=0
  const downloadNextImage=async()=>{
    while(nextImageIndex<mergedDetails.imageUrls.length) {
      const imageIndex=nextImageIndex++
      const remoteUrl=mergedDetails.imageUrls[imageIndex]
      const id=crypto.randomUUID()
      const mediaIndex=imageIndex+(hasVideo&&imageIndex>=1?1:0)
      try {
        const response=await fetch(remoteUrl,{signal:AbortSignal.timeout(15_000),headers:{'User-Agent':'Mozilla/5.0'}})
        if(!response.ok)throw new Error(`HTTP ${response.status}`)
        const buffer=Buffer.from(await response.arrayBuffer())
        if(!buffer.length)throw new Error('图片内容为空')
        const mimeType=(response.headers.get('content-type')||'').split(';')[0].toLowerCase()
        const selected=ebayImageFormat(mimeType)
        if(!selected)throw new Error(`不支持的图片类型：${mimeType||'未知'}`)
        const dimensions=imageDimensions(buffer,selected.format)
        if(!dimensions.width||!dimensions.height)throw new Error('无法识别图片尺寸')
        const localPath=path.join(directory,`${String(mediaIndex+1).padStart(2,'0')}.${selected.extension}`)
        fs.writeFileSync(localPath,buffer)
        media[mediaIndex]={id,mediaType:'IMAGE',sortOrder:mediaIndex,remoteUrl,localPath,mimeType,width:dimensions.width,height:dimensions.height,fileSize:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),downloadStatus:'DOWNLOADED'}
      } catch(error) {
        const reason=error instanceof Error?error.message:'未知错误'
        failures.push(`第 ${imageIndex+1} 张：${reason}`)
        media[mediaIndex]={id,mediaType:'IMAGE',sortOrder:mediaIndex,remoteUrl,localPath:'',mimeType:'',width:0,height:0,fileSize:0,sha256:'',downloadStatus:'FAILED'}
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(6,mergedDetails.imageUrls.length)},()=>downloadNextImage()))
  if(hasVideo){
    const videoId=crypto.randomUUID()
    try {
      const response=await fetch(videoUrl,{signal:AbortSignal.timeout(30_000),headers:{'User-Agent':'Mozilla/5.0'}})
      if(!response.ok)throw new Error(`HTTP ${response.status}`)
      const buffer=Buffer.from(await response.arrayBuffer())
      if(!buffer.length)throw new Error('视频内容为空')
      const mimeType=(response.headers.get('content-type')||'').split(';')[0].toLowerCase()
      if(!mimeType.startsWith('video/'))throw new Error(`不支持的视频类型：${mimeType||'未知'}`)
      const localPath=path.join(directory,'02.mp4')
      fs.writeFileSync(localPath,buffer)
      media[1]={id:videoId,mediaType:'VIDEO',sortOrder:1,remoteUrl:videoUrl,localPath,mimeType,width:0,height:0,fileSize:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),downloadStatus:'DOWNLOADED'}
    } catch(error) {
      const reason=error instanceof Error?error.message:'未知错误'
      failures.push(`视频：${reason}`)
      media[1]={id:videoId,mediaType:'VIDEO',sortOrder:1,remoteUrl:videoUrl,localPath:'',mimeType:'',width:0,height:0,fileSize:0,sha256:'',downloadStatus:'FAILED'}
    }
  }
  const downloadedCount=media.filter(item=>item.downloadStatus==='DOWNLOADED').length
  if(!downloadedCount)throw new Error(`商品图片全部下载失败。${failures.slice(0,3).join('；')}`)
  return database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({listing:updated,details:mergedDetails,media,capturedAt}))
}

/** 落盘失败媒体行重试：只重下 FAILED/缺 localPath 的行，成功回填 DOWNLOADED 与尺寸；全部仍失败则不写快照并给中文原因 */
async function retryFailedLocalMedia(localProductId: string): Promise<EbayLocalProduct> {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在，请刷新后重试')
  const isLocal=(item:EbayLocalProductMedia)=>item.downloadStatus==='DOWNLOADED'&&Boolean(item.localPath)
  const failed=product.snapshot.media.filter(item=>!isLocal(item))
  if(!failed.length)return product
  const capturedAt=new Date().toISOString()
  const directory=path.join(app.getPath('userData'),'ebay-local-products',safeLocalSegment(product.storeId),safeLocalSegment(product.listingId),capturedAt.replace(/[:.]/g,'-'))
  fs.mkdirSync(directory,{recursive:true})
  const media=[...product.snapshot.media]
  const failures:string[]=[]
  let cursor=0
  const worker=async()=>{
    while(cursor<failed.length){
      const row=failed[cursor++]
      const index=media.findIndex(item=>item.id===row.id)
      if(index<0)continue
      try{
        const response=await fetch(row.remoteUrl,{signal:AbortSignal.timeout(20_000),headers:{'User-Agent':'Mozilla/5.0'}})
        if(!response.ok)throw new Error(`HTTP ${response.status}`)
        const buffer=Buffer.from(await response.arrayBuffer())
        if(!buffer.length)throw new Error('内容为空')
        const mimeType=(response.headers.get('content-type')||'').split(';')[0].toLowerCase()
        const localPath=path.join(directory,`${String(row.sortOrder+1).padStart(2,'0')}.${row.mediaType==='VIDEO'?'mp4':(ebayImageFormat(mimeType)?.extension||'jpg')}`)
        if(row.mediaType==='VIDEO'){
          if(!mimeType.startsWith('video/'))throw new Error(`不支持的视频类型：${mimeType||'未知'}`)
          fs.writeFileSync(localPath,buffer)
          media[index]={...row,localPath,mimeType,width:0,height:0,fileSize:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),downloadStatus:'DOWNLOADED'}
        }else{
          const selected=ebayImageFormat(mimeType)
          if(!selected)throw new Error(`不支持的图片类型：${mimeType||'未知'}`)
          const dimensions=imageDimensions(buffer,selected.format)
          if(!dimensions.width||!dimensions.height)throw new Error('无法识别图片尺寸')
          fs.writeFileSync(localPath,buffer)
          media[index]={...row,localPath,mimeType,width:dimensions.width,height:dimensions.height,fileSize:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),downloadStatus:'DOWNLOADED'}
        }
      }catch(error){
        failures.push(`${row.mediaType==='VIDEO'?'视频':`第 ${row.sortOrder+1} 张`}:${error instanceof Error?error.message:'未知错误'}`)
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(4,failed.length)},()=>worker()))
  const before=product.snapshot.media.filter(isLocal).length
  const after=media.filter(isLocal).length
  if(after<=before)throw new Error(`重新下载仍失败：${failures.slice(0,3).join('；')||'远程源不可达'}`)
  return database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({listing:product.snapshot.sourceListing,details:product.snapshot.details,media,capturedAt}))
}

/** 店铺类目树两层归类（规则→LLM），送入本地产品与编辑器『自动分类』共用；未匹配返回 null 类目（落未分类） */
/** 千问核心商品词提取：AI优化『核心商品词』预填建议；失败返回中文 reason 由渲染器回落规则 */
const researchQueryLlmCache = new Map<string, string>()
async function suggestResearchQueryViaLlm(input: { title: string; categoryName: string }): Promise<{ query: string | null; reason: string }> {
  const cacheKey = `${input.title}|${input.categoryName}`
  const cached = researchQueryLlmCache.get(cacheKey)
  if (cached) return { query: cached, reason: '' }
  const key = String(process.env.BAILIAN_API_KEY || '').trim()
  if (!key) return { query: null, reason: '未配置百炼 API Key' }
  const baseUrl = (String(process.env.BAILIAN_BASE_URL || '').trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '')
  let content = ''
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        model: process.env.BAILIAN_QUERY_MODEL || 'qwen-plus',
        temperature: 0,
        max_tokens: 40,
        messages: [
          { role: 'system', content: '你是 eBay 美国站检索专家。从商品标题与类目中提取一个最核心的英文商品名词短语（核心商品词），用于检索 eBay 已成交数据。要求：保留商品核心名词与最关键限定名词（如 Bucket Racing Seats）；去掉品牌、数量、颜色、材质、营销词与括号补充；名词短语 2 至 5 个单词；只输出名词短语本身，不要输出任何其他字符。' },
          { role: 'user', content: JSON.stringify({ title: input.title, category: input.categoryName }) }
        ]
      })
    })
    const payload = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string }; message?: string }
    if (!response.ok) return { query: null, reason: `百炼请求失败：${payload.error?.message || payload.message || `HTTP ${response.status}`}`.slice(0, 120) }
    content = payload.choices?.[0]?.message?.content || ''
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return { query: null, reason: '千问响应超时' }
    return { query: null, reason: `百炼连接失败：${error instanceof Error ? error.message : String(error)}`.slice(0, 120) }
  }
  const query = parseResearchQueryReply(content)
  if (!query) return { query: null, reason: '千问回复无法解析' }
  researchQueryLlmCache.set(cacheKey, query)
  return { query, reason: '' }
}

/** 千问按产品标题生成中文/英文核心商品词：未配置/超时/坏回复一律 null + 中文原因，不阻断主流程 */
const localCoreTermsCache = new Map<string, LocalCoreTerms>()
async function fetchLocalCoreTerms(title: string): Promise<{ terms: LocalCoreTerms | null; reason: string }> {
  const cacheKey = title
  const cached = localCoreTermsCache.get(cacheKey)
  if (cached) return { terms: cached, reason: '' }
  const key = String(process.env.BAILIAN_API_KEY || '').trim()
  if (!key) return { terms: null, reason: '未配置百炼 API Key' }
  const baseUrl = (String(process.env.BAILIAN_BASE_URL || '').trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '')
  let content = ''
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.BAILIAN_QUERY_MODEL || 'qwen-plus',
        temperature: 0,
        max_tokens: 60,
        messages: [
          { role: 'system', content: '你是跨境电商商品专家。从商品标题中提取该商品最核心的商品名词（核心商品词），同时给出中文与英文两种表述。要求：去掉品牌、数量、颜色、材质、规格、营销词与括号补充；中文为 2 至 8 个汉字的名词短语（如 赛车座椅）；英文为 2 至 5 个单词的名词短语（如 Racing Seat）；只输出 JSON：{"zh":"中文核心商品词","en":"English core term"}，不要输出任何其他字符。' },
          { role: 'user', content: JSON.stringify({ title }) }
        ]
      })
    })
    const payload = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string }; message?: string }
    if (!response.ok) return { terms: null, reason: `百炼请求失败：${payload.error?.message || payload.message || `HTTP ${response.status}`}`.slice(0, 120) }
    content = payload.choices?.[0]?.message?.content || ''
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return { terms: null, reason: '千问响应超时' }
    return { terms: null, reason: `百炼连接失败：${error instanceof Error ? error.message : String(error)}`.slice(0, 120) }
  }
  const terms = parseCoreTermsReply(content)
  if (!terms) return { terms: null, reason: '千问回复无法解析' }
  localCoreTermsCache.set(cacheKey, terms)
  return { terms, reason: '' }
}

/** 千问把「中文产品」名词译成英文商品名词短语：未配置/超时/坏回复一律空串 + 中文原因，调用方保留原英文 */
const coreTermTranslationCache = new Map<string, string>()
async function translateCoreTermViaLlm(zh: string): Promise<{ en: string; reason: string }> {
  const term = String(zh || '').trim()
  if (!term) return { en: '', reason: '请先填写中文产品' }
  const cached = coreTermTranslationCache.get(term)
  if (cached) return { en: cached, reason: '' }
  const key = String(process.env.BAILIAN_API_KEY || '').trim()
  if (!key) return { en: '', reason: '未配置百炼 API Key' }
  const baseUrl = (String(process.env.BAILIAN_BASE_URL || '').trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '')
  let content = ''
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.BAILIAN_QUERY_MODEL || 'qwen-plus',
        temperature: 0,
        max_tokens: 40,
        messages: [
          { role: 'system', content: '你是跨境电商商品名词翻译。把用户给出的中文商品名词翻译成地道的英文商品名词短语。要求：2 至 5 个单词；不得是整句、不含中文汉字、引号、句号与任何解释文字；只输出英文本身，不要任何其他字符。' },
          { role: 'user', content: term }
        ]
      })
    })
    const payload = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string }; message?: string }
    if (!response.ok) return { en: '', reason: `百炼请求失败：${payload.error?.message || payload.message || `HTTP ${response.status}`}`.slice(0, 120) }
    content = payload.choices?.[0]?.message?.content || ''
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return { en: '', reason: '千问响应超时' }
    return { en: '', reason: `百炼连接失败：${error instanceof Error ? error.message : String(error)}`.slice(0, 120) }
  }
  const en = parseCoreTermTranslationReply(content)
  if (!en) return { en: '', reason: '千问回复无法解析' }
  coreTermTranslationCache.set(term, en)
  return { en, reason: '' }
}

/** 千问按核心商品词在产品目录库内检索最合适的一/二/三级类目；坏回复或库外名称一律 null + 中文原因 */
const inboundCategoryCache = new Map<string, InboundCategorySuggestion>()
async function suggestInboundCategoryViaLlm(input: { coreTerm: string; title: string; sourceCategory: string; branches: CatalogBranch[] }): Promise<{ suggestion: InboundCategorySuggestion | null; reason: string }> {
  if (!input.branches.length) return { suggestion: null, reason: '产品目录库为空，请先在左侧目录库补充类目' }
  const cacheKey = `${input.coreTerm || input.title}|${input.branches.length}`
  const cached = inboundCategoryCache.get(cacheKey)
  if (cached) return { suggestion: cached, reason: '' }
  const key = String(process.env.BAILIAN_API_KEY || '').trim()
  if (!key) return { suggestion: null, reason: '未配置百炼 API Key' }
  const baseUrl = (String(process.env.BAILIAN_BASE_URL || '').trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '')
  let content = ''
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.BAILIAN_QUERY_MODEL || 'qwen-plus',
        temperature: 0,
        max_tokens: 120,
        messages: [
          { role: 'system', content: '你是跨境货盘商品类目归档专家。请在给定的「产品目录库」中为商品选择最合适的一级/二级/三级类目路径。硬性要求：三个名称必须逐字来自目录库（不得改写、翻译、增删空格或标点）；二级必须属于所选一级，三级必须属于所选二级；目录库中找不到合适的三级时 tertiaryCategory 输出空字符串；确实无法归类时三个字段全部输出空字符串。只输出 JSON：{"category":"一级","subcategory":"二级","tertiaryCategory":"三级"}，不要输出任何其他字符。' },
          { role: 'user', content: JSON.stringify({ 核心商品词: input.coreTerm, 商品标题: input.title, 采集原始类目: input.sourceCategory, 产品目录库: input.branches }) }
        ]
      })
    })
    const payload = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string }; message?: string }
    if (!response.ok) return { suggestion: null, reason: `百炼请求失败：${payload.error?.message || payload.message || `HTTP ${response.status}`}`.slice(0, 120) }
    content = payload.choices?.[0]?.message?.content || ''
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return { suggestion: null, reason: '千问响应超时' }
    return { suggestion: null, reason: `百炼连接失败：${error instanceof Error ? error.message : String(error)}`.slice(0, 120) }
  }
  const suggestion = parseInboundCategorySuggestionReply(content, input.branches)
  if (!suggestion) return { suggestion: null, reason: '千问未匹配到目录库类目，请手动选择' }
  inboundCategoryCache.set(cacheKey, suggestion)
  return { suggestion, reason: '' }
}

/** 千问按核心商品词拟定候选市场词短语变体（8至14条），再由已成交样本统计佐证 */
const coreVariantCache = new Map<string, string[]>()
async function draftCoreTermVariants(input: { query: string; productTitle: string; sampleTitles: string[] }): Promise<{ variants: string[]; reason: string }> {
  const cacheKey = `${input.query}|${input.sampleTitles.length}`
  const cached = coreVariantCache.get(cacheKey)
  if (cached) return { variants: cached, reason: '' }
  const key = String(process.env.BAILIAN_API_KEY || '').trim()
  if (!key) return { variants: [], reason: '未配置百炼 API Key' }
  const baseUrl = (String(process.env.BAILIAN_BASE_URL || '').trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '')
  let content = ''
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.BAILIAN_QUERY_MODEL || 'qwen-plus',
        temperature: 0,
        max_tokens: 300,
        messages: [
          { role: 'system', content: '你是 eBay 美国站检索专家。基于核心商品词与已成交样本标题，拟定 8 至 14 个以核心商品词为中心的英文检索短语变体。要求：每个变体必须包含核心商品词的全部单词（允许单复数与词序变化），最多再添加 1 个样本高频词；每个变体 2 至 6 个单词；不得重复；只输出 JSON 字符串数组，不要输出任何其他字符。' },
          { role: 'user', content: JSON.stringify({ coreQuery: input.query, productTitle: input.productTitle, sampleTitles: input.sampleTitles }) }
        ]
      })
    })
    const payload = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string }; message?: string }
    if (!response.ok) return { variants: [], reason: `百炼请求失败：${payload.error?.message || payload.message || `HTTP ${response.status}`}`.slice(0, 120) }
    content = payload.choices?.[0]?.message?.content || ''
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return { variants: [], reason: '千问响应超时' }
    return { variants: [], reason: `百炼连接失败：${error instanceof Error ? error.message : String(error)}`.slice(0, 120) }
  }
  const variants = parseCoreTermVariants(content)
  if (!variants.length) return { variants: [], reason: '千问回复无法解析' }
  coreVariantCache.set(cacheKey, variants)
  return { variants, reason: '' }
}

async function classifyAgainstStoreTree(input: { title: string; sourceCategory: string; description: string; tree: EbayStoreCategory[]; subcategory?: string; tertiaryCategory?: string; coreTerm?: string }): Promise<{ engine: 'rule' | 'llm' | 'none'; categoryId: string | null; categoryName: string; reason: string }> {
  const rule = matchPalletCategory({ title: input.title, category: input.sourceCategory, subcategory: input.subcategory || '', tertiaryCategory: input.tertiaryCategory || '', description: input.description, coreTerm: input.coreTerm || '' }, input.tree)
  if (rule) return { engine: 'rule', categoryId: rule.categoryId, categoryName: rule.categoryName, reason: '' }
  if (!input.tree.length) return { engine: 'none', categoryId: null, categoryName: '', reason: '店铺类目树未同步，无法归类' }
  const byId = new Map(input.tree.map(node => [node.categoryId, node]))
  const nodes = input.tree.map(node => {
    const chain: string[] = []
    let current: EbayStoreCategory | undefined = node
    while (current) { chain.unshift(current.name); current = byId.get(current.parentCategoryId) }
    return { categoryId: node.categoryId, path: chain.join(' > ') }
  })
  const llmTitle = input.coreTerm ? `${input.coreTerm} ${input.title}` : input.title
  const llm = await ebayOptimizationService.classifyCategory({ title: llmTitle, sourceCategory: input.sourceCategory, nodes, description: input.description })
  if (!llm.categoryId) return { engine: 'llm', categoryId: null, categoryName: '', reason: llm.reason }
  const node = byId.get(llm.categoryId)
  if (!node) return { engine: 'llm', categoryId: null, categoryName: '', reason: '模型返回的类目不在店铺类目树内' }
  return { engine: 'llm', categoryId: node.categoryId, categoryName: node.name, reason: llm.reason }
}

async function sendMyPalletToEbay(storeId: string | undefined, warehouseProductId: string, ownerUserId = '', allowedPalletIds?: string[]): Promise<EbayLocalProduct> {
  if (!database) throw new Error('数据库尚未初始化')
  const stores = database.getEbayStores()
  const store = stores.find(item => item.id === storeId) || stores[0]
  if (!store) throw new Error('请先在 eBay 工作台添加店铺，再从我的货盘送入产品')
  const item = database.listMyPalletItems().find(row => row.warehouseProductId === warehouseProductId)
  if (!item) throw new Error('该产品已不在我的货盘，请重新选择后送入')
  if (allowedPalletIds && !allowedPalletIds.includes(warehouseProductId)) throw new Error('该产品已不在我的货盘，请重新选择后送入')
  const marketplaceId = store.marketplaceId || 'EBAY_US'
  const capturedAt = new Date().toISOString()
  const { listing, details } = palletItemToEbayLocalInput(item, store.id, marketplaceId, capturedAt, ownerUserId || undefined)
  const existing = database.getEbayLocalProducts(store.id).find(row => row.listingId === listing.listingId)
  // 本地行与未打回优品草稿并存会让产品在本地产品与优品仓库两处都不列（两条阶段互斥过滤同时生效）；
  // 草稿与既有行都没进过 eBay 后台时把草稿标记已打回，让产品落回本地产品；已进 eBay 后台的一律不拉回本地。
  const draft = database.getEbayOptimizationDrafts(store.id).find(row => row.listingId === listing.listingId && !row.returnedAt)
  const draftAction = planPalletSendDraft({
    hasUnreturnedDraft: Boolean(draft),
    draftEnteredEbay: Boolean(draft?.publishRef || draft?.draftSavedAt),
    localRowExists: Boolean(existing),
    localEnteredEbay: Boolean(existing?.publishRef || existing?.draftSavedAt)
  })
  if (draftAction === 'block') throw new Error('该产品已在优品仓库并已存入 eBay 草稿，未重复送入本地产品；如需重新送入，请先在优品仓库点击「打回本地」')
  if (draftAction === 'mark-returned' && draft) database.saveEbayOptimizationDraft({ ...draft, returnedAt: capturedAt })
  if (existing) {
    if (ownerUserId && !existing.ownerUserId) database.setEbayLocalProductOwner(existing.id, ownerUserId)
    return existing
  }
  const description = database.candidateDescription(item.sourceUrl)
  if (description) details.descriptionText = description
  const download = database.getSupplyDownload(warehouseProductId)
  const media: EbayLocalProductMedia[] = []
  const [match,,bundle] = await Promise.all([
    classifyAgainstStoreTree({ title: item.title, sourceCategory: item.category || '', description, tree: database.getEbayCategoryWorkspace(store.id).categories, subcategory: item.subcategory || '', tertiaryCategory: item.tertiaryCategory || '' }),
    (async () => {
  if (listing.imageUrl) {
    const directory = path.join(app.getPath('userData'), 'ebay-local-products', safeLocalSegment(store.id), safeLocalSegment(listing.listingId), capturedAt.replace(/[:.]/g, '-'))
    fs.mkdirSync(directory, { recursive: true })
    const id = crypto.randomUUID()
    try {
      const response = await fetch(listing.imageUrl, { signal: AbortSignal.timeout(15_000), headers: { 'User-Agent': 'Mozilla/5.0' } })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const buffer = Buffer.from(await response.arrayBuffer())
      if (!buffer.length) throw new Error('图片内容为空')
      const mimeType = (response.headers.get('content-type') || '').split(';')[0].toLowerCase()
      const selected = ebayImageFormat(mimeType)
      if (!selected) throw new Error(`不支持的图片类型：${mimeType || '未知'}`)
      const dimensions = imageDimensions(buffer, selected.format)
      if (!dimensions.width || !dimensions.height) throw new Error('无法识别图片尺寸')
      const localPath = path.join(directory, '01.' + selected.extension)
      fs.writeFileSync(localPath, buffer)
      media.push({ id, mediaType: 'IMAGE', sortOrder: 0, remoteUrl: listing.imageUrl, localPath, mimeType, width: dimensions.width, height: dimensions.height, fileSize: buffer.length, sha256: createHash('sha256').update(buffer).digest('hex'), downloadStatus: 'DOWNLOADED' })
    } catch {
      media.push({ id, mediaType: 'IMAGE', sortOrder: 0, remoteUrl: listing.imageUrl, localPath: '', mimeType: '', width: 0, height: 0, fileSize: 0, sha256: '', downloadStatus: 'FAILED' })
    }
  }
    })(),
    download?.status==='DOWNLOADED'&&download.pageUrl?fetchProductPageFacts(download.pageUrl,warehouseProductId,''):null
  ])
  if(bundle?.specs.length){
    details.itemSpecifics=mergeMissingItemSpecifics(details.itemSpecifics||[],bundle.specs.map(item=>({name:item.key,value:item.value}))).items
  }
  if (match.categoryId) {
    listing.categoryId = match.categoryId
    listing.categoryName = match.categoryName
  } else {
    listing.categoryId = ''
    listing.categoryName = '未分类'
  }
  const saved = database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({ listing, details, media, capturedAt }))
  if (ownerUserId && saved && saved.id) database.setEbayLocalProductOwner(saved.id, ownerUserId)
  return saved
}

async function readEbayProductByUrl(storeId:string,rawUrl:string):Promise<EbayLocalProduct> {
  if(!database)throw new Error('数据库尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  const input=rawUrl.trim()
  const listingId=input.match(/\/itm\/(?:[^/?#]+\/)?(\d{9,15})/i)?.[1]||input.match(/[?&]item=(\d{9,15})/i)?.[1]||input.match(/^(\d{9,15})$/)?.[1]||''
  if(!listingId)throw new Error('无法识别的 eBay 商品网址，请输入类似 https://www.ebay.com/itm/123456789012 的链接')
  const existing=database.getEbayLocalProducts(storeId).find(item=>item.listingId===listingId)
  if(existing)return existing
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const viewUrl=`https://www.ebay.com/itm/${listingId}`
  const read=()=>workspace!.readEbayProductDetails(`ebay:${store.id}`,`${listingId} · 网址读取`,viewUrl)
  let details:EbayProductDetails
  try { details=await read() }
  catch(error) {
    if(!isEbayStoreViewRequired(error))throw error
    await openEbaySellerHub(storeId)
    details=await read()
  }
  const title=(details.title||'').trim()
  if(!title)throw new Error('未能从商品页识别到标题，请确认链接是有效的 eBay 商品页')
  if(!isPlausibleEbayTitle(title))throw new Error('从 eBay 商品页读到的标题超出 80 字符上限，疑似混入译文或页面提示文字，已拒绝入库，请稍后重试')
  const marketplaceId=store.marketplaceId||'EBAY_US'
  const now=new Date().toISOString()
  const titleFallback=Boolean(details.semanticFallback?.fields.includes('title'))
  const listing:EbayListing={
    id:`${store.id}:${marketplaceId}:${listingId}`,storeId:store.id,marketplaceId,listingId,sku:'',
    title,originalTitle:title,translatedTitle:'',originalTitleVerified:!titleFallback,titleSource:titleFallback?'SEMANTIC_FALLBACK':'EBAY_STRUCTURED_DATA',
    price:details.price||'',currency:(details.currency||'').trim().toUpperCase()||ebayMarketplaceCurrency(marketplaceId),
    quantity:0,
    imageUrl:details.imageUrls[0]||'',imageUrls:details.imageUrls||[],
    categoryId:'',categoryName:'',status:'ACTIVE',viewUrl,updatedAt:now,
    itemSpecifics:details.itemSpecifics||[],condition:details.condition||''
  }
  database.upsertEbayListing(storeId,listing)
  return downloadEbayLocalProduct(storeId,listingId)
}

function updateEbayLocalProduct(localProductId:string,changes:EbayLocalProductUpdateInput):EbayLocalProduct {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  // 落库合并先于校验：编辑器草稿可能还没带上后台下载结果，快照里已落盘的行必须参与「至少 1 张本地图」判据
  const media=mergeEbaySavedMedia(product.snapshot.media,changes.media)
  const title=changes.title.trim()
  const validationErrors:string[]=[]
  if(!title)validationErrors.push('物品标题不能为空')
  if(title.length>80)validationErrors.push('物品标题不能超过 80 个字符')
  if(!changes.descriptionText.trim()&&!changes.descriptionHtml.trim())validationErrors.push('商品描述不能为空')
  if(!Number.isFinite(Number(changes.price))||Number(changes.price)<=0)validationErrors.push('价格必须是大于 0 的数字')
  if(!/^[A-Z]{3}$/.test(changes.currency.trim()))validationErrors.push('币种必须使用 3 位大写代码')
  // 视频行没有宽高、mimeType 是 video/*，套图片判据会把「更新快照」刚拉进来的视频判成不合规，故四条图片规则只看图片行
  const downloadedImages=ebayImageRuleRows(media.filter(item=>item.downloadStatus==='DOWNLOADED'&&item.localPath))
  if(!downloadedImages.length)validationErrors.push('至少需要 1 张已保存到本地的商品图片')
  if(changes.media.length>EBAY_IMAGE_LIMIT)validationErrors.push(`商品图片与视频不能超过 ${EBAY_IMAGE_LIMIT} 项`)
  if(downloadedImages.some(item=>item.width>0&&item.height>0&&Math.max(item.width,item.height)<500))validationErrors.push('存在最长边不足 500px 的商品图片')
  if(downloadedImages.some(item=>(item.fileSize||0)>12*1024*1024))validationErrors.push('存在单张超过 12MB 的商品图片')
  if(downloadedImages.some(item=>!ebayImageFormat(item.mimeType)))validationErrors.push('存在 eBay 不支持的商品图片格式')
  if(validationErrors.length)throw new Error(`本地刊登资料未通过校验：${validationErrors.join('；')}`)
  const capturedAt=new Date().toISOString()
  const listing={
    ...product.snapshot.sourceListing,
    title,
    price:changes.price.trim(),
    currency:changes.currency.trim(),
    updatedAt:capturedAt
  }
  const details=mergeEbayLocalDetailsEdit(product.snapshot.details,{...changes,title,price:listing.price,currency:listing.currency})
  // 人工改过的值不再是兜底值，标记必须跟着摘掉，否则界面上会把卖家手改的内容标成「语义兜底」
  details.semanticFallback=pruneSemanticFallbackMark(product.snapshot.details.semanticFallback,details,product.snapshot.details)
  return database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({listing,details,media,capturedAt}))
}

// 环节迁移：上架成功后同源优品草稿写回 listing 态，优品仓库据此让位（记录保留为历史）
function markEbayDraftPublished(storeId:string,listingId:string,itemId:string){
  if(!database||!/^\d{6,}$/.test(itemId))return
  const draft=database.getEbayOptimizationDrafts(storeId).find(item=>item.listingId===listingId)
  if(!draft||draft.publishRef?.kind==='listing')return
  database.saveEbayOptimizationDraft({...draft,publishRef:{kind:'listing',id:itemId,at:new Date().toISOString()}})
}
function seedEbayLocalProductFromPremiumDraft(storeId:string,draft:EbayOptimizationDraft,draftId:string):EbayLocalProduct {
  if(!database)throw new Error('数据库尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  const capturedAt=new Date().toISOString()
  const existing=database.getEbayLocalProducts(storeId).find(item=>item.listingId===draft.listing.listingId)
  if(existing){
    // 后台续作命中既有 eBay 草稿时，存量行也要附 ref（否则续作语义只落在草稿上）
    if(draftId){
      database.setEbayLocalProductPublishRef(existing.id,{kind:'draft',id:draftId,at:capturedAt})
      database.setEbayLocalProductDraftSaved(existing.id,capturedAt)
      return database.getEbayLocalProducts().find(item=>item.id===existing.id)||existing
    }
    return existing
  }
  const product=database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot(buildEbayPremiumLocalSeed(draft,store.marketplaceId||'EBAY_US',capturedAt)))
  if(draftId){
    database.setEbayLocalProductPublishRef(product.id,{kind:'draft',id:draftId,at:capturedAt})
    database.setEbayLocalProductDraftSaved(product.id,capturedAt)
    database.saveEbayOptimizationDraft({...draft,publishRef:{kind:'draft',id:draftId,at:capturedAt},draftSavedAt:capturedAt})
  }
  return database.getEbayLocalProducts().find(item=>item.id===product.id)||product
}

function removeEbayLocalProduct(localProductId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  database.removeEbayLocalProduct(localProductId)
  const directory=path.join(app.getPath('userData'),'ebay-local-products',safeLocalSegment(product.storeId),safeLocalSegment(product.listingId))
  if(fs.existsSync(directory))fs.rmSync(directory,{recursive:true,force:true})
  return true
}

// 「移除入选」：只让产品离开本地产品环节，历史快照与本地图片目录一律保留（不删行、不 rmSync）
function removeEbayLocalProductFromStage(localProductId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  database.removeEbayLocalProductFromStage(localProductId)
  return true
}

function readEbayLocalProductMedia(localProductId:string,mediaId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  const media=product?.snapshot.media.find(item=>item.id===mediaId&&item.downloadStatus==='DOWNLOADED'&&item.localPath)
  if(!product||!media)throw new Error('本地图片不存在或下载未完成')
  const productRoot=path.resolve(app.getPath('userData'),'ebay-local-products',safeLocalSegment(product.storeId),safeLocalSegment(product.listingId))
  const localPath=path.resolve(media.localPath)
  if(localPath!==productRoot&&!localPath.startsWith(`${productRoot}${path.sep}`))throw new Error('本地图片路径无效')
  const buffer=fs.readFileSync(localPath)
  return `data:${media.mimeType||'image/jpeg'};base64,${buffer.toString('base64')}`
}

function addEbayLocalProductMedia(localProductId:string,input:EbayLocalProductMediaUploadInput):EbayLocalProductMedia {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  const mimeType=input.mimeType.toLowerCase().split(';')[0]
  const selected=ebayImageFormat(mimeType)
  if(!selected)throw new Error('只支持 JPEG、PNG、GIF、TIFF、BMP、WebP、HEIC 或 AVIF 图片')
  const base64=input.base64.replace(/^data:[^;]+;base64,/, '')
  const buffer=Buffer.from(base64,'base64')
  if(!buffer.length)throw new Error('图片文件为空')
  if(buffer.length>12*1024*1024)throw new Error('单张图片不能超过12MB')
  const id=crypto.randomUUID()
  const directory=path.join(app.getPath('userData'),'ebay-local-products',safeLocalSegment(product.storeId),safeLocalSegment(product.listingId),'manual')
  fs.mkdirSync(directory,{recursive:true})
  const localPath=path.join(directory,`${id}.${selected.extension}`)
  fs.writeFileSync(localPath,buffer)
  const dimensions=imageDimensions(buffer,selected.format)
  return {id,mediaType:'IMAGE',sortOrder:product.snapshot.media.length,remoteUrl:'',localPath,mimeType,width:dimensions.width,height:dimensions.height,fileSize:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),downloadStatus:'DOWNLOADED'}
}

/** 优品草稿的 AI 出图（远程地址）真下载到本地目录并落库；单张失败返回 FAILED 行并在 failures 点名，只有本地产品缺失才抛。 */
async function downloadEbayLocalProductMediaFiles(localProductId:string,urls:string[]):Promise<LocalMediaDownloadResult> {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  const result=await downloadUrlsToLocalMedia(urls,{storeId:product.storeId,listingId:product.listingId,rootDir:path.join(app.getPath('userData'),'ebay-local-products')})
  // 落盘成功必须写回快照：prepare 只认库里的 DOWNLOADED 行，只回渲染器内存会让刊登页 0/25 且零提示
  const media=applyEbayDownloadedMedia(product.snapshot.media,result.media)
  const upgraded=media.some((row,index)=>row.localPath!==product.snapshot.media[index]?.localPath||row.downloadStatus!==product.snapshot.media[index]?.downloadStatus)
  if(upgraded)database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({listing:product.snapshot.sourceListing,details:product.snapshot.details,media,capturedAt:new Date().toISOString()}))
  return result
}

function withEbayLocalMediaFileSizes(products:EbayLocalProduct[]):EbayLocalProduct[] {
  return products.map(product=>({...product,snapshot:{...product.snapshot,media:product.snapshot.media.map(media=>{
    if(media.fileSize>0||media.downloadStatus!=='DOWNLOADED'||!media.localPath)return media
    try { return {...media,fileSize:fs.statSync(media.localPath).size} }
    catch { return {...media,fileSize:0} }
  })}}))
}

// 重下图文是整批替换：旧快照里残留的页面资产地址已在服务器上消失（同名还可能换扩展名）。
// 读取时按服务器当前批次对齐图片清单并剔除失效媒体行，「02 选择原图」「① 产品原图」才不会出破图。
function withServerProductPageAssets(products:EbayLocalProduct[]):EbayLocalProduct[] {
  const store=database
  if(!store)return products
  const serverUrl=readServerUrl().replace(/\/+$/,'')
  return products.map(product=>{
    const warehouseProductId=palletWarehouseIdFromListingId(product.listingId)
    const record=warehouseProductId?store.getSupplyDownload(warehouseProductId):null
    if(!record||record.status!=='DOWNLOADED'||!record.pageId)return product
    const assets=record.imageAssets||[]
    if(!assets.length)return product
    const batch=[...assets,...(record.videoAssets||[])]
    const stale={serverUrl,pageId:record.pageId,assets:batch}
    const sourceListing=product.snapshot.sourceListing
    const media=product.snapshot.media.filter(item=>!isStaleProductPageAsset(item.remoteUrl,stale))
    const imageUrls=applyServerAssetBatch(sourceListing.imageUrls||[],{serverUrl,pageId:record.pageId,assets})
    const imageUrl=isStaleProductPageAsset(sourceListing.imageUrl||'',stale)?imageUrls.find(url=>!isStaleProductPageAsset(url,stale))||'':sourceListing.imageUrl
    const unchanged=media.length===product.snapshot.media.length
      && imageUrl===sourceListing.imageUrl
      && imageUrls.length===(sourceListing.imageUrls||[]).length
      && imageUrls.every((url,index)=>url===(sourceListing.imageUrls||[])[index])
    if(unchanged)return product
    return {...product,snapshot:{...product.snapshot,media,sourceListing:{...sourceListing,imageUrls,imageUrl}}}
  })
}

type EbayImageFormat='jpeg'|'png'|'gif'|'tiff'|'bmp'|'webp'|'heic'|'avif'
const ebayImageFormats:Record<string,{format:EbayImageFormat;extension:string}>={
  'image/jpeg':{format:'jpeg',extension:'jpg'},
  'image/jpg':{format:'jpeg',extension:'jpg'},
  'image/png':{format:'png',extension:'png'},
  'image/gif':{format:'gif',extension:'gif'},
  'image/tiff':{format:'tiff',extension:'tiff'},
  'image/x-tiff':{format:'tiff',extension:'tiff'},
  'image/bmp':{format:'bmp',extension:'bmp'},
  'image/x-ms-bmp':{format:'bmp',extension:'bmp'},
  'image/webp':{format:'webp',extension:'webp'},
  'image/heic':{format:'heic',extension:'heic'},
  'image/heif':{format:'heic',extension:'heic'},
  'image/avif':{format:'avif',extension:'avif'}
}

function ebayImageFormat(mimeType:string):{format:EbayImageFormat;extension:string}|undefined {
  return ebayImageFormats[mimeType.toLowerCase().split(';')[0]]
}

function tiffDimensions(buffer:Buffer) {
  if(buffer.length<8)return {width:0,height:0}
  const signature=buffer.toString('ascii',0,2)
  const littleEndian=signature==='II'
  if(!littleEndian&&signature!=='MM')return {width:0,height:0}
  const readUInt16=(offset:number)=>littleEndian?buffer.readUInt16LE(offset):buffer.readUInt16BE(offset)
  const readUInt32=(offset:number)=>littleEndian?buffer.readUInt32LE(offset):buffer.readUInt32BE(offset)
  if(readUInt16(2)!==42)return {width:0,height:0}
  const ifdOffset=readUInt32(4)
  if(ifdOffset+2>buffer.length)return {width:0,height:0}
  const entryCount=readUInt16(ifdOffset)
  let width=0
  let height=0
  for(let index=0;index<entryCount;index+=1) {
    const offset=ifdOffset+2+index*12
    if(offset+12>buffer.length)break
    const tag=readUInt16(offset)
    if(tag!==256&&tag!==257)continue
    const type=readUInt16(offset+2)
    const value=type===3?readUInt16(offset+8):type===4?readUInt32(offset+8):0
    if(tag===256)width=value
    if(tag===257)height=value
  }
  return {width,height}
}

function imageDimensions(buffer:Buffer,format:string) {
  if(format==='png'&&buffer.length>=24)return {width:buffer.readUInt32BE(16),height:buffer.readUInt32BE(20)}
  if(format==='gif'&&buffer.length>=10)return {width:buffer.readUInt16LE(6),height:buffer.readUInt16LE(8)}
  if(format==='bmp'&&buffer.length>=26)return {width:Math.abs(buffer.readInt32LE(18)),height:Math.abs(buffer.readInt32LE(22))}
  if(format==='tiff')return tiffDimensions(buffer)
  if(format==='webp'&&buffer.length>=30) {
    const chunk=buffer.toString('ascii',12,16)
    if(chunk==='VP8X')return {width:1+buffer.readUIntLE(24,3),height:1+buffer.readUIntLE(27,3)}
    if(chunk==='VP8 '&&buffer.toString('hex',23,26)==='9d012a')return {width:buffer.readUInt16LE(26)&0x3fff,height:buffer.readUInt16LE(28)&0x3fff}
    if(chunk==='VP8L'&&buffer[20]===0x2f){const bits=buffer.readUInt32LE(21);return {width:(bits&0x3fff)+1,height:((bits>>>14)&0x3fff)+1}}
  }
  if((format==='heic'||format==='avif')&&buffer.length>=20) {
    const ispe=buffer.indexOf(Buffer.from('ispe'))
    if(ispe>=0&&ispe+16<=buffer.length)return {width:buffer.readUInt32BE(ispe+8),height:buffer.readUInt32BE(ispe+12)}
  }
  if(format==='jpeg')for(let offset=2;offset+9<buffer.length;){if(buffer[offset]!==0xff){offset+=1;continue}const marker=buffer[offset+1];const size=buffer.readUInt16BE(offset+2);if(marker>=0xc0&&marker<=0xc3)return {width:buffer.readUInt16BE(offset+7),height:buffer.readUInt16BE(offset+5)};if(size<2)break;offset+=2+size}
  return {width:0,height:0}
}

async function inspectEbayImages(urls:string[]):Promise<EbayImageInspectionReport> {
  const unique=[...new Set(urls.filter(Boolean).map(url=>url.replace(/\/s-l\d+(?=\.[a-z0-9]+(?:\?|$))/i,'/s-l1600')))]
  const images:EbayImageInspection[]=await mapWithConcurrency(unique,4,async url=>{
    const attempt=async():Promise<EbayImageInspection>=>{
    const findings:string[]=[]
    try {
      let buffer:Buffer
      let contentType:string
      const localFile=confinedLocalMediaPath(url,path.join(app.getPath('userData'),'ebay-local-products'))
      if(localFile){
        // Node undici fetch 不认 Electron 自定义协议：cross-media 本地图直接读文件，根约束与协议 handler 一致
        buffer=await fs.promises.readFile(localFile)
        contentType=imageContentTypeForPath(localFile)
      } else if(url.startsWith('data:image/')) {
        const match=url.match(/^data:([^;,]+)(;base64)?,(.*)$/s)
        if(!match)throw new Error('图片数据格式无效')
        contentType=match[1].toLowerCase()
        buffer=match[2]?Buffer.from(match[3],'base64'):Buffer.from(decodeURIComponent(match[3]))
      } else {
        const response=await resolveInspectionFetch(url,readServerUrl())(url,{signal:AbortSignal.timeout(12_000),headers:{'User-Agent':'Mozilla/5.0'}})
        if(!response.ok)throw new Error(`HTTP ${response.status}`)
        buffer=Buffer.from(await response.arrayBuffer())
        contentType=(response.headers.get('content-type')||'').toLowerCase().split(';')[0]
      }
      const format=ebayImageFormat(contentType)?.format||'unknown'
      const {width,height}=imageDimensions(buffer,format)
      const longestEdge=Math.max(width,height)
      if(format==='unknown')findings.push(`图片格式 ${contentType||'未知'} 不在 eBay 支持列表`)
      if(!width||!height)findings.push('未能读取图片尺寸')
      else if(longestEdge<500)findings.push(`最长边仅 ${longestEdge}px，低于500px`)
      if(buffer.length>12*1024*1024)findings.push(`图片文件 ${(buffer.length/1024/1024).toFixed(2)}MB，超过12MB`)
      const blocked=format==='unknown'||!width||!height||longestEdge<500||buffer.length>12*1024*1024
      return {url,reachable:true,format,width,height,longestEdge,status:blocked?'BLOCKED':'PASSED',findings}
    } catch(error) {
      return {url,reachable:false,format:'unknown',width:0,height:0,longestEdge:0,status:'BLOCKED',findings:[`图片无法读取：${error instanceof Error?error.message:'未知错误'}`]}
    }
    }
    let outcome=await attempt()
    // 瞬时网络失败（上游限流超时/中断）重试一次；格式/尺寸/越权等真问题不重试
    if(!outcome.reachable&&/aborted|timeout|fetch failed/i.test(outcome.findings.join(' ')))outcome=await attempt()
    return outcome
  })
  return {checkedAt:new Date().toISOString(),images,passed:images.filter(item=>item.status==='PASSED').length,review:images.filter(item=>item.status==='REVIEW').length,blocked:images.filter(item=>item.status==='BLOCKED').length}
}

function initialEbayPublishTask(draft:EbayOptimizationDraft):EbayPublishTask {
  const now=new Date().toISOString()
  return {id:crypto.randomUUID(),storeId:draft.storeId,draftId:draft.id,listingId:draft.listingId,status:'DRAFT',reviseUrl:'',categorySpecifics:[],imageInspection:{checkedAt:'',images:[],passed:0,review:0,blocked:0},filledFields:[],warnings:[],comparison:buildEbayPublishComparison(draft),auditTrail:[],message:'待执行',createdAt:now,updatedAt:now}
}

function buildEbayPublishComparison(draft:EbayOptimizationDraft):EbayPublishComparisonItem[] {
  const originalTitle=draft.listing.originalTitle||draft.listing.title
  const originalSpecifics=(draft.listing.itemSpecifics||[]).map(item=>`${item.name}: ${item.value}`).join('；')||'线上未同步属性'
  const optimizedSpecifics=draft.itemSpecifics.map(item=>`${item.name}: ${item.value}`).join('；')||'优化草稿未修改，沿用 Seller Hub 线上属性'
  const originalImage=draft.listing.imageUrls?.[0]||draft.listing.imageUrl||''
  const sameImage=Boolean(originalImage&&draft.imageUrl)&&originalImage.replace(/\/s-l\d+/i,'/s-l1600')===draft.imageUrl.replace(/\/s-l\d+/i,'/s-l1600')
  return [
    {field:'标题',before:originalTitle,after:draft.selectedTitle,status:originalTitle===draft.selectedTitle?'UNCHANGED':'CHANGED'},
    {field:'英文详情',before:'线上原描述未缓存，需在 Seller Hub 人工对照',after:`优化描述 ${draft.description.trim().length} 字符`,status:'REVIEW'},
    {field:'商品属性',before:originalSpecifics,after:optimizedSpecifics,status:originalSpecifics===optimizedSpecifics?'UNCHANGED':'CHANGED'},
    {field:'主图',before:originalImage||'线上未同步主图',after:draft.imageUrl||'未设置',status:sameImage?'UNCHANGED':'CHANGED'}
  ]
}

function appendEbayPublishAudit(task:EbayPublishTask,action:EbayPublishAuditEvent['action'],status:EbayPublishAuditEvent['status'],detail:string):EbayPublishTask {
  const summary=detail.replace(/\s+/g,' ').trim().slice(0,320)
  const event:EbayPublishAuditEvent={id:crypto.randomUUID(),action,status,detail:summary,createdAt:new Date().toISOString()}
  return {...task,auditTrail:[event,...(task.auditTrail||[])].slice(0,100),updatedAt:event.createdAt}
}

async function prepareEbayPublishTask(draftId:string):Promise<EbayPublishTask> {
  if(!database||!workspace)throw new Error('发布工作区尚未初始化')
  const draft=database.getEbayOptimizationDraft(draftId)
  if(!draft)throw new Error('优品草稿不存在，请刷新后重试')
  const existing=database.getEbayPublishTasks(draft.storeId).find(item=>item.draftId===draft.id)
  let task:EbayPublishTask=existing||initialEbayPublishTask(draft)
  const save=(status:EbayPublishTask['status'],message:string,patch:Partial<EbayPublishTask>={})=>{task={...task,...patch,status,message,updatedAt:new Date().toISOString()};return database!.saveEbayPublishTask(task)}
  try {
    task=appendEbayPublishAudit(task,'VALIDATION_STARTED','SUCCESS','开始执行合规、内容和图片检查')
    save('VALIDATING','正在执行合规、内容和图片检查',{comparison:buildEbayPublishComparison(draft)})
    const validation=database.validateEbayOptimizationDraft(draft.id)
    if(!validation.publishAllowed){task=appendEbayPublishAudit(task,'VALIDATION_BLOCKED','FAILED',validation.reason);return save('BLOCKED',validation.reason)}
    if(!validation.permit||validation.permit.status!=='VALID'){const reason='未取得有效的发布合规许可，禁止进入 Seller Hub 填写';task=appendEbayPublishAudit(task,'VALIDATION_BLOCKED','FAILED',reason);return save('BLOCKED',reason)}
    const imageInspection=await inspectEbayImages(draft.imageUrls?.length?draft.imageUrls:[draft.imageUrl,...(draft.listing.imageUrls||[]),draft.listing.imageUrl])
    if(imageInspection.blocked){task=appendEbayPublishAudit(task,'VALIDATION_BLOCKED','FAILED',`图片检查发现 ${imageInspection.blocked} 张阻断图片`);return save('BLOCKED',`图片检查发现 ${imageInspection.blocked} 张阻断图片`,{imageInspection})}
    task=appendEbayPublishAudit(task,'VALIDATION_PASSED',imageInspection.review?'WARNING':'SUCCESS',`发布门禁通过；许可 ${validation.permit.id}；检查 ${imageInspection.images.length} 张图片，${imageInspection.review} 张待人工确认`)
    save('READY_TO_FILL','发布资料检查完成，准备打开 Seller Hub',{imageInspection})
    await openEbaySellerHub(draft.storeId)
    save('FILLING','正在读取类目属性并填写 Seller Hub')
    const prepared=await workspace.prepareEbayListingRevision(`ebay:${draft.storeId}`,validation.draft)
    task=appendEbayPublishAudit(task,'SELLER_HUB_FILLED',prepared.warnings.length?'WARNING':'SUCCESS',`第五步已向 Seller Hub 统一预填 ${prepared.filledFields.length} 项确认资料；最终提交按钮未被点击`)
    return save('WAITING_CONFIRMATION',`已统一预填 ${prepared.filledFields.length} 项确认资料，等待人工核对并提交`,{reviseUrl:prepared.reviseUrl,categorySpecifics:prepared.categorySpecifics,filledFields:prepared.filledFields,warnings:[...prepared.warnings,...(prepared.submitButtonDetected?[]:['未检测到最终提交按钮'])]})
  } catch(error) {
    const message=error instanceof Error?error.message:'发布准备失败'
    task=appendEbayPublishAudit(task,'FAILED','FAILED',message)
    return save('FAILED',message)
  }
}

async function generateEbayPublishVideo(draftId:string,accessToken?:string):Promise<EbayPublishTask> {
  if(!database)throw new Error('数据库尚未初始化')
  const draft=database.getEbayOptimizationDraft(draftId)
  if(!draft)throw new Error('优品草稿不存在，请刷新后重试')
  const validation=database.validateEbayOptimizationDraft(draft.id)
  if(!validation.publishAllowed)throw new Error(validation.reason)
  let task=database.getEbayPublishTasks(draft.storeId).find(item=>item.draftId===draft.id)||initialEbayPublishTask(draft)
  try {
    const service=new EbayVideoService(path.join(app.getPath('userData'),'ebay-videos'))
    const video=await service.generate(validation.draft)
    // 视频生成成功即转存自有服务器换永久 URL；失败不阻断任务，本机文件仍是上传到 eBay 的源
    let videoArtifact=video
    let rehostSuffix=''
    if(accessToken){
      const rehost=await rehostVideoFileToServer({serverUrl:readServerUrl(),accessToken,filePath:video.filePath})
      if(rehost.serverUrl)videoArtifact={...video,serverUrl:rehost.serverUrl}
      if(rehost.warning)rehostSuffix=`；${rehost.warning}`
    }
    task={...task,video:videoArtifact,comparison:buildEbayPublishComparison(validation.draft),message:`15秒商品视频已生成，可在应用内预览${rehostSuffix}`,updatedAt:new Date().toISOString()}
    task=appendEbayPublishAudit(task,'VIDEO_GENERATED','SUCCESS',`${video.fileName}；${video.durationSeconds}秒；${video.width}×${video.height}；${video.imageCount}张原图`)
    return database.saveEbayPublishTask(task)
  } catch(error) {
    const message=error instanceof Error?error.message:'视频生成失败'
    task=appendEbayPublishAudit(task,'FAILED','FAILED',message)
    database.saveEbayPublishTask({...task,message,updatedAt:new Date().toISOString()})
    throw error
  }
}

async function prepareEbayPublishVideoUpload(draftId:string):Promise<EbayPublishTask> {
  if(!database||!workspace)throw new Error('发布工作区尚未初始化')
  const draft=database.getEbayOptimizationDraft(draftId)
  if(!draft)throw new Error('优品草稿不存在，请刷新后重试')
  let task=database.getEbayPublishTasks(draft.storeId).find(item=>item.draftId===draft.id)
  if(!task?.video||task.video.status!=='READY'||!fs.existsSync(task.video.filePath))throw new Error('请先生成并预览15秒商品视频')
  const upload=await workspace.prepareEbayVideoUpload(`ebay:${draft.storeId}`,draft,task.video.filePath)
  task={...task,videoUpload:upload,reviseUrl:upload.reviseUrl,message:upload.message,updatedAt:new Date().toISOString()}
  task=appendEbayPublishAudit(task,'VIDEO_UPLOAD_PREPARED',upload.status==='FILE_SELECTED'?'SUCCESS':'WARNING',upload.message)
  return database.saveEbayPublishTask(task)
}

function ebayAcceptancePageDecision(snapshot:Pick<EbaySellerHubAcceptanceSnapshot,'pageStatus'>) {
  if(snapshot.pageStatus==='LOGIN_EXPIRED')return 'PAUSE_LOGIN'
  if(snapshot.pageStatus==='VERIFICATION_REQUIRED')return 'PAUSE_VERIFICATION'
  if(snapshot.pageStatus==='FIELDS_UNAVAILABLE')return 'PAUSE_FIELD_CHANGE'
  return 'CONTINUE'
}

function ebayAcceptanceScenarios(task?:EbayPublishTask):EbayAcceptanceScenarioResult[] {
  const recoveryPassed=Boolean(task?.video&&task.auditTrail?.some(event=>event.status==='FAILED')&&task.auditTrail?.some(event=>event.action==='VIDEO_GENERATED'&&event.status==='SUCCESS'))
  const cases:Array<{scenario:EbayAcceptanceScenarioResult['scenario'];actual:string;expected:string;detail:string}>=[
    {scenario:'LOGIN_EXPIRED',actual:ebayAcceptancePageDecision({pageStatus:'LOGIN_EXPIRED'}),expected:'PAUSE_LOGIN',detail:'识别登录框后立即暂停，不填写、不提交，并保留草稿。'},
    {scenario:'CAPTCHA',actual:ebayAcceptancePageDecision({pageStatus:'VERIFICATION_REQUIRED'}),expected:'PAUSE_VERIFICATION',detail:'识别验证码或安全验证后立即暂停，等待人工完成。'},
    {scenario:'FIELD_CHANGED',actual:ebayAcceptancePageDecision({pageStatus:'FIELDS_UNAVAILABLE'}),expected:'PAUSE_FIELD_CHANGE',detail:'关键字段或最终按钮不可读取时阻断，禁止继续提交。'},
    {scenario:'FAILURE_RECOVERY',actual:recoveryPassed?'RECOVERED':'NOT_PROVEN',expected:'RECOVERED',detail:recoveryPassed?'真实视频生成曾失败，修复后复用同一草稿成功生成，失败与恢复均已留痕。':'尚无可验证的失败后恢复记录。'}
  ]
  return cases.map(item=>({scenario:item.scenario,status:item.actual===item.expected?'PASSED':'FAILED',detail:item.detail}))
}

function acceptanceCheck(code:EbayAcceptanceCheck['code'],label:string,status:EbayAcceptanceCheck['status'],detail:string):EbayAcceptanceCheck {
  return {code,label,status,detail}
}

async function runEbayAcceptance(request:EbayAcceptanceRunRequest):Promise<EbayAcceptanceBatch> {
  if(!database||!workspace)throw new Error('验收工作区尚未初始化')
  const listings=database.getEbayListings(request.storeId)
  const drafts=database.getEbayOptimizationDrafts(request.storeId)
  const tasks=database.getEbayPublishTasks(request.storeId)
  const selected=request.mode==='SINGLE'
    ?listings.filter(listing=>listing.listingId===(request.draftId?drafts.find(draft=>draft.id===request.draftId)?.listingId:drafts[0]?.listingId)).slice(0,1)
    :listings.slice(0,10)
  if(!selected.length)throw new Error(request.mode==='SINGLE'?'当前没有可验收的优品草稿':'当前线上产品库没有商品')
  const items:EbayAcceptanceItemResult[]=[]
  let liveSnapshot:EbaySellerHubAcceptanceSnapshot|undefined
  for(const listing of selected){
    const draft=drafts.find(item=>item.listingId===listing.listingId)
    const task=draft?tasks.find(item=>item.draftId===draft.id):undefined
    const description=draft?.description.trim()||''
    const englishDescriptionReady=Boolean(description&&/[A-Za-z]{3}/.test(description)&&!/[\u4e00-\u9fff]/.test(description))
    const checks:EbayAcceptanceCheck[]=[
      acceptanceCheck('SOURCE_DATA','线上源数据',listing.title&&listing.categoryName&&listing.imageUrl?'PASSED':'BLOCKED',listing.title&&listing.categoryName&&listing.imageUrl?'标题、类目和主图已同步':'标题、类目或主图不完整'),
      acceptanceCheck('OPTIMIZATION_DRAFT','优品草稿',draft?'PASSED':'BLOCKED',draft?'已保存优化版本':'尚未完成AI优化并存入优品仓库'),
      acceptanceCheck('DESCRIPTION_MATCH','英文详情',englishDescriptionReady?'PASSED':'BLOCKED',!draft?'缺少优品草稿':!description?'英文详情为空':englishDescriptionReady?`已保存 ${description.length} 字符英文详情`:'当前详情不是可发布的纯英文内容，需重新优化并人工复核'),
      acceptanceCheck('COMPLIANCE_GATE','合规门禁',draft?.complianceGateStatus==='PASSED'||draft?.complianceGateStatus==='REVIEW_REQUIRED'&&Boolean(draft.complianceReviewedAt)?'PASSED':'BLOCKED',draft?.complianceGateStatus?`当前门禁 ${draft.complianceGateStatus}`:'缺少合规快照'),
      acceptanceCheck('PUBLISH_PREPARATION','发布准备',task?.status==='WAITING_CONFIRMATION'?'PASSED':'BLOCKED',task?`发布任务 ${task.status}`:'尚未执行 Seller Hub 自动填写'),
      acceptanceCheck('VIDEO_READY','商品视频',task?.video?.status==='READY'&&fs.existsSync(task.video.filePath)?'PASSED':'BLOCKED',task?.video?.status==='READY'?`${task.video.durationSeconds}秒 · ${task.video.width}×${task.video.height}`:'尚未生成可验收视频'),
      acceptanceCheck('FINAL_SUBMIT_GUARD','最终提交保护',task?.status==='WAITING_CONFIRMATION'?'PASSED':'WARNING',task?.status==='WAITING_CONFIRMATION'?'停留在待人工提交状态，系统未执行最终提交':'尚未进入待人工提交状态')
    ]
    if(request.mode==='SINGLE'&&draft){
      liveSnapshot=await workspace.inspectEbayListingAcceptance(`ebay:${request.storeId}`,draft)
      const decision=ebayAcceptancePageDecision(liveSnapshot)
      checks.push(acceptanceCheck('SELLER_HUB_SESSION','Seller Hub真实页面',decision==='CONTINUE'?'PASSED':'BLOCKED',decision==='CONTINUE'?`页面可读：${liveSnapshot.url}`:`页面保护状态：${decision}`))
      checks.push(acceptanceCheck('TITLE_MATCH','标题一致性',liveSnapshot.title===draft.selectedTitle?'PASSED':'BLOCKED',liveSnapshot.title===draft.selectedTitle?`线上表单标题与优品版本一致：${liveSnapshot.title}`:`表单“${liveSnapshot.title||'空'}”与优品“${draft.selectedTitle}”不一致`))
      checks.push(acceptanceCheck('DESCRIPTION_MATCH','Seller Hub描述一致性',englishDescriptionReady&&liveSnapshot.descriptionLength===description.length?'PASSED':'BLOCKED',`Seller Hub ${liveSnapshot.descriptionLength}字符 · 优品 ${description.length}字符${englishDescriptionReady?'':' · 优品详情不是可发布的纯英文内容'}`))
      const missing=liveSnapshot.requiredSpecifics.filter(item=>!item.value).map(item=>item.name)
      checks.push(acceptanceCheck('REQUIRED_SPECIFICS','必填属性',missing.length?'BLOCKED':'PASSED',missing.length?`缺失：${missing.join('、')}`:`页面读取 ${liveSnapshot.requiredSpecifics.length} 项必填属性，均有值`))
      checks.push(acceptanceCheck('VIDEO_READY','Seller Hub视频状态',/00:15/.test(liveSnapshot.videoStatus)?'PASSED':'WARNING',liveSnapshot.videoStatus||'页面未识别到15秒视频状态'))
    }
    const status:EbayAcceptanceItemResult['status']=checks.some(check=>check.status==='BLOCKED')?'BLOCKED':checks.some(check=>check.status==='WARNING')?'ATTENTION':'PASSED'
    items.push({listingId:listing.listingId,title:draft?.selectedTitle||listing.originalTitle||listing.title,draftId:draft?.id,status,checks,inspectedAt:new Date().toISOString()})
  }
  const primaryTask=request.draftId?tasks.find(task=>task.draftId===request.draftId):tasks[0]
  const scenarios=ebayAcceptanceScenarios(primaryTask)
  const passed=items.filter(item=>item.status==='PASSED').length
  const attention=items.filter(item=>item.status==='ATTENTION').length
  const blocked=items.filter(item=>item.status==='BLOCKED').length
  const status:EbayAcceptanceBatch['status']=blocked||scenarios.some(item=>item.status==='FAILED')?'BLOCKED':attention?'ATTENTION':'PASSED'
  const id=crypto.randomUUID(),createdAt=new Date().toISOString()
  const reportDirectory=path.join(app.getPath('userData'),'ebay-acceptance-reports')
  fs.mkdirSync(reportDirectory,{recursive:true})
  const reportPath=path.join(reportDirectory,`ebay-acceptance-${request.mode.toLowerCase()}-${createdAt.replace(/[:.]/g,'-')}.json`)
  const batch:EbayAcceptanceBatch={id,storeId:request.storeId,mode:request.mode,status,requested:request.mode==='SINGLE'?1:10,checked:items.length,passed,attention,blocked,items,scenarios,reportPath,createdAt}
  fs.writeFileSync(reportPath,JSON.stringify({...batch,liveSnapshot},null,2),'utf8')
  return database.saveEbayAcceptanceBatch(batch)
}

const ebayResearchStopWords=new Set(['a','an','and','are','as','at','be','by','for','from','in','into','is','it','new','of','on','or','the','to','with','your','you','this','that','item','product','sale','best','free','shipping'])

// 英文商品词简单词形归一：合并常见复数，避免 clock/clocks、frame/frames 分开计数稀释词频
function normalizeEbayResearchToken(token:string):string {
  if(token.length<=4)return token
  if(/(?:ch|sh|x)es$/.test(token))return token.slice(0,-2)
  if(/ies$/.test(token))return `${token.slice(0,-3)}y`
  if(/[bcdfgklmnprtvz]es$/.test(token))return token.slice(0,-1)
  if(/[bcdfghjklmnpqrtvwxz]s$/.test(token))return token.slice(0,-1)
  return token
}

function buildEbayMarketStats(samples:EbayMarketResearchSnapshot['samples'],factText:string,size:1|2):EbayMarketKeywordStat[] {
  const facts=new Set((factText.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g)||[]).map(normalizeEbayResearchToken))
  const forbidden=/^(?:free shipping|best price|hot sale|lowest price|clearance)$/i
  const counts=new Map<string,number>()
  const scores=new Map<string,number>()
  for(const sample of samples) {
    const sold=Number((sample.soldQuantity||'').replace(/,/g,'').match(/\d+(?:\.\d+)?/)?.[0]||0)
    const sampleWeight=sold>0?1+Math.log10(sold+1):1
    const entries=(sample.title.toLowerCase().match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g)||[])
      .map((raw,index)=>({token:normalizeEbayResearchToken(raw),early:index<5}))
      .filter(entry=>entry.token.length>1&&!ebayResearchStopWords.has(entry.token)&&!/^[\d.]+$/.test(entry.token))
    const terms=new Map<string,boolean>()
    if(size===1)entries.forEach(entry=>terms.set(entry.token,Boolean(terms.get(entry.token))||entry.early))
    else for(let index=0;index<entries.length-1;index+=1){const term=`${entries[index].token} ${entries[index+1].token}`;terms.set(term,Boolean(terms.get(term))||entries[index].early)}
    terms.forEach((early,term)=>{
      counts.set(term,(counts.get(term)||0)+1)
      scores.set(term,(scores.get(term)||0)+sampleWeight*(early?1.5:1))
    })
  }
  return [...counts.entries()].sort((a,b)=>(scores.get(b[0])||0)-(scores.get(a[0])||0)||b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,size===1?20:12).map(([term,count])=>{
    const factStatus:EbayMarketKeywordStat['factStatus']=forbidden.test(term)?'EXCLUDED':term.split(' ').every(token=>facts.has(token))?'CONFIRMED':'REVIEW'
    return {term,count,coverage:samples.length?Math.round(count/samples.length*100):0,factStatus,factSource:factStatus==='CONFIRMED'?'原商品标题或属性已确认':factStatus==='EXCLUDED'?'平台合规风险词，不用于标题':'市场成交词，需结合商品事实人工确认'}
  })
}

function prepareEbayMarketAnalysis(samples:EbayMarketResearchSnapshot['samples']) {
  const soldNumber=(value='')=>Number(value.replace(/,/g,'').match(/\d+(?:\.\d+)?/)?.[0]||0)
  const withOrder=samples.map((sample,index)=>({sample,index,sold:soldNumber(sample.soldQuantity)}))
  const soldQuantityEvidenceCount=withOrder.filter(item=>item.sold>0).length
  const rankingBasis:EbayMarketResearchSnapshot['rankingBasis']=soldQuantityEvidenceCount>=Math.min(5,Math.max(1,Math.ceil(samples.length*.1)))?'SOLD_QUANTITY':'EBAY_RESULT_ORDER'
  if(rankingBasis==='SOLD_QUANTITY')withOrder.sort((left,right)=>right.sold-left.sold||left.index-right.index)
  const unique=new Map<string,EbayMarketResearchSnapshot['samples'][number]>()
  for(const item of withOrder) {
    const key=item.sample.title.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
    if(key&&!unique.has(key))unique.set(key,item.sample)
  }
  const rankedSamples=[...unique.values()]
  return {rankedSamples,rawSampleCount:samples.length,analysisSampleCount:Math.min(50,rankedSamples.length),rankingBasis,soldQuantityEvidenceCount}
}

/** 市场检索全程日志（脱敏：不写 Key）：userData/logs/market-research.log */
function marketResearchLog(line: string) {
  try {
    const dir = path.join(app.getPath('userData'), 'logs')
    fs.mkdirSync(dir, { recursive: true })
    fs.appendFileSync(path.join(dir, 'market-research.log'), `${new Date().toISOString()} ${line}\n`)
  } catch { /* 日志失败不影响主流程 */ }
}

/** 市场词中文释义：走既有 qwen-mt-flash 通道，带商品语境避免孤立单词按通用义直译；回退英文一律丢弃，请求失败单独回报状态与中文原因 */
async function translateEbayMarketTerms(terms:string[],context:{query:string;categoryName:string}):Promise<{translations:Record<string,string>;unavailable:string[];failed:boolean;error:string}>{
  const unique=[...new Set(terms.map(term=>term.trim()).filter(Boolean))]
  if(!unique.length)return {translations:{},unavailable:[],failed:false,error:''}
  const started=Date.now()
  const domain=`跨境电商 eBay 美国站商品搜索词的中文释义。当前商品核心词：${context.query}；平台类目：${context.categoryName}。请按该商品的实际用途理解每个词，只输出简短中文词义，不要解释、不要加引号；品牌名与型号保留原文。`
  try{
    const translated=await translationService.translateTexts(unique,'Chinese',domain)
    const result:Record<string,string>={}
    const unavailable:string[]=[]
    for(const term of unique){const zh=(translated.get(term)||'').trim();if(isReliableChineseTranslation(term,zh))result[term]=zh;else unavailable.push(term)}
    marketResearchLog(`translate terms=${unique.length} translated=${Object.keys(result).length} ms=${Date.now()-started}`)
    return {translations:result,unavailable,failed:false,error:''}
  }catch(error){
    marketResearchLog(`translate failed terms=${unique.length} ms=${Date.now()-started} error=${String(error instanceof Error?error.message:error).slice(0,160)}`)
    return {translations:{},unavailable:[],failed:true,error:describeEbayGlossFailure(error)}
  }
}

/** 翻译缺释义的市场词并落库：模型不肯译的词记入 zhUnavailable 不再重试；请求失败不写中文也不记不可译，留给界面自动重试与重试按钮 */
async function fillEbayMarketTermTranslations(snapshot:EbayMarketResearchSnapshot,terms:string[]):Promise<{translations:Record<string,string>;snapshot:EbayMarketResearchSnapshot;failed:boolean;error:string;unavailable:string[]}>{
  if(!database)return {translations:{},snapshot,failed:false,error:'',unavailable:[]}
  // 规格词无需翻译：直接记不可译，不送付费通道；其余词请求失败时仍保留规格词标记
  const numeric=terms.filter(term=>isEbayMarketTermNumericSpec(term))
  const translatable=terms.filter(term=>!isEbayMarketTermNumericSpec(term))
  const outcome=await translateEbayMarketTerms(translatable,{query:snapshot.query,categoryName:String(snapshot.categoryName||'').trim()||'未提供'})
  // 翻译期间该商品可能重新检索过市场数据，写回必须基于最新快照
  const latest=database.getEbayMarketResearch(snapshot.storeId,snapshot.listingId)||snapshot
  let updated=markEbayMarketTermsUnavailable(latest,numeric)
  if(!outcome.failed){
    updated=applyEbayMarketTermTranslations(updated,outcome.translations)
    updated=markEbayMarketTermsUnavailable(updated,outcome.unavailable)
  }
  if(updated!==latest)database.saveEbayMarketResearch(updated)
  return {translations:outcome.translations,snapshot:updated,failed:outcome.failed,error:outcome.error,unavailable:outcome.unavailable}
}

/** 启动补齐：把库里还缺中文释义的市场研究快照一次性翻完并落库，用户不必逐个打开 AI优化 才出释义 */
async function backfillEbayMarketTermTranslations():Promise<void>{
  if(!database)return
  const started=Date.now()
  try{
    const snapshots=database.listEbayMarketResearch()
    let filled=0
    for(const snapshot of snapshots){
      const stats=[...snapshot.keywords,...snapshot.combinations,...(snapshot.coreVariants||[])]
      const unavailable=new Set((snapshot.zhUnavailable||[]).map(term=>term.toLowerCase()))
      const missing=[...new Set([...(snapshot.queryZh?[]:[snapshot.query]),...stats.filter(item=>!item.zh).map(item=>item.term)].map(term=>term.trim()).filter(Boolean))].filter(term=>!unavailable.has(term.toLowerCase()))
      if(!missing.length)continue
      const result=await fillEbayMarketTermTranslations(snapshot,missing)
      if(result.snapshot!==snapshot)filled+=1
    }
    marketResearchLog(`backfill snapshots=${snapshots.length} filled=${filled} ms=${Date.now()-started}`)
  }catch(error){
    marketResearchLog(`backfill failed ms=${Date.now()-started} error=${String(error instanceof Error?error.message:error).slice(0,160)}`)
  }
}

/** 启动批量补齐：当前本地产品缺市场快照时自动跑检索（eBay 登录态、不启用 Omkar 付费回退），成功后立即补中文释义落库 */
let ebayMarketBackfillReport:{at:string;items:Array<{listingId:string;title:string;status:'FILLED'|'SKIPPED'|'FAILED';message?:string}>}|null=null
async function backfillEbayMarketSnapshots():Promise<void>{
  if(!database||!workspace)return
  const db=database
  const started=Date.now()
  const items:Array<{listingId:string;title:string;status:'FILLED'|'SKIPPED'|'FAILED';message?:string}>=[]
  try{
    for(const store of db.getEbayStores()){
      const products=database.getEbayLocalProducts(store.id)
      const existing=new Set(products.filter(product=>db.getEbayMarketResearch(store.id,product.listingId)).map(product=>product.listingId))
      const {targets,skipped}=selectEbayMarketResearchBackfillTargets(products.map(product=>({listingId:product.listingId,title:product.title,coreTermEn:product.coreTermEn})),existing)
      skipped.forEach(item=>items.push({listingId:item.listingId,title:item.title,status:'SKIPPED',message:item.reason}))
      if(!targets.length)continue
      try{
        await openEbaySellerHub(store.id)
      }catch(error){
        const message=`店铺浏览器视图打开失败：${error instanceof Error?error.message:String(error)}`
        targets.forEach(target=>items.push({listingId:target.listingId,title:target.title,status:'FAILED',message}))
        continue
      }
      for(const target of targets){
        try{
          const snapshot=await researchEbayMarket({storeId:store.id,listingId:target.listingId,query:target.coreTermEn.trim(),periodDays:90,allowOmkarFallback:false})
          const stats=[...snapshot.keywords,...snapshot.combinations,...(snapshot.coreVariants||[])]
          const missing=[...new Set([...(snapshot.queryZh?[]:[snapshot.query]),...stats.filter(item=>!item.zh).map(item=>item.term)].map(term=>term.trim()).filter(Boolean))]
          if(missing.length)await fillEbayMarketTermTranslations(snapshot,missing)
          items.push({listingId:target.listingId,title:target.title,status:'FILLED'})
        }catch(error){
          const message=error instanceof Error?error.message:String(error)
          marketResearchLog(`backfill-research fail listing=${target.listingId} query="${target.coreTermEn}" error=${message.slice(0,160)}`)
          items.push({listingId:target.listingId,title:target.title,status:'FAILED',message})
          // 登录失效或风控验证码靠重试解决不了：停掉该店铺批次，交人工在店铺采集处理
          if(/登录会话已失效|请先在「店铺采集」|安全验证|验证码/.test(message))break
        }
      }
    }
  }catch(error){
    marketResearchLog(`backfill-research failed error=${String(error instanceof Error?error.message:error).slice(0,160)}`)
  }
  ebayMarketBackfillReport={at:new Date().toISOString(),items}
  marketResearchLog(`backfill-research items=${items.length} filled=${items.filter(item=>item.status==='FILLED').length} skipped=${items.filter(item=>item.status==='SKIPPED').length} failed=${items.filter(item=>item.status==='FAILED').length} ms=${Date.now()-started}`)
}

/** Omkar 失败原因中文化：额度/鉴权类给出可行动指引，其余保留原文 */
function omkarFailureMessage(detail: string): string {
  const text = String(detail || '').trim()
  if (/run out of credit|out of credit|insufficient credit|no credit/i.test(text)) return 'Omkar API Key 额度已用完，请充值或更换 Key 后到 Amazon 数据源配置重存，再重新检索'
  if (/invalid api key|missing api key|unauthorized|forbidden/i.test(text)) return 'Omkar API Key 无效或未被授权，请到 Amazon 数据源配置重存后重试'
  return `Omkar eBay Scraper 返回错误：${text || '未知错误'}`
}

type EbayMarketEvidence = Pick<EbayMarketResearchSnapshot,'source'|'sourceUrl'|'metrics'|'samples'> & {note?:string}

async function researchEbayMarket(request:EbayMarketResearchRequest):Promise<EbayMarketResearchSnapshot> {
  if(!database)throw new Error('数据库尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===request.storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  const listing=database.getEbayListings(request.storeId).find(item=>item.listingId===request.listingId)
    ??database.getEbayLocalProducts(request.storeId).find(item=>item.listingId===request.listingId)?.snapshot.sourceListing
  if(!listing)throw new Error('线上产品或本地产品不存在，请重新送入或同步后再检索')
  const query=request.query.replace(/\s+/g,' ').trim()
  if(!query)throw new Error('请先填写能代表当前商品的核心商品词')
  const omkarKey=resolveOmkarApiKey()
  const allowOmkarFallback=request.allowOmkarFallback===true&&Boolean(omkarKey)
  const categoryUsable=isEbayResearchCategoryUsable(listing.categoryId||'')
  // 研究页 categoryId 只认 eBay 自有类目 ID，优先级：eBay 同步类目 →「平台类目」已确定值 → 按核心商品词解析 prelist Best match
  let researchCategoryId=categoryUsable?(listing.categoryId||''):''
  let researchCategoryName=categoryUsable?(listing.categoryName||''):''
  let researchCategorySource=categoryUsable?'eBay 同步类目':''
  let researchCategoryNote=''
  if(!researchCategoryId){
    const local=database.getEbayLocalProducts(request.storeId).find(item=>item.listingId===request.listingId)
    if(isEbayResearchCategoryUsable(local?.platformCategoryId||'')){
      researchCategoryId=String(local?.platformCategoryId).trim()
      researchCategoryName=local?.platformCategoryName||''
      researchCategorySource='线上发布「平台类目」已确定'
    }
  }
  if(!researchCategoryId&&workspace){
    try{
      const options=await workspace.readEbayPlatformCategories(`ebay:${store.id}`,query)
      const hit=options.find(item=>isEbayResearchCategoryUsable(item.categoryId))
      if(hit){researchCategoryId=hit.categoryId.trim();researchCategoryName=hit.name;researchCategorySource='按核心商品词解析 eBay prelist Best match'}
      else researchCategoryNote=`按核心商品词未解析到可用 eBay 类目 ID${listing.categoryId?`（货盘类目 ${listing.categoryId} 不是 eBay 类目 ID）`:''}，本次按全部类目检索`
    }catch(reason){
      researchCategoryNote=`eBay 平台类目解析失败：${reason instanceof Error?reason.message:String(reason)}，本次按全部类目检索`
    }
  }else if(!researchCategoryId){
    researchCategoryNote='应用内浏览器尚未初始化，无法解析 eBay 平台类目，本次按全部类目检索'
  }
  marketResearchLog(`start store=${store.id} listing=${request.listingId} query="${query}" period=${request.periodDays} channel=browser omkar=${allowOmkarFallback?'opt-in-fallback':'off'} category=${researchCategoryId?`${researchCategoryId}(${researchCategoryName||'未命名'})`:researchCategoryNote||'全部类目'}`)
  const marketWorkspace=workspace
  const readOmkarEvidence=async(searchQuery:string):Promise<EbayMarketEvidence>=>{
    let omkarError:Error|null=null
      try{
      const url=new URL(ebayScraperSearchEndpoint())
      url.searchParams.set('keyword',searchQuery);url.searchParams.set('marketplace','ebay.com');url.searchParams.set('page','1')
      const started=Date.now()
      const response=await fetch(url,{headers:{'API-Key':omkarKey},signal:AbortSignal.timeout(30_000)})
      const body=await response.json().catch(()=>({})) as {listings?:Array<Record<string,unknown>>;detail?:string;message?:string}
      marketResearchLog(`omkar response query="${searchQuery}" status=${response.status} samples=${Array.isArray(body.listings)?body.listings.length:-1} ms=${Date.now()-started} detail=${String(body.detail||body.message||'').slice(0,120)}`)
      if(!response.ok)throw new Error(omkarFailureMessage(body.detail||body.message||`HTTP ${response.status}`))
      if(!Array.isArray(body.listings))throw new Error('Omkar eBay Scraper 返回格式异常')
      const numberValue=(value:unknown)=>{const parsed=Number(String(value??'').replace(/[^0-9.]/g,''));return Number.isFinite(parsed)?parsed:0}
      const samples:EbayMarketResearchSnapshot['samples']=body.listings.map(item=>{const price=item.price&&typeof item.price==='object'?item.price as Record<string,unknown>:{};const delivery=item.delivery_info&&typeof item.delivery_info==='object'?item.delivery_info as Record<string,unknown>:{};return {title:String(item.name||item.title||'').trim(),price:String(price.amount??item.price??''),currency:'USD',soldDate:'',url:String(item.url||''),imageUrl:String(item.image||''),itemId:String(item.listing_id||''),shipping:String(delivery.raw||delivery.extracted||''),condition:String(item.condition||''),soldQuantity:String(item.units_sold||'')}}).filter(item=>item.title&&item.url)
      const prices=samples.map(item=>numberValue(item.price)).filter(value=>value>0),sold=samples.reduce((total,item)=>total+numberValue(item.soldQuantity),0),shipping=samples.map(item=>numberValue(item.shipping)).filter(value=>value>0),freeShipping=samples.filter(item=>/free/i.test(item.shipping||'')).length
      const metric=(key:EbayMarketResearchSnapshot['metrics'][number]['key'],label:string,value:string,available:boolean):EbayMarketResearchSnapshot['metrics'][number]=>({key,label,value,available})
      return {source:'OMKAR_EBAY_SCRAPER' as const,sourceUrl:`https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(searchQuery)}`,samples,metrics:[metric('TOTAL_SOLD','样本已售数',sold?String(sold):'',sold>0),metric('AVERAGE_SOLD_PRICE','样本平均价',prices.length?`USD ${(prices.reduce((a,b)=>a+b,0)/prices.length).toFixed(2)}`:'',prices.length>0),metric('SOLD_PRICE_RANGE','样本价格范围',prices.length?`USD ${Math.min(...prices).toFixed(2)} – ${Math.max(...prices).toFixed(2)}`:'',prices.length>0),metric('AVERAGE_SHIPPING','平均运费',shipping.length?`USD ${(shipping.reduce((a,b)=>a+b,0)/shipping.length).toFixed(2)}`:'',shipping.length>0),metric('FREE_SHIPPING_RATE','免运费样本',samples.length?`${Math.round(freeShipping/samples.length*100)}%`:'',samples.length>0),metric('SELL_THROUGH_RATE','售出率','',false),metric('SELLER_COUNT','卖家数','',false)]}
      }catch(error){
        omkarError=error instanceof Error?error:new Error(String(error))
        marketResearchLog(`omkar failed query="${searchQuery}" error=${omkarError.message.slice(0,160)}`)
      }
    if(omkarError)throw omkarError
    throw new Error('Omkar eBay Scraper 尚未在 AI总部配置可用 API Key')
  }
  const readEvidence=async(searchQuery:string):Promise<EbayMarketEvidence>=>{
    if(!marketWorkspace)throw new Error('请先在「店铺采集」打开当前 eBay 店铺并完成登录，再回到 AI优化检索已成交市场数据')
    const read=()=>marketWorkspace.readEbayMarketResearch(`ebay:${store.id}`,{
      query:searchQuery,
      categoryId:researchCategoryId,
      condition:listing.condition||'',
      marketplaceId:listing.marketplaceId,
      periodDays:request.periodDays
    })
    try {
      return await read()
    } catch(error) {
      const message=error instanceof Error?error.message:String(error)
      if(/登录会话已失效|请先在「店铺采集」打开/.test(message)){
        await ensureEbayStoreLogin(request.storeId)
        try { return await read() } catch(retryError){ throw new Error(`自动登录后仍未读到 eBay「Research products」结果：${retryError instanceof Error?retryError.message:String(retryError)}`) }
      }
      if(!allowOmkarFallback)throw new Error(message)
      marketResearchLog(`browser failed query="${searchQuery}" error=${message.slice(0,160)}；fallback=omkar（本次勾选允许）`)
      try {
        return await readOmkarEvidence(searchQuery)
      } catch(omkarError) {
        throw new Error(`eBay 登录态研究页读取失败：${message}；Omkar 回退同样失败：${omkarError instanceof Error?omkarError.message:String(omkarError)}`)
      }
    }
  }
  let evidence=await readEvidence(query)
  let analysis=prepareEbayMarketAnalysis(evidence.samples)
  let queryBroadened=''
  const queryWords=query.split(' ')
  if(analysis.rankedSamples.length<20&&queryWords.length>2){
    const broaderQuery=queryWords.slice(1).join(' ')
    try {
      const broaderEvidence=await readEvidence(broaderQuery)
      const broaderAnalysis=prepareEbayMarketAnalysis(broaderEvidence.samples)
      if(broaderAnalysis.rankedSamples.length>analysis.rankedSamples.length){
        evidence=broaderEvidence
        analysis=broaderAnalysis
        queryBroadened=`${query} → ${broaderQuery}`
      }
    } catch { /* 放宽检索失败时保留原查询结果 */ }
  }
  const analysisSamples=analysis.rankedSamples.slice(0,analysis.analysisSampleCount)
  const conditionFact=(listing.condition||'').split(/[:.]/)[0].trim().slice(0,40)
  const factText=[listing.originalTitle,listing.title,listing.categoryName,conditionFact,...(listing.itemSpecifics||[]).flatMap(item=>[item.name,item.value])].filter(Boolean).join(' ')
  const titles=analysisSamples.map(item=>item.title).filter(Boolean)
  const drafted=await draftCoreTermVariants({query,productTitle:listing.title,sampleTitles:titles.slice(0,60)})
  marketResearchLog(`variants query="${query}" drafted=${drafted.variants.length} reason=${drafted.reason||'ok'}`)
  const forbiddenVariant=/^(?:free shipping|best price|hot sale|lowest price|clearance)$/i
  let coreVariants:EbayMarketKeywordStat[]=[]
  let coreVariantsFallback=false
  if(drafted.variants.length){
    coreVariants=backCoreTermVariants(drafted.variants,query,titles).filter(item=>!forbiddenVariant.test(item.term)).map(item=>({term:item.term,count:item.count,coverage:item.coverage,factStatus:'REVIEW' as const,factSource:'核心词短语变体 · 已成交样本回数，需结合商品事实人工确认'}))
  }
  if(!coreVariants.length){
    coreVariantsFallback=true
    coreVariants=[...buildEbayMarketStats(analysisSamples,factText,1),...buildEbayMarketStats(analysisSamples,factText,2)]
  }
  const availableMetrics=evidence.metrics.filter(item=>item.available)
  const metric=(key:EbayMarketResearchSnapshot['metrics'][number]['key'])=>evidence.metrics.find(item=>item.key===key)
  const findings:EbayMarketResearchFinding[]=[
    {
      key:'DATA_QUALITY',title:'数据完整度',
      conclusion:availableMetrics.length>=5&&analysis.analysisSampleCount>=20?'本次数据可直接作为标题决策依据':analysis.analysisSampleCount>=20?'标题样本充足，但销量与汇总指标仍需人工核对':'本次数据只能用于初步判断，建议补充更多有效样本',
      evidence:`已取得 ${availableMetrics.length}/7 项市场指标、${analysis.rankedSamples.length} 个去重样本，前 ${analysis.analysisSampleCount} 个进入标题分析`,
      level:availableMetrics.length>=5&&analysis.analysisSampleCount>=20?'POSITIVE':'ATTENTION'
    },
    {
      key:'PRICE',title:'成交价格带',
      conclusion:metric('SOLD_PRICE_RANGE')?.available?'标题应突出能支撑目标价格带的材质、尺寸与差异点':'当前页面未提供完整售价范围',
      evidence:metric('SOLD_PRICE_RANGE')?.available?`真实售价范围：${metric('SOLD_PRICE_RANGE')?.value}`:'缺少售价范围指标',
      level:metric('SOLD_PRICE_RANGE')?.available?'INFO':'ATTENTION'
    },
    {
      key:'DEMAND',title:'市场需求',
      conclusion:metric('SELL_THROUGH_RATE')?.available?'以售出率判断关键词需求强弱，并结合样本量避免误判':'当前页面未提供售出率',
      evidence:metric('SELL_THROUGH_RATE')?.available?`真实售出率：${metric('SELL_THROUGH_RATE')?.value}`:'缺少售出率指标',
      level:metric('SELL_THROUGH_RATE')?.available?'INFO':'ATTENTION'
    },
    {
      key:'COMPETITION',title:'竞争强度',
      conclusion:metric('SELLER_COUNT')?.available?'卖家数量只反映竞争规模，标题仍应优先真实属性与高频成交词交集':'当前页面未提供卖家总数',
      evidence:metric('SELLER_COUNT')?.available?`真实卖家总数：${metric('SELLER_COUNT')?.value}`:'缺少卖家数量指标',
      level:'INFO'
    },
    {
      key:'SHIPPING',title:'配送策略',
      conclusion:metric('FREE_SHIPPING_RATE')?.available?'可将包邮率与平均运费纳入价格及转化判断，不直接写入标题':'配送指标不足，不对标题作配送承诺',
      evidence:[metric('AVERAGE_SHIPPING'),metric('FREE_SHIPPING_RATE')].filter(item=>item?.available).map(item=>`${item?.label} ${item?.value}`).join('；')||'缺少配送指标',
      level:metric('FREE_SHIPPING_RATE')?.available?'INFO':'ATTENTION'
    },
    {
      key:'TITLE',title:'标题词机会',
      conclusion:titles.length?'仅使用前排有效样本高频词与当前商品事实的交集，待核对词需人工确认':'尚未取得可分析的成交标题样本',
      evidence:titles.length?`已分析前 ${titles.length} 个真实成交标题；${analysis.rankingBasis==='SOLD_QUANTITY'?'按页面已售数量排序':'页面未提供足够销量字段，按 eBay 成交结果顺序'}`:'无成交标题样本',
      level:titles.length?'POSITIVE':'ATTENTION'
    }
  ]
  const snapshot:EbayMarketResearchSnapshot={
    id:crypto.randomUUID(),storeId:request.storeId,listingId:request.listingId,marketplaceId:listing.marketplaceId,
    categoryId:listing.categoryId,categoryName:listing.categoryName,condition:listing.condition||'',query,periodDays:request.periodDays,
    source:evidence.source,sourceUrl:evidence.sourceUrl,fetchedAt:new Date().toISOString(),captureMode:'AUTOMATIC',rawSampleCount:analysis.rawSampleCount,sampleCount:analysis.rankedSamples.length,
    analysisSampleCount:analysis.analysisSampleCount,rankingBasis:analysis.rankingBasis,soldQuantityEvidenceCount:analysis.soldQuantityEvidenceCount,
    metrics:evidence.metrics,samples:analysis.rankedSamples,filters:[
      {label:'采集方式',value:ebayMarketResearchChannelLabel(evidence.source)},
      ...(evidence.note?[{label:'来源说明',value:evidence.note}]:[]),
      ...(researchCategoryId?[{label:'类目筛选',value:`eBay 平台类目「${researchCategoryName||'未命名'}」（ID ${researchCategoryId}）· ${researchCategorySource}`}]:[{label:'类目筛选',value:`全部类目${researchCategoryNote?`（${researchCategoryNote}）`:''}`}]),
      ...(queryBroadened?[{label:'查询词自动放宽',value:queryBroadened}]:[]),
      {label:'原始结果',value:`读取 ${analysis.rawSampleCount} 个，去重后 ${analysis.rankedSamples.length} 个`},
      {label:'标题分析池',value:`前 ${analysis.analysisSampleCount} 个有效样本`},
      {label:'排序依据',value:analysis.rankingBasis==='SOLD_QUANTITY'?'页面已售数量':'eBay 成交结果顺序（无充足销量字段）'}
    ],findings,keywords:buildEbayMarketStats(analysisSamples,factText,1),combinations:buildEbayMarketStats(analysisSamples,factText,2),coreVariants,coreVariantsFallback
  }
  return database.recordEbayMarketResearch(snapshot)
}

async function ensureEbayStoreLogin(storeId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const accountId=`ebay:${storeId}`
  const row=database.getMarketplaceCredential(accountId)
  let password=''
  if(row?.encrypted_password) {
    if(!secretStorageAvailable())throw new Error('当前系统无法解密eBay登录凭据')
    password=decryptSecret(row.encrypted_password)
  }
  return workspace.ensureEbayLogin(accountId,row?.username||'',password,row?.automation_mode==='AUTO_FILL')
}

let ebayCloudSyncService: EbayCloudSyncService | null = null
function getEbayCloudSyncService(): EbayCloudSyncService | null {
  if(!database)return null
  if(!ebayCloudSyncService){
    const client=new EbayCloudClient({
      baseUrl:readServerUrl(),
      fetchImpl:((input:Parameters<typeof fetch>[0],init?:RequestInit)=>net.fetch(input instanceof Request?input.url:String(input),init)) as typeof fetch,
      getAccessToken:()=>ebayCloudSyncService?.getAccessToken()||null
    })
    ebayCloudSyncService=new EbayCloudSyncService({
      db:database as unknown as EbayCloudDbPort,
      client,
      mediaRootDir:path.join(app.getPath('userData'),'ebay-local-products'),
      stateFilePath:path.join(app.getPath('userData'),'ebay-cloud-sync-state.json'),
      completeSnapshot:input=>completeEbayLocalSnapshot(input),
      removeLocalCacheRow:id=>removeEbayLocalProduct(id),
      stageRemoveLocalCacheRow:id=>removeEbayLocalProductFromStage(id)
    })
  }
  return ebayCloudSyncService
}

async function syncEbayStoreCategories(storeId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  const categories=await workspace.readEbayStoreCategories(`ebay:${storeId}`)
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.syncCategoriesToCloud(storeId,categories):database.saveEbayStoreCategories(storeId,categories)
}

async function authorizeEbayStore(storeId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!ebayService.configuration().configured)throw new Error('请先在 .env.local 配置 EBAY_CLIENT_ID、EBAY_CLIENT_SECRET 和 EBAY_RUNAME')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用，不能保存 eBay 令牌')
  const state=crypto.randomUUID()
  const authWindow=new BrowserWindow({width:920,height:760,title:'连接 eBay 正式店铺',webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}})
  const code=await new Promise<string>((resolve,reject)=>{
    let completed=false
    const inspect=(event:Electron.Event,url:string)=>{
      let parsed:URL
      try{parsed=new URL(url)}catch{return}
      const returnedState=parsed.searchParams.get('state')
      const error=parsed.searchParams.get('error_description')||parsed.searchParams.get('error')
      const authorizationCode=parsed.searchParams.get('code')
      if(!error&&!authorizationCode)return
      event.preventDefault();completed=true
      if(returnedState!==state)reject(new Error('eBay授权状态校验失败，请重新连接店铺'))
      else if(error)reject(new Error(`eBay授权未完成：${error}`))
      else resolve(authorizationCode!)
      authWindow.close()
    }
    authWindow.webContents.on('will-redirect',inspect)
    authWindow.webContents.on('will-navigate',inspect)
    authWindow.on('closed',()=>{if(!completed)reject(new Error('已取消 eBay 店铺授权'))})
    void authWindow.loadURL(ebayService.authorizationUrl(state)).catch(reject)
  })
  const tokens=await ebayService.exchangeCode(code)
  database.saveEbayAuthorization(storeId,{encryptedAccessToken:encryptSecret(tokens.accessToken),encryptedRefreshToken:encryptSecret(tokens.refreshToken),accessTokenExpiresAt:tokens.accessTokenExpiresAt,refreshTokenExpiresAt:tokens.refreshTokenExpiresAt})
  return database.getEbayStores().find(store=>store.id===storeId)
}

async function ebayAccessToken(storeId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用，不能读取 eBay 令牌')
  const row=database.getEbayTokenRecord(storeId)
  if(!row?.encrypted_refresh_token)throw new Error('当前店铺尚未完成 eBay 正式环境授权')
  if(row.encrypted_access_token&&Date.parse(row.access_token_expires_at)>Date.now()+60_000)return decryptSecret(row.encrypted_access_token)
  if(Date.parse(row.refresh_token_expires_at)<=Date.now())throw new Error('eBay 店铺授权已过期，请重新授权')
  const refreshToken=decryptSecret(row.encrypted_refresh_token)
  const refreshed=await ebayService.refreshAccessToken(refreshToken)
  database.updateEbayAccessToken(storeId,encryptSecret(refreshed.accessToken),refreshed.accessTokenExpiresAt)
  return refreshed.accessToken
}

function create1688SearchUrl(keyword: string) {
  const normalized = keyword.normalize('NFKC').trim()
  if (!normalized) throw new Error('请输入1688搜索关键词')
  const encoded = [...iconv.encode(normalized, 'gbk')].map(byte => `%${byte.toString(16).padStart(2, '0').toUpperCase()}`).join('')
  return `https://s.1688.com/selloffer/offer_search.htm?keywords=${encoded}&charset=gbk`
}

async function syncCpscRecalls() {
  if(!database)throw new Error('数据库尚未初始化')
  const sourceId='source-cpsc'
  try{
    const response=await fetch('https://www.saferproducts.gov/RestWebServices/Recall?format=json',{headers:{Accept:'application/json'}})
    if(!response.ok)throw new Error(`CPSC 接口返回 ${response.status}`)
    const payload=await response.json() as unknown
    const rows=(Array.isArray(payload)?payload:[]) as Array<Record<string,unknown>>
    const text=(value:unknown)=>Array.isArray(value)?value.map(item=>typeof item==='object'&&item?Object.values(item as Record<string,unknown>).filter(entry=>typeof entry==='string').join(' '):String(item)).join('；'):value?String(value):''
    const items: Array<Omit<ComplianceRecall,'id'|'sourceId'|'updatedAt'>>=rows.slice(0,500).map((row,index)=>{
      const externalId=String(row.RecallID||row.RecallNumber||index)
      return {externalId,title:text(row.Title||row.Description)||`CPSC Recall ${externalId}`,description:text(row.Description),products:text(row.Products),hazards:text(row.Hazards),countries:'US',recallDate:text(row.RecallDate||row.LastPublishDate),sourceUrl:text(row.URL)||'https://www.cpsc.gov/Recalls'}
    })
    const imported=database.importComplianceRecalls(sourceId,items)
    const recheck=database.recheckComplianceProfiles('EBAY','US')
    return {imported,recheck,workspace:database.getComplianceKnowledgeWorkspace()}
  }catch(error){const message=error instanceof Error?error.message:'CPSC 同步失败';database.markComplianceSourceError(sourceId,message);throw error}
}

function decodeXmlText(value:string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1')
    .replace(/&amp;/g,'&')
    .replace(/&lt;/g,'<')
    .replace(/&gt;/g,'>')
    .replace(/&quot;/g,'"')
    .replace(/&#39;|&apos;/g,"'")
    .replace(/&#(\d+);/g,(_match,code)=>String.fromCodePoint(Number(code)))
}

function stripHtml(value:string) {
  return decodeXmlText(value)
    .replace(/<script[\s\S]*?<\/script>/gi,' ')
    .replace(/<style[\s\S]*?<\/style>/gi,' ')
    .replace(/<[^>]+>/g,' ')
    .replace(/\s+/g,' ')
    .trim()
}

function xmlElement(block:string,name:string) {
  const match=block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,'i'))
  return match?stripHtml(match[1]):''
}

function xmlLink(block:string) {
  return decodeXmlText(block.match(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i)?.[1]
    ||block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?>/i)?.[1]
    ||'')
}

function extractHtmlSection(body:string,heading:string) {
  const match=body.match(new RegExp(`<h[23][^>]*>\\s*${heading}\\s*<\\/h[23]>([\\s\\S]*?)(?=<h[23][^>]*>|$)`,'i'))
  return match?stripHtml(match[1]):''
}

async function syncUkOpssRecalls() {
  if(!database)throw new Error('数据库尚未初始化')
  const sourceId='source-uk-opss'
  try{
    const feedResponse=await fetch('https://www.gov.uk/product-safety-alerts-reports-recalls.atom',{headers:{Accept:'application/atom+xml'}})
    if(!feedResponse.ok)throw new Error(`UK OPSS Atom 返回 ${feedResponse.status}`)
    const feed=await feedResponse.text()
    const entries=[...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)].map(match=>match[1]).slice(0,100)
    if(!entries.length)throw new Error('UK OPSS Atom 未返回召回记录')
    const items:Array<Omit<ComplianceRecall,'id'|'sourceId'|'updatedAt'>>=[]
    for(let offset=0;offset<entries.length;offset+=8){
      const batch=entries.slice(offset,offset+8)
      const resolved=await Promise.all(batch.map(async(entry,index)=>{
        const sourceUrl=xmlLink(entry)
        const fallbackId=xmlElement(entry,'id')||`opss-${offset+index}`
        const externalId=(sourceUrl.split('/').filter(Boolean).pop()||fallbackId).replace(/^tag:www\.gov\.uk,2005:/,'')
        const title=xmlElement(entry,'title')||`UK OPSS ${externalId}`
        const updated=xmlElement(entry,'updated')
        let description=''
        let products=title
        let hazards=''
        let recallDate=updated.slice(0,10)
        if(sourceUrl.startsWith('https://www.gov.uk/')){
          const apiUrl=`https://www.gov.uk/api/content${new URL(sourceUrl).pathname}`
          try{
            const detailResponse=await fetch(apiUrl,{headers:{Accept:'application/json'}})
            if(detailResponse.ok){
              const detail=await detailResponse.json() as {description?:string;first_published_at?:string;details?:{body?:string;metadata?:{product_recall_alert_date?:string}}}
              const body=detail.details?.body||''
              description=stripHtml(detail.description||'')
              products=extractHtmlSection(body,'Product information')||extractHtmlSection(body,'Summary')||title
              hazards=extractHtmlSection(body,'Hazard')||description
              recallDate=detail.details?.metadata?.product_recall_alert_date||detail.first_published_at?.slice(0,10)||recallDate
            }
          }catch(error){
            console.warn('[compliance] UK OPSS detail skipped:',error instanceof Error?error.message:error)
          }
        }
        return {externalId,title,description,products,hazards,countries:'GB',recallDate,sourceUrl:sourceUrl||'https://www.gov.uk/product-safety-alerts-reports-recalls'}
      }))
      items.push(...resolved)
    }
    const imported=database.importComplianceRecalls(sourceId,items)
    const recheck=database.recheckComplianceProfiles('EBAY','GB')
    return {imported,recheck,workspace:database.getComplianceKnowledgeWorkspace()}
  }catch(error){const message=error instanceof Error?error.message:'UK OPSS 同步失败';database.markComplianceSourceError(sourceId,message);throw error}
}

function xmlBlocks(body:string,name:string) {
  return [...body.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`,'gi'))].map(match=>match[1])
}

function europeanDate(value:string) {
  const match=value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  return match?`${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`:value
}

async function syncEuSafetyGateRecalls() {
  if(!database)throw new Error('数据库尚未初始化')
  const sourceId='source-eu-safety-gate'
  try{
    const listUrl='https://ec.europa.eu/safety-gate-alerts/api/download/weeklyReport/list/xml/en'
    const listResponse=await fetch(listUrl,{headers:{Accept:'application/xml','User-Agent':'Mozilla/5.0'}})
    if(!listResponse.ok)throw new Error(`EU Safety Gate 周报接口返回 ${listResponse.status}`)
    const reports=xmlBlocks(await listResponse.text(),'weeklyReport').slice(0,12)
    if(!reports.length)throw new Error('EU Safety Gate 未返回周报目录')
    const reportUrls=reports.map(report=>xmlElement(report,'URL')).filter(url=>url.startsWith('https://ec.europa.eu/'))
    const items:Array<Omit<ComplianceRecall,'id'|'sourceId'|'updatedAt'>>=[]
    for(let offset=0;offset<reportUrls.length;offset+=4){
      const batch=await Promise.all(reportUrls.slice(offset,offset+4).map(async url=>{
        const response=await fetch(url,{headers:{Accept:'application/xml','User-Agent':'Mozilla/5.0'}})
        if(!response.ok)throw new Error(`EU Safety Gate 周报返回 ${response.status}`)
        const body=await response.text()
        const recallDate=europeanDate(xmlElement(body,'report_date'))
        return xmlBlocks(body,'notifications').map(notification=>{
          const externalId=xmlElement(notification,'caseNumber')
          const reference=xmlElement(notification,'reference')
          const product=xmlElement(notification,'product')
          const brand=xmlElement(notification,'brand')
          const name=xmlElement(notification,'name')
          const category=xmlElement(notification,'category')
          const model=xmlElement(notification,'type_numberOfModel')
          const batchNumber=xmlElement(notification,'batchNumber')
          const barcode=xmlElement(notification,'barcode')
          const description=xmlElement(notification,'description')
          const riskType=xmlElement(notification,'riskType')
          const danger=xmlElement(notification,'danger')
          return {
            externalId,
            title:[product,brand,name].filter(Boolean).join(' · ')||externalId,
            description,
            products:[category,product,brand,name,model,batchNumber,barcode].filter(Boolean).join('；'),
            hazards:[riskType,danger].filter(Boolean).join('：'),
            countries:'EU',
            recallDate,
            sourceUrl:reference||'https://ec.europa.eu/safety-gate-alerts/screen/webReport'
          }
        }).filter(item=>Boolean(item.externalId))
      }))
      batch.forEach(entries=>items.push(...entries))
    }
    const unique=[...new Map(items.map(item=>[item.externalId,item])).values()].slice(0,500)
    if(!unique.length)throw new Error('EU Safety Gate 周报没有可导入的预警记录')
    const imported=database.importComplianceRecalls(sourceId,unique)
    const recheck=database.recheckComplianceProfiles('EBAY','ALL')
    return {imported,recheck,workspace:database.getComplianceKnowledgeWorkspace()}
  }catch(error){const message=error instanceof Error?error.message:'EU Safety Gate 同步失败';database.markComplianceSourceError(sourceId,message);throw error}
}

function normalizedPolicyText(html:string) {
  return decodeXmlText(html)
    .replace(/<script[\s\S]*?<\/script>/gi,' ')
    .replace(/<style[\s\S]*?<\/style>/gi,' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi,' ')
    .replace(/<!--[\s\S]*?-->/g,' ')
    .replace(/<[^>]+>/g,' ')
    .replace(/\b(?:session|request|trace|nonce|timestamp)[-_ ]?id\b[=: ]+[a-z0-9_-]+/gi,' ')
    .replace(/\s+/g,' ')
    .trim()
}

async function syncPlatformPolicySource(sourceId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  const source=database.getComplianceKnowledgeWorkspace().sources.find(item=>item.id===sourceId)
  if(!source||source.sourceType!=='PLATFORM')throw new Error('平台政策来源不存在')
  try{
    const response=await fetch(source.url,{headers:{Accept:'text/html,application/xhtml+xml','Accept-Language':'en-US,en;q=0.8','User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/136 Safari/537.36'}})
    if(!response.ok)throw new Error(`${source.name} 返回 ${response.status}`)
    const text=normalizedPolicyText(await response.text())
    if(text.length<500||/(captcha|access denied|verify you are human|unusual traffic)/i.test(text))throw new Error(`${source.name} 未返回可验证的政策正文`)
    const contentHash=createHash('sha256').update(text).digest('hex')
    const snapshot=database.recordCompliancePolicySnapshot(sourceId,contentHash,`检测到 ${source.name} 官方页面内容指纹变化`)
    const platform=sourceId==='source-ebay'?'EBAY':sourceId==='source-ozon'?'OZON':'ALIEXPRESS'
    const recheck=snapshot.changed?database.recheckComplianceProfiles(platform,'ALL'):undefined
    return {...snapshot,recheck,workspace:database.getComplianceKnowledgeWorkspace()}
  }catch(error){const message=error instanceof Error?error.message:`${source.name} 检测失败`;database.markComplianceSourceError(sourceId,message);throw error}
}

function syncOfficialRecalls(sourceId:string) {
  if(sourceId==='source-cpsc')return syncCpscRecalls()
  if(sourceId==='source-uk-opss')return syncUkOpssRecalls()
  if(sourceId==='source-eu-safety-gate')return syncEuSafetyGateRecalls()
  throw new Error('当前召回来源不支持自动同步')
}

function syncComplianceSource(sourceId:string) {
  if(['source-cpsc','source-uk-opss','source-eu-safety-gate'].includes(sourceId))return syncOfficialRecalls(sourceId)
  if(['source-ebay','source-ozon','source-aliexpress'].includes(sourceId))return syncPlatformPolicySource(sourceId)
  throw new Error('当前合规来源不支持自动检测')
}

function scheduleComplianceSourceSync() {
  if(!database||complianceSyncScheduled)return
  complianceSyncScheduled=true
  const sourceIds=['source-cpsc','source-uk-opss','source-eu-safety-gate','source-ebay','source-ozon','source-aliexpress']
  const sync=()=>{for(const sourceId of sourceIds)void syncComplianceSource(sourceId).catch(error=>console.warn(`[compliance] ${sourceId} background sync failed:`,error instanceof Error?error.message:error))}
  const sources=database.getComplianceKnowledgeWorkspace().sources
  const stale=sourceIds.some(sourceId=>{const source=sources.find(item=>item.id===sourceId);return !source?.lastCheckedAt||Date.now()-Date.parse(source.lastCheckedAt)>24*60*60*1000})
  if(stale)setTimeout(sync,2_000)
  complianceSyncTimer=setInterval(sync,24*60*60*1000)
  complianceSyncTimer.unref()
}

const hasSingleInstanceLock = process.env.CODEX_UI_TEST==='1'||app.requestSingleInstanceLock()
// 单实例冲突可观测化：此前静默 quit 会造成“点击图标无任何窗口、无日志”的假死现象，现统一记录退出原因到 userData/startup-guard.log
const noteGuardExit = (reason: string) => {
  console.error(`[instance-guard] ${reason}，本实例退出`)
  try { fs.appendFileSync(path.join(app.getPath('userData'), 'startup-guard.log'), `[${new Date().toISOString()}] instance-guard exit: ${reason}\n`) } catch { /* 忽略日志写入失败 */ }
}
if (!hasSingleInstanceLock) { noteGuardExit('原生单实例锁已被其它实例持有'); app.quit() }

// 原生单实例锁在部分 macOS 环境实测失效（曾出现双窗口并存），加固定端口硬锁兜底：
// 端口被占 → 主实例已存在 → 通知其置前后本实例退出；验证场景（CODEX_UI_TEST / --user-data-dir）豁免
const SINGLE_INSTANCE_PORT = 47823
const skipInstanceGuard = process.env.CODEX_UI_TEST === '1' || process.argv.some(arg => arg.startsWith('--user-data-dir'))
const instanceGuard: Promise<boolean> = skipInstanceGuard ? Promise.resolve(true) : new Promise(resolve => {
  const server = nodeNet.createServer(() => {
    if (mainWindow) { mainWindow.restore(); mainWindow.focus() }
  })
  server.once('error', () => {
    const client = nodeNet.connect(SINGLE_INSTANCE_PORT, '127.0.0.1', () => client.end())
    client.on('error', () => undefined)
    resolve(false)
  })
  server.listen(SINGLE_INSTANCE_PORT, '127.0.0.1', () => resolve(true))
})
void instanceGuard.then(ok => { if (!ok) { noteGuardExit(`固定端口 ${SINGLE_INSTANCE_PORT} 被占用，判定主实例已在运行`); app.quit() } })

let mediaProtocolReady=false
function registerMediaProtocol() {
  if(mediaProtocolReady)return
  mediaProtocolReady=true
  protocol.handle('cross-media',request=>{
    const url=new URL(request.url)
    // project 主机名:工作区项目下的图片，workspacePath 作为防越权根
    if(url.hostname==='project'){
      // URL 格式:cross-media://project/<encodedWorkspacePath>/<encodedFileRelativePath>
      const segments=decodeURIComponent(url.pathname).replace(/^\/+/,'').split('/')
      if(segments.length<2)return new Response('Bad request',{status:400})
      const workspacePath=path.resolve(segments[0])
      const relativePath=segments.slice(1).join('/')
      const filePath=path.resolve(workspacePath,relativePath)
      // 安全检查:文件必须在工作区之下，防止讀取项目外的任意文件
      if(!filePath.startsWith(`${workspacePath}${path.sep}`))return new Response('Forbidden',{status:403})
      if(!fs.existsSync(filePath))return new Response('Not found',{status:404})
      return net.fetch(pathToFileURL(filePath).toString())
    }
    const root=url.hostname==='ebay'
      ?path.join(app.getPath('userData'),'ebay-videos')
      :url.hostname==='local'
        ?path.join(app.getPath('userData'),'ebay-local-products')
        :url.hostname==='watch'
          ?path.join(app.getPath('userData'),'watch-skill-results')
        :''
    if(!root)return new Response('Not found',{status:404})
    const decoded=decodeURIComponent(url.pathname.slice(1))
    // 约定（P2-27②）：ebay 主机存「相对 root」路径；local/watch 的历史持久化记录存绝对路径。
    // 此处统一归一为相对再 resolve：绝对路径先剥 root 前缀，越权路径会被相对成 ../.. 而被下方前缀检查拦下。
    const filePath=url.hostname==='ebay'
      ?path.resolve(root,decoded)
      :path.resolve(root,path.isAbsolute(decoded)?path.relative(root,decoded):decoded)
    if(!filePath.startsWith(`${root}${path.sep}`)||!fs.existsSync(filePath))return new Response('Not found',{status:404})
    return net.fetch(pathToFileURL(filePath).toString())
  })
}

// 主窗口统一显示入口：createWindow 内赋值；修复 macOS 双击启动后窗口“已创建但未显示/未前置”需二次点击唤醒的问题
let revealMainWindow: () => void = () => undefined
let mainWindowRevealed = false

// 存量下载档案无预估总额（列后加）：启动时逐条拉公开详情页正则回填；失败静默跳过，下次启动重试
async function backfillDownloadEstimatedTotals(): Promise<void> {
  const db = database
  if (!db) return
  const missing = db.listSupplyDownloads().filter(item => item.status === 'DOWNLOADED' && item.pageUrl && !item.estimatedTotal)
  for (const record of missing.slice(0, 20)) {
    try {
      const response = await fetch(record.pageUrl, { signal: AbortSignal.timeout(10_000) })
      if (!response.ok) continue
      const value = parseEstimatedTotal(await response.text())
      if (value) db.setSupplyDownloadEstimatedTotal(record.warehouseProductId, value)
    } catch { /* 网络不可达静默跳过 */ }
  }
}

function createWindow() {
  registerMediaProtocol()
  database ??= new AppDatabase()
  sharedCandidates ??= new SharedCandidateCoordinator({ store: database })
  sharedWorkflow ??= new SharedWorkflowCoordinator({ store: database })
  scheduleComplianceSourceSync()
  void backfillDownloadEstimatedTotals()
  mainWindow = new BaseWindow({
    show: false,
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    title: '砚都跨境',
    // 隐藏原生标题栏，由渲染层自绘 56px 顶栏（与豆包顶栏同高）；红绿灯垂直居中于顶栏
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 16, y: 22 }
  })

  const shell = new WebContentsView({
    webPreferences: {
      preload: hotFile('main-dist', 'preload', 'preload.js') ?? path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  mainWindow.contentView.addChildView(shell)

  const resizeShell = () => {
    const [width, height] = mainWindow?.getContentSize() ?? [1440, 900]
    shell.setBounds({ x: 0, y: 0, width, height })
  }
  resizeShell()
  // Windows 键盘缩放（Win+↓/↑、Win+←/→ snap、拖拽边缘、最小化还原）时尺寸事件可能先于 content size 落定触发，shell 边界会卡在旧尺寸：立即 + 120ms 去抖补算
  let shellHealTimer: NodeJS.Timeout | undefined
  const selfHealShellBounds = () => { resizeShell(); if (shellHealTimer) clearTimeout(shellHealTimer); shellHealTimer = setTimeout(() => { shellHealTimer = undefined; resizeShell() }, 120) }
  mainWindow.on('resize', () => selfHealShellBounds())

  revealMainWindow = () => {
    if (!mainWindow) return
    resizeShell()
    mainWindow.show()
    mainWindow.restore()
    mainWindow.focus()
    mainWindow.moveTop()
    if (!mainWindowRevealed) {
      mainWindowRevealed = true
      console.log('[boot] main window revealed')
    }
  }

  shellWebContents = shell.webContents
  // 误按 Ctrl+-/Ctrl+滚轮 会把壳页缩到极小，且 Chromium 按 origin 持久化缩放、重启仍还原（窗口「缩小后回不来」真身）：
  // 每次 dom-ready 强制 100%，缩放请求即时复位；嵌入浏览器页不受影响，保留主动缩放能力
  shell.webContents.on('dom-ready', () => shell.webContents.setZoomFactor(1))
  shell.webContents.on('zoom-changed', () => shell.webContents.setZoomFactor(1))
  // 键盘缩放走 Chromium 加速器路径、不触发 zoom-changed（真机实测 zoom-changed 后 zoom 掉到 0.83），必须在输入事件层掐掉
  shell.webContents.on('before-input-event', (event, input) => {
    if ((input.control || input.meta) && (['Minus', 'Equal', 'Digit0', 'NumpadSubtract', 'NumpadAdd', 'Numpad0'].includes(input.code) || ['-', '_', '=', '+', '0'].includes(input.key))) {
      console.log('[zoom-guard] block', input.type, input.code, input.key)
      event.preventDefault()
    }
  })
  const devUrl = process.env.VITE_DEV_SERVER_URL
  if (devUrl) void shell.webContents.loadURL(devUrl)
  else void shell.webContents.loadFile(hotFile('renderer', 'index.html') ?? path.join(__dirname, '../../renderer/index.html'))
  // 兜底：渲染加载事件延迟或未触发时，1.2s 后无条件显示窗口，避免“启动后无窗口”假死；reveal 幂等
  setTimeout(() => revealMainWindow(), 1200).unref()

  shell.webContents.on('console-message', (_event, _level, message, line, sourceId) => {
    if (/\b(error|exception|failed)\b/i.test(message)) console.error(`[renderer:${line}] ${message} (${sourceId})`)
  })
  shell.webContents.on('unresponsive', () => {
    console.error('[renderer] shell unresponsive')
  })
  // 渲染进程被杀/崩溃后主窗口会剩白屏：自动 reload 重建渲染进程（限流防崩溃循环）
  let shellReloadCount = 0
  let shellReloadWindowStart = Date.now()
  shell.webContents.on('render-process-gone', (_event, details) => {
    console.error(`[renderer] process gone: ${details.reason} (exit ${details.exitCode})`)
    const now = Date.now()
    if (now - shellReloadWindowStart > 60_000) {
      shellReloadWindowStart = now
      shellReloadCount = 0
    }
    if (shellReloadCount >= 3) {
      console.error('[renderer] auto reload budget exhausted (3/min), skip recovery')
      return
    }
    shellReloadCount += 1
    console.log(`[renderer] auto reload attempt ${shellReloadCount}/3`)
    void shell.webContents.reload()
  })
  // 渲染层首次加载完成后：如果还没有 IEBrowserPanel 用的通用 web tab，主进程主动开一个 nav 站点。
  // 原因：在 renderer 端 IEBrowserPanel 会被 React StrictMode 双调用 useEffect + App.tsx IIFE 路由 remount，
  // 模块级 flag 不安全。这里改在主进程主动开，不受 renderer 重挂载影响。
  // 限制为首次加载（once: true），用户手动 reload renderer 时不会重复开。
  shell.webContents.once('dom-ready', () => revealMainWindow())
  shell.webContents.once('did-finish-load', () => {
    revealMainWindow()
    void workspace?.openDefaultNavIfNeeded()
  })

  // Windows 下无原生窗口控制按钮，向渲染层推送最大化状态以切换图标
  mainWindow.on('maximize', () => { selfHealShellBounds(); shellWebContents?.send('window:maximized', true) })
  mainWindow.on('unmaximize', () => { selfHealShellBounds(); shellWebContents?.send('window:maximized', false) })
  mainWindow.on('restore', () => { selfHealShellBounds() })

  workspace = new BrowserWorkspace(mainWindow, shell.webContents)
  startEbayBackgroundScheduler()
  shell.webContents.on('did-navigate', () => workspace?.resetModalSuppression())
  shell.webContents.on('render-process-gone', () => workspace?.resetModalSuppression())
  // 市场补齐依赖浏览器 workspace，必须等它初始化后再跑，否则启动即静默跳过
  void backfillEbayMarketSnapshots()
  void backfillEbayMarketTermTranslations()
  workspace.setCollectedUrlProvider(kind => kind === 'ebay' ? (database?.listResearchCollected().map(item => item.url) ?? []) : (database?.listCollectedSupplyUrls('GIGACLOUD') ?? []))
  // #6 语义兜底走既有 DeepSeek 服务；Key 缺失或调用失败时服务侧返回拒收结果，读取行为退回 C4 口径的原文案
  workspace.setSemanticFallbackRunner((digest, fields) => ebayOptimizationService.extractSemanticFallback(digest, fields))
  // 站点会话失效自愈：第 1 次只刷新页面让站点重发令牌，仍失效才按已存凭据重登一次
  workspace.onGigaRecovery(async ({ attempt }) => {
    if (attempt <= 1) return true
    return await restoreGigaSession()
  })
  startFeishuBot()
  mainWindow.on('closed', () => {
    mainWindow = null
    shellWebContents = null
    workspace = null
  })
}

function prepareTask(task: SelectionTask) {
  task.collectionProtectionEnabled ??= true
  task.collectionProtectionMode ??= 'STANDARD'
  task.collectionBatchSize ??= 12
  task.collectionRestMinSeconds ??= 20
  task.collectionRestMaxSeconds ??= 45
  task.collectionMaxRunMinutes ??= 20
  task.collectionAutoPause ??= true
  if (task.marketplacePlatform !== 'OZON') throw new Error('当前平台浏览器和账号隔离已接入，自动采集器正在接入中')
  // 名录新平台先于落库拦截：selection_tasks 外键只认已接入采集器的平台，避免裸 FOREIGN KEY 英文报错
  if (task.selectionMode === 'FORWARD_SUPPLY' && !['1688','GIGACLOUD'].includes(task.supplyPlatforms[0]) && !adapterForCode(task.supplyPlatforms[0])) throw new Error(`当前供应链平台（${task.supplyPlatforms[0]}）仅完成浏览器接入，商品采集器尚未接入`)
  if (!task.keyword.trim() && task.collectionMethod === 'KEYWORD') throw new Error('请先填写搜索关键词')
  if (!workspace) throw new Error('浏览器尚未初始化')
}

async function collectTaskItems(task: SelectionTask, onProgress: (message: string, count: number) => void): Promise<{ products: CollectedOzonProduct[]; supplyProducts: CollectedSupplyProduct[] }> {
  if (!workspace) throw new Error('浏览器尚未初始化')
  if (task.selectionMode === 'FORWARD_SUPPLY') {
    const supplyPlatform = task.supplyPlatforms[0]
    if (!['1688','GIGACLOUD'].includes(supplyPlatform) && !adapterForCode(supplyPlatform)) throw new Error(`当前供应链平台（${supplyPlatform}）仅完成浏览器接入，商品采集器尚未接入`)
    if (supplyPlatform === '1688' && task.collectionMethod !== 'KEYWORD') throw new Error('1688单链接和类目页采集暂未接入，请先使用关键词采集')
    const supplyProducts = supplyPlatform === 'GIGACLOUD'
      ? await workspace.collectGigaList(task.sourceUrl || 'https://www.gigab2b.com/index.php?route=common/home', task, onProgress)
      : supplyPlatform === '1688'
        ? await workspace.collect1688List(create1688SearchUrl(task.keyword), task, onProgress)
        : await workspace.collectRegistryList(task, onProgress)
    if (!supplyProducts.length) throw new Error(`${supplyPlatform === 'GIGACLOUD' ? '大健云仓' : supplyPlatform === '1688' ? '1688' : supplyPlatform}页面已打开，但没有解析到商品卡片。请确认商品列表已加载后重试`)
    return { products: [], supplyProducts }
  }
  return { products: await workspace.collectOzonList(task.keyword, task.maxProducts, task, onProgress), supplyProducts: [] }
}

async function previewTask(task: SelectionTask, onProgress: (progress: TaskProgress) => void): Promise<CollectionPreviewResult> {
  prepareTask(task)
  if (runningTaskId) throw new Error(`已有任务正在执行：${runningTaskId}`)
  runningTaskId = task.id
  const emit = (stage: SelectionTask['stage'], message: string, collected = 0) => {
    task.stage = stage
    database?.saveTask(task)
    onProgress({ taskId: task.id, stage, message, collected })
  }
  try {
    emit('PREVIEW_RUNNING', '正在预采集商品')
    const result = await collectTaskItems(task, (message, count) => emit('PREVIEW_RUNNING', message, count))
    const count = result.products.length + result.supplyProducts.length
    emit('PREVIEW_READY', `预采集完成：${count} 个商品，等待筛选确认`, count)
    return { task, ...result }
  } catch (error) {
    const message=error instanceof Error ? error.message : '采集失败'
    emit(message.startsWith('采集保护已暂停')?'PAUSED':'FAILED', message)
    throw error
  } finally { runningTaskId = null }
}

async function executeTask(task: SelectionTask, onProgress: (progress: TaskProgress) => void, selectedUrls?: string[]) {
  prepareTask(task)
  if (runningTaskId) throw new Error(`已有任务正在执行：${runningTaskId}`)
  if (selectedUrls && !selectedUrls.length) throw new Error('请至少选择一个预采集商品')
  runningTaskId = task.id
  const selectedSet = selectedUrls ? new Set(selectedUrls) : null
  const emit = (stage: SelectionTask['stage'], message: string, collected = 0) => {
    task.stage = stage
    database?.saveTask(task)
    onProgress({ taskId: task.id, stage, message, collected })
  }
  try {
    emit('CONFIRM_RUNNING', '正在执行正式采集')
    const result = await collectTaskItems(task, (message, count) => emit('CONFIRM_RUNNING', message, count))
    if (task.selectionMode === 'FORWARD_SUPPLY') {
      const items = selectedSet ? result.supplyProducts.filter(item => selectedSet.has(item.url)) : result.supplyProducts
      if (!items.length) throw new Error('正式采集未匹配到已选商品，请重新预采集后再试')
      database?.saveSupplyProducts(task.id, items)
      const selected = items.filter(item => item.selected).length
      emit('SUPPLY_LIST_COMPLETED', `正式采集完成：${items.length} 个商品已进入采集侯选`, items.length)
      return { task, collected: items.length, selected }
    }
    const items = selectedSet ? result.products.filter(item => selectedSet.has(item.url)) : result.products
    if (!items.length) throw new Error('正式采集未匹配到已选商品，请重新预采集后再试')
    database?.saveProducts(task.id, items)
    emit('OZON_LIST_COMPLETED', `正式采集完成：${items.length} 个商品已进入采集侯选`, items.length)
    return { task, collected: items.length, selected: 0 }
  } catch (error) {
    const message=error instanceof Error ? error.message : '采集失败'
    emit(message.startsWith('采集保护已暂停')?'PAUSED':'FAILED', message)
    throw error
  } finally { runningTaskId = null }
}

function startFeishuBot() {
  if (feishuBot || !workspace || !database) return
  const appId = process.env.FEISHU_APP_ID || ''
  const appSecret = process.env.FEISHU_APP_SECRET || ''
  if (!appId || !appSecret) return console.info('飞书机器人未启用：未配置 FEISHU_APP_ID / FEISHU_APP_SECRET')
  feishuBot = new FeishuBotService(appId, appSecret, {
    getLatestTask: () => database?.getLatestWorkspace()?.task ?? null,
    createAndRunTask: async draft => {
      const task: SelectionTask = { ...draft, id: crypto.randomUUID(), stage: 'OZON_LIST_PENDING', createdAt: new Date().toISOString() }
      tasks.set(task.id, task)
      database?.saveTask(task)
      return executeTask(task, () => undefined)
    }
  })
  void feishuBot.start().catch(error => { console.error('飞书机器人长连接启动失败', error); feishuBot = null })
}

ipcMain.handle('browser:show', (_event, platform: Platform, tabId?: string) => { workspace?.allowRendererBrowser(); return workspace?.show(platform, tabId) })
ipcMain.handle('browser:hide', () => workspace?.hide())
ipcMain.handle('browser:set-modal-suppressed', (_event, token: unknown, suppressed: unknown) => {
  if (typeof token === 'string' && token) workspace?.setModalSuppression(token, suppressed === true)
})
ipcMain.handle('browser:bounds', (_event, bounds: BrowserBounds) => workspace?.setBounds(bounds))
// 站点会话失效后的凭据恢复：复用供应登录流程（会话仍在则原样返回，确已失效才按已存凭据重登一次）
async function restoreGigaSession(): Promise<boolean> {
  if (!workspace || !database) return false
  const row = database.getMarketplaceCredential('supply:GIGACLOUD:default')
  if (!row?.username) return false
  let password = ''
  if (row.encrypted_password && secretStorageAvailable()) password = tryDecryptSecret(row.encrypted_password)
  if (!password) return false
  return await workspace.restoreGigaSession(row.username, password, row.automation_mode === 'AUTO_FILL')
}

ipcMain.handle('browser:navigate', async (_event, platform: Platform, url: string) => {
  if (!workspace) return
  return await workspace.navigate(platform, url)
})
ipcMain.handle('browser:back', (_event, platform: Platform) => workspace?.goBack(platform))
ipcMain.handle('browser:forward', (_event, platform: Platform) => workspace?.goForward(platform))
ipcMain.handle('browser:reload', (_event, platform: Platform) => workspace?.reload(platform))
ipcMain.handle('browser:state:get', (_event, platform: Platform) => workspace?.getState(platform))
ipcMain.handle('browser:supply:activate', async (_event, platformCode: '1688' | 'GIGACLOUD') => {
  if (!workspace) throw new Error('采集浏览器尚未初始化')
  const activationVersion = await workspace.activateSupplyPlatform(platformCode)
  if (activationVersion === null) return { platformCode, loginStatus:platformCode==='1688'?'NOT_APPLICABLE':'UNKNOWN', message:'已取消过期的仓库加载请求', url:'', autoLoginAttempted:false }
  if (platformCode === '1688') return { platformCode, loginStatus:'NOT_APPLICABLE', message:'1688浏览器已打开', url:'https://www.1688.com/', autoLoginAttempted:false }
  const row=database?.getMarketplaceCredential('supply:GIGACLOUD:default')
  const allowAutoLogin=row?.automation_mode==='AUTO_FILL'
  let password=''
  if(row?.encrypted_password&&secretStorageAvailable())password=tryDecryptSecret(row.encrypted_password)
  return (await workspace.ensureGigaCloudLogin(row?.username||'',password,allowAutoLogin,activationVersion))
    ?? { platformCode, loginStatus:'UNKNOWN', message:'已取消过期的大健云仓登录检查', url:'', autoLoginAttempted:false }
})
ipcMain.handle('browser:open-tab', (_event, platform: Platform, url: string, title?: string, group?: string) => workspace?.openTab(platform, url, title, group))
// AI采集工作台挂载自愈：视图缺失才重激活，随后按已存凭据模拟手工登录（会话有效则直接返回）
ipcMain.handle('browser:supply:ensure-login', async () => {
  if (!workspace) throw new Error('采集浏览器尚未初始化')
  const activationVersion = await workspace.ensureGigaSupplyView()
  if (activationVersion === null) return { platformCode:'GIGACLOUD', loginStatus:'UNKNOWN', message:'已取消过期的大健云仓自动进入请求', url:'', autoLoginAttempted:false }
  const row=database?.getMarketplaceCredential('supply:GIGACLOUD:default')
  const allowAutoLogin=row?.automation_mode==='AUTO_FILL'
  let password=''
  if(row?.encrypted_password&&secretStorageAvailable())password=tryDecryptSecret(row.encrypted_password)
  return (await workspace.ensureGigaCloudLogin(row?.username||'',password,allowAutoLogin,activationVersion))
    ?? { platformCode:'GIGACLOUD', loginStatus:'UNKNOWN', message:'已取消过期的大健云仓登录检查', url:'', autoLoginAttempted:false }
})
ipcMain.handle('browser:supply:open', async (_event, platformCode: '1688' | 'GIGACLOUD', url: string) => {
  if (!workspace) throw new Error('采集浏览器尚未初始化')
  return workspace.openSupplyUrl(platformCode, url)
})
// IE 浏览面板挂载时自愈调用：没有通用 web tab 就建默认 nav 站点，已有则补推一次 tab 快照
ipcMain.handle('browser:ensure-default-nav', () => workspace?.openDefaultNavIfNeeded() ?? Promise.resolve(null))
// ERP 通用采集注入器（crawl_rules 驱动）：渲染层 CollectWorkbench 通过下列通道驱动内嵌浏览器采集
ipcMain.handle('erp:inject-collector', (_event, supplier: { id: string; code: string; name: string; domains: string[] }, crawlRules: Record<string, unknown>) => {
  if (!workspace) throw new Error('采集浏览器尚未初始化')
  return workspace.injectErpCollector(supplier, crawlRules)
})
ipcMain.handle('erp:drain-outbox', () => {
  if (!workspace) return { active: false, supplierId: '', items: [] }
  return workspace.drainErpOutbox()
})
ipcMain.handle('erp:sync-states', (_event, states: Array<{ id: string; state: string }>) => workspace?.syncErpCollectorStates(states))
ipcMain.handle('erp:collector-state', () => workspace?.getErpCollectorState() ?? { active: false, supplier: null })
ipcMain.handle('erp:stop-collector', () => workspace?.stopErpCollector())
ipcMain.handle('system:open-vpn-panel', () => shell.openExternal('https://89.208.249.7:54321/5NEmm8ylBTB6cwij1Y/'))
ipcMain.handle('system:open-external', (_event, url: string) => {
  const parsed = new URL(url)
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('仅允许 http/https 链接')
  return shell.openExternal(url)
})
ipcMain.handle('watch-skill:status', async () => {
  const cli = path.join(watchSkillRoot(), '.venv', 'bin', process.platform === 'win32' ? 'watch-skill.exe' : 'watch-skill')
  const python = path.join(watchSkillRoot(), '.venv', 'bin', process.platform === 'win32' ? 'python.exe' : 'python')
  const ffmpegPath = ffmpegInstaller.path.replace('app.asar', 'app.asar.unpacked')
  const checks: Record<string, boolean> = {
    repository: fs.existsSync(path.join(watchSkillRoot(), 'pyproject.toml')),
    engine: fs.existsSync(cli), python: fs.existsSync(python), ffmpeg: fs.existsSync(ffmpegPath),
    whisper: false, ocr: false
  }
  if (checks.python) {
    try { await execFileAsync(python, ['-c', 'import faster_whisper']); checks.whisper = true } catch {}
    try { await execFileAsync(python, ['-c', 'import rapidocr']); checks.ocr = true } catch {}
  }
  if(!checks.ocr&&process.platform==='darwin'){try{checks.ocr=Boolean(await ensureWatchSkillVisionOcr())}catch{}}
  return { checks, root: watchSkillRoot(), version: checks.engine ? '1.2.0' : '' }
})
ipcMain.handle('watch-skill:pick-video', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: '视频', extensions: ['mp4','mov','mkv','webm'] }] })
  return result.canceled ? null : result.filePaths[0] || null
})
ipcMain.handle('watch-skill:download-youtube', async (_event, rawUrl:string) => {
  const url=new URL(String(rawUrl||''))
  if(url.protocol!=='https:'||!['youtube.com','www.youtube.com','youtu.be'].includes(url.hostname))throw new Error('请输入 YouTube HTTPS 链接')
  const ytDlp=path.join(watchSkillRoot(),'.venv','bin','yt-dlp')
  if(!fs.existsSync(ytDlp))throw new Error('yt-dlp 未安装')
  const downloadDir=path.join(app.getPath('userData'),'watch-skill-downloads');fs.mkdirSync(downloadDir,{recursive:true})
  const args=['--cookies-from-browser','chrome','--no-playlist','--remote-components','ejs:github','-f','best[ext=mp4][height<=720]/best[height<=720]','--print','after_move:filepath','-o',path.join(downloadDir,'%(id)s.%(ext)s')]
  if(process.platform==='darwin'){
    const wrapper=path.join(app.getPath('temp'),'watch-skill-node-runtime')
    fs.writeFileSync(wrapper,`#!/bin/sh\nELECTRON_RUN_AS_NODE=1 exec "${process.execPath.replace(/"/g,'\\"')}" "$@"\n`,{mode:0o700})
    args.push('--js-runtimes',`node:${wrapper}`)
  }
  args.push(url.toString())
  const {stdout}=await execFileAsync(ytDlp,args,{timeout:30*60_000,maxBuffer:5*1024*1024})
  const downloaded=stdout.trim().split('\n').filter(Boolean).at(-1)||''
  if(!downloaded||!fs.existsSync(downloaded))throw new Error('YouTube 下载完成但未找到视频文件')
  return downloaded
})
ipcMain.handle('watch-skill:analyze', async (_event, videoPath: string) => {
  if (!videoPath || !fs.existsSync(videoPath)) throw new Error('请选择有效的视频文件')
  const cli = path.join(watchSkillRoot(), '.venv', 'bin', process.platform === 'win32' ? 'watch-skill.exe' : 'watch-skill')
  const ffmpegPath = ffmpegInstaller.path.replace('app.asar', 'app.asar.unpacked')
  const env = { ...process.env, PATH: `${path.dirname(ffmpegPath)}${path.delimiter}${process.env.PATH || ''}` }
  const id = `${Date.now()}-${createHash('sha1').update(videoPath).digest('hex').slice(0,8)}`
  const outputDir = path.join(app.getPath('userData'), 'watch-skill-results', id)
  fs.mkdirSync(outputDir, { recursive: true })
  try {
    const { stdout, stderr } = await execFileAsync(cli, ['watch', videoPath, '--transcript-only', '--whisper-model', 'small'], { env, timeout: 30 * 60_000, maxBuffer: 10 * 1024 * 1024 })
    const framePattern = path.join(outputDir, 'frame-%03d.jpg')
    await execFileAsync(ffmpegPath, ['-y','-i',videoPath,'-vf','fps=1/10,scale=960:-2','-frames:v','12',framePattern], { timeout: 5 * 60_000, maxBuffer: 5 * 1024 * 1024 })
    let framePaths = fs.readdirSync(outputDir).filter(name=>name.endsWith('.jpg')).sort().map(name=>path.join(outputDir,name))
    if (!framePaths.length) {
      const firstFrame = path.join(outputDir, 'frame-001.jpg')
      await execFileAsync(ffmpegPath, ['-y','-i',videoPath,'-frames:v','1','-vf','scale=960:-2',firstFrame], { timeout: 5 * 60_000, maxBuffer: 5 * 1024 * 1024 })
      framePaths = fs.existsSync(firstFrame) ? [firstFrame] : []
    }
    const ocrLines:string[]=[]
    try{const ocr=await ensureWatchSkillVisionOcr();for(const frame of framePaths){const {stdout:raw}=await execFileAsync(ocr,[frame],{timeout:60_000,maxBuffer:2*1024*1024});const value=JSON.parse(raw),texts=(value.blocks||[]).map((block:{text:string})=>block.text).filter(Boolean);if(texts.length)ocrLines.push(`- ${path.basename(frame)}: ${texts.join(' | ')}`)}}catch{}
    const ocrReport=ocrLines.length?`\n\n## Frame OCR\n\n${ocrLines.join('\n')}`:'\n\n## Frame OCR\n\n_No readable text detected._'
    const task: WatchSkillTask = { id, videoPath, createdAt:new Date().toISOString(), status:'COMPLETED', report:`${stdout}${stderr ? `\n${stderr}` : ''}${ocrReport}`.trim(), framePaths }
    saveWatchSkillTasks([task,...readWatchSkillTasks()])
    return task
  } catch (reason) {
    const task: WatchSkillTask = { id, videoPath, createdAt:new Date().toISOString(), status:'FAILED', report:'', framePaths:[], error:reason instanceof Error?reason.message:String(reason) }
    saveWatchSkillTasks([task,...readWatchSkillTasks()]); throw reason
  }
})
ipcMain.handle('watch-skill:tasks', () => readWatchSkillTasks())
ipcMain.handle('resource2skill:status', async () => {
  const root = resource2SkillRoot()
  const python = path.join(root, '.venv', 'bin', 'python')
  const sourceReady = fs.existsSync(path.join(root, 'README.md')) && fs.existsSync(path.join(root, 'cli.py'))
  const python311Ready = fs.existsSync(resource2SkillPython311())
  let officialRuntimeReady = false
  let note = python311Ready ? 'Python 3.11 已就绪；官方运行时未通过执行验证。' : '未检测到项目内 Python 3.11。'
  if (sourceReady && fs.existsSync(python)) {
    try {
      const { stdout } = await execFileAsync(python, ['cli.py', 'domains'], { cwd: root, timeout: 30_000 })
      const domains = stdout.split('\n').map(line => line.trim().split(/\s+/)[0]).filter(Boolean)
      officialRuntimeReady = domains.length > 0
      note = officialRuntimeReady ? `官方 CLI 已验证；可用域：${domains.join('、')}` : '官方 CLI 未返回可用域。'
    } catch (reason) {
      note = `官方 CLI 验证失败：${reason instanceof Error ? reason.message : String(reason)}`
    }
  }
  return { sourceReady, officialRuntimeReady, python311Ready, adapterReady: true, domains: officialRuntimeReady ? note.split('：')[1]?.split('、') || [] : [], note }
})
ipcMain.handle('resource2skill:drafts', () => readResourceSkillLibrary())
ipcMain.handle('resource2skill:model-settings', () => {const value=readResource2SkillSettings();return { configured:Boolean(value.encryptedGeminiKey),baseUrl:value.baseUrl }})
ipcMain.handle('resource2skill:model-settings-save', (_event, input:{apiKey:string;baseUrl:string}) => {
  const apiKey=String(input?.apiKey||'').trim(),baseUrl=String(input?.baseUrl||'').trim().replace(/\/$/,'')
  const parsed=new URL(baseUrl)
  if(parsed.protocol!=='https:'||parsed.hostname!=='api000.com')throw new Error('当前仅允许 https://api000.com')
  if(!apiKey)throw new Error('请输入 Gemini API Key')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用')
  fs.writeFileSync(resource2SkillSettingsPath(),JSON.stringify({encryptedGeminiKey:encryptSecret(apiKey),baseUrl}),{mode:0o600})
  return {configured:true,baseUrl}
})
ipcMain.handle('resource2skill:model-settings-clear', () => { try{fs.unlinkSync(resource2SkillSettingsPath())}catch{};return {configured:false} })
ipcMain.handle('resource2skill:generate', async (_event, taskId:string, domain:string) => {
  const task=readWatchSkillTasks().find(item=>item.id===taskId)
  if(!task||task.status!=='COMPLETED')throw new Error('请选择已完成的 Watch Skill 解析记录')
  const allowed=['blender','excel','general','ppt','reaper','web']
  if(!allowed.includes(domain))throw new Error('请选择有效的 Resource2Skill 官方领域')
  const python=path.join(resource2SkillRoot(),'.venv','bin','python')
  await execFileAsync(python,['cli.py','validate-domain','--domain',domain],{cwd:resource2SkillRoot(),timeout:30_000})
  const promptPath=path.join(resource2SkillRoot(),'domains',domain,'distiller_prompt.md')
  const draft=makeResourceSkillDraft(task,domain,fs.readFileSync(promptPath,'utf8'))
  saveResourceSkillLibrary([draft,...readResourceSkillLibrary()])
  return draft
})
ipcMain.handle('resource2skill:official-analyze', async (_event, input:{url:string;domain:string}) => {
  const url=new URL(String(input.url||''))
  if(url.protocol!=='https:'||!['youtube.com','www.youtube.com','youtu.be'].includes(url.hostname))throw new Error('请输入公开 YouTube HTTPS 链接')
  const settings=readResource2SkillSettings()
  if(!settings.encryptedGeminiKey)throw new Error('请先保存 Gemini API Key')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用')
  const allowed=['blender','excel','general','ppt','reaper','web']
  if(!allowed.includes(input.domain))throw new Error('请选择有效的 Resource2Skill 官方领域')
  const python=path.join(resource2SkillRoot(),'.venv','bin','python'),output=path.join(app.getPath('temp'),`resource2skill-${Date.now()}.md`)
  const env={...process.env,GEMINI_API_KEY:decryptSecret(settings.encryptedGeminiKey),GEMINI_BASE_URL:settings.baseUrl}
  try {
    await execFileAsync(python,['cli.py','analyze','--domain',input.domain,'--video',url.toString(),'--model','gemini-2.5-flash','-o',output],{cwd:resource2SkillRoot(),env,timeout:30*60_000,maxBuffer:10*1024*1024})
    const analysis=fs.readFileSync(output,'utf8'),now=new Date().toISOString(),name=`youtube-${input.domain}-${Date.now()}`
    const draft:ResourceSkillDraft={id:`${Date.now()}-${createHash('sha1').update(url.toString()).digest('hex').slice(0,8)}`,sourceTaskId:`youtube:${url}`,name,content:`---\nname: ${name}\nresource2skill_domain: ${input.domain}\nsource: ${url}\n---\n\n# ${name}\n\n> 状态：Resource2Skill 官方 Gemini + YouTube 视频分析结果。\n\n${analysis}`,createdAt:now,updatedAt:now}
    saveResourceSkillLibrary([draft,...readResourceSkillLibrary()]);return draft
  } finally { try{fs.unlinkSync(output)}catch{} }
})
ipcMain.handle('resource2skill:text-distill', async (_event, input:{reportPath:string;domain:string;sourceUrl?:string}) => {
  const reportPath=path.resolve(String(input.reportPath||'')),settings=readResource2SkillSettings()
  if(!reportPath.startsWith(path.resolve(process.cwd())+path.sep)||!fs.existsSync(reportPath))throw new Error('报告文件不存在或不在项目目录内')
  if(!settings.encryptedGeminiKey)throw new Error('请先保存 Gemini API Key')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用')
  const allowed=['blender','excel','general','ppt','reaper','web']
  if(!allowed.includes(input.domain))throw new Error('请选择有效的 Resource2Skill 官方领域')
  const root=resource2SkillRoot(),python=path.join(root,'.venv','bin','python'),output=path.join(app.getPath('temp'),`resource2skill-text-${Date.now()}.md`)
  const env={...process.env,GEMINI_API_KEY:decryptSecret(settings.encryptedGeminiKey),GEMINI_BASE_URL:settings.baseUrl}
  try {
    await execFileAsync(python,['text_distill.py','--domain',input.domain,'--input',reportPath,'--output',output,'--model','gemini-2.5-flash'],{cwd:root,env,timeout:30*60_000,maxBuffer:10*1024*1024})
    return {analysis:fs.readFileSync(output,'utf8'),domain:input.domain,sourceUrl:String(input.sourceUrl||''),reportPath}
  } finally { try{fs.unlinkSync(output)}catch{} }
})
ipcMain.handle('resource2skill:distill-watch', async (_event, input:{taskId:string;domain:string}) => {
  const task=readWatchSkillTasks().find(item=>item.id===String(input.taskId||'')),settings=readResource2SkillSettings()
  if(!task||task.status!=='COMPLETED'||!task.report.trim())throw new Error('请选择包含报告的 Watch Skill 完成记录')
  if(!settings.encryptedGeminiKey)throw new Error('请先保存 Gemini API Key')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用')
  const allowed=['blender','excel','general','ppt','reaper','web']
  if(!allowed.includes(input.domain))throw new Error('请选择有效的 Resource2Skill 官方领域')
  const root=resource2SkillRoot(),python=path.join(root,'.venv','bin','python')
  const reportPath=path.join(app.getPath('temp'),`watch-report-${Date.now()}.md`),output=path.join(app.getPath('temp'),`resource2skill-text-${Date.now()}.md`)
  const env={...process.env,GEMINI_API_KEY:decryptSecret(settings.encryptedGeminiKey),GEMINI_BASE_URL:settings.baseUrl}
  try {
    fs.writeFileSync(reportPath,task.report,{mode:0o600})
    await execFileAsync(python,['text_distill.py','--domain',input.domain,'--input',reportPath,'--output',output,'--model','gemini-2.5-flash'],{cwd:root,env,timeout:30*60_000,maxBuffer:10*1024*1024})
    const analysis=fs.readFileSync(output,'utf8'),now=new Date().toISOString(),name=`${fileStem(task.videoPath)}-distilled-skill`
    assertResourceSkillQuality(analysis,input.domain)
    const id=`distilled-${createHash('sha1').update(`${task.id}:${input.domain}`).digest('hex').slice(0,12)}`
    const items=readResourceSkillLibrary(),existing=items.find(item=>item.id===id)
    const content=`---\nname: ${name}\ndescription: 从 Watch Skill 时间轴报告蒸馏的可编辑技能\nresource2skill_domain: ${input.domain}\nsource: ${task.videoPath}\n---\n\n# ${name}\n\n> 状态：Watch Skill 本地解析 + Resource2Skill Gemini 文本蒸馏。\n\n${analysis}\n`
    const draft:ResourceSkillDraft={id,sourceTaskId:task.id,name,content,createdAt:existing?.createdAt||now,updatedAt:now}
    saveResourceSkillLibrary([draft,...items.filter(item=>item.id!==id)])
    return draft
  } finally { try{fs.unlinkSync(reportPath)}catch{};try{fs.unlinkSync(output)}catch{} }
})
ipcMain.handle('resource2skill:save', (_event, input:{id:string;name:string;content:string}) => {
  const items=readResourceSkillLibrary(), existing=items.find(item=>item.id===input.id)
  if(!existing)throw new Error('Skill 草稿不存在')
  const updated={...existing,name:input.name.trim()||existing.name,content:input.content,updatedAt:new Date().toISOString()}
  saveResourceSkillLibrary([updated,...items.filter(item=>item.id!==updated.id)])
  const skillDir=path.join(app.getPath('userData'),'resource2skill-library',updated.name)
  fs.mkdirSync(skillDir,{recursive:true});fs.writeFileSync(path.join(skillDir,'SKILL.md'),updated.content)
  return {...updated,filePath:path.join(skillDir,'SKILL.md')}
})

// Windows/Linux 无边框窗口自绘控制按钮所需 IPC
ipcMain.on('app:platform', event => { event.returnValue = process.platform })
ipcMain.handle('window:minimize', () => { mainWindow?.minimize() })
ipcMain.handle('window:maximize-toggle', () => {
  if (!mainWindow) return false
  if (mainWindow.isMaximized()) mainWindow.unmaximize()
  else mainWindow.maximize()
  return mainWindow.isMaximized()
})
ipcMain.handle('window:close', () => { mainWindow?.close() })
ipcMain.handle('window:is-maximized', () => mainWindow?.isMaximized() ?? false)
ipcMain.handle('browser:new-tab', (_event, platform?: 'ie' | 'web', group?: string) => workspace?.newTab(platform === 'ie' ? 'ie' : 'web', group))
ipcMain.handle('browser:switch-tab', (_event, tabId: string) => workspace?.switchTab(tabId))
ipcMain.handle('browser:close-tab', (_event, tabId: string) => workspace?.closeTab(tabId))
ipcMain.handle('browser:1688-search-url', (_event, keyword: string) => {
  return create1688SearchUrl(keyword)
})
// ---------- AI员工：MaxKB 智能体调用 + 附件/大模型路由（AiEmployeeChatService）+ 内嵌浏览器（与 Chrome 扩展同链路） ----------
ipcMain.handle('ai-employee:ask', (event, request: AiEmployeeAskRequest & { requestId?: string }) => {
  // P2 阶段:把内部 ExecutionEvent 透传到渲染端 ExecutionPanel
  // requestId 由渲染端生成并复用（用于 cancelAsk）。若渲染端未提供则主进程兜底生成。
  const requestId = (typeof request?.requestId === 'string' && request.requestId.trim())
    ? request.requestId.trim()
    : `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  const sender = event.sender
  return aiEmployeeChatService.chat(request, {
    requestId,
    onEvent: (payload: ExecutionEvent) => {
      try {
        if (!sender.isDestroyed()) sender.send('ai-employee:event', payload)
      } catch { /* window already gone */ }
    }
  })
})
// 渲染端主动取消进行中的 ask：命中 activeChats 中的 controller 并 abort。
// 不阻塞 UI；返回值仅表示是否命中（false = 该 requestId 已完成或不存在）。
ipcMain.handle('ai-employee:cancel-ask', (_event, requestId: string) => {
  if (typeof requestId !== 'string' || !requestId) return false
  return aiEmployeeChatService.cancelChat(requestId, 'user-cancel')
})
ipcMain.handle('ai-employee:chat-models', (_event, position?: string) => aiEmployeeChatService.listModels(position))
ipcMain.handle('ai-employee:pick-attachments', () => aiEmployeeChatService.pickAttachments())
ipcMain.handle('ai-employee:materialize-markdown-report', (_event, content: string) => materializeGeneratedMarkdownReply(content))
ipcMain.handle('ai-employee:browser:show', (_event, bounds: BrowserBounds) => workspace?.showAiEmployeeBrowser(bounds))
ipcMain.handle('ai-employee:browser:hide', () => workspace?.hideAiEmployeeBrowser())
ipcMain.handle('ai-employee:browser:navigate', (_event, url: string) => workspace?.aiEmployeeNavigate(url))
ipcMain.handle('ai-employee:browser:back', () => workspace?.aiEmployeeBack())
ipcMain.handle('ai-employee:browser:forward', () => workspace?.aiEmployeeForward())
ipcMain.handle('ai-employee:browser:reload', () => workspace?.aiEmployeeReload())
ipcMain.handle('ai-employee:browser:url', () => workspace?.aiEmployeeGetUrl() || '')
ipcMain.handle('ai-employee:extract-current', () => workspace?.aiEmployeeExtractInfo())
ipcMain.handle('ai-employee:cny-usd-rate', async (): Promise<{ usdPerCny: number; fetchedAt: string; source: string } | null> => {
  const now = Date.now()
  if (cnyUsdExchangeRateCache && now - cnyUsdExchangeRateCache.at < 60 * 60 * 1000) {
    return { usdPerCny: cnyUsdExchangeRateCache.usdPerCny, fetchedAt: new Date(cnyUsdExchangeRateCache.at).toISOString(), source: `${cnyUsdExchangeRateCache.source}（1小时缓存）` }
  }
  try {
    const source = 'ExchangeRate-API CNY 基准公开汇率 https://open.er-api.com/v6/latest/CNY'
    const response = await fetch('https://open.er-api.com/v6/latest/CNY', { signal: AbortSignal.timeout(10_000) })
    const body = await response.json().catch(() => null) as { result?: string; rates?: { USD?: unknown } } | null
    const usdPerCny = Number(body?.rates?.USD)
    if (!response.ok || body?.result !== 'success' || !Number.isFinite(usdPerCny) || usdPerCny <= 0 || usdPerCny > 1) return null
    cnyUsdExchangeRateCache = { at: now, usdPerCny, source }
    return { usdPerCny, fetchedAt: new Date(now).toISOString(), source }
  } catch { return null }
})
ipcMain.handle('ai-employee:amazon-resolve', (_event, keyword: string) => workspace?.resolveAmazonTopResult(keyword) ?? Promise.resolve(null))
ipcMain.handle('ai-employee:amazon-market-stats', (_event, keyword: string) => {
  const settings = readAmazonDataSource()
  return workspace?.collectAmazonMarketSamples(keyword, settings) ?? Promise.resolve(null)
})
ipcMain.handle('ai-employee:amazon-listing-evidence', (_event, asins: string[]) => {
  const settings = readAmazonDataSource()
  return workspace?.collectAmazonListingEvidence(Array.isArray(asins) ? asins : [], { maxListings: 8, cacheHours: settings.cacheHours }) ?? Promise.resolve([])
})
ipcMain.handle('ai-employee:amazon-review-evidence', (_event, asins: string[]) => {
  const settings = readAmazonDataSource()
  return workspace?.collectAmazonReviewEvidence(Array.isArray(asins) ? asins : [], { maxListings: 5, cacheHours: settings.cacheHours }) ?? Promise.resolve([])
})
ipcMain.handle('ai-employee:derive-amazon-keywords', (_event, intent) => aiEmployeeChatService.deriveAmazonKeywords(intent))
ipcMain.handle('ai-employee:infer-evidence', (_event, input) => aiEmployeeChatService.inferDifferentiationAndCompliance(input))
ipcMain.handle('amazon-data-source:get', () => publicAmazonDataSource())
ipcMain.handle('amazon-data-source:save', (_event, input: { apiKey?: string; site: string; pages: number; maxSamples: number; cacheHours: number }) => {
  if (!secretStorageAvailable()) throw new Error('当前系统安全存储不可用，不能保存 Amazon API Key')
  const current = readAmazonDataSource()
  const apiKey = String(input.apiKey || '').trim()
  const next: AmazonDataSourceSettings = {
    encryptedApiKey: apiKey ? encryptSecret(apiKey) : current.encryptedApiKey,
    site: 'US',
    pages: Math.min(2, Math.max(1, Math.floor(Number(input.pages) || 1))),
    maxSamples: Math.min(48, Math.max(1, Math.floor(Number(input.maxSamples) || 24))),
    cacheHours: Math.min(168, Math.max(1, Math.floor(Number(input.cacheHours) || 24)))
  }
  fs.mkdirSync(path.dirname(amazonDataSourcePath()), { recursive: true })
  fs.writeFileSync(amazonDataSourcePath(), JSON.stringify(next), { mode: 0o600 })
  amazonDataSourceCache.clear()
  if (apiKey) process.env.OMKAR_API_KEY = apiKey
  return publicAmazonDataSource(next)
})
ipcMain.handle('amazon-data-source:clear', () => {
  try { fs.unlinkSync(amazonDataSourcePath()) } catch { /* already clear */ }
  amazonDataSourceCache.clear()
  delete process.env.OMKAR_API_KEY
})
ipcMain.handle('amazon-data-source:test', async () => {
  const apiKey = resolveOmkarApiKey()
  if (!apiKey) return { ok: false, message: '请先保存 API Key' }
  try {
    const url = new URL(amazonScraperSearchEndpoint())
    url.searchParams.set('query', 'dog grooming brush')
    url.searchParams.set('country_code', 'US')
    const response = await fetch(url, { headers: { 'API-Key': apiKey }, signal: AbortSignal.timeout(20_000) })
    const body = await response.json().catch(() => ({})) as { results?: unknown[]; detail?: string; message?: string }
    if (!response.ok) return { ok: false, message: describeOmkarCloudError(response.status, body) }
    return { ok: true, message: '连接成功', samples: Array.isArray(body.results) ? body.results.length : 0 }
  } catch (error) { return { ok: false, message: error instanceof Error ? error.message : '连接失败' } }
})
// ---------- 大模型API Key 只读状态（仅返回掩码，绝不回传完整 Key） ----------
function maskLlmKey(value: string): string {
  if (!value) return ''
  return value.length > 12 ? `${value.slice(0, 4)}****${value.slice(-4)}` : `${value.slice(0, 2)}****`
}
ipcMain.handle('llm-keys:list', () => {
  const envKeys: Array<{ id: string; key: string }> = [
    { id: 'bailian', key: String(process.env.BAILIAN_API_KEY || '').trim() },
    { id: 'deepseek', key: String(process.env.DEEPSEEK_API_KEY || '').trim() },
    { id: 'ark', key: String(process.env.ARK_API_KEY || '').trim() },
    { id: 'openai', key: String(process.env.OPENAI_IMAGE_API_KEY || '').trim() },
    { id: 'linduo', key: String(process.env.LINDUO_API_KEY || '').trim() }
  ]
  return envKeys.map(item => ({ id: item.id, configured: Boolean(item.key), maskedKey: maskLlmKey(item.key) }))
})
// ---------- 大模型API Key 管理：保存（按行回写 .env.local）/ 连接测试 / 一键重启 ----------
const LLM_KEY_ENV_NAME: Record<string, string> = {
  bailian: 'BAILIAN_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  ark: 'ARK_API_KEY',
  openai: 'OPENAI_IMAGE_API_KEY',
  linduo: 'LINDUO_API_KEY'
}
// 与 loadLocalEnvironment 的查找顺序保持一致；打包态回写 userData（asar 只读不可写），开发态优先仓库内既有文件
function envLocalFilePath(): string {
  const candidates = envLocalCandidates()
  if (app.isPackaged) return candidates[0]
  return candidates.find(candidate => fs.existsSync(candidate)) ?? candidates[0]
}
// 按行回写：仅替换 ^KEY= 行的值，保留其余行/注释/顺序与换行风格；缺失则在文件末尾追加；空值写 KEY=（视为清除）
function writeEnvLocalKey(key: string, value: string): void {
  const file = envLocalFilePath()
  const raw = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  if (!raw.trim()) {
    fs.writeFileSync(file, `${key}=${value}\n`, { mode: 0o600 })
    return
  }
  const bom = raw.startsWith('\uFEFF') ? '\uFEFF' : ''
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const pattern = new RegExp(`^${key}=`)
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/)
  let found = false
  const next = lines.map(line => {
    if (pattern.test(line)) { found = true; return `${key}=${value}` }
    return line
  })
  if (!found) {
    const entry = `${key}=${value}`
    // 文件以换行结尾时最后的空串代表结尾换行，新键插在其前，避免产生多余空行
    if (next[next.length - 1] === '') next.splice(next.length - 1, 0, entry)
    else next.push(entry)
  }
  fs.writeFileSync(file, bom + next.join(eol), { mode: 0o600 })
}
ipcMain.handle('llm-keys:save', (_event, input: { id?: string; value?: string }) => {
  try {
    const envName = LLM_KEY_ENV_NAME[String(input?.id || '')]
    if (!envName) return { ok: false, error: '未知的提供商' }
    const value = String(input?.value ?? '').trim()
    writeEnvLocalKey(envName, value)
    process.env[envName] = value
    refreshLlmBoundServices(envName)
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '保存失败' }
  }
})
const LLM_KEY_TEST_TIMEOUT_MS = 10_000
// 轻量鉴权探测：仅返回状态码/摘要级错误，绝不回传密钥内容
async function testLlmKey(id: string): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
  const started = Date.now()
  const latency = (): number => Date.now() - started
  const signal = AbortSignal.timeout(LLM_KEY_TEST_TIMEOUT_MS)
  const key = String(process.env[LLM_KEY_ENV_NAME[id]] || '').trim()
  if (!key) return { ok: false, latencyMs: latency(), error: '未配置 Key' }
  const authHeaders = { Authorization: `Bearer ${key}` }
  try {
    if (id === 'bailian' || id === 'deepseek') {
      const base = (id === 'bailian'
        ? process.env.BAILIAN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
        : process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '')
      const response = await fetch(`${base}/models`, { headers: authHeaders, signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return { ok: true, latencyMs: latency() }
    }
    if (id === 'ark') {
      const base = (process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/+$/, '')
      const modelsResponse = await fetch(`${base}/models`, { headers: authHeaders, signal })
      if (modelsResponse.ok) return { ok: true, latencyMs: latency() }
      // /models 不可用时退化为最小 chat 请求（text 模型优先，max_tokens=1）
      const model = configuredModels(process.env.ARK_TEXT_MODELS)[0] || configuredModels(process.env.ARK_VIDEO_MODELS)[0]
      if (!model) return { ok: false, latencyMs: latency(), error: `HTTP ${modelsResponse.status}，且未配置 ARK_TEXT_MODELS/ARK_VIDEO_MODELS 无法二次验证` }
      const chatResponse = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: 'ping' }], max_tokens: 1 }),
        signal
      })
      if (!chatResponse.ok) throw new Error(`HTTP ${chatResponse.status}`)
      return { ok: true, latencyMs: latency() }
    }
    if (id === 'openai') {
      const proxy = String(process.env.IMAGE_PROXY_URL || '').trim()
      if (!proxy) return { ok: false, latencyMs: latency(), error: '未配置 IMAGE_PROXY_URL，无法经代理访问 OpenAI' }
      // 与 OpenAIImageService 相同的独立 session 代理方式
      const proxySession = session.fromPartition('llm-key-openai-probe')
      await proxySession.setProxy({ proxyRules: proxy.replace(/^https?:\/\//i, '') })
      const response = await proxySession.fetch('https://api.openai.com/v1/models', { headers: authHeaders, signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return { ok: true, latencyMs: latency() }
    }
    if (id === 'linduo') {
      // 零度API 走 OpenAI 兼容的 /v1/models 探测，默认 base https://api000.com/v1
      const base = (process.env.LINDUO_BASE_URL || 'https://api000.com/v1').replace(/\/+$/, '')
      const response = await fetch(`${base}/models`, { headers: authHeaders, signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return { ok: true, latencyMs: latency() }
    }
    return { ok: false, latencyMs: latency(), error: '未知的提供商' }
  } catch (error) {
    const detail = error instanceof Error ? error.message : '连接失败'
    const summary = error instanceof Error && error.name === 'TimeoutError' ? '请求超时（10秒）' : detail.split(key).join('****')
    return { ok: false, latencyMs: latency(), error: summary }
  }
}
ipcMain.handle('llm-keys:test', async (_event, input: { id?: string }) => {
  const id = String(input?.id || '')
  if (!LLM_KEY_ENV_NAME[id]) return { ok: false, error: '未知的提供商' }
  try {
    return await testLlmKey(id)
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : '连接测试失败' }
  }
})
ipcMain.handle('llm-keys:restart', () => {
  app.relaunch()
  app.exit(0)
})
// ---------- 零度API 登录态 + 价格抓取 IPC 桥（详见 LinduoLoginService） ----------
ipcMain.handle('linduo-login:status', async (_event, accessToken: unknown) => {
  return linduoLoginService.getLoginStatus(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-login:login', async (_event, accessToken: unknown, username: unknown, password: unknown) => {
  if (typeof username !== 'string' || typeof password !== 'string') {
    throw new Error('请提供零度API 用户名与密码')
  }
  return linduoLoginService.login(typeof accessToken === 'string' ? accessToken : null, username, password)
})
ipcMain.handle('linduo-login:logout', async (_event, accessToken: unknown) => {
  return linduoLoginService.logout(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-pricing:list', async (_event, accessToken: unknown) => {
  return linduoLoginService.getPricing(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-pricing:refresh', async (_event, accessToken: unknown, credentials: unknown) => {
  const creds = (credentials && typeof credentials === 'object')
    ? credentials as { username?: unknown; password?: unknown }
    : undefined
  return linduoLoginService.refreshPricing(
    typeof accessToken === 'string' ? accessToken : null,
    creds && typeof creds.username === 'string' && typeof creds.password === 'string'
      ? { username: creds.username, password: creds.password }
      : undefined
  )
})
// ---------- 零度API 聊天模型选用 + 例外 + Tier IPC 桥 (M1/R-2，详见 LinduoChatModelService) ----------
ipcMain.handle('linduo-chat-models:list', async (_event, accessToken: unknown) => {
  return linduoChatModelService.listChatModels(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-chat-models:list-all', async (_event, accessToken: unknown) => {
  return linduoChatModelService.listAllChatModels(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-chat-models:set-enabled', async (_event, accessToken: unknown, id: unknown, enabled: unknown) => {
  if (typeof id !== 'string') throw new Error('模型 id 无效')
  if (typeof enabled !== 'boolean') throw new Error('enabled 必须为 boolean')
  return linduoChatModelService.setChatModelEnabled(typeof accessToken === 'string' ? accessToken : null, id, enabled)
})
ipcMain.handle('linduo-exceptions:list', async (_event, accessToken: unknown) => {
  return linduoChatModelService.listExceptions(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-exceptions:set', async (_event, accessToken: unknown, userId: unknown, modelId: unknown, kind: unknown) => {
  if (typeof userId !== 'string') throw new Error('userId 无效')
  if (typeof modelId !== 'string') throw new Error('modelId 无效')
  if (kind !== 'GRANT' && kind !== 'REVOKE') throw new Error('kind 必须为 GRANT 或 REVOKE')
  return linduoChatModelService.setException(typeof accessToken === 'string' ? accessToken : null, userId, modelId, kind)
})
ipcMain.handle('linduo-exceptions:revoke', async (_event, accessToken: unknown, userId: unknown, modelId: unknown) => {
  if (typeof userId !== 'string') throw new Error('userId 无效')
  if (typeof modelId !== 'string') throw new Error('modelId 无效')
  return linduoChatModelService.revokeException(typeof accessToken === 'string' ? accessToken : null, userId, modelId)
})
ipcMain.handle('linduo-tiers:list', async (_event, accessToken: unknown) => {
  return linduoChatModelService.listTiers(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-tiers:get-models', async (_event, accessToken: unknown, tierId: unknown) => {
  if (typeof tierId !== 'string') throw new Error('tierId 无效')
  return linduoChatModelService.getTierModels(typeof accessToken === 'string' ? accessToken : null, tierId)
})
ipcMain.handle('linduo-tiers:set-models', async (_event, accessToken: unknown, tierId: unknown, modelIds: unknown) => {
  if (typeof tierId !== 'string') throw new Error('tierId 无效')
  if (!Array.isArray(modelIds) || !modelIds.every(m => typeof m === 'string')) throw new Error('modelIds 必须为 string[]')
  return linduoChatModelService.setTierModels(typeof accessToken === 'string' ? accessToken : null, tierId, modelIds as string[])
})
ipcMain.handle('linduo-members:get-tier-and-exceptions', async (_event, accessToken: unknown, memberId: unknown) => {
  if (typeof memberId !== 'string') throw new Error('memberId 无效')
  return linduoChatModelService.getMemberTierAndExceptions(typeof accessToken === 'string' ? accessToken : null, memberId)
})
ipcMain.handle('linduo-members:set-tier', async (_event, accessToken: unknown, memberId: unknown, tierId: unknown) => {
  if (typeof memberId !== 'string') throw new Error('memberId 无效')
  if (tierId !== null && typeof tierId !== 'string') throw new Error('tierId 必须为 string 或 null')
  return linduoChatModelService.setMemberTier(typeof accessToken === 'string' ? accessToken : null, memberId, tierId as string | null)
})
ipcMain.handle('linduo-me:get-tier-and-exceptions', async (_event, accessToken: unknown) => {
  return linduoChatModelService.getMyTierAndExceptions(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-preferred:get', async (_event, accessToken: unknown) => {
  return linduoChatModelService.getPreferredModel(typeof accessToken === 'string' ? accessToken : null)
})
ipcMain.handle('linduo-preferred:set', async (_event, accessToken: unknown, modelId: unknown) => {
  if (modelId !== null && typeof modelId !== 'string') throw new Error('modelId 无效')
  return linduoChatModelService.setPreferredModel(typeof accessToken === 'string' ? accessToken : null, modelId as string | null)
})
ipcMain.handle('amazon-data-source:search', async (_event, keyword: string): Promise<AmazonDataSourceSearchResult> => {
  const settings = readAmazonDataSource()
  const apiKey = resolveOmkarApiKey()
  if (!apiKey) return { samples: null, error: 'Amazon API Key 未配置' }
  const term = String(keyword || '').trim()
  if (!term) return { samples: null, error: 'Amazon 检索词为空' }
  const cacheKey = `${settings.site}|${settings.pages}|${settings.maxSamples}|${term.toLowerCase()}`
  const cached = amazonDataSourceCache.get(cacheKey)
  if (cached && Date.now() - cached.at < settings.cacheHours * 3600 * 1000) {
    return { ...cached.result, meta: cached.result.meta ? { ...cached.result.meta, cacheHit: true } : undefined }
  }
  try {
    const all: AmazonDataSourceSearchResult['samples'] = []
    let rawCount = 0
    let pagesFetched = 0
    let partialError = ''
    const numberValue = (value: unknown): number | null => {
      if (typeof value === 'number' && Number.isFinite(value)) return value
      const parsed = Number(String(value ?? '').replace(/[^0-9.]/g, ''))
      return Number.isFinite(parsed) && String(value ?? '').trim() ? parsed : null
    }
    const booleanValue = (value: unknown): boolean => value === true || value === 1 || /^(?:true|yes|sponsored|1)$/i.test(String(value ?? '').trim())
    const textValue = (value: unknown): string => String(value ?? '')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/(?:&#39;|&apos;)/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
      .replace(/&#x([\da-f]+);/gi, (_match, code) => String.fromCodePoint(Number.parseInt(code, 16)))
      .replace(/\s+/g, ' ')
      .trim()
    for (let page = 1; page <= settings.pages && all.length < settings.maxSamples; page += 1) {
      const url = new URL(amazonScraperSearchEndpoint())
      url.searchParams.set('query', term)
      url.searchParams.set('country_code', 'US')
      url.searchParams.set('page', String(page))
      const response = await fetch(url, { headers: { 'API-Key': apiKey }, signal: AbortSignal.timeout(30_000) })
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        partialError = `第${page}页：${describeOmkarCloudError(response.status, body)}`
        if (!all.length) return { samples: null, error: `Amazon 数据接口${partialError}` }
        break
      }
      const body = await response.json().catch(() => ({})) as { results?: Array<Record<string, unknown>> }
      if (!Array.isArray(body.results)) {
        partialError = `第${page}页返回格式异常`
        if (!all.length) return { samples: null, error: `Amazon 数据接口${partialError}` }
        break
      }
      pagesFetched += 1
      rawCount += body.results.length
      const known = new Set(all.map(item => item.asin))
      for (const item of body.results) {
        const asin = String(item.asin || '').trim().toUpperCase()
        const title = textValue(item.title || item.product_name)
        if (!asin || !title || known.has(asin)) continue
        known.add(asin)
        all.push({
          asin,
          title,
          price: numberValue(item.price ?? item.current_price),
          rating: numberValue(item.rating),
          reviews: numberValue(item.reviews ?? item.ratings_total),
          salesVolume: textValue(item.sales_volume ?? item.salesVolume) || null,
          bsr: numberValue(item.bsr ?? item.best_sellers_rank ?? item.sales_rank),
          page,
          sponsored: booleanValue(item.is_sponsored ?? item.sponsored),
          source: 'api'
        })
        if (all.length >= settings.maxSamples) break
      }
      if (body.results.length < 5) break
    }
    if (!all.length) return { samples: null, error: 'Amazon 搜索未返回有效商品样本' }
    const result: AmazonDataSourceSearchResult = {
      samples: all,
      ...(partialError ? { error: `Amazon 数据接口部分完成：${partialError}` } : {}),
      meta: { source: 'api', pagesRequested: settings.pages, pagesFetched, rawCount, uniqueCount: all.length, truncated: all.length >= settings.maxSamples, cacheHit: false }
    }
    amazonDataSourceCache.set(cacheKey, { at: Date.now(), result })
    return result
  } catch (error) { return { samples: null, error: error instanceof Error ? error.message : 'Amazon 数据接口连接失败' } }
})
// ---------- 知识库两大类：MaxKB 数据集管理 + 本地分类注册表（MaxkbKnowledgeService） ----------
ipcMain.handle('kb:list', () => maxkbKnowledgeService.list())
ipcMain.handle('kb:create-custom', (_event, request: { name: string; description: string }) => maxkbKnowledgeService.createCustom(request.name, request.description))
ipcMain.handle('kb:ensure-agent', (_event, agentKey: KbAgentKey) => maxkbKnowledgeService.ensureAgentKb(agentKey))
ipcMain.handle('kb:delete', (_event, kbId: string) => maxkbKnowledgeService.deleteKb(kbId))
ipcMain.handle('kb:docs', (_event, kbId: string) => maxkbKnowledgeService.listDocs(kbId))
ipcMain.handle('kb:upload', (_event, request: { kbId: string; filePaths: string[]; category?: string }) => maxkbKnowledgeService.uploadDocs(request.kbId, request.filePaths, request.category))
ipcMain.handle('kb:category-create', (_event, request: { kbId: string; name: string; parent?: string }) => maxkbKnowledgeService.createCategory(request.kbId, request.name, request.parent))
ipcMain.handle('kb:category-rename', (_event, request: { kbId: string; oldName: string; newName: string }) => maxkbKnowledgeService.renameCategory(request.kbId, request.oldName, request.newName))
ipcMain.handle('kb:category-delete', (_event, request: { kbId: string; name: string }) => maxkbKnowledgeService.deleteCategory(request.kbId, request.name))
ipcMain.handle('kb:doc-assign', (_event, request: { kbId: string; docIds: string[]; category: string | null }) => maxkbKnowledgeService.assignDocs(request.kbId, request.docIds, request.category))
ipcMain.handle('kb:parse', (_event, request: { kbId: string; docIds: string[] }) => maxkbKnowledgeService.parseDocs(request.kbId, request.docIds))
ipcMain.handle('kb:stop-parse', (_event, request: { kbId: string; docIds: string[] }) => maxkbKnowledgeService.stopParse(request.kbId, request.docIds))
ipcMain.handle('kb:delete-docs', (_event, request: { kbId: string; docIds: string[] }) => maxkbKnowledgeService.deleteDocs(request.kbId, request.docIds))
// ---------- 文章抓取（NewsCrawler 集成）：Docker 启停 + 抓取记录 + 同步 MaxKB ----------
ipcMain.handle('article-crawler:status', () => articleCrawlerService.status())
ipcMain.handle('article-crawler:start', () => articleCrawlerService.start())
ipcMain.handle('article-crawler:stop', () => articleCrawlerService.stop())
ipcMain.handle('article-crawler:config:get', () => articleCrawlerService.getConfig())
ipcMain.handle('article-crawler:config:save', (_event, input: Partial<{ installPath: string; webUiUrl: string; dataDir: string; autoStart: boolean }>) => articleCrawlerService.saveConfig(input || {}))
ipcMain.handle('article-crawler:pick-install-path', () => articleCrawlerService.pickInstallPath())
ipcMain.handle('article-crawler:open-install-dir', () => articleCrawlerService.openInstallDir())
ipcMain.handle('article-crawler:open-data-dir', () => articleCrawlerService.openDataDir())
ipcMain.handle('article-crawler:list-articles', () => articleCrawlerService.listArticles())
ipcMain.handle('article-crawler:extract', async (_event, url: string) => {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) throw new Error('请输入 http(s) 链接')
  return articleCrawlerService.extractByUrl(url)
})
ipcMain.handle('article-crawler:import', async (_event, request: { kbId?: string; filePaths: string[]; category?: string }) => {
  if (!request || !Array.isArray(request.filePaths) || !request.filePaths.length) throw new Error('请选择至少一篇文章')
  return articleCrawlerService.importToKnowledge({ kbId: request.kbId, filePaths: request.filePaths, category: request.category })
})
// ---------- 阶段 2.4：GraphRAG 集成（取代原 GraphRAG）----------
ipcMain.handle('kb:graph-stats', () => maxkbKnowledgeService.graphStats())
ipcMain.handle('kb:graph-expand', (_event, request: { query: string; topK?: number; hops?: number }) => maxkbKnowledgeService.graphExpand(request.query, { topK: request.topK, hops: request.hops }))
ipcMain.handle('kb:graph-rebuild', () => maxkbKnowledgeService.graphRebuild())
// ---------- 报告样例库 → 选品分析师知识库（I 阶段新增）：一键入库 4 真实样例 + 决策门禁 + 决策可追溯硬约束 ----------
const sampleLibraryKbIngestor = new SampleLibraryKbIngestor(maxkbKnowledgeService)
ipcMain.handle('sample-library-kb:describe', () => SampleLibraryKbIngestor.describeTarget())
ipcMain.handle('sample-library-kb:preview', () => sampleLibraryKbIngestor.preview())
ipcMain.handle('sample-library-kb:ingest', async (_event, options: { parse?: boolean } = {}) => sampleLibraryKbIngestor.ingest(options))
// I.2 阶段新增：报告样例库 → 守卫自动同步（预置技能）
ipcMain.handle('sample-library-kb:guardian-launch', () => SampleLibraryKbGuardianLauncher.launchNow(maxkbKnowledgeService, kbGuardianService))
ipcMain.handle('sample-library-kb:guardian-status', () => SampleLibraryKbGuardianLauncher.status(kbGuardianService))
// ---------- 知识库守卫：技能注册表 + 定时差异更新（KbGuardianService） ----------
ipcMain.handle('kbGuardian:list-skills', () => kbGuardianService.state())
ipcMain.handle('kbGuardian:create-skill', (_event, input: GuardianSkillInput) => kbGuardianService.createSkill(input))
ipcMain.handle('kbGuardian:update-skill', (_event, id: string, input: GuardianSkillInput) => kbGuardianService.updateSkill(id, input))
ipcMain.handle('kbGuardian:delete-skill', (_event, id: string) => kbGuardianService.deleteSkill(id))
ipcMain.handle('kbGuardian:run-now', (_event, id: string) => kbGuardianService.runNow(id))
ipcMain.handle('kbGuardian:list-logs', (_event, skillId?: string) => kbGuardianService.logs(skillId))
ipcMain.handle('kbGuardian:pick-dir', () => kbGuardianService.pickDir())
// J 阶段新增：按 logId 重试该次运行中所有失败的文件（复用 soft + softFallbackHard 路径）
ipcMain.handle('kbGuardian:retry-failed', (_event, request: { skillId: string; logId: string }) => kbGuardianService.retryFailedFiles(request))
// J 阶段新增：按 logId 拉取单条日志详情（含 failures 完整明细）
ipcMain.handle('kbGuardian:get-log-detail', (_event, request: { logId: string }) => {
  const logId = request?.logId
  if (!logId) return null
  return kbGuardianService.logs().then(list => list.find(item => item.id === logId) ?? null)
})
ipcMain.handle('ai-employee:export-document', async (_event, request: {
  title: string
  roleName: string
  createdAt: number
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
  format: 'word' | 'pdf' | 'markdown'
}) => {
  const safeTitle = (request.title || 'AI员工文档').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80)
  const formatConfig = {
    word: { extension: 'doc', name: 'Word 文档' },
    pdf: { extension: 'pdf', name: 'PDF 文档' },
    markdown: { extension: 'md', name: 'Markdown 文档' }
  }[request.format]
  const selected = await dialog.showSaveDialog({
    title: `下载${formatConfig.name}`,
    defaultPath: `${safeTitle}.${formatConfig.extension}`,
    filters: [{ name: formatConfig.name, extensions: [formatConfig.extension] }]
  })
  if (selected.canceled || !selected.filePath) return { canceled: true }

  const createdAt = new Date(request.createdAt).toLocaleString('zh-CN')
  const markdown = [
    `# ${request.title}`,
    '',
    `> 所属 AI 员工：${request.roleName}  `,
    `> 创建时间：${createdAt}`,
    '',
    ...request.messages.flatMap(message => [
      `## ${message.role === 'user' ? '提问' : `${request.roleName}回答`}`,
      '',
      message.content,
      ''
    ])
  ].join('\n')

  if (request.format === 'markdown') {
    fs.writeFileSync(selected.filePath, markdown, 'utf8')
    return { canceled: false, filePath: selected.filePath }
  }

  const sections = request.messages.map(message => `<section><h2>${message.role === 'user' ? '提问' : `${escapeHtml(request.roleName)}回答`}</h2>${renderMarkdownForWord(message.content)}</section>`).join('')
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${wordDocumentCss}</style></head><body><h1>${escapeHtml(request.title)}</h1><div class="meta">AI员工文档 · ${escapeHtml(request.roleName)} · ${escapeHtml(createdAt)}</div>${sections}</body></html>`

  if (request.format === 'word') {
    fs.writeFileSync(selected.filePath, `\uFEFF${html}`, 'utf8')
    return { canceled: false, filePath: selected.filePath }
  }

  const pdfWindow = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
  try {
    await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
    const pdf = await pdfWindow.webContents.printToPDF({ printBackground: true, pageSize: 'A4' })
    fs.writeFileSync(selected.filePath, pdf)
  } finally {
    pdfWindow.destroy()
  }
  return { canceled: false, filePath: selected.filePath }
})
// ---------- AI 员工：导出 Word 报告（F 阶段新增，走真 docx OOXML） ----------
ipcMain.handle('ai-employee:export-word-report', async (_event, request: {
  title: string
  markdown: string
  roleName?: string
}) => {
  const safeTitle = (request.title || '选品分析报告').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80)
  const selected = await dialog.showSaveDialog({
    title: '下载 Word 报告',
    defaultPath: `${safeTitle}.docx`,
    filters: [{ name: 'Word 文档', extensions: ['docx'] }]
  })
  if (selected.canceled || !selected.filePath) return { canceled: true }
  try {
    await reportMarkdownToDocxFile(request.markdown, selected.filePath, {
      title: safeTitle,
      author: request.roleName || '砚都跨境·选品分析师'
    })
    const buf = await reportMarkdownToDocxBuffer(request.markdown, { title: safeTitle })
    return { canceled: false, filePath: selected.filePath, byteSize: buf.length }
  } catch (err) {
    return { canceled: false, filePath: selected.filePath, error: (err as Error).message }
  }
})
// ---------- 报告样例库（G 阶段新增）：打开 .docx ----------
ipcMain.handle('ai-sample-library:open-docx', async (_event, request: { filePath: string }) => {
  try {
    if (!request.filePath) return { ok: false, error: 'filePath 缺失' }
    if (!fs.existsSync(request.filePath)) return { ok: false, error: '文件不存在：' + request.filePath }
    const errMsg = await shell.openPath(request.filePath)
    if (errMsg) return { ok: false, error: errMsg }
    return { ok: true, filePath: request.filePath }
  } catch (err) {
    return { ok: false, error: (err as Error).message }
  }
})
// ---------- 报告样例库（G 阶段新增）：列出全部样例元数据 ----------
ipcMain.handle('ai-sample-library:list', async () => buildSampleLibraryListPayload())
// ---------- Listing 工作台：批次导出（合并 Markdown / Word / CSV，CSV 带 UTF-8 BOM 供 Excel 直开） ----------
ipcMain.handle('listing:export', async (_event, request: {
  title: string
  format: 'word' | 'markdown' | 'csv'
  material: string
  packages: Array<{ siteLabel: string; languageCode: string; conclusion: string; content: string }>
}) => {
  const safeTitle = (request.title || 'Listing包').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80)
  const formatConfig = {
    word: { extension: 'doc', name: 'Word 文档' },
    markdown: { extension: 'md', name: 'Markdown 文档' },
    csv: { extension: 'csv', name: 'CSV 表格' }
  }[request.format]
  const selected = await dialog.showSaveDialog({
    title: `下载${formatConfig.name}`,
    defaultPath: `${safeTitle}.${formatConfig.extension}`,
    filters: [{ name: formatConfig.name, extensions: [formatConfig.extension] }]
  })
  if (selected.canceled || !selected.filePath) return { canceled: true }

  if (request.format === 'csv') {
    fs.writeFileSync(selected.filePath, `\uFEFF${buildListingCsv(request.packages)}`, 'utf8')
    return { canceled: false, filePath: selected.filePath }
  }

  const exportedAt = new Date().toLocaleString('zh-CN')
  const markdown = [
    `# ${request.title}`,
    '',
    `> 导出时间：${exportedAt} · 共 ${request.packages.length} 个 Listing 包`,
    '',
    '## 中文商品素材',
    '',
    request.material || '（未提供）',
    '',
    ...request.packages.flatMap((item, index) => [
      `## ${index + 1}. ${item.siteLabel} · ${item.languageCode}${item.conclusion ? ` · ${item.conclusion}` : ''}`,
      '',
      item.content,
      ''
    ])
  ].join('\n')

  if (request.format === 'markdown') {
    fs.writeFileSync(selected.filePath, markdown, 'utf8')
    return { canceled: false, filePath: selected.filePath }
  }

  const sections = request.packages.map((item, index) => `<section><h2>${index + 1}. ${escapeHtml(item.siteLabel)} · ${escapeHtml(item.languageCode)}${item.conclusion ? ` · ${escapeHtml(item.conclusion)}` : ''}</h2>${renderMarkdownForWord(item.content)}</section>`).join('')
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>${wordDocumentCss}</style></head><body><h1>${escapeHtml(request.title)}</h1><div class="meta">Listing 包导出 · ${exportedAt} · 共 ${request.packages.length} 包</div><section><h2>中文商品素材</h2>${renderMarkdownForWord(request.material || '（未提供）')}</section>${sections}</body></html>`
  fs.writeFileSync(selected.filePath, `\uFEFF${html}`, 'utf8')
  return { canceled: false, filePath: selected.filePath }
})
ipcMain.handle('browser:translate', async (_event, mode: BrowserTranslationMode) => {
  if (!workspace) throw new Error('浏览器尚未初始化')
  await workspace.setTranslationMode(mode)
  const entries = await workspace.extractTranslationTexts(80)
  if (!entries.length) return { translated:0, detectedLanguages:[], mode }
  const translated = await translationService.translateTexts(entries.map(item=>item.text))
  await workspace.applyTranslations(entries.map(item=>({id:item.id,translated:translated.get(item.text)||item.text})),mode)
  return { translated:entries.length, detectedLanguages:[], mode }
})
ipcMain.handle('browser:translation:restore', () => workspace?.restoreTranslations())
ipcMain.handle('browser:collector:start', () => workspace?.startBuiltInCollector())
ipcMain.handle('browser:collector:sync-server-collected', (_event, urls: string[]) => workspace?.syncServerSupplyCollectedUrls(urls))
ipcMain.handle('browser:collector:list', () => workspace?.getBuiltInCollectorState())
ipcMain.handle('browser:collector:remove', (_event, url: string) => workspace?.removeBuiltInCollectorProduct(url))
ipcMain.handle('browser:collector:cancel', () => workspace?.stopBuiltInCollector())
ipcMain.handle('browser:collector:confirm', async (_event, orgId: string, accessToken: string) => {
  if (!workspace) throw new Error('采集浏览器尚未初始化')
  const state = await workspace.getBuiltInCollectorState()
  const result = importCollectorProducts(validateBuiltInCollectorProducts(state.products))
  await workspace.stopBuiltInCollector()
  if (orgId && accessToken && sharedCandidates) {
    for (const platformCode of [...new Set(result.mapped.map(item => item.platformCode))]) {
      const products = result.mapped.filter(item => item.platformCode === platformCode)
      await sharedCandidates.enqueue(orgId, createCollectorTask(platformCode as SupplyPlatformCode), products, accessToken)
    }
  }
  return result
})
ipcMain.handle('browser:ebay-plugin:start', () => workspace?.startEbayPlugin())
ipcMain.handle('browser:ebay-plugin:state', () => workspace?.getEbayPluginState())
ipcMain.handle('browser:ebay-plugin:remove', (_event, url:string) => workspace?.removeEbayPluginProduct(url))
ipcMain.handle('browser:ebay-plugin:clear', () => workspace?.clearEbayPluginProducts())
ipcMain.handle('browser:ebay-plugin:stop', () => workspace?.stopEbayPlugin())
ipcMain.handle('browser:ebay-delivery-country:set', (_event, country:EbayDeliveryCountry) => workspace?.setEbayDeliveryCountry(country))
ipcMain.handle('browser:ebay-delivery-language:get', () => workspace?.getEbayDeliveryLanguage())
ipcMain.handle('task:create', (_event, draft: SelectionTaskDraft) => {
  const task: SelectionTask = {
    ...draft,
    id: crypto.randomUUID(),
    stage: 'OZON_LIST_PENDING',
    createdAt: new Date().toISOString()
  }
  if (task.selectionMode === 'FORWARD_SUPPLY' && !['1688','GIGACLOUD'].includes(task.supplyPlatforms[0]) && !adapterForCode(task.supplyPlatforms[0])) throw new Error(`当前供应链平台（${task.supplyPlatforms[0]}）仅完成浏览器接入，商品采集器尚未接入`)
  tasks.set(task.id, task)
  database?.saveTask(task)
  return task
})

ipcMain.handle('task:latest', () => database?.getLatestWorkspace() ?? null)
registerSharedCandidateIpc({
  handle: (channel, listener) => ipcMain.handle(channel, listener as never),
  getDatabase: () => database,
  getWorkspace: () => workspace,
  getCoordinator: () => sharedCandidates,
  requireEditPermission: requireInboundEditPermission
})
registerDevRulesIpc({
  handle: (channel, listener) => ipcMain.handle(channel, listener as never),
  fetchImpl: (url, init) => net.fetch(url, init),
  getServerUrl: () => readServerUrl(),
  getRootDir: () => findRepoRootFrom(app.getAppPath()) || findRepoRootFrom(process.cwd())
})
const workflowOf = (): SharedWorkflowCoordinator => {
  if (!sharedWorkflow) throw new Error('共享工作流协调器尚未初始化')
  return sharedWorkflow
}
ipcMain.handle('selection:list', (_event, orgId: string, accessToken: string) => workflowOf().listSelections(orgId, accessToken))
ipcMain.handle('selection:import', (_event, orgId: string, request: SelectionImportRequest, accessToken: string) => workflowOf().importSelection(orgId, accessToken, request))
ipcMain.handle('selection:decide', (_event, orgId: string, id: string, decision: SelectionDecision, accessToken: string) => workflowOf().decideSelection(orgId, accessToken, id, decision))
ipcMain.handle('selection:categorize', (_event, orgId: string, id: string, category: string, subcategory: string, tertiaryCategory: string, accessToken: string) => workflowOf().categorizeSelection(orgId, accessToken, id, category, subcategory, tertiaryCategory))
ipcMain.handle('selection:return-to-candidates', (_event, orgId: string, id: string, accessToken: string) => workflowOf().returnSelection(orgId, accessToken, id))
ipcMain.handle('comparison:list', (_event, orgId: string, accessToken: string) => workflowOf().listComparisons(orgId, accessToken))
ipcMain.handle('comparison:import', (_event, orgId: string, request: ComparisonImportRequest, accessToken: string) => workflowOf().importComparison(orgId, accessToken, request.product))
ipcMain.handle('comparison:update', (_event, orgId: string, request: ComparisonUpdateRequest, accessToken: string) => workflowOf().updateComparison(orgId, accessToken, request))
ipcMain.handle('comparison:promote', (_event, orgId: string, request: ComparisonPromotionRequest, accessToken: string) => workflowOf().promoteComparison(orgId, accessToken, request))
ipcMain.handle('workflow:counts', () => database?.getWorkflowCounts() ?? { collected: 0, compared: 0, selected: 0, stocked: 0, listed: 0, purchasing: 0, reconciled: 0 })
ipcMain.handle('warehouse:list', (_event, orgId: string, accessToken: string) => workflowOf().listWarehouse(orgId, accessToken))
ipcMain.handle('candidate:excluded-keys', async (_event, orgId: string, accessToken: string) => [...await workflowOf().excludedSupplyKeys(orgId, accessToken)])
ipcMain.handle('workflow:export-local-history', () => {
  if (!database) throw new Error('数据库尚未初始化')
  return database.exportWorkflowHistory()
})
ipcMain.handle('workflow:migrate-history', (_event, orgId: string, accessToken: string, history: WorkflowHistoryExport, dryRun: boolean) => workflowOf().migrateHistory(orgId, accessToken, history, dryRun))
ipcMain.handle('app:build-stamp', () => {
  let installed: { version: string; builtAt: string } = { version: app.getVersion(), builtAt: '' }
  try {
    installed = JSON.parse(fs.readFileSync(path.join(app.getAppPath(), 'dist', 'build-stamp.json'), 'utf8')) as { version: string; builtAt: string }
  } catch { /* 内置戳缺失回退 app.getVersion() */ }
  let running = installed
  let hot = false
  try {
    const hotStamp = path.join(hotRoot(), 'version.json')
    if (hotEnabled() && fs.existsSync(hotStamp)) {
      running = JSON.parse(fs.readFileSync(hotStamp, 'utf8')) as { version: string; builtAt: string }
      hot = true
    }
  } catch { /* 热更戳损坏回退内置 */ }
  return { version: running.version, builtAt: running.builtAt, installedVersion: installed.version, installedBuiltAt: installed.builtAt, hot }
})
ipcMain.handle('member:announce', (_event, label: unknown) => {
  database?.announceCollector(typeof label === 'string' ? label : '')
  return true
})
ipcMain.handle('warehouse:list-delisted', (_event, orgId: string, accessToken: string) => workflowOf().listDelistedWarehouse(orgId, accessToken))
ipcMain.handle('warehouse:delist', async (_event, orgId: string, id: string, reason: string, accessToken: string) => {
  await requireInboundEditPermission(accessToken)
  return workflowOf().delistWarehouse(orgId, accessToken, id, reason)
})
ipcMain.handle('warehouse:restore', async (_event, orgId: string, id: string, accessToken: string) => {
  await requireInboundEditPermission(accessToken)
  return workflowOf().restoreWarehouse(orgId, accessToken, id)
})
ipcMain.handle('warehouse:set-region', async (_event, orgId: string, id: string, region: string, accessToken: string) => {
  await requireInboundEditPermission(accessToken)
  return workflowOf().setWarehouseRegion(orgId, accessToken, id, region)
})
ipcMain.handle('warehouse:copy-pallet', async (_event, orgId: string, id: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  const product = await workflowOf().getWarehouseProduct(orgId, accessToken, id)
  const row = database.buildPalletInboundRow(product)
  const items = await workflowOf().intakeInbound(orgId, accessToken, [{ ...row, resetConfirmed: true }])
  database.syncInboundCache(items)
  return items
})
ipcMain.handle('warehouse:delete-product', async (_event, id: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  return database.deleteSupplyProduct(id)
})
ipcMain.handle('warehouse:return-preferred', async (_event, orgId: string, id: string, accessToken: string) => {
  await requireInboundEditPermission(accessToken)
  return workflowOf().returnWarehouseToPreferred(orgId, accessToken, id)
})
ipcMain.handle('warehouse:download', async (_event, orgId: string, warehouseProductId: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  if (!workspace) throw new Error('应用内浏览器尚未初始化')
  await requireInboundEditPermission(accessToken)
  const product = await workflowOf().getWarehouseProduct(orgId, accessToken, warehouseProductId)
  try {
    return await new SupplyProductDownloadService(database, workspace).download(product, accessToken)
  } catch (error) {
    // IPC 不保留自定义 error.code：会话过期以消息码透传，渲染端刷新后重试一次
    if ((error as { code?: string }).code === 'SERVER_SESSION_EXPIRED') throw new Error('SERVER_SESSION_EXPIRED')
    // 供应会话失效（重启丢会话级 cookie / 服务端过期）：按已存凭据自动恢复登录后重试一次，不把重新登录甩给用户
    if ((error as { code?: string }).code === 'SUPPLY_LOGIN_REQUIRED') {
      const activationVersion = await workspace.ensureGigaSupplyView()
      const row = database.getMarketplaceCredential('supply:GIGACLOUD:default')
      let password = ''
      if (row?.encrypted_password && secretStorageAvailable()) password = tryDecryptSecret(row.encrypted_password)
      const restored = activationVersion === null ? null : await workspace.ensureGigaCloudLogin(row?.username || '', password, row?.automation_mode === 'AUTO_FILL', activationVersion)
      if (restored?.loginStatus === 'ONLINE') {
        return await new SupplyProductDownloadService(database, workspace).download(product, accessToken)
      }
    }
    throw error
  }
})
ipcMain.handle('warehouse:download-list', async (_event, accessToken?: string) => {
  if (database && accessToken) {
    try {
      // 换机补档：服务端已存在的产品详情页（meta 为真源）补建本机缺失档案，pageUrl 指向真实服务端页面；不写服务端
      const serverUrl = readServerUrl().replace(/\/+$/, '')
      const response = await net.fetch(`${serverUrl}/api/product-pages`, { headers: { Authorization: `Bearer ${accessToken}` } })
      if (response.ok) {
        const body = await response.json() as { items?: unknown[] } | null
        const missing = buildSupplyDownloadBackfill(serverUrl, Array.isArray(body?.items) ? body.items : [], database.listSupplyDownloads())
        database.materializeMissingSupplyDownloads(missing)
      }
    } catch { /* 服务端详情页列表不可达时回落本机下载档案缓存 */ }
  }
  const records = database?.listSupplyDownloads() ?? []
  // 为 DOWNLOADED 记录补上 imageAssets/videoAssets（从产品页 HTML 解析，失败不影响其他字段）
  return await Promise.all(records.map(async record => {
    if (record.status !== 'DOWNLOADED' || !record.pageUrl) return record
    try {
      const bundle = await fetchProductPageFacts(record.pageUrl, record.warehouseProductId, '', false)
      if (!bundle) return record
      return { ...record, imageAssets: bundle.imageAssets, videoAssets: bundle.videoAssets }
    } catch (_error) {
      return record
    }
  }))
})
// 验收钩子：CODEX_UI_TEST 下可以 YANDU_DROP_IPC 声明单通道缺席，复现旧主进程缺通道场景验证中文兜底横幅
const droppedIpcChannel = process.env.CODEX_UI_TEST === '1' ? (process.env.YANDU_DROP_IPC || '') : ''
if (droppedIpcChannel !== 'warehouse:delisted-pallet') {
  ipcMain.handle('warehouse:delisted-pallet', () => database?.listDelistedPalletItems() ?? [])
}
ipcMain.handle('warehouse:open-download', async (_event, warehouseProductId: string) => {
  const record = database?.listSupplyDownloads().find(item => item.warehouseProductId === warehouseProductId)
  if (!record?.pageUrl) throw new Error('该商品还没有服务器详情页')
  await shell.openExternal(record.pageUrl)
  return true
})
ipcMain.handle('pallet:list', async (_event, orgId?: string, accessToken?: string) => {
  if (!database) return []
  if (orgId && accessToken) {
    try {
      // 服务端共享正式仓（ACTIVE）回源物化本机存放缓存＋入库队列缓存，换机/新建本机库不再丢货盘视图；失败回落本机缓存
      const [products, queueItems] = await Promise.all([workflowOf().listWarehouse(orgId, accessToken), workflowOf().listInbound(orgId, accessToken)])
      database.syncInboundCache(queueItems)
      database.syncWarehousePalletFromServer(products)
    } catch { /* 网络或服务端不可达时回落本机 SQLite 缓存 */ }
  }
  return database.listPalletItems()
})
// 组织级 AI 设置继承：拉取组织设置写入 process.env（仅内存），使所有懒读 env 的服务/helper 继承 owner 配置；
// 组织设置不可达时保留本机 .env 回退。60s 缓存按 token 指纹。
const orgAiSettingsCache = new Map<string, { settings: Record<string, unknown>; fetchedAt: number }>()
async function applyOrgAiSettings(accessToken: string): Promise<void> {
  if (!accessToken) return
  const fingerprint = accessToken.slice(-24)
  const hit = orgAiSettingsCache.get(fingerprint)
  if (hit && Date.now() - hit.fetchedAt < 60_000) return
  try {
    const response = await net.fetch(`${readServerUrl()}/api/org/settings/ai`, { headers: { Authorization: `Bearer ${accessToken}` } })
    if (!response.ok) return
    const settings = await response.json() as Record<string, unknown>
    orgAiSettingsCache.set(fingerprint, { settings, fetchedAt: Date.now() })
    const merged = mergeOrgAiSettingsIntoEnv(process.env as Record<string, string>, settings)
    for (const key of ORG_AI_SETTING_KEYS) if (merged[key] !== undefined) process.env[key] = merged[key]
  } catch { /* 组织设置不可达保留本机 env */ }
}
ipcMain.handle('org:refresh-ai-settings', async (_event, accessToken: string) => {
  await applyOrgAiSettings(accessToken)
  return { ok: true }
})
// 本机已配 AI 密钥一次性迁移上服务端（owner 执行）：dryRun 仅返回 masked 清单供确认；commit 合并写组织密文
ipcMain.handle('org:migrate-local-ai-settings', async (_event, accessToken: string, dryRun: boolean) => {
  const local: Record<string, string> = {}
  for (const key of ORG_AI_SETTING_KEYS) {
    const value = String(process.env[key] || '').trim()
    if (value) local[key] = value
  }
  // Omkar/Amazon 抓取 Key 存本机 safeStorage（非 env），迁移时解密纳入
  const amazonSettings = readAmazonDataSource()
  const localOmkar = amazonSettings.encryptedApiKey && secretStorageAvailable() ? decryptSecret(amazonSettings.encryptedApiKey) : ''
  if (localOmkar && !local.OMKAR_API_KEY) local.OMKAR_API_KEY = localOmkar
  const masked = Object.fromEntries(Object.entries(local).map(([key, value]) => [key, value.length > 8 ? `${value.slice(0, 4)}…${value.slice(-4)}` : '…']))
  if (dryRun) return { keys: Object.keys(local), masked }
  let existing: Record<string, string> = {}
  try {
    const res = await net.fetch(`${readServerUrl()}/api/org/settings/ai`, { headers: { Authorization: `Bearer ${accessToken}` } })
    if (res.ok) existing = await res.json() as Record<string, string>
  } catch { /* 读旧组织设置失败则仅写本机键 */ }
  const merged = { ...existing, ...local }
  const put = await net.fetch(`${readServerUrl()}/api/org/settings/ai`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(merged)
  })
  if (!put.ok) throw new Error(`组织设置写入失败：HTTP ${put.status}`)
  orgAiSettingsCache.clear()
  await applyOrgAiSettings(accessToken)
  return { ok: true, keys: Object.keys(local) }
})
// 核心商品词/自动分类的货盘上下文与词服务端优先解析：共享行（仅存服务端）不再因本地库查无而报「货盘商品不存在」，
// 核心词全组织共享（服务端 payload），本地仅作回退与缓存。
async function resolvePalletCoreContext(orgId: string, accessToken: string, warehouseProductId: string): Promise<{ title: string; coreTermZh: string; coreTermEn: string; reason: string }> {
  if (!database) throw new Error('数据库尚未初始化')
  await applyOrgAiSettings(accessToken)
  const local = database.getCoreTermsContext(warehouseProductId)
  const serverProduct = await workflowOf().getWarehouseProduct(orgId, accessToken, warehouseProductId).catch(() => null)
  if (!local && !serverProduct) throw new Error('货盘商品不存在')
  const title = local?.title || serverProduct?.title || ''
  const serverTerms = await workflowOf().getWarehouseCoreTerms(orgId, accessToken, warehouseProductId).catch(() => null)
  let coreTermZh = serverTerms?.coreTermZh || local?.coreTermZh || ''
  let coreTermEn = serverTerms?.coreTermEn || local?.coreTermEn || ''
  let reason = ''
  const persist = async (zh: string, en: string) => {
    database?.setCoreTerms(warehouseProductId, zh, en)
    await workflowOf().setWarehouseCoreTerms(orgId, accessToken, warehouseProductId, zh, en).catch(() => undefined)
  }
  if (!coreTermZh) {
    const ebayLocal = database.getEbayLocalProducts().find(row => palletWarehouseIdFromListingId(row.listingId) === warehouseProductId && (row.coreTermZh || row.coreTermEn))
    if (ebayLocal) {
      coreTermZh = ebayLocal.coreTermZh; coreTermEn = ebayLocal.coreTermEn
      await persist(coreTermZh, coreTermEn)
    } else {
      const fetched = await fetchLocalCoreTerms(title)
      if (fetched.terms) {
        coreTermZh = fetched.terms.zh; coreTermEn = fetched.terms.en
        await persist(coreTermZh, coreTermEn)
      } else reason = fetched.reason || '千问未返回核心商品词'
    }
  }
  return { title, coreTermZh, coreTermEn, reason }
}
ipcMain.handle('pallet:core-terms', async (_event, orgId: string, warehouseProductId: string, accessToken: string) => {
  const ctx = await resolvePalletCoreContext(orgId, accessToken, warehouseProductId)
  return { item: { warehouseProductId, coreTermZh: ctx.coreTermZh, coreTermEn: ctx.coreTermEn }, reason: ctx.reason }
})
ipcMain.handle('pallet:core-terms:save', async (_event, orgId: string, payload: { warehouseProductId: string; coreTermZh: string; coreTermEn: string }, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  const warehouseProductId = String(payload?.warehouseProductId || '')
  const coreTermZh = String(payload?.coreTermZh || '').trim()
  const coreTermEn = String(payload?.coreTermEn || '').trim()
  if (!warehouseProductId) throw new Error('该商品缺少货盘编号，无法保存中文产品')
  // 中文产品允许清空（清空即不展示核心商品词），此处不做非空校验，避免保存被拦
  database.setCoreTerms(warehouseProductId, coreTermZh, coreTermEn)
  await workflowOf().setWarehouseCoreTerms(orgId, accessToken, warehouseProductId, coreTermZh, coreTermEn).catch(() => undefined)
  return { warehouseProductId, coreTermZh, coreTermEn }
})
ipcMain.handle('pallet:core-terms:translate', async (_event, zh: string) => translateCoreTermViaLlm(String(zh || '')))
ipcMain.handle('pallet:auto-classify', async (_event, orgId: string, payload: { warehouseProductId: string; sourceCategory?: string; tree?: { categories?: { name: string; children?: string[] }[]; tertiary?: Record<string, { name: string }[]> } }, accessToken: string) => {
  const warehouseProductId = String(payload?.warehouseProductId || '')
  const ctx = await resolvePalletCoreContext(orgId, accessToken, warehouseProductId)
  const branches = buildCategoryPromptTree({
    categories: (payload?.tree?.categories || []).map(group => ({ name: String(group?.name || ''), children: (group?.children || []).map(child => String(child || '')) })),
    tertiary: payload?.tree?.tertiary || {}
  })
  const { suggestion, reason } = await suggestInboundCategoryViaLlm({ coreTerm: ctx.coreTermZh || ctx.coreTermEn, title: ctx.title, sourceCategory: String(payload?.sourceCategory || ''), branches })
  return { suggestion, reason: suggestion ? '' : (reason || ctx.reason || '千问未返回类目建议'), coreTermZh: ctx.coreTermZh, coreTermEn: ctx.coreTermEn }
})
ipcMain.handle('pallet:remove', async (_event, ids: string[], accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  return database.removePalletItems(Array.isArray(ids) ? ids : [])
})
// 我的货盘个人入选：按 orgId + userId 在服务端隔离同步（仅需已登录成员，不另设权限码）；无 token 或离线回落本机 SQLite 缓存
let myPalletSyncCache: { baseUrl: string; service: MyPalletSyncService } | undefined
function myPalletSyncOf(): MyPalletSyncService {
  const baseUrl = readServerUrl().replace(/\/+$/, '')
  if (!myPalletSyncCache || myPalletSyncCache.baseUrl !== baseUrl) {
    myPalletSyncCache = {
      baseUrl,
      service: new MyPalletSyncService({
        baseUrl,
        fetchImpl: (url, init) => net.fetch(url, { method: init?.method || 'GET', headers: init?.headers, ...(init?.body !== undefined ? { body: init.body } : {}) }),
        stateFilePath: path.join(app.getPath('userData'), 'my-pallet-sync-state.json')
      })
    }
  }
  return myPalletSyncCache.service
}
ipcMain.handle('my-pallet:list', (_event, accessToken?: string) => {
  if (!database) return []
  return myPalletSyncOf().listOrSync(database, accessToken)
})
ipcMain.handle('my-pallet:ids', (_event, accessToken?: string) => {
  if (!database) return []
  return myPalletSyncOf().idsOrSync(database, accessToken)
})
ipcMain.handle('my-pallet:add', (_event, warehouseProductIds: string[], accessToken?: string) => {
  if (droppedIpcChannel === 'my-pallet:add') throw new Error('No handler registered for \'my-pallet:add\'')
  if (!database) throw new Error('数据库尚未初始化')
  return myPalletSyncOf().add(database, Array.isArray(warehouseProductIds) ? warehouseProductIds : [], accessToken)
})
ipcMain.handle('my-pallet:remove', (_event, warehouseProductIds: string[], accessToken?: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  return myPalletSyncOf().remove(database, Array.isArray(warehouseProductIds) ? warehouseProductIds : [], accessToken)
})
ipcMain.handle('my-pallet:send-to-ebay', async (_event, storeId: string | undefined, warehouseProductId: string) => {
  const accessToken = getEbayCloudSyncService()?.getAccessToken() || ''
  const key = accessToken ? myPalletAccountKeyFromToken(accessToken) : ''
  const sub = key.includes(':') ? key.split(':').slice(1).join(':') : ''
  const ownerUserId = sub && sub !== 'unknown' ? sub : ''
  const allowedPalletIds = accessToken && database ? await myPalletSyncOf().idsOrSync(database, accessToken).catch(() => undefined) : undefined
  return sendMyPalletToEbay(storeId, warehouseProductId, ownerUserId, allowedPalletIds)
})
ipcMain.handle('inbound:list', async (_event, orgId: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  const items = await workflowOf().listInbound(orgId, accessToken)
  database.syncInboundCache(items)
  return items
})
ipcMain.handle('erp:intake', async (_event, orgId: string, rows: InboundErpIntakeInput[], accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  const items = await workflowOf().intakeInbound(orgId, accessToken, (Array.isArray(rows) ? rows : []).map(row => ({ origin: 'ERP', sourceId: row.sourceId, snapshot: row.snapshot })))
  database.syncInboundCache(items)
  return items
})
ipcMain.handle('inbound:reedit', async (_event, orgId: string, id: string, snapshot: InboundSnapshot, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  const items = await workflowOf().reeditInbound(orgId, accessToken, id, snapshot)
  database.syncInboundCache(items)
  return items
})
ipcMain.handle('inbound:confirm', async (_event, orgId: string, id: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  // 服务端先写：解析＋闸门＋正式仓落定＋队列 CONFIRMED 全在组织真值上完成；
  // 本地仅物化缓存：先补服务端仓行，再以 PENDING 态喂本地双写引擎（货盘存放/货架要素/核心词），闸门已由服务端裁决。
  let result: InboundConfirmResult
  try {
    result = await workflowOf().confirmInbound(orgId, accessToken, id)
  } catch (error) {
    if (!isAlreadyConfirmedInboundError(error)) throw error
    // 自愈：服务端已 CONFIRMED 但上次本地物化中断（如缓存外键缺陷）→ 取服务端真值物化，不再向用户报错
    const items = await workflowOf().listInbound(orgId, accessToken)
    const row = items.find(item => item.id === id)
    if (!row || row.status !== 'CONFIRMED' || !row.warehouseProductId) throw error
    const warehouseProduct = await workflowOf().getWarehouseProduct(orgId, accessToken, row.warehouseProductId)
    result = { items, warehouseProduct }
  }
  database.upsertWarehouseProductFromServer(result.warehouseProduct)
  database.syncInboundCache(result.items.map(item => item.id === id ? { ...item, status: 'PENDING' as const } : item))
  return database.confirmInbound(id)
})
ipcMain.handle('inbound:reject', async (_event, orgId: string, id: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  const items = await workflowOf().rejectInbound(orgId, accessToken, id)
  database.syncInboundCache(items)
  return items
})
ipcMain.handle('inbound:reopen', async (_event, orgId: string, id: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  const items = await workflowOf().reopenInbound(orgId, accessToken, id)
  database.syncInboundCache(items)
  return items
})
ipcMain.handle('inbound:return', async (_event, orgId: string, warehouseProductId: string, accessToken: string) => {
  if (!database) throw new Error('数据库尚未初始化')
  await requireInboundEditPermission(accessToken)
  const result = await workflowOf().returnInbound(orgId, accessToken, warehouseProductId)
  database.upsertWarehouseProductFromServer(result.warehouseProduct)
  database.deletePalletByWarehouseProduct(warehouseProductId)
  database.syncInboundCache(result.items)
  return result.items
})
ipcMain.handle('marketplace-selection:list', (_event, marketplaceCode: MarketplacePlatformCode) => database?.getMarketplaceSelections(marketplaceCode) ?? [])
ipcMain.handle('marketplace-selection:import', (_event, marketplaceCode: MarketplacePlatformCode, supplyProductId: string) => database?.importMarketplaceSelection(marketplaceCode, supplyProductId))
ipcMain.handle('marketplace-media:list', (_event, marketplaceSelectionId: string) => database?.getMarketplaceMediaAssets(marketplaceSelectionId) ?? [])
ipcMain.handle('marketplace-media:save', (_event, marketplaceSelectionId: string, assetType: MarketplaceMediaAssetType, imageUrl: string, localPath: string, selected: boolean) => database?.saveMarketplaceMediaAsset(marketplaceSelectionId,assetType,imageUrl,localPath,selected))
ipcMain.handle('marketplace-media:select', (_event, id: string) => database?.selectMarketplaceMediaAsset(id))
ipcMain.handle('marketplace-publish:list', (_event, marketplaceCode: MarketplacePlatformCode) => database?.getMarketplacePublishDrafts(marketplaceCode) ?? [])
ipcMain.handle('marketplace-publish:create', (_event, marketplaceSelectionId: string, storeId: string) => database?.createMarketplacePublishDraft(marketplaceSelectionId,storeId))
ipcMain.handle('marketplace-publish:update', (_event, request: MarketplacePublishDraftUpdate, action: string) => database?.updateMarketplacePublishDraft(request,action))
ipcMain.handle('marketplace-publish:audits', (_event, marketplaceCode: MarketplacePlatformCode) => database?.getMarketplacePublishAudits(marketplaceCode) ?? [])
ipcMain.handle('ebay:status', () => ({...ebayService.configuration(),marketDataConfigured:Boolean(resolveOmkarApiKey())}))
ipcMain.handle('ebay:stores:list', (_event, workspace?:string) => database?.getEbayStores(workspace) ?? [])
ipcMain.handle('ebay:stores:create', (_event, name:string, username:string, password:string, marketplaceId:string, workspace?:string) => {
  if(!name.trim())throw new Error('请输入 eBay 店铺名称')
  if(!username.trim())throw new Error('请输入 eBay 登录账号')
  if(!password)throw new Error('请输入 eBay 登录密码')
  if(!secretStorageAvailable())throw new Error('当前系统安全存储不可用，未保存店铺密码')
  const encryptedPassword=encryptSecret(password)
  return database?.createEbayStore(name.trim(),username.trim(),encryptedPassword,marketplaceId||'EBAY_US',workspace||'ebay')
})
ipcMain.handle('ebay:stores:remove', (_event, storeId:string) => database?.removeEbayStore(storeId) ?? false)
ipcMain.handle('ebay:shortlist:add', (_event, items:Array<Omit<import('../shared/ebayResearch').EbayShortlistItem,'id'|'addedAt'>>) => database?.addShortlistItems(items) ?? [])
ipcMain.handle('ebay:shortlist:remove', (_event, id:string) => database?.removeShortlistItem(id) ?? false)
ipcMain.handle('ebay:shortlist:list', () => database?.listShortlist() ?? [])
ipcMain.handle('ebay:research:collect', (_event, items:Array<Omit<import('../shared/ebayResearch').ResearchCollectedItem,'id'|'collectedAt'>>) => database?.addResearchCollected(items) ?? [])
ipcMain.handle('ebay:research:collected:list', () => database?.listResearchCollected() ?? [])
ipcMain.handle('ebay:authorize', (_event, storeId:string) => authorizeEbayStore(storeId))
ipcMain.handle('ebay:seller-hub:open', (_event, storeId:string) => openEbaySellerHub(storeId))
ipcMain.handle('ebay:browser-tab:new', (_event, storeId:string) => newEbayBrowserTab(storeId))
ipcMain.handle('ebay:product:open', (_event, storeId:string, url:string, title:string) => openEbayProductTab(storeId,url,title))
ipcMain.handle('ebay:login:ensure', (_event, storeId:string) => ensureEbayStoreLogin(storeId))
ipcMain.on('ebay:cloud-session', (_event, payload?:{accessToken?:string;orgId?:string;scopeKey?:string;isOwner?:boolean;userId?:string}) => {
  getEbayCloudSyncService()?.setSession(payload||{})
})
ipcMain.handle('ebay:cloud-sync:status', () => getEbayCloudSyncService()?.getStatus() ?? {online:true,lastSyncAt:null,message:'',offlineCacheMessage:'',warnings:[]})
ipcMain.handle('ebay:listing-sync-states:list', (_event, storeId:string) => getEbayCloudSyncService()?.listListingSyncStates(storeId) ?? [])
ipcMain.handle('ebay:listing-sync-states:save', (_event, input:{storeId:string;listingId:string;imageSimplified?:unknown;profitAssumptions?:unknown;baseUpdatedAt?:string}) => {
  const service=getEbayCloudSyncService()
  if(!service)throw new Error('eBay 云同步尚未初始化，请稍后重试')
  return service.saveListingSyncState(input)
})
ipcMain.handle('ebay:listings:list', async (_event, storeId?:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.listListings(storeId):(database?.getEbayListings(storeId)??[])
})
ipcMain.handle('ebay:local-products:list', async (_event, storeId?:string) => {
  const cloud=getEbayCloudSyncService()
  const rows=cloud?await cloud.listLocalProducts(storeId):(database?.getEbayLocalProducts(storeId)??[])
  return withEbayLocalMediaFileSizes(withServerProductPageAssets(rows))
})
ipcMain.handle('ebay:local-products:snapshots', (_event, localProductId:string) => database?.getEbayLocalProductSnapshots(localProductId) ?? [])
ipcMain.handle('ebay:local-products:download', async (_event, storeId:string, listingId:string) => {
  const downloaded=await downloadEbayLocalProduct(storeId,listingId)
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.syncLocalProductToCloud(downloaded.id):downloaded
})
ipcMain.handle('ebay:product:read-url', (_event, storeId:string, url:string) => readEbayProductByUrl(storeId,url))
ipcMain.handle('ebay:local-products:update', (_event, localProductId:string, changes:EbayLocalProductUpdateInput) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.updateLocalProduct(localProductId,changes):updateEbayLocalProduct(localProductId,changes)
})
ipcMain.handle('ebay:local-products:seed-from-premium', async (_event, storeId:string, draft:EbayOptimizationDraft, draftId:string) => {
  const seeded=seedEbayLocalProductFromPremiumDraft(storeId,draft,draftId)
  let result=seeded
  if(!seeded.coreTermZh&&!seeded.coreTermEn){
    const fetched=await fetchLocalCoreTerms(seeded.title)
    if(fetched.terms)result=database!.setEbayLocalProductCoreTerms(seeded.id,fetched.terms.zh,fetched.terms.en)
  }
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.syncLocalProductToCloud(result.id):result
})
ipcMain.handle('ebay:local-products:set-category', (_event, localProductId:string, categoryId:string, categoryName:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.setLocalCategory(localProductId,categoryId,categoryName):database?.setEbayLocalProductCategory(localProductId,categoryId,categoryName)
})
ipcMain.handle('ebay:local-products:set-meta', (_event, localProductId:string, meta:{titleZh?:string;titleZhAt?:string;draftQuantity?:number|null;draftQuantityAt?:string}) => {
  const cloud=getEbayCloudSyncService()
  if(cloud)return cloud.setLocalMeta(localProductId,meta)
  if(!database)throw new Error('数据库尚未初始化')
  return database.setEbayLocalProductMeta(localProductId,meta)
})
ipcMain.handle('ebay:local-products:draft-quantity', async (_event, storeId:string, listingId?:string, title?:string) => {
  if(!workspace)throw new Error('浏览器工作区尚未就绪，请稍后重试')
  return workspace.readEbayActiveTabQuantity(`ebay:${storeId}`,listingId||'',title||'')
})
ipcMain.handle('ebay:local-products:draft-quantity-background', async (_event, storeId:string, listingId?:string, title?:string) => {
  if(!workspace)throw new Error('浏览器工作区尚未就绪，请稍后重试')
  return workspace.readEbayDraftQuantityBackground(`ebay:${storeId}`,listingId||'',title||'')
})
ipcMain.handle('ebay:local-products:set-platform-category', (_event, localProductId:string, categoryId:string, categoryName:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.setLocalPlatformCategory(localProductId,categoryId,categoryName):database?.setEbayLocalProductPlatformCategory(localProductId,categoryId,categoryName)
})
ipcMain.handle('ebay:local-products:platform-categories', async (_event, storeId:string, query:string) => {
  if(!workspace)throw new Error('浏览器工作区尚未就绪，请稍后重试')
  return workspace.readEbayPlatformCategories(`ebay:${storeId}`, query)
})
ipcMain.handle('ebay:research-query:suggest', async (_event, request: { title: string; categoryName: string }) => suggestResearchQueryViaLlm(request))

ipcMain.handle('ebay:local-products:auto-classify', async (_event, localProductId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  const found=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!found)throw new Error('本地产品不存在')
  let product=found
  if(!product.coreTermZh&&!product.coreTermEn){
    const fetched=await fetchLocalCoreTerms(product.title)
    if(fetched.terms)product=database.setEbayLocalProductCoreTerms(product.id,fetched.terms.zh,fetched.terms.en)
  }
  const tree=database.getEbayCategoryWorkspace(product.storeId).categories
  const description=product.snapshot.details?.descriptionText || database.candidateDescription(product.snapshot.sourceListing.viewUrl || '')
  const result=await classifyAgainstStoreTree({ title:product.title, sourceCategory:product.snapshot.sourceListing.categoryName||'', description, tree, coreTerm:product.coreTermZh })
  if(!result.categoryId)return {product,engine:result.engine,categoryId:null,categoryName:'',reason:result.reason||'无合适类目，保持未分类'}
  // 只返回建议不落库：与入库卡同语义，采纳/确定时才经 setLocalCategory 写店铺类目
  return {product,engine:result.engine,categoryId:result.categoryId,categoryName:result.categoryName,reason:result.reason}
})
ipcMain.handle('ebay:local-products:retry-media', async (_event, localProductId:string) => {
  const cloud=getEbayCloudSyncService()
  if(cloud)await cloud.retryCloudMedia(localProductId).catch(()=>undefined)
  const product=await retryFailedLocalMedia(localProductId)
  if(!cloud)return product
  try{ return await cloud.syncLocalProductToCloud(localProductId,{ preserveStageRemoved: true }) }catch{ return product }
})
ipcMain.handle('ebay:local-products:core-terms', async (_event, localProductId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在')
  if(product.coreTermZh||product.coreTermEn)return {product,reason:''}
  const fetched=await fetchLocalCoreTerms(product.title)
  if(!fetched.terms)return {product,reason:fetched.reason||'千问未返回核心商品词'}
  const cloud=getEbayCloudSyncService()
  const updated=cloud?await cloud.setLocalCoreTerms(product.id,fetched.terms.zh,fetched.terms.en):database.setEbayLocalProductCoreTerms(product.id,fetched.terms.zh,fetched.terms.en)
  return {product:updated,reason:''}
})
ipcMain.handle('ebay:local-products:media-data', (_event, localProductId:string, mediaId:string) => readEbayLocalProductMedia(localProductId,mediaId))
ipcMain.handle('ebay:local-products:media-add', (_event, localProductId:string, input:EbayLocalProductMediaUploadInput) => addEbayLocalProductMedia(localProductId,input))
ipcMain.handle('ebay:local-products:media-download', (_event, localProductId:string, urls:string[]) => downloadEbayLocalProductMediaFiles(localProductId,urls))
ipcMain.handle('ebay:local-products:inspect-visual', async (_event, localProductId:string):Promise<EbayImageVisualInspectionReport> => {
  if(!database)throw new Error('eBay 本地产品库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  const hydrated=withEbayLocalMediaFileSizes([product])[0]
  const report=await ebayImageComplianceVisionService.inspect(hydrated.title,hydrated.snapshot.media)
  return database.saveEbayImageVisualInspection(localProductId,hydrated.snapshot,report)
})
ipcMain.handle('ebay:images:inspect-final', (_event, imageUrls:string[]):Promise<EbayImageInspectionReport> => inspectEbayImages(imageUrls))
// 剔除失效图引用：先逐张复检，只有上游明确答复地址失效（403/404/410）才允许删，避免网络抖动误删健康图
ipcMain.handle('ebay:images:remove-unrecoverable', async (_event, imageUrls:string[]) => {
  if(!database)throw new Error('eBay 本地产品库尚未初始化')
  const unique=[...new Set((imageUrls||[]).filter(Boolean))]
  if(!unique.length)return {drafts:0,products:0,removed:[]}
  const inspected=await Promise.all(unique.map(async url=>({url,image:(await inspectEbayImages([url])).images[0]})))
  const unconfirmed=inspected.filter(item=>!isDefinitelyDeadImage(item.image)).map(item=>item.url)
  if(unconfirmed.length)throw new Error(`以下图片未确认失效（仍可读取或只是网络异常），本次没有移除任何图片：${unconfirmed.join('、')}`)
  return {...database.removeEbayImageReferences(unique),removed:unique}
})
ipcMain.handle('ebay:local-products:specifics-section', (_event, productId:string) => database?.getEbaySpecificsSection(productId) ?? null)
ipcMain.handle('ebay:category-specifics:get', (_event, storeId:string, categoryKey:string) => database?.getEbayCategorySpecificsSection(storeId,categoryKey) ?? null)
ipcMain.handle('ebay:local-products:visual-report', (_event, localProductId:string):EbayImageVisualInspectionReport|null => database?.getEbayImageVisualInspection(localProductId) ?? null)
ipcMain.handle('ebay:local-products:visual-review', (_event, input:EbayImageVisualReviewInput):EbayImageVisualInspectionReport => {
  if(!database)throw new Error('eBay 本地产品库尚未初始化')
  return database.reviewEbayImageVisualRule(input)
})
ipcMain.handle('ebay:local-products:requirements', async (_event, storeId:string, listingId:string, title:string, categoryId='', productId='') => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  if(!database)throw new Error('数据库尚未初始化')
  // B1：带上该本地产品自己的 publishRef——静默读改读它已有的草稿页，不再每次另开一条空白 AddItem 多建空草稿。
  const tracked=productId?database.getEbayLocalProducts().find(item=>item.id===productId):undefined
  const requirements=await workspace.inspectEbayListingRequirements(`ebay:${storeId}`,listingId,title,categoryId,tracked?.publishRef??null)
  // D 批：读取成功即按产品 id 落库（section JSON+来源+时间），进编辑器时库态兜底种子；落库失败只点名不阻断。
  if(productId){
    try {
      database.saveEbaySpecificsSection({productId,storeId,section:requirements.attributeSection,sourceUrl:requirements.sourceUrl,readAt:requirements.inspectedAt})
    } catch (error) {
      console.warn('[ebay-specifics-section] 清单落库失败：', error instanceof Error?error.message:error)
      return {...requirements,warnings:[...requirements.warnings,'类目属性清单已读取但未能写入本地库；下次进入发布编辑器仍会回退到兜底态，请重新读取一次']}
    }
  }
  // H1：槽位清单是「类目」的资产不是「产品」的资产——同 (店铺, 平台类目) 读回的清单完全一样，
  // 故双写一张类目缓存表；同类目第二个产品进发布先命中缓存、不再开页。
  // 没有平台类目 id（走载体在架编号的修改页）只写产品行，不往类目表里塞键不明的行。
  if(categoryId&&requirements.attributeSection.slots.length){
    try {
      database.saveEbayCategorySpecificsSection({storeId,categoryKey:categoryId,section:requirements.attributeSection,sourceUrl:requirements.sourceUrl,readAt:requirements.inspectedAt})
    } catch (error) {
      console.warn('[ebay-category-specifics] 类目缓存落库失败：', error instanceof Error?error.message:error)
      return {...requirements,warnings:[...requirements.warnings,'类目属性清单已读取但类目缓存未能写入；同类目下一个产品进发布仍会开页重读，请重新读取一次']}
    }
  }
  // saveEbayBusinessPolicies 自开 BEGIN IMMEDIATE：这里绝不能包任何外层事务（node:sqlite 嵌套 BEGIN 会让内层 ROLLBACK 毁掉外层）。
  // 落库失败只点名缺口、保留页面本次读到的结果，绝不把「读取刊登规则」这个既有动作变成硬阻断。
  try {
    database.saveEbayBusinessPolicies(storeId,requirements.policies)
  } catch(error) {
    console.warn('[ebay-business-policies] 店铺政策落库失败：', error instanceof Error?error.message:error)
    return {...requirements,warnings:[...requirements.warnings,'店铺政策已读取但未能写入本地库；发布表单仍使用上一次入库的政策与抓取时间']}
  }
  return requirements
})
ipcMain.handle('ebay:business-policies:list', (_event, storeId:string, kind?:EbayBusinessPolicyKind) => database?.getEbayBusinessPolicies(storeId,kind)||[])
/**
 * 发布去重前置：本地没有可用草稿引用（或引用的续作链接缺失）时，先读 eBay 草稿栏核对，
 * 同标题命中就续作那条既有草稿，绝不另起新建页——另起一次就会在草稿栏多出第二条同标题草稿。
 * 草稿栏读不到（登录失效/安全验证/错误页）时直接中止并给中文原因，不拿「可能重复」赌一次新建。
 */
const ebayPrepareFlight=createEbaySingleFlight<EbayLocalRevisionPreparationResult>()
async function resolveEbayDraftIdentity(product:EbayLocalProduct):Promise<{product:EbayLocalProduct;note:string}> {
  const tracked=product.publishRef?.kind==='draft'&&(product.publishRef.id||product.publishRef.url)?product.publishRef:null
  if(tracked?.url)return {product:{...product,publishRef:withEbayDraftUrl(tracked)},note:`复用本地已跟踪的 eBay 草稿 ${tracked.id}（直链继续完成页续作），不重复新建`}
  const read=await workspace!.readEbayDraftRowsBackground(`ebay:${product.storeId}`)
  if(!read.pageOk)throw new Error(`读取 eBay 草稿栏失败，本次没有新建草稿（避免同一产品出现重复草稿）：${read.reason||'请确认店铺已登录后重试'}`)
  const choice=chooseEbayDraftForReuse(read.rows,product.title,tracked?.id||null)
  if(choice.action==='reuse'&&(choice.draftId||choice.url)){
    const ref:EbayPublishRef={kind:'draft',id:choice.draftId||tracked?.id||'',at:new Date().toISOString()}
    ref.url=/^\d{6,}$/.test(ref.id)?buildEbayDraftContinueUrl(ref.id):choice.url
    database!.setEbayLocalProductPublishRef(product.id,ref)
    const duplicates=listEbayDuplicateDrafts(read.rows,product.title,choice.draftId)
    if(duplicates.length)console.warn(`[ebay-draft-dedup] eBay 草稿栏有 ${duplicates.length} 条同标题重复草稿（${duplicates.map(item=>item.draftId||item.title.slice(0,24)).join('、')}）：本产品只续作 ${choice.draftId||'最新一条'}，其余请到草稿栏人工清理`)
    return {product:{...product,publishRef:ref},note:choice.reason}
  }
  return {product,note:'eBay 草稿栏没有同标题草稿，本次新建一个草稿'}
}
async function prepareLocalProductRevisionInternal(localProductId:string) {
  // 同产品在飞门禁：调度器到点与手动点击可能同时触发，两者各自读草稿栏都会判成「可新建」，
  // 于是同一产品在 eBay 草稿栏落成两条。这里合并成一次准备，后到的调用复用同一份结果。
  return ebayPrepareFlight.run(localProductId, () => prepareLocalProductRevisionOnce(localProductId))
}
async function prepareLocalProductRevisionOnce(localProductId:string) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  // 快照里还有没落盘的图就先补下载：prepare 只认 DOWNLOADED 行，缺本机文件会让刊登页停在 0/25
  const missingMedia=product.snapshot.media.filter(item=>item.mediaType==='IMAGE'&&(item.downloadStatus!=='DOWNLOADED'||!item.localPath)&&item.remoteUrl)
  let ready=product
  if(missingMedia.length){
    await downloadEbayLocalProductMediaFiles(product.id,missingMedia.map(item=>item.remoteUrl))
    ready=database.getEbayLocalProducts().find(item=>item.id===localProductId)||product
  }
  // H5：写页要认控件形状（菜单/输入/Yes-No），形状只在读回的清单里——产品行优先，回落同类目缓存。
  const section=database.getEbaySpecificsSection(product.id)?.section
    ??(product.platformCategoryId?database.getEbayCategorySpecificsSection(product.storeId,product.platformCategoryId)?.section:null)
    ??null
  // 去重前置：没有可用草稿引用时先按草稿栏核对，同标题命中就续作既有草稿，不新建第二条
  const identity=await resolveEbayDraftIdentity(ready)
  const result=await workspace.prepareEbayLocalProductRevision(`ebay:${product.storeId}`,identity.product,section)
  // 发布去重：复用的草稿/刊登在 eBay 侧已删除 → 清 ref 后按草稿栏重新核对重建一次；否则把本次落地 ref 持久化，后续四按钮复用它不重复新建。
  if(result.refDeleted){
    database.setEbayLocalProductPublishRef(product.id,null)
    database.setEbayLocalProductDraftSaved(product.id,null)
    const retryIdentity=await resolveEbayDraftIdentity({...ready,publishRef:null})
    const retry=await workspace.prepareEbayLocalProductRevision(`ebay:${product.storeId}`,retryIdentity.product,section,result.tabId)
    if(retry.publishRef)database.setEbayLocalProductPublishRef(product.id,withEbayDraftUrl({...retry.publishRef,at:new Date().toISOString()},retryIdentity.product.publishRef))
    // 重建若没能复用第一张页签（页签已毁/店铺不符）就会另起一张：本次流程自己开出的多余刊登页签一律关掉，
    // 用户手动开的页签永不进这个清单（清单入参只有本次流程自己返回的页签号）。
    for(const tabId of redundantEbayFlowTabIds([result.tabId,retry.tabId],retry.tabId))workspace!.closeTab(tabId)
    return retry
  }
  if(result.publishRef)database.setEbayLocalProductPublishRef(product.id,withEbayDraftUrl({...result.publishRef,at:new Date().toISOString()},identity.product.publishRef))
  return result
}
ipcMain.handle('ebay:local-products:prepare-revision', async (_event, localProductId:string) => prepareLocalProductRevisionInternal(localProductId))
async function fillCurrentTabInternal(localProductId:string, mode:'auto'|'fixed', preset?:unknown) {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  // S2：auto 档除legacy 11 项外，再按产品真实内容算类目属性填槽（规则别名＋LLM 真候选），交给当前页签写页。
  let specificsRows:Array<{name:string;value:string;control:EbayItemSpecificSlot['control'];inferred?:boolean;evidence?:string}>|undefined
  let specificsManual:Array<{name:string;reason:string}>|undefined
  let fitmentPlan:EbayFitmentPlan|null=null
  if(mode==='auto'){
    const details=product.snapshot.details
    // B2：适用性只从标题与描述原文解析；解析不出就不写、只点名人工，绝不编造型号。
    fitmentPlan=planEbayFitment({title:details.title||'',descriptionText:details.descriptionText||''})
    const section=database.getEbaySpecificsSection(product.id)?.section
      ??(product.platformCategoryId?database.getEbayCategorySpecificsSection(product.storeId,product.platformCategoryId)?.section:null)
      ??null
    if(section&&section.slots.length){
      const existing=details.itemSpecifics||[]
      const rulePlan=planEbaySpecificsFill(section.slots,{title:details.title||'',descriptionText:details.descriptionText||'',local:existing},existing)
      const filledNames=new Set(rulePlan.fills.map(row=>row.name))
      const pending=section.slots.filter(slot=>!filledNames.has(slot.name))
      let llmRows:ReturnType<typeof applyLlmSpecificAnswers>=[]
      if(pending.length){
        try{
          const answers=await aiEmployeeChatService.deriveEbaySpecifics({title:details.title||'',descriptionText:details.descriptionText||'',slots:pending.map(slot=>({name:slot.name,control:slot.control,options:ebaySpecificsLlmOptions(slot),maxLength:slot.maxLength}))})
          llmRows=applyLlmSpecificAnswers(pending,answers||[])
        }catch{llmRows=[]}
      }
      // V：YESNO 三件套按描述证据保守推断（标待确认+证据），不与规则/LLM 已填行重复。
      const taken=new Set([...rulePlan.fills,...llmRows].map(row=>row.name.trim().toLowerCase()))
      const inferredRows=inferEbaySpecificsYesNo(section.slots,{title:details.title||'',descriptionText:details.descriptionText||''}).filter(row=>!taken.has(row.name.trim().toLowerCase()))
      const baseRows=[...rulePlan.fills,...llmRows].map(fill=>{
        const slot=section.slots.find(item=>item.name.trim().toLowerCase()===fill.name.trim().toLowerCase())
        return slot?{name:slot.name,value:fill.value,control:slot.control}:null
      }).filter((row):row is {name:string;value:string;control:EbayItemSpecificSlot['control']}=>Boolean(row))
      const inferredMapped=inferredRows.map(row=>{
        const slot=section.slots.find(item=>item.name.trim().toLowerCase()===row.name.trim().toLowerCase())
        return slot?{name:slot.name,value:row.value as string,control:slot.control,inferred:true,evidence:row.evidence}:null
      }).filter((row):row is {name:string;value:string;control:EbayItemSpecificSlot['control'];inferred:boolean;evidence:string}=>Boolean(row))
      specificsRows=[...baseRows,...inferredMapped]
      // V：无源/未填行点名人工（不编造值），随写页结果上屏。
      const allFills=[...rulePlan.fills,...llmRows,...inferredRows.map(row=>({name:row.name,value:row.value,source:'AI' as const}))]
      specificsManual=ebaySpecificsUnfilledRows(section.slots,allFills,rulePlan.skipped).map(row=>({name:row.name,reason:row.reason==='本地没有该属性的记录'?'无源数据，需人工填写':row.reason}))
    }
  }
  const result=await workspace.fillCurrentEbayTab(`ebay:${product.storeId}`,product,mode,preset as Parameters<typeof workspace.fillCurrentEbayTab>[3],specificsRows,specificsManual)
  // B2：自动填写没解析出适用性计划时，把适用性缺口写进未填清单，绝不静默跳过。
  if(mode==='auto'&&!fitmentPlan)return {...result,skippedFields:[...result.skippedFields,'适用性（描述里没有可识别的车型信息，需人工填写）']}
  return result
}
ipcMain.handle('ebay:fill-current-tab', async (_event, localProductId:string, mode:'auto'|'fixed', preset?:unknown) => fillCurrentTabInternal(localProductId,mode,preset))
/**
 * B2：适用性计划——只从产品自己的标题与描述原文解析，解析不出回 null（写页绝不编造型号）。
 * 渲染层拿到计划后先弹「适用性确认清单」，用户确认了才调 apply。
 */
ipcMain.handle('ebay:fitment:plan', (_event, localProductId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  const details=product.snapshot.details
  return planEbayFitment({title:details.title||'',descriptionText:details.descriptionText||''})
})
/**
 * B2：适用性写入——先读当前页有没有车辆，有就一律不覆盖（适用性是买家的筛选依据，覆盖会抹掉已有选择）；
 * 写完把计划与实际勾选的车款落库，供下次进入发布编辑器时核对。
 */
ipcMain.handle('ebay:fitment:apply', async (_event, localProductId:string, plan:EbayFitmentPlan) => {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
  if(!product)throw new Error('本地产品不存在或已删除')
  const current=await workspace.readEbayCurrentFitment(`ebay:${product.storeId}`)
  if(current.hasBlock&&!current.empty)return {status:'SKIPPED' as const,reason:'当前 eBay 页面已有适用性车辆，未覆盖；如需改写请先在页面清空适用性后再试',selectedTrims:[],url:current.url}
  const result=await workspace.fillCurrentEbayFitment(`ebay:${product.storeId}`,plan)
  if(result.status!=='APPLIED')return result
  try{
    database.saveEbayFitmentSection({productId:product.id,storeId:product.storeId,plan,applied:result.selectedTrims,sourceUrl:result.url,readAt:new Date().toISOString()})
  }catch(error){
    console.warn('[ebay-fitment] 适用性落库失败：', error instanceof Error?error.message:error)
    return {...result,warnings:['适用性已写入 eBay 页面但未能写入本地库；下次进入发布编辑器不会显示已写入记录，请在页面核对']}
  }
  return result
})
ipcMain.handle('ebay:fitment:get', (_event, localProductId:string) => database?.getEbayFitmentSection(localProductId)??null)
ipcMain.handle('ebay:save-current-draft', async (_event, localProductId?:string) => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  if(!database)throw new Error('数据库尚未初始化')
  const result=await workspace.saveEbayCurrentDraft()
  if(result.status==='SAVED'&&localProductId)database.setEbayLocalProductDraftSaved(localProductId,new Date().toISOString())
  // 保存成功＝草稿已落 eBay 草稿栏：把真实草稿号与续作原链接回写去重引用，下次发布续作这条草稿而不是再新建一条
  if(result.status==='SAVED'&&localProductId&&(result.draftId||result.draftUrl)){
    const product=database.getEbayLocalProducts().find(item=>item.id===localProductId)
    const previous=product?.publishRef
    const ref:EbayPublishRef={kind:'draft',id:result.draftId||previous?.id||'',at:new Date().toISOString()}
    if(result.draftUrl)ref.url=result.draftUrl
    else if(previous?.url&&previous.id===ref.id)ref.url=previous.url
    if(ref.id||ref.url)database.setEbayLocalProductPublishRef(localProductId,withEbayDraftUrl(ref))
  }
  return result
})
ipcMain.handle('ebay:draft-rows', async (_event, storeId:string) => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.readEbayDraftRowsBackground(`ebay:${storeId}`)
})
ipcMain.handle('ebay:find-active-listing-by-title', async (_event, title:string) => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.findEbayActiveListingIdByTitle(title)
})
ipcMain.handle('ebay:read-current-draft-title', async () => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.readEbayCurrentTitle()
})
async function publishCurrentListingInternal(localProductId?:string, tabId?:string) {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  const result=await workspace.publishEbayCurrentListing(tabId)
  // 发布成功＝环节迁移：写回 listing 态，定时发布列表/调度据此排除，线上产品经同步可见
  if(result.status==='PUBLISHED'&&localProductId&&database)database.setEbayLocalProductPublishRef(localProductId,{kind:'listing',id:result.itemId,at:new Date().toISOString()})
  if(result.status==='PUBLISHED'&&localProductId&&database){const pubRow=database.getEbayLocalProducts().find(item=>item.id===localProductId);if(pubRow)markEbayDraftPublished(pubRow.storeId,pubRow.listingId,result.itemId)}
  if(result.status==='PUBLISHED'&&localProductId&&database&&/^\d{6,}$/.test(result.itemId||'')){const pubRow=database.getEbayLocalProducts().find(item=>item.id===localProductId);if(pubRow)await landEbayPublishedListing(pubRow.storeId,result.itemId,ebayLocalProductLandHints(pubRow)).catch(()=>undefined)}
  return result
}
ipcMain.handle('ebay:publish-current-listing', async (_event, localProductId?:string) => publishCurrentListingInternal(localProductId))
// 后台调度配置：渲染器 localStorage 双写到此（DB），主进程 tick 读 DB，App 运行即到点执行（不依赖页签挂载/窗口前台）
ipcMain.handle('ebay:scheduler:put-config', (_event, storeId:string, publishMap:EbayScheduledPublishMap, plan:EbaySchedulePlan, fixedPreset:unknown) => {
  if(!database)throw new Error('数据库尚未初始化')
  database.setEbaySchedulerConfig(storeId,JSON.stringify(publishMap||{}),JSON.stringify(plan||DEFAULT_SCHEDULE_PLAN),JSON.stringify(fixedPreset??null))
  return true
})
ipcMain.handle('ebay:scheduler:get-config', (_event, storeId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.getEbaySchedulerConfig(storeId)
})
const scheduledRunningMain=new Map<string,boolean>()
function emitSchedulerChanged(storeId:string,map:EbayScheduledPublishMap){shellWebContents?.send('ebay:scheduler:changed',{storeId,map})}
function emitSchedulerProductsChanged(storeId:string){shellWebContents?.send('ebay:scheduler:products-changed',{storeId})}
function writeSchedulerMap(storeId:string,map:EbayScheduledPublishMap){
  const cfg=database!.getEbaySchedulerConfig(storeId)
  database!.setEbaySchedulerConfig(storeId,JSON.stringify(map),cfg?.plan||JSON.stringify(DEFAULT_SCHEDULE_PLAN),cfg?.fixedPreset||'null')
  emitSchedulerChanged(storeId,map)
}
function startEbayBackgroundScheduler(){
  const timer=setInterval(()=>{void (async()=>{
    if(!database||!workspace)return
    for(const cfg of database.allEbaySchedulerConfigs()){
      let map:EbayScheduledPublishMap
      let plan:EbaySchedulePlan
      try{map=normalizeScheduledPublish(JSON.parse(cfg.publishMap||'{}'))}catch{continue}
      try{plan=cfg.plan?normalizeSchedulePlan(JSON.parse(cfg.plan)):DEFAULT_SCHEDULE_PLAN}catch{plan=DEFAULT_SCHEDULE_PLAN}
      const due=dueScheduledPublish(map,new Date().toISOString(),plan)
      for(const id of due){
        if(scheduledRunningMain.get(id))continue
        const product=database.getEbayLocalProducts().find(item=>item.id===id)
        if(!product)continue
        if(product.publishRef?.kind==='listing')continue
        if(!database.getEbayOptimizationDrafts(product.storeId).some(draft=>!draft.returnedAt&&draft.listing.listingId===product.listingId))continue
        // 锁必须先于所有 await 获取：在架查重超过 15s 时，下一趟 tick 不能再进入同一产品的第二条发布链。
        scheduledRunningMain.set(id,true)
        void (async()=>{
          try{
            if(typeof ebayCloudSyncService!=='undefined'&&ebayCloudSyncService){const cloudSkip=await ebayCloudSyncService.shouldSkipScheduledPublish(product).catch(()=>true);if(cloudSkip)return}
            await openEbaySellerHub(cfg.storeId).catch(()=>undefined)
            workspace!.ensureEbayScopeViewBounds(`ebay:${cfg.storeId}`)
            const activeHit=await workspace.findEbayActiveListingIdByTitle(product.title,`ebay:${cfg.storeId}`).catch(()=>null)
            if(activeHit&&activeHit.itemId){
              markEbayDraftPublished(cfg.storeId,product.listingId,activeHit.itemId)
              database.setEbayLocalProductPublishRef(id,{kind:'listing',id:activeHit.itemId,at:new Date().toISOString()})
              await landEbayPublishedListing(cfg.storeId,activeHit.itemId,ebayLocalProductLandHints(product)).catch(()=>undefined)
              removeEbayLocalProduct(id)
              const m2={...map};delete m2[id]
              writeSchedulerMap(cfg.storeId,m2)
              emitSchedulerProductsChanged(cfg.storeId)
              console.log('[ebay-scheduler] 检测到已在架，转出本地环节：',product.title.slice(0,40),activeHit.itemId)
              return
            }
            const savedDraft=true
            let preset:unknown=null
            try{preset=cfg.fixedPreset?JSON.parse(cfg.fixedPreset):null}catch{preset=null}
            console.log('[ebay-scheduler] 到点执行自动发布：',product.title.slice(0,40),savedDraft?'开既有草稿+最终刊登':'prepare+自动填写+固定填写+最终刊登')
            const verified=await verifyStorePublishDrafts(cfg.storeId)
            const ref=verified.find(row=>row.localProductId===id)?.ref
            if(!ref)throw new Error('eBay 后台没有该商品对应的草稿，本次未执行自动发布；本地内容已保留，请从优品仓库继续编辑并保存 eBay 草稿。')
            await openEbaySellerHub(cfg.storeId).catch(()=>undefined)
            workspace!.ensureEbayScopeViewBounds(`ebay:${cfg.storeId}`)
            let runTabId=''
            await runScheduledPublishChain({title:product.title,skipFill:savedDraft,
              prepare:async()=>{runTabId=await workspace!.openEbaySavedDraftForRun(`ebay:${cfg.storeId}`,ref.id,ref.url);workspace!.markEbayRunTab(runTabId);return {refDeleted:false}},
              readDraftTitle:()=>workspace!.readEbayCurrentTitle(runTabId||undefined),
              fillAuto:()=>fillCurrentTabInternal(id,'auto',undefined),
              fillFixed:()=>fillCurrentTabInternal(id,'fixed',preset),
              publish:()=>publishCurrentListingInternal(id,runTabId||undefined),
              refreshLocal:async()=>{emitSchedulerProductsChanged(cfg.storeId)},
              removeLocal:async()=>{removeEbayLocalProduct(id);return true},
              refreshListings:async()=>{emitSchedulerProductsChanged(cfg.storeId)},
              afterPublished:async(publishedItemId?:string)=>{const itemId=/^\d{6,}$/.test(publishedItemId||'')?publishedItemId:'';if(itemId)markEbayDraftPublished(cfg.storeId,product.listingId,itemId);if(itemId)await landEbayPublishedListing(cfg.storeId,itemId,ebayLocalProductLandHints(product)).catch(()=>undefined);emitSchedulerProductsChanged(cfg.storeId)}
            })
            // 收尾（证据成立、编号/标题/价格/库存已落库之后）：点掉「物品刊登已上线」面板上的红色「完成」，再关掉自动发布自己开的页签
            if(runTabId){
              const dismissed=await workspace!.dismissEbayPublishedConfirm(runTabId).catch(()=>({clicked:false,panelGone:false}))
              workspace!.closeEbayRunTab(runTabId)
              console.log('[ebay-scheduler] 自动发布收尾：确认面板「完成」已点='+dismissed.clicked+' 面板已消失='+dismissed.panelGone+' 自动发布页签已关闭')
            }
            const m={...map};delete m[id]
            writeSchedulerMap(cfg.storeId,m)
            console.log('[ebay-scheduler] 自动发布已上架并转入线上产品：',product.title.slice(0,40))
          }catch(reason){
            const lastError=reason instanceof Error?reason.message:String(reason)
            console.warn('[ebay-scheduler] 自动发布执行失败（已保留 eBay 页面供人工核对，未关页掩盖问题）：',lastError)
            const entry2=map[id]
            const base={...map,[id]:entry2?.mode==='daily'?{...entry2,lastRunAt:new Date().toISOString(),lastSkippedAt:''}:{enabled:false,at:entry2?.at||'',lastSkippedAt:''}}
            writeSchedulerMap(cfg.storeId,markScheduleFailure(base,id,new Date().toISOString(),lastError))
          }finally{scheduledRunningMain.set(id,false)}
        })()
      }
    }
  })()},15000)
  timer.unref()
}
ipcMain.handle('ebay:read-current-settings', async (_event, storeId:string) => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.readCurrentEbaySettings(`ebay:${storeId}`)
})
ipcMain.handle('ebay:specifics-llm', (_event, input:{title:string;descriptionText:string;slots:Array<{name:string;control:string;options:string[];maxLength:number}>}) => aiEmployeeChatService.deriveEbaySpecifics(input))
ipcMain.handle('ebay:local-products:remove', (_event, localProductId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.removeLocalProduct(localProductId):removeEbayLocalProduct(localProductId)
})
ipcMain.handle('ebay:local-products:remove-from-stage', (_event, localProductId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.stageRemoveLocalProduct(localProductId):removeEbayLocalProductFromStage(localProductId)
})
// 落线上产品的库存/价格兜底：eBay 物品页不提供库存与刊登价，用本地行的发布用值回填（刊登页填的就是它）
function ebayLocalProductLandHints(product:EbayLocalProduct|undefined):{quantity:number;price:string;currency:string;sku:string;localProductId:string}|undefined {
  const details=product?.snapshot?.details
  const source=product?.snapshot?.sourceListing
  const quantity=Number(details?.quantity||source?.quantity||0)
  const price=String(details?.price||source?.price||'')
  const currency=String(details?.currency||source?.currency||'')
  const sku=String(source?.sku||'').trim()
  const localProductId=String(product?.id||'')
  if(!quantity&&!price&&!sku)return undefined
  return {quantity:Number.isFinite(quantity)?quantity:0,price,currency,sku,localProductId}
}
async function syncLandedListingCloudAndLedger(storeId:string,listing:EbayListing,localProductId:string) {
  const cloud=getEbayCloudSyncService()
  if(!cloud)return
  await cloud.upsertListingScopedToCloud(storeId,listing).catch(error=>console.warn('[ebay] 上架落位云端局部同步失败：',error instanceof Error?error.message:String(error)))
  await cloud.recordUploadLedger(storeId,[{itemId:listing.listingId,sku:listing.sku,localProductId}]).catch(error=>console.warn('[ebay] 上架台账回写失败：',error instanceof Error?error.message:String(error)))
}
// 转出落位：会话店铺无 OAuth 时 API 同步不可达，改刮在售行字段落线上产品，并按既有分类器归入店铺目录
async function landEbayPublishedListing(storeId:string, itemId:string, hints?:{quantity?:number;price?:string;currency?:string;sku?:string;localProductId?:string}):Promise<boolean> {
  if(!database||!workspace)return false
  const store=database.getEbayStores().find(item=>item.id===storeId)
  if(!store)return false
  const row=await workspace.readEbayActiveListingRow(`ebay:${storeId}`,itemId,hints)
  if(!row||!row.title)return false
  if(!isPlausibleEbayTitle(row.title)){console.warn(`[ebay] 已拒绝落线上产品：物品 ${itemId} 读到的标题超出 eBay 80 字符上限，疑似混入译文或页面提示文字`);return false}
  const marketplaceId=store.marketplaceId||'EBAY_US'
  const expectedCurrency=ebayMarketplaceCurrency(marketplaceId)
  const rowCurrency=row.currency||expectedCurrency
  // 物品页按站点币种折算（US 店中文界面给 CNY），币种与店铺不一致时改用本地行的发布价
  const mismatch=rowCurrency!==expectedCurrency
  const price=mismatch?String(hints?.price||row.price||''):row.price
  const currency=mismatch?expectedCurrency:rowCurrency
  const quantity=row.quantity>0?row.quantity:Number(hints?.quantity||0)
  const listing:EbayListing={id:`${storeId}:${marketplaceId}:${itemId}`,storeId,marketplaceId,listingId:itemId,sku:String(hints?.sku||'').trim(),title:row.title,originalTitle:row.title,translatedTitle:'',originalTitleVerified:true,titleSource:'EBAY_STRUCTURED_DATA',price,currency,quantity,imageUrl:row.imageUrl,imageUrls:row.imageUrl?[row.imageUrl]:[],categoryId:'',categoryName:'',status:'ACTIVE',viewUrl:row.viewUrl,updatedAt:new Date().toISOString()}
  database.upsertEbayListing(storeId,listing)
  try{const tree=database.getEbayCategoryWorkspace(storeId).categories;const result=await classifyAgainstStoreTree({title:row.title,sourceCategory:'',description:'',tree});if(result.categoryId)database.updateEbayListingCategory(storeId,itemId,result.categoryId)}catch{/* 分类失败不阻断落位，线上产品里可再手动分类 */}
  await syncLandedListingCloudAndLedger(storeId,listing,hints?.localProductId||'').catch(()=>undefined)
  return true
}
// 环节迁移：正向上架证据成立→写 listing ref 后移除本地行（与自动发布链同口径）；行已不存在=幂等 no-op
ipcMain.handle('ebay:local-products:migrate-published', async (_event, storeId:string, localProductId:string, itemId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  if(!/^\d{6,}$/.test(itemId))throw new Error('上架编号不合格，未执行转出')
  const product=database.getEbayLocalProducts().find(item=>item.id===localProductId&&item.storeId===storeId)
  if(!product)return {migrated:false,title:'',itemId}
  database.setEbayLocalProductPublishRef(localProductId,{kind:'listing',id:itemId,at:new Date().toISOString()})
  markEbayDraftPublished(product.storeId,product.listingId,itemId)
  removeEbayLocalProduct(localProductId)
  await landEbayPublishedListing(storeId,itemId,ebayLocalProductLandHints(product))
  return {migrated:true,title:product.title,itemId}
})
const publishDraftVerificationFlight=createEbaySingleFlight<Awaited<ReturnType<BrowserWorkspace['readEbayDraftRowsBackground']>>>()
const publishDraftReadCache=createEbayDraftReadCache<Awaited<ReturnType<BrowserWorkspace['readEbayDraftRowsBackground']>>>()
async function readPublishDraftRows(storeId:string,allowDisplayCache=false){
  if(allowDisplayCache){
    const cached=publishDraftReadCache.get(storeId,30000)
    if(cached){
      void readPublishDraftRows(storeId).catch(()=>undefined)
      return cached
    }
  }
  const read=await publishDraftVerificationFlight.run(storeId,()=>workspace!.readEbayDraftRowsBackground(`ebay:${storeId}`))
  return publishDraftReadCache.set(storeId,read)
}
async function verifyStorePublishDrafts(storeId:string,allowDisplayCache=false){
  if(!database||!workspace)throw new Error('数据库或应用内浏览器尚未初始化')
  const {read,fresh}=await readPublishDraftRows(storeId,allowDisplayCache)
  const products=database.getEbayLocalProducts(storeId)
  const drafts=database.getEbayOptimizationDrafts(storeId)
  // eBay 后台草稿被人工删除且未上架：先把本地内容写回优品草稿（图用 remoteUrl），再删本地行回优品仓库；
  // 显示缓存、读取失败（pageOk=false）或草稿栏没读完（complete=false）绝不 heal，避免误删仍在后台的草稿对应本地行
  const healPlan=planStaleDraftHeal({readOk:read.pageOk,readComplete:read.pageOk&&read.complete,readFresh:fresh,draftRows:read.rows,listings:database.getEbayListings(storeId),localProducts:products,drafts})
  if(healPlan.staleLocalIds.length)console.info('[stale-draft-heal]',JSON.stringify({pageOk:read.pageOk,rows:read.rows.length,stale:healPlan.staleLocalIds}))
  for(const localId of healPlan.staleLocalIds){
    const product=products.find(entry=>entry.id===localId)
    if(!product)continue
    const draft=drafts.find(entry=>entry.listingId===product.listingId&&!entry.returnedAt)
    if(draft){
      const remoteUrls=(product.snapshot?.media||[]).map(media=>media.remoteUrl).filter(Boolean)
      database.saveEbayOptimizationDraft({...draft,listing:product.snapshot?.sourceListing||draft.listing,imageUrls:remoteUrls.length?remoteUrls:draft.imageUrls,imageUrl:remoteUrls[0]||draft.imageUrl,publishRef:null,draftSavedAt:null})
    }
    removeEbayLocalProduct(localId)
  }
  const verified=await verifyEbayPublishDrafts(products,async()=>read)
  return verified.filter(row=>{
    const product=products.find(item=>item.id===row.localProductId)!
    return drafts.some(draft=>!draft.returnedAt&&draft.publishRef?.kind!=='listing'&&draft.listing.listingId===product.listingId)
  })
}
ipcMain.handle('ebay:local-products:verify-publish-drafts', (_event, storeId:string) => verifyStorePublishDrafts(storeId,true))
// 孤儿草稿：优品草稿未打回、本地已无对应行，但 eBay 后台草稿栏里确实还有同标题草稿。
// 这类商品不会进「线上发布」（候选只从本地行派生），这里只负责如实点名，恢复走既有「进入发布」复用原草稿。
ipcMain.handle('ebay:local-products:orphan-publish-drafts', async (_event, storeId:string) => {
  if(!database||!workspace)throw new Error('数据库或应用内浏览器尚未初始化')
  const cached=publishDraftReadCache.get(storeId,120000)
  const read=cached?cached.read:(await readPublishDraftRows(storeId)).read
  if(!read.pageOk)return []
  const products=database.getEbayLocalProducts(storeId)
  const drafts=database.getEbayOptimizationDrafts(storeId)
  const claimed=await verifyEbayPublishDrafts(products,async()=>read)
  return planOrphanPublishDrafts({
    rows:read.rows,
    drafts:drafts.map(draft=>({id:draft.id,listingId:draft.listing?.listingId||draft.listingId,title:draft.selectedTitle||draft.listing?.title||'',altTitle:draft.listing?.title||'',returnedAt:draft.returnedAt,publishRef:draft.publishRef})),
    localListingIds:products.map(product=>product.listingId),
    claimedDraftIds:claimed.map(row=>row.ref.id)
  })
})
const reconcileInFlight=new Set<string>()
ipcMain.handle('ebay:local-products:reconcile-published', async (_event, storeId:string, excludeIds?:string[]) => {
  if(!database)throw new Error('数据库尚未初始化')
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  if(reconcileInFlight.has(storeId))return []
  reconcileInFlight.add(storeId)
  try{
  const migrated:Array<{localProductId:string;title:string;itemId:string}>=[]
  // 存量heal：已进发布流程（draft ref/draftSavedAt）但本地行已不在的优品草稿，
  // 同步 listings 存在同标题 ACTIVE 即写回 listing 态（幂等，覆盖历史漏写回）
  const listings=database.getEbayListings(storeId)
  for(const draft of database.getEbayOptimizationDrafts(storeId)){
    if(draft.returnedAt||draft.publishRef?.kind==='listing')continue
    if(!(draft.publishRef?.kind==='draft'||draft.draftSavedAt))continue
    const hit=listings.find(item=>item.status==='ACTIVE'&&item.title===draft.selectedTitle)
    if(hit){markEbayDraftPublished(storeId,draft.listingId,hit.listingId);migrated.push({localProductId:'',title:draft.selectedTitle,itemId:hit.listingId})}
  }
  const rows=database.getEbayLocalProducts().filter(item=>item.storeId===storeId&&(item.publishRef?.kind==='draft'||item.publishRef?.kind==='listing'))
  // listing ref＝本链已确认上架：直接落位＋清理，不再刮标题找回
  for(const row of rows.filter(item=>item.publishRef?.kind==='listing')){
    const itemId=row.publishRef?.id||''
    if(!/^\d{6,}$/.test(itemId))continue
    markEbayDraftPublished(row.storeId,row.listingId,itemId)
    await landEbayPublishedListing(storeId,itemId,ebayLocalProductLandHints(row))
    removeEbayLocalProduct(row.id)
    migrated.push({localProductId:row.id,title:row.title,itemId})
  }
  const draftRows=rows.filter(item=>item.publishRef?.kind==='draft')
  const found=draftRows.length?await workspace.reconcileEbayPublishedDrafts(`ebay:${storeId}`,draftRows.map(row=>({id:row.id,title:row.title}))):[]
  for(const hit of found){
    const row=draftRows.find(item=>item.id===hit.localProductId)
    if(!row)continue
    database.setEbayLocalProductPublishRef(row.id,{kind:'listing',id:hit.itemId,at:new Date().toISOString()})
    markEbayDraftPublished(row.storeId,row.listingId,hit.itemId)
    removeEbayLocalProduct(row.id)
    await landEbayPublishedListing(storeId,hit.itemId,ebayLocalProductLandHints(row))
    migrated.push({localProductId:row.id,title:row.title,itemId:hit.itemId})
  }
  // 空 ref 行：已上架商品经「下载到本地」等重建的工作副本——按 listings 在架对账清理（纯 DB 对账不刮页）；排除正在优化的行
  const activeIds=new Set(database.getEbayListings(storeId).filter(item=>item.status==='ACTIVE').map(item=>item.listingId))
  const bareRows=database.getEbayLocalProducts().filter(item=>item.storeId===storeId&&!item.publishRef&&activeIds.has(item.listingId)&&!(excludeIds||[]).includes(item.id))
  for(const row of bareRows){
    database.setEbayLocalProductPublishRef(row.id,{kind:'listing',id:row.listingId,at:new Date().toISOString()})
    markEbayDraftPublished(row.storeId,row.listingId,row.listingId)
    removeEbayLocalProduct(row.id)
    migrated.push({localProductId:row.id,title:row.title,itemId:row.listingId})
  }
  return migrated
  }finally{reconcileInFlight.delete(storeId)}
})
ipcMain.handle('ebay:listings:remove-local', (_event, storeId:string, listingId:string) => {
  const cloud=getEbayCloudSyncService()
  if(cloud)return cloud.removeListingLocalCache(storeId,listingId)
  if(!database)throw new Error('eBay 产品库尚未初始化')
  return database.removeEbayListingLocal(storeId,listingId)
})
ipcMain.handle('ebay:listings:category:update', (_event, storeId:string, listingId:string, categoryId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.updateListingCategory(storeId,listingId,categoryId):database?.updateEbayListingCategory(storeId,listingId,categoryId)
})
ipcMain.handle('ebay:listings:details:sync', (_event, storeId:string, listingId:string) => syncEbayProductDetails(storeId,listingId))
ipcMain.handle('ebay:market-research:get', (_event, storeId:string, listingId:string) => database?.getEbayMarketResearch(storeId,listingId))
ipcMain.handle('ebay:market-research:history', (_event, storeId:string, listingId:string) => database?.getEbayMarketResearchHistory(storeId,listingId) ?? [])
ipcMain.handle('ebay:market-research:open', (_event, request:EbayMarketResearchRequest) => openEbayMarketResearch(request.storeId,request))
ipcMain.handle('ebay:market-research:run', async (_event, request:EbayMarketResearchRequest) => {
  const started=Date.now()
  try {
    const snapshot=await researchEbayMarket(request)
    marketResearchLog(`done listing=${request.listingId} query="${request.query}" samples=${snapshot.sampleCount} source=${snapshot.source} ms=${Date.now()-started}`)
    return snapshot
  } catch (error) {
    marketResearchLog(`fail listing=${request.listingId} query="${request.query}" ms=${Date.now()-started} error=${error instanceof Error?error.message:String(error)}`)
    throw error
  }
})
ipcMain.handle('ebay:market-research:decide', (_event, request:EbayMarketResearchDecisionRequest) => database?.decideEbayMarketResearchTerm(request))
// 补齐市场词中文释义并落进当前快照（不写历史记录）；翻译失败回传失败状态与中文原因，由界面自动重试并给重试入口
ipcMain.handle('ebay:market-research:translate', async (_event, storeId:string, listingId:string, terms:string[]) => {
  if(!database)throw new Error('数据库尚未初始化')
  const snapshot=database.getEbayMarketResearch(storeId,listingId)
  if(!snapshot)return {translations:{},failed:false,error:''}
  return fillEbayMarketTermTranslations(snapshot,terms||[])
})
// 输入词释义只读翻译：不写快照，避免把未检索的输入词混进 queryZh / zhUnavailable
ipcMain.handle('ebay:market-research:gloss', async (_event, storeId:string, listingId:string, terms:string[]) => {
  if(!database)throw new Error('数据库尚未初始化')
  const snapshot=database.getEbayMarketResearch(storeId,listingId)
  const local=database.getEbayLocalProducts(storeId).find(item=>item.listingId===listingId)
  const context={query:snapshot?.query||local?.coreTermEn||'',categoryName:String(snapshot?.categoryName||local?.categoryName||'').trim()||'未提供'}
  const outcome=await translateEbayMarketTerms(terms||[],context)
  return {translations:outcome.translations,unavailable:outcome.unavailable,failed:outcome.failed,error:outcome.error}
})
ipcMain.handle('ebay:market-research:backfill-report', () => ebayMarketBackfillReport)
ipcMain.handle('ebay:title-decision:get', async (_event, storeId:string, listingId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.getTitleDecision(storeId,listingId):database?.getEbayTitleDecision(storeId,listingId)
})
ipcMain.handle('ebay:title-decision:confirm', async (_event, input:EbayTitleDecisionInput, accessToken?:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  const factsOnly=input.source==='ORIGINAL_FACTS'
  const snapshot=database.getEbayMarketResearch(input.storeId,input.listingId)
  if(!factsOnly&&(!snapshot||snapshot.id!==input.researchSnapshotId))throw new Error('市场证据已变化，请重新生成并审核标题')
  const onlineListing=database.getEbayListings(input.storeId).find(item=>item.listingId===input.listingId)
  const localProduct=database.getEbayLocalProducts(input.storeId).find(item=>item.listingId===input.listingId)
  const listing=onlineListing??localProduct?.snapshot.sourceListing
  if(!listing)throw new Error('原商品已不在产品库中（线上与本地都没有这条记录），本条标题未保存；请返回产品库刷新后重新同步或送入')
  const variant=input.variants.find(item=>item.id===input.selectedVariantId&&item.title===input.selectedTitle)
  if(!variant)throw new Error('所选标题不属于本次生成方案')
  const originalTitle=(listing.originalTitle?.trim()&&(listing.originalTitleVerified||localProduct))?listing.originalTitle.trim():listing.title.trim()
  if(originalTitle!==input.originalTitle.trim())throw new Error('eBay 原标题已变化，请重新生成标题方案')
  if(factsOnly){
    const fallback={description:localProduct?.snapshot.details.descriptionText||'',specifics:(localProduct?.snapshot.details.itemSpecifics||[]).map(item=>({name:item.name,value:item.value}))}
    const facts=await resolveEbayTitleFacts(input.listingId,typeof accessToken==='string'?accessToken:'',fallback)
    if(!input.factsKey||input.factsKey!==ebayTitleFactsKey(originalTitle,facts.description,facts.specifics))throw new Error('下载页内容已变化，请重新生成并审核标题')
  }
  const confirmedTerms=factsOnly?[]:confirmedEbayMarketTerms(snapshot!)
  const audit=auditEbayTitle(input.selectedTitle,originalTitle,confirmedTerms,input.verifiedFacts||[],input.manuallyVerifiedTerms||[])
  if(!audit.passed)throw new Error('所选标题未通过字符、重复词、商品事实或市场词检查')
  const cloud=getEbayCloudSyncService()
  const payload={...input,originalTitle,researchSnapshotId:factsOnly?'':input.researchSnapshotId}
  return cloud?cloud.saveTitleDecision(payload,audit,typeof accessToken==='string'?accessToken:undefined):database.saveEbayTitleDecision(payload,audit)
})
ipcMain.handle('ebay:categories:get', async (_event, storeId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.getCategoryWorkspace(storeId):(database?.getEbayCategoryWorkspace(storeId) ?? {categories:[]})
})
ipcMain.handle('ebay:categories:sync', (_event, storeId:string) => syncEbayStoreCategories(storeId))
ipcMain.handle('ebay:product-sync-runs:list', (_event, storeId:string) => database?.getEbayProductSyncRuns(storeId) ?? [])
ipcMain.handle('ebay:category-products:pending', (_event, storeId:string) => database?.getPendingEbayProductSyncCheckpoint(storeId))
ipcMain.handle('ebay:category-products:control', (_event, storeId:string, action:'PAUSE'|'RESUME'|'CANCEL') => {
  if(!database)throw new Error('eBay 工作区尚未初始化')
  const control=ebayDirectorySyncControls.get(storeId)
  if(!control)throw new Error('当前没有正在执行的目录同步任务')
  if(action==='PAUSE'){control.paused=true;database.setEbayProductSyncCheckpointStatus(control.taskId,'PAUSED')}
  if(action==='RESUME'){control.paused=false;database.setEbayProductSyncCheckpointStatus(control.taskId,'RUNNING')}
  if(action==='CANCEL'){control.cancelled=true;control.paused=false;database.setEbayProductSyncCheckpointStatus(control.taskId,'CANCELLED')}
  return {taskId:control.taskId,status:action==='PAUSE'?'PAUSED':action==='RESUME'?'RUNNING':'CANCELLED'}
})
ipcMain.handle('ebay:category-products:sync', async (event, request:EbayDirectoryProductSyncRequest):Promise<EbayDirectoryProductSyncResult> => {
  if(!database||!workspace)throw new Error('eBay 工作区尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===request.storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  if(ebayDirectorySyncControls.has(store.id))throw new Error('同步任务：当前店铺已有目录同步正在运行')
  const categoryWorkspace=database.getEbayCategoryWorkspace(store.id)
  const selected=new Set(request.categoryIds)
  const categories=categoryWorkspace.categories.filter(item=>selected.has(item.categoryId)&&item.status==='ACTIVE'&&item.listingCount>0)
  if(!categories.length)throw new Error('所选目录没有在线商品，请重新选择')
  const suppliedStoreUrl=request.publicStoreUrl?.trim()||''
  if(suppliedStoreUrl&&!/^https:\/\/(?:www\.)?ebay\.com\/str\/[^/?#]+(?:[/?#]|$)/i.test(suppliedStoreUrl))throw new Error('店铺定位：公开店铺地址应为 https://www.ebay.com/str/店铺名')
  const previousPending=database.getPendingEbayProductSyncCheckpoint(store.id)
  if(request.restart&&previousPending)database.deleteEbayProductSyncCheckpoint(previousPending.taskId)
  let checkpoint=request.resumeTaskId?database.getEbayProductSyncCheckpointData(request.resumeTaskId):undefined
  if(checkpoint&&checkpoint.storeId!==store.id)throw new Error('断点恢复：同步任务与当前店铺不一致')
  if(!checkpoint)checkpoint=database.createEbayProductSyncCheckpoint(store.id,categories.map(item=>item.categoryId),suppliedStoreUrl||store.publicStoreUrl)
  const control={taskId:checkpoint.taskId,paused:false,cancelled:false}
  ebayDirectorySyncControls.set(store.id,control)
  const sendProgress=(input:{status?:'RUNNING'|'PAUSED'|'NEEDS_ATTENTION'|'COMPLETED'|'CANCELLED'|'INTERRUPTED';stage:'LOGIN'|'STORE'|'CATEGORY'|'PAGE'|'WRITING'|'COMPLETED';message:string;categoryId?:string;categoryName?:string;categoryIndex?:number;categoryCount?:number;expected?:number;found?:number})=>{
    const current=database!.getEbayProductSyncCheckpointData(checkpoint!.taskId)
    const categoryCount=input.categoryCount||checkpoint!.categoryIds.length||categories.length
    const completed=current?.completedCategoryIds.length||0
    const fraction=input.expected?Math.min(1,(input.found||0)/input.expected):0
    event.sender.send('ebay:directory-sync:progress',{taskId:checkpoint!.taskId,storeId:store.id,status:input.status||'RUNNING',stage:input.stage,message:input.message,categoryId:input.categoryId||'',categoryName:input.categoryName||'',categoryIndex:input.categoryIndex||0,categoryCount,expected:input.expected||0,found:input.found||0,completedCategories:completed,failedCategories:current?.failedCategoryIds.length||0,percent:Math.min(100,Math.round(((completed+fraction)/Math.max(1,categoryCount))*100)),startedAt:checkpoint!.startedAt})
  }
  const waitIfPaused=async()=>{
    while(control.paused&&!control.cancelled)await new Promise(resolve=>setTimeout(resolve,250))
    if(control.cancelled)throw new Error('同步任务：用户已取消本次目录同步')
  }
  try {
    sendProgress({stage:'LOGIN',message:'正在检查 eBay 登录会话'})
    const login=await ensureEbayStoreLogin(store.id)
    if(login.status!=='ONLINE')throw new Error(login.message||'登录检查：eBay登录会话无效，请先完成登录')
    const completed=new Set(checkpoint.completedCategoryIds)
    const remaining=categories.filter(item=>!completed.has(item.categoryId))
    const listingUrls=database.getEbayListings(store.id).map(item=>item.viewUrl).filter(Boolean).slice(0,5)
    const snapshot=remaining.length?await workspace.readEbayDirectoryProducts(`ebay:${store.id}`,remaining,{publicStoreUrl:suppliedStoreUrl||checkpoint.publicStoreUrl||store.publicStoreUrl,sellerId:store.sellerId,loginUsername:store.loginUsername,listingUrls,waitIfPaused,onProgress:input=>sendProgress({...input,status:control.paused?'PAUSED':'RUNNING',categoryCount:checkpoint!.categoryIds.length}),onCategoryComplete:(scan,products,storeUrl)=>{
      database!.saveEbayProductSyncCheckpointCategory(checkpoint!.taskId,scan,products,storeUrl)
      const current=database!.getEbayProductSyncCheckpointData(checkpoint!.taskId)
      sendProgress({stage:'CATEGORY',message:scan.complete?`${scan.categoryName} 读取完成`:`${scan.categoryName} 读取不完整，已保留断点`,categoryId:scan.categoryId,categoryName:scan.categoryName,categoryIndex:current?.completedCategoryIds.length||0,categoryCount:checkpoint!.categoryIds.length})
    }}):{products:checkpoint.products,categories:checkpoint.scans,errors:checkpoint.scans.filter(item=>!item.complete&&item.error).map(item=>item.error),storeUrl:checkpoint.publicStoreUrl||store.publicStoreUrl,sellerId:store.sellerId}
    database.saveEbayPublicStore(store.id,snapshot.storeUrl,snapshot.sellerId)
    const saved=database.getEbayProductSyncCheckpointData(checkpoint.taskId)!
    const productMap=new Map([...saved.products,...snapshot.products].map(item=>[item.listingId,item]))
    const scanMap=new Map([...saved.scans,...snapshot.categories].map(item=>[item.categoryId,item]))
    const allScans=[...scanMap.values()]
    const errors=allScans.filter(item=>!item.complete&&item.error).map(item=>`${item.categoryName}：${item.error}`)
    sendProgress({stage:'WRITING',message:'目录读取完成，正在安全写入线上产品库'})
    const cloud=getEbayCloudSyncService()
    if(!cloud)throw new Error('同步目录商品需连接云端写入服务端真源，当前未连接，未写入任何商品')
    const scopedProducts=[...productMap.values()]
    const scopeListingIds: string[] | undefined = undefined
    let result:Omit<EbayDirectoryProductSyncResult,'publicStoreUrl'|'failedCategoryIds'>|null=null
    if(cloud){
      const synced=await cloud.saveDirectorySyncToCloud(store.id,{marketplaceId:store.marketplaceId,products:scopedProducts,scans:allScans,errors,scopeListingIds})
      result=synced.result
    }
    const localResult=database.syncEbayDirectoryProducts(store.id,store.marketplaceId,scopedProducts,allScans,errors,scopeListingIds)
    if(!result)result=localResult
    const failedCategoryIds=allScans.filter(item=>!item.complete).map(item=>item.categoryId)
    if(failedCategoryIds.length)database.setEbayProductSyncCheckpointStatus(checkpoint.taskId,'INTERRUPTED')
    else database.deleteEbayProductSyncCheckpoint(checkpoint.taskId)
    sendProgress({status:failedCategoryIds.length?'INTERRUPTED':'COMPLETED',stage:'COMPLETED',message:failedCategoryIds.length?`同步部分完成，${failedCategoryIds.length} 个目录可单独重试`:'全部目录同步完成',categoryCount:checkpoint.categoryIds.length})
    return {...result,storeId:store.id,publicStoreUrl:snapshot.storeUrl,failedCategoryIds}
  } catch(error) {
    const message=error instanceof Error?error.message:String(error)
    if(control.cancelled)database.deleteEbayProductSyncCheckpoint(checkpoint.taskId)
    else database.setEbayProductSyncCheckpointStatus(checkpoint.taskId,/验证|captcha|访问频繁|安全检查/i.test(message)?'NEEDS_ATTENTION':'INTERRUPTED')
    sendProgress({status:control.cancelled?'CANCELLED':/验证|captcha|访问频繁|安全检查/i.test(message)?'NEEDS_ATTENTION':'INTERRUPTED',stage:'CATEGORY',message})
    database.recordEbayProductSyncFailure(store.id,categories.length,[message])
    throw error
  } finally {
    ebayDirectorySyncControls.delete(store.id)
  }
})
ipcMain.handle('ebay:collection:confirm', async (_event, storeId:string) => {
  if(!database||!workspace)throw new Error('eBay 工作区尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  const state=await workspace.getEbayPluginState()
  const products=state.products.filter(product=>product.listingId&&product.title)
  if(!products.length)throw new Error('请先在右侧 eBay 页面选择商品')
  const unverified=products.filter(product=>!product.originalTitleVerified||!product.originalTitle?.trim())
  if(unverified.length)throw new Error(`有 ${unverified.length} 个商品未取得 eBay 可验证原标题，请在店铺列表页重新选择后再确认。`)
  const result=database.importEbayCollectedProducts(storeId,store.marketplaceId,products)
  await workspace.clearEbayPluginProducts()
  return result
})
ipcMain.handle('ebay:report:import', async (_event, storeId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  const store=database.getEbayStores().find(item=>item.id===storeId)
  if(!store)throw new Error('eBay 店铺不存在')
  const selected=await dialog.showOpenDialog({title:'选择 eBay Seller Hub Listings 报表',properties:['openFile'],filters:[{name:'eBay Listings 报表',extensions:['csv','txt']}]})
  if(selected.canceled||!selected.filePaths[0])return null
  const filePath=selected.filePaths[0]
  const parsed=parseEbayListingsReport(fs.readFileSync(filePath,'utf8'),storeId,store.marketplaceId)
  const result=database.importEbayListingsReport(storeId,parsed.listings)
  return {storeId,fileName:path.basename(filePath),...result,failed:parsed.failed,errors:parsed.errors}
})
ipcMain.handle('ebay:optimize:title', (_event, request:EbayTitleOptimizationRequest) => ebayOptimizationService.optimizeTitle(request))

// 原标优化事实源：优先重读中央服务器最新下载页（与描述优化同源），不可达回落调用方给的本地快照事实
type ResolvedEbayTitleFacts={description:string;specifics:Array<{name:string;value:string}>;originalInfo:EbayOriginalInfoPreview;source:EbayTitleFactsSource;failure?:EbayTitleFactsFailure;pageId?:string;pageUrl?:string}
async function resolveEbayTitleFactsDetailed(listingId:string,accessToken:string,fallback:{description:string;specifics:Array<{name:string;value:string}>}):Promise<ResolvedEbayTitleFacts>{
  const hasLocal=Boolean(fallback.description.trim())||fallback.specifics.some(item=>item.name.trim()&&item.value.trim())
  const originalInfo=pickProductPageOriginalInfo({specs:fallback.specifics.map(item=>({key:item.name,value:item.value})),features:[]})
  const palletProductId=palletWarehouseIdFromListingId(listingId)
  const record=palletProductId&&database?database.getSupplyDownload(palletProductId):undefined
  if(!record||record.status!=='DOWNLOADED'||!record.pageUrl){
    return {...fallback,originalInfo,source:hasLocal?'LOCAL_SNAPSHOT':'NONE',failure:palletProductId?'NO_DOWNLOAD_RECORD':(hasLocal?undefined:'LOCAL_EMPTY')}
  }
  const pageId=(record.pageUrl.match(/\/product-pages\/([A-Za-z0-9_-]+)/)||[])[1]||record.pageId||''
  const probed=await probeProductPageFacts(record.pageUrl,palletProductId,accessToken,true)
  if(probed.bundle){
    const description=cleanPageDescriptionText([probed.bundle.descriptionText,...probed.bundle.features].filter(Boolean).join('\n'))
    const specifics=probed.bundle.specs.map(item=>({name:item.key,value:item.value}))
    if(description||specifics.length)return {description:description||fallback.description,specifics:specifics.length?specifics:fallback.specifics,originalInfo:pickProductPageOriginalInfo(probed.bundle),source:'SERVER_PAGE',pageId,pageUrl:record.pageUrl}
  }
  return {...fallback,originalInfo,source:hasLocal?'LOCAL_SNAPSHOT':'NONE',failure:probed.failure||'PAGE_UNREACHABLE',pageId,pageUrl:record.pageUrl}
}
async function resolveEbayTitleFacts(listingId:string,accessToken:string,fallback:{description:string;specifics:Array<{name:string;value:string}>}):Promise<{description:string;specifics:Array<{name:string;value:string}>}>{
  const facts=await resolveEbayTitleFactsDetailed(listingId,accessToken,fallback)
  return {description:facts.description,specifics:facts.specifics}
}

ipcMain.handle('ebay:optimize:title-from-facts', async (_event, request:EbayTitleOptimizationRequest, accessToken?:string) => {
  const fallback={description:request.verifiedDescription||'',specifics:(request.itemSpecifics||[]).map(item=>({name:item.name,value:item.value}))}
  const facts=await resolveEbayTitleFactsDetailed(request.listingId,typeof accessToken==='string'?accessToken:'',fallback)
  if(facts.source==='NONE')throw new Error(describeEbayTitleFactsFailure(facts.failure||'LOCAL_EMPTY'))
  const result=await ebayOptimizationService.optimizeTitleFromFacts({...request,mode:'ORIGINAL_FACTS',verifiedDescription:facts.description,itemSpecifics:facts.specifics})
  return {...result,factsSource:facts.source,factsPageId:facts.pageId}
})

// 事实源预览：生成前把「本次会用哪份事实、多少条」如实报给界面，失败原因分层给全文中文指引
ipcMain.handle('ebay:title:facts-preview', async (_event, input:{storeId?:string;listingId:string}, accessToken?:string):Promise<EbayTitleFactsPreview> => {
  if(!database)throw new Error('数据库尚未初始化')
  const localProduct=database.getEbayLocalProducts(input.storeId).find(item=>item.listingId===input.listingId)
  const fallback={description:localProduct?.snapshot.details.descriptionText||'',specifics:(localProduct?.snapshot.details.itemSpecifics||[]).map(item=>({name:item.name,value:item.value}))}
  const facts=await resolveEbayTitleFactsDetailed(input.listingId,typeof accessToken==='string'?accessToken:'',fallback)
  return {
    source:facts.source,
    failure:facts.failure,
    pageId:facts.pageId,
    pageUrl:facts.pageUrl,
    specsCount:facts.specifics.filter(item=>item.name.trim()&&item.value.trim()).length,
    descriptionChars:facts.description.trim().length,
    localSpecsCount:fallback.specifics.filter(item=>item.name.trim()&&item.value.trim()).length,
    localDescriptionChars:fallback.description.trim().length,
    fetchedAt:new Date().toISOString(),
    originalInfo:facts.originalInfo
  }
})
interface ProductPageFactBundle { descriptionText:string; specs:Array<{key:string;value:string}>; features:string[]; imageAssets:string[]; videoAssets?:string[] }
const productPageFactsCache=new Map<string,ProductPageFactBundle>()

async function probeProductPageFacts(pageUrl:string,warehouseProductId:string,accessToken:string,refresh=false):Promise<{bundle:ProductPageFactBundle|null;failure?:'PAGE_UNREACHABLE'|'PAGE_EMPTY'}> {
  if(!refresh){
    const cached=productPageFactsCache.get(warehouseProductId)
    if(cached)return {bundle:cached}
  }
  const serverUrl=readServerUrl().replace(/\/+$/,'')
  const pageId=(pageUrl.match(/\/product-pages\/([A-Za-z0-9_-]+)/)||[])[1]||''
  let bundle:ProductPageFactBundle|null=null
  if(accessToken){
    try{
      const response=await net.fetch(`${serverUrl}/api/product-pages`,{headers:{Authorization:`Bearer ${accessToken}`},signal:AbortSignal.timeout(20_000)})
      if(response.ok){
        const payload=await response.json() as {items?:Array<Record<string,unknown>>}
        const meta=(payload.items||[]).find(item=>(pageId&&String(item.pageId||'')===pageId)||String(item.warehouseProductId||'')===warehouseProductId)
        if(meta){
          const specs=Array.isArray(meta.specs)?(meta.specs as Array<Record<string,unknown>>).map(row=>({key:String(row.key||'').trim(),value:String(row.value||'').trim()})).filter(row=>row.key&&row.value):[]
          const features=Array.isArray(meta.features)?(meta.features as unknown[]).map(item=>String(item).trim()).filter(Boolean):[]
          const imageAssets=Array.isArray(meta.images)?(meta.images as Array<Record<string,unknown>>).map(row=>String(row.name||'').trim()).filter(Boolean):[]
          const videoAssets=Array.isArray(meta.videos)?(meta.videos as Array<Record<string,unknown>>).map(row=>String(row.name||'').trim()).filter(Boolean):undefined
          bundle={descriptionText:String(meta.descriptionText||'').trim(),specs,features,imageAssets,videoAssets:videoAssets?.length?videoAssets:undefined}
        }
      }
    }catch{ /* 登录态失效或服务器不可达时回落公开页 */ }
  }
  const usable=(value:ProductPageFactBundle|null)=>Boolean(value&&(value.descriptionText||value.specs.length||value.features.length||value.imageAssets.length))
  let reached=false
  if(!usable(bundle)){
    try{
      const url=/^https?:\/\//i.test(pageUrl)?pageUrl:`${serverUrl}${pageUrl.startsWith('/')?'':'/'}${pageUrl}`
      const response=await fetch(url,{signal:AbortSignal.timeout(20_000)})
      if(response.ok){
        reached=true
        const parsed=parseProductPageFacts(await response.text())
        bundle={descriptionText:parsed.descriptionText,specs:parsed.specs,features:parsed.features,imageAssets:parsed.imageAssets,videoAssets:parsed.videoAssets}
      }
    }catch{ /* 公开页不可达时保持无事实，由调用方给出中文指引 */ }
  }
  if(usable(bundle)){
    const settled=bundle as ProductPageFactBundle
    productPageFactsCache.set(warehouseProductId,settled)
    return {bundle:settled}
  }
  return {bundle:null,failure:reached?'PAGE_EMPTY':'PAGE_UNREACHABLE'}
}

async function fetchProductPageFacts(pageUrl:string,warehouseProductId:string,accessToken:string,refresh=false):Promise<ProductPageFactBundle|null> {
  const probed=await probeProductPageFacts(pageUrl,warehouseProductId,accessToken,refresh)
  return probed.bundle
}

// 本地产品（货盘送入）没有 eBay 详情：事实源回落到中央服务器已下载产品页（我的货盘『查看页面』同源）
async function enrichContentRequestWithProductPageFacts(request:EbayContentOptimizationRequest,accessToken:string):Promise<{request:EbayContentOptimizationRequest;palletFactsMissing:boolean}> {
  const hasFacts=request.itemSpecifics.some(item=>item.name.trim()&&item.value.trim())||(request.sourceDescription||'').trim().length>0
  const palletProductId=palletWarehouseIdFromListingId(request.listingId)
  if(!database||!palletProductId)return {request,palletFactsMissing:false}
  const record=database.getSupplyDownload(palletProductId)
  if(!record||record.status!=='DOWNLOADED'||!record.pageUrl)return {request,palletFactsMissing:!hasFacts}
  // 每次生成/重新生成都重读服务器产品页（最新一次下载图文），绕过进程内缓存与本地旧快照（可能残留修复前乱文）
  const bundle=await fetchProductPageFacts(record.pageUrl,palletProductId,accessToken,true)
  const descriptionText=bundle?cleanPageDescriptionText([bundle.descriptionText,...bundle.features].filter(Boolean).join('\n')):''
  const specifics=bundle?bundle.specs.map(item=>({name:item.key,value:item.value})):[]
  if(!descriptionText&&!specifics.length)return {request,palletFactsMissing:!hasFacts}
  const resolved=resolveContentPlanSource({sourceDescription:request.sourceDescription||'',itemSpecifics:request.itemSpecifics},{sourceDescription:descriptionText,itemSpecifics:specifics})
  const local=database.getEbayLocalProducts().find(item=>item.listingId===request.listingId)
  if(local){
    const specificsMerge=mergeMissingItemSpecifics(local.snapshot.details.itemSpecifics||[],specifics)
    if(resolved.refreshed&&(local.snapshot.details.descriptionText!==descriptionText||specificsMerge.changed)){
      const mergedDetails={...local.snapshot.details,descriptionText,itemSpecifics:specificsMerge.items}
      // 描述换成服务器产品页原文后，原先标在描述上的兜底来源就不成立了
      mergedDetails.semanticFallback=pruneSemanticFallbackMark(local.snapshot.details.semanticFallback,mergedDetails,local.snapshot.details)
      database.saveEbayLocalProductSnapshot(completeEbayLocalSnapshot({listing:local.snapshot.sourceListing,details:mergedDetails,media:local.snapshot.media,capturedAt:new Date().toISOString()}))
    }
  }
  return {request:{...request,...resolved.source,sourceDescriptionLabel:'服务器产品页原始详情'},palletFactsMissing:false}
}

ipcMain.handle('ebay:optimize:content', async (_event, request:EbayContentOptimizationRequest, accessToken?:string) => {
  const enriched=await enrichContentRequestWithProductPageFacts(request,typeof accessToken==='string'?accessToken:'')
  try{
    const result=await ebayOptimizationService.optimizeContent(enriched.request)
    const translation=await translateEbayContent({segments:ebayContentTranslationSource(result.englishDescription)})
    return {...result,translation,chineseReference:translation.segments.map(item=>item.chinese).filter(Boolean).join('\n')}
  }catch(error){
    if(enriched.palletFactsMissing)throw new Error('本地快照与服务器产品页都没有可用的原始详情：请确认该货盘商品已在正式入库完成「下载图文」；若提示登录失效，请重新登录后重试')
    throw error
  }
})
ipcMain.handle('ebay:content-optimization:get', async (_event, storeId:string,listingId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.getContentOptimization(storeId,listingId):database?.getEbayContentOptimizationRecord(storeId,listingId)
})
ipcMain.handle('ebay:content-optimization:save', (_event, input:EbayContentOptimizationRecordInput) => {
  const cloud=getEbayCloudSyncService()
  if(cloud)return cloud.saveContentOptimization(input)
  if(!database)throw new Error('数据库尚未初始化')
  return database.saveEbayContentOptimizationRecord(input)
})
ipcMain.handle('ebay:title-stage-draft:list', async (_event, storeId:string, listingId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.listTitleStageDrafts(storeId,listingId):(database?.getEbayTitleStageDrafts(storeId,listingId)??[])
})
ipcMain.handle('ebay:title-stage-draft:save', (_event, input:EbayTitleStageDraftInput) => {
  const cloud=getEbayCloudSyncService()
  if(cloud)return cloud.saveTitleStageDraft(input)
  if(!database)throw new Error('数据库尚未初始化')
  return database.saveEbayTitleStageDraft(input)
})
ipcMain.handle('ebay:translate:content', (_event, request:EbayContentTranslationRequest) => translateEbayContent(request))
ipcMain.handle('ebay:optimization:export', async (_event, input:EbayOptimizationExportInput) => {
  const selected=await dialog.showSaveDialog({
    title:'导出 eBay AI 优化素材包',
    defaultPath:`ebay-${input.listing.listingId}-optimization.json`,
    filters:[{name:'JSON 素材包',extensions:['json']}]
  })
  if(selected.canceled||!selected.filePath)return null
  fs.writeFileSync(selected.filePath,JSON.stringify({...input,exportedAt:new Date().toISOString(),schemaVersion:'EBAY-AI-CONTENT-V2'},null,2),'utf8')
  return {filePath:selected.filePath}
})
ipcMain.handle('ebay:optimization-drafts:list', async (_event, storeId?:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.listOptimizationDrafts(storeId):(database?.getEbayOptimizationDrafts(storeId) ?? [])
})
ipcMain.handle('ebay:optimization-drafts:save', async (_event, input:EbayOptimizationDraftInput, accessToken?:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  try {
    return await savePersistedOptimizationDraft(input, { serverUrl: readServerUrl(), accessToken: accessToken || '' }, async saved => {
      const cloud=getEbayCloudSyncService()
      if(cloud)return cloud.saveOptimizationDraft({...saved,...(typeof accessToken==='string'&&accessToken?{accessToken}:{})})
      return database!.saveEbayOptimizationDraft(saved)
    })
  } catch(error) {
    // IPC 不保留自定义 error.code：会话过期以消息码透传，渲染端刷新后重试一次
    if(error instanceof AiAssetAuthError)throw new Error('SERVER_SESSION_EXPIRED')
    throw error
  }
})
ipcMain.handle('ebay:optimization-drafts:validate', (_event, draftId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.validateEbayOptimizationDraft(draftId)
})
ipcMain.handle('ebay:publish-tasks:list', (_event, storeId?:string) => database?.getEbayPublishTasks(storeId) ?? [])
ipcMain.handle('ebay:publish-tasks:prepare', (_event, draftId:string) => prepareEbayPublishTask(draftId))
ipcMain.handle('ebay:publish-video:generate', (_event, draftId:string, accessToken?:string) => generateEbayPublishVideo(draftId,accessToken))
ipcMain.handle('ebay:publish-video:prepare-upload', (_event, draftId:string) => prepareEbayPublishVideoUpload(draftId))
ipcMain.handle('ebay:video-studio:configuration', () => arkVideoService().configuration())
ipcMain.handle('ebay:video-studio:check-capabilities', () => arkVideoService().checkCapabilities())
ipcMain.handle('ebay:video-studio:verify-capability', (_event, request:EbayVideoCapabilityVerificationRequest) => arkVideoService().verifyCapability(request))
ipcMain.handle('ebay:video-studio:list', (_event, listingId:string) => arkVideoService().list(listingId))
ipcMain.handle('ebay:video-studio:confirm', (_event, listingId:string, projectId:string) => arkVideoService().confirm(listingId,projectId))
ipcMain.handle('ebay:video-studio:pick-images', async () => {
  const selected=await dialog.showOpenDialog({
    title:'补充视频图片素材',
    properties:['openFile','multiSelections'],
    filters:[{name:'图片',extensions:['png','jpg','jpeg','webp']}]
  })
  if(selected.canceled)return []
  return selected.filePaths.slice(0,6).map(filePath=>{
    const extension=path.extname(filePath).toLowerCase()
    const mime=extension==='.png'?'image/png':extension==='.webp'?'image/webp':'image/jpeg'
    return {name:path.basename(filePath),dataUrl:`data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`}
  })
})
ipcMain.handle('ebay:video-studio:generate', async (event, request:EbayVideoStudioRequest, accessToken?:string) => {
  const service=arkVideoService()
  const project=await service.generate(request,progress=>event.sender.send('ebay:video-studio:progress',progress))
  const video=project.video
  if(process.env.CODEX_UI_TEST==='1'||!video?.filePath||video.status!=='READY')return project
  // 出片当刻换永久地址：本机文件与方舟签名地址都无法长期支撑界面回放
  const rehost=await rehostVideoFileToServer({serverUrl:readServerUrl(),accessToken:typeof accessToken==='string'?accessToken:'',filePath:video.filePath})
  if(rehost.serverUrl)return service.attachVideoServerUrl(request.listingId,project.id,rehost.serverUrl)??project
  if(!rehost.warning)return project
  return {...project,video:{...video,message:[video.message,rehost.warning].filter(Boolean).join('；')}}
})
ipcMain.handle('ebay:acceptance:list', (_event, storeId:string) => database?.getEbayAcceptanceBatches(storeId) ?? [])
ipcMain.handle('ebay:acceptance:run', (_event, request:EbayAcceptanceRunRequest) => runEbayAcceptance(request))
ipcMain.handle('ebay:sync', async (_event, storeId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  try {
    const token=await ebayAccessToken(storeId)
    const listings=await ebayService.fetchActiveListings(storeId,token)
    const cloud=getEbayCloudSyncService()
    if(!cloud)throw new Error('同步线上产品需连接云端写入服务端真源，当前未连接，未改动本机商品')
    const scoped=await cloud.syncListingsScopedFromEbay(storeId,listings)
    const store=database.getEbayStores().find(item=>item.id===storeId)
    return {storeId,imported:scoped.scopedCount,total:database.getEbayListings(storeId).length,fetchedTotal:listings.length,skippedNonApp:scoped.skippedNonApp,syncedAt:store?.lastSyncAt||new Date().toISOString()}
  } catch(error) {
    const message=error instanceof Error?error.message:'eBay商品同步失败'
    database.setEbaySyncError(storeId,message)
    throw error
  }
})
ipcMain.handle('ebay:upload-ledger:list', async (_event, storeId:string) => {
  const cloud=getEbayCloudSyncService()
  return cloud?cloud.listUploadLedger(storeId):[]
})
ipcMain.handle('ebay:sku-scan:active-map', async (_event, storeId:string) => {
  if(!workspace)throw new Error('应用内浏览器尚未初始化')
  return workspace.readEbayActiveSkuMapBackground(`ebay:${storeId}`)
})
ipcMain.handle('ebay:listings:cleanup-non-app', async (_event, storeId:string, input:{confirmPhrase:string;expectedRemoveCount:number;activeSkuRows:Array<{listingId:string;sku:string}>;skuScanComplete:boolean}) => {
  if(input?.confirmPhrase!=='确认清理非本 APP 商品')throw new Error('清理确认口令不正确，已取消清理（未删除任何数据）')
  if(input.skuScanComplete!==true||!Array.isArray(input.activeSkuRows))throw new Error('SKU 底表补抓未完整完成，拒绝清理非本 APP 商品')
  const cloud=getEbayCloudSyncService()
  if(!cloud)throw new Error('清理非本 APP 商品需连接云端执行，当前未连接，未删除任何数据')
  const [listings,ledger]=await Promise.all([cloud.listListingsDirectFromCloud(storeId),cloud.listUploadLedger(storeId)])
  const diff=computeEbayNonAppListingCleanupDiff({listings,ledger,activeSkuRows:input.activeSkuRows,skuScanComplete:input.skuScanComplete})
  if(diff.removeIds.length!==input.expectedRemoveCount)throw new Error(`云端商品或台账数量已变化（当前待删 ${diff.removeIds.length} 条，确认时 ${input.expectedRemoveCount} 条），已停止清理，请重新核对 diff`)
  const removed=await cloud.cleanupNonAppListings(storeId,diff.removeIds)
  return {keepCount:diff.keepIds.length,removeCount:diff.removeIds.length,cloudDeleted:removed.cloudDeleted,localDeleted:removed.localDeleted}
})
ipcMain.handle('compliance:workspace', () => database?.getComplianceKnowledgeWorkspace() ?? {sources:[],sourceChanges:[],rules:[],recalls:[],profiles:[],documents:[],templates:[],tasks:[],alerts:[],auditEvents:[],permits:[],enforcementCases:[],metrics:{activeRules:0,pendingReview:0,recalls:0,staleSources:0,profiles:0,openTasks:0,expiringDocuments:0,blockedProducts:0,validPermits:0,openEnforcementCases:0}})
ipcMain.handle('compliance:rule:save', (_event, draft:ComplianceRuleDraft) => {
  if(!database)throw new Error('数据库尚未初始化')
  if(!draft.code.trim()||!draft.title.trim()||!draft.sourceUrl.trim())throw new Error('规则编码、标题和官方来源不能为空')
  return database.saveComplianceRule(draft)
})
ipcMain.handle('compliance:rule:status', (_event, ruleId:string, status:ComplianceReviewStatus) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.setComplianceRuleStatus(ruleId,status)
})
ipcMain.handle('compliance:check', (_event, request:ComplianceCheckRequest) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.runComplianceCheck(request)
})
ipcMain.handle('compliance:check:latest', (_event, productId:string) => database?.getLatestComplianceCheck(productId))
ipcMain.handle('compliance:check:review', (_event, checkId:string, reviewedBy:string, note:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.reviewComplianceCheck(checkId,reviewedBy,note)
})
ipcMain.handle('compliance:profile:save', (_event,draft:ComplianceProductProfileDraft) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.saveComplianceProfile(draft)
})
ipcMain.handle('compliance:document:choose', async () => {
  const result=await dialog.showOpenDialog({title:'选择合规资料',properties:['openFile'],filters:[{name:'合规文件',extensions:['pdf','png','jpg','jpeg','doc','docx','xls','xlsx']}]})
  if(result.canceled||!result.filePaths[0])return undefined
  const source=result.filePaths[0];const directory=path.join(app.getPath('userData'),'compliance-files');fs.mkdirSync(directory,{recursive:true})
  const target=path.join(directory,`${Date.now()}-${path.basename(source).replace(/[^\w.\-\u4e00-\u9fff]/g,'_')}`);fs.copyFileSync(source,target)
  return {fileName:path.basename(source),filePath:target}
})
ipcMain.handle('compliance:document:save', (_event,draft:ComplianceDocumentDraft) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.saveComplianceDocument(draft)
})
ipcMain.handle('compliance:template:save', (_event,draft:ComplianceCategoryTemplateDraft) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.saveComplianceTemplate(draft)
})
ipcMain.handle('compliance:task:update', (_event,taskId:string,status:ComplianceTaskStatus,assignee:string,resolution:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.updateComplianceTask(taskId,status,assignee,resolution)
})
ipcMain.handle('compliance:alert:update', (_event,alertId:string,status:'OPEN'|'ACKNOWLEDGED'|'RESOLVED',note:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.updateComplianceAlert(alertId,status,note)
})
ipcMain.handle('compliance:enforcement:update', (_event,caseId:string,status:ComplianceEnforcementStatus,assignee:string,resolution:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.updateComplianceEnforcementCase(caseId,status,assignee,resolution)
})
ipcMain.handle('compliance:source-change:review', (_event,changeId:string,decision:ComplianceSourceChangeDecision,reviewedBy:string,note:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.reviewComplianceSourceChange(changeId,decision,reviewedBy,note)
})
ipcMain.handle('compliance:permit:export', async (_event,permitId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  const report=database.getComplianceReleasePermitReport(permitId)
  const selected=await dialog.showSaveDialog({title:'导出发布合规许可',defaultPath:`compliance-permit-${report.permit.productId}-${report.permit.id.slice(0,8)}.json`,filters:[{name:'JSON 合规许可',extensions:['json']}]})
  if(selected.canceled||!selected.filePath)return {canceled:true}
  fs.writeFileSync(selected.filePath,JSON.stringify(report,null,2),'utf8')
  return {canceled:false,filePath:selected.filePath}
})
ipcMain.handle('compliance:evidence:export', async () => {
  if(!database)throw new Error('数据库尚未初始化')
  const date=new Date().toISOString().slice(0,10)
  const result=await dialog.showSaveDialog({title:'导出合规证据报告',defaultPath:`合规证据报告-${date}.json`,filters:[{name:'JSON 证据报告',extensions:['json']}]})
  if(result.canceled||!result.filePath)return {canceled:true}
  fs.writeFileSync(result.filePath,JSON.stringify(database.getComplianceEvidenceReport(),null,2),'utf8')
  return {canceled:false,filePath:result.filePath}
})
ipcMain.handle('compliance:profiles:recheck', (_event,platform='ALL',country='ALL') => {
  if(!database)throw new Error('数据库尚未初始化')
  return database.recheckComplianceProfiles(platform,country)
})
ipcMain.handle('compliance:recalls:sync', async (_event, sourceId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return syncOfficialRecalls(sourceId)
})
ipcMain.handle('compliance:source:sync', async (_event, sourceId:string) => {
  if(!database)throw new Error('数据库尚未初始化')
  return syncComplianceSource(sourceId)
})
ipcMain.handle('marketplace:profiles', () => database?.getMarketplaceProfiles() ?? { platforms: [], accounts: [] })
ipcMain.handle('marketplace:account:add', (_event, platformCode: MarketplacePlatformCode, name: string) => {
  if (!name.trim()) throw new Error('请输入账号名称')
  return database?.addMarketplaceAccount(platformCode, name.trim())
})
ipcMain.handle('marketplace:activate', (_event, platformCode: MarketplacePlatformCode, accountId: string, strategy: NetworkStrategy) => workspace?.activateMarketplace(platformCode, accountId, strategy))
ipcMain.handle('marketplace:credential:status', (_event, accountId: string) => {
  const row = database?.getMarketplaceCredential(accountId)
  return { accountId, username:row?.username || '', passwordSaved:Boolean(row?.encrypted_password), mode:row?.automation_mode || 'SESSION_ONLY', updatedAt:row?.updated_at }
})
ipcMain.handle('marketplace:credential:save', (_event, input: MarketplaceCredentialInput) => {
  if (!secretStorageAvailable()) throw new Error('系统钥匙串当前不可用（可能已锁定或未授权），密码未保存：请重启应用，或在『钥匙串访问』中解锁登录钥匙串后重试')
  const encryptedPassword = input.password ? encryptSecret(input.password) : ''
  const row = database?.saveMarketplaceCredential({ accountId:input.accountId, platformCode:input.platformCode, username:input.username.trim(), encryptedPassword, mode:input.mode })
  return { accountId:input.accountId, username:row?.username || '', passwordSaved:Boolean(row?.encrypted_password), mode:row?.automation_mode || 'SESSION_ONLY', updatedAt:row?.updated_at }
})
ipcMain.handle('marketplace:credential:delete', (_event, accountId: string) => { database?.deleteMarketplaceCredential(accountId); return { accountId, username:'', passwordSaved:false, mode:'SESSION_ONLY' } })
ipcMain.handle('marketplace:credential:open-login', (_event, accountId: string, platformCode: string, loginUrl?: string) => {
  const profiles: Record<string,{title:string;url:string;domains:string[]}> = {
    GIGACLOUD:{title:'大健云仓登录',url:'https://www.gigab2b.com/index.php?route=account/login',domains:['gigab2b.com']},
    '1688':{title:'1688登录',url:'https://login.1688.com/',domains:['1688.com']},
    EBAY:{title:'eBay登录',url:'https://www.ebay.com/signin/',domains:['ebay.com']}
  }
  const preset=profiles[platformCode]
  const url=(loginUrl||'').trim()||preset?.url||''
  if(!url) throw new Error('当前平台尚未配置专用登录地址：请先在『登录凭据』填写登录页地址')
  let domains=preset?.domains||[]
  try { domains=[new URL(url).hostname] } catch { throw new Error('登录页地址不是有效网址：请检查后重试') }
  return workspace?.openCredentialLogin(accountId,preset?.title||`${platformCode}登录`,url,domains)
})
ipcMain.handle('marketplace:credential:fill', async (_event, accountId: string, submit = false) => {
  const row = database?.getMarketplaceCredential(accountId)
  if (!row?.encrypted_password) throw new Error('当前账号未保存密码：请先在『登录凭据』输入密码并点击『保存凭据』')
  if (!secretStorageAvailable()) throw new Error('系统钥匙串当前不可用（可能已锁定或未授权），无法解密登录凭据：请重启应用，或在『钥匙串访问』中解锁登录钥匙串后重试')
  let password = ''
  try { password = decryptSecret(row.encrypted_password) } catch { throw new Error('登录凭据解密失败（密钥与保存时不一致，常见于应用重装或签名变更）：请在『登录凭据』重新输入密码并点击『保存凭据』后再填写') }
  return workspace?.fillActiveLogin(row.username,password,submit)
})
ipcMain.handle('image:models', async () => {
  // 验收默认走 phase7-mock；YANDU_REAL_IMAGE_MODELS=1 时放行真实服务商连接，供验收脚本断言生图请求体（参照/提示词）
  if(process.env.CODEX_UI_TEST==='1'&&process.env.YANDU_REAL_IMAGE_MODELS!=='1')return{connected:true,models:[{id:'phase7-mock',name:'阶段7验收模型',description:'批量验收专用',maxReferenceImages:4,costLabel:'¥0.20/张'}],message:'阶段7验收模型已连接'}
  // 聚合百炼 / 火山方舟 / OpenAI / 零度API 四个服务商的可用生图模型；单个服务商失败不影响其他模型列表
  const [bailian, volc, openai, linduo] = await Promise.allSettled([
    imageService.connection(),
    volcImageService.connection(),
    openaiImageService.connection(),
    linduoImageService.connection()
  ])
  const models: ImageModelProfile[] = []
  if (bailian.status === 'fulfilled') models.push(...bailian.value.models)
  if (volc.status === 'fulfilled') models.push(...volc.value.models)
  if (openai.status === 'fulfilled') models.push(...openai.value.models)
  if (linduo.status === 'fulfilled') models.push(...linduo.value.models)
  const connected = models.length > 0
  return { connected, models, message: connected ? `已聚合 ${models.length} 个生图模型` : '暂无可用生图模型' }
})
ipcMain.handle('image:generate', async (_event, request: ImageGenerationRequest, accessToken?: string, recoverable?: boolean) => {
  if (process.env.CODEX_UI_TEST === '1') return dispatchImageGeneration(request)
  return generatePersistedImage(request, { serverUrl: readServerUrl(), accessToken: typeof accessToken === 'string' ? accessToken : '' }, dispatchImageGeneration, recoverable === true)
})
ipcMain.handle('image:recover-assets', async (_event, urls: string[], accessToken?: string) => {
  if (!Array.isArray(urls) || urls.length > 40 || urls.some(url => typeof url !== 'string')) throw new Error('图片恢复参数无效')
  const result = await recoverGeneratedMediaUrls({ serverUrl: readServerUrl(), accessToken: typeof accessToken === 'string' ? accessToken : '', urls, verifyStored: true })
  database?.replaceRecoveredAiAssetReferences(Object.fromEntries(result.items.filter(item => item.status === 'STORED' && item.sourceUrl !== item.url).map(item => [item.sourceUrl, item.url])))
  return result
})
async function dispatchImageGeneration(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
  if(process.env.CODEX_UI_TEST==='1'&&request.model==='phase7-mock'){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="#f3efe7"/><rect x="240" y="160" width="320" height="480" rx="28" fill="#45b9d6"/></svg>'
    return{taskId:`phase7-${Date.now()}`,imageUrls:[`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`]}
  }
  // 按模型 ID 路由到对应服务商；默认仍走百炼，保持已有 7 个百炼模型行为不变
  if (request.model.startsWith('doubao-seedream')) return volcImageService.generate(request)
  if (request.model === 'gpt-image-2') return openaiImageService.generate(request)
  if (request.model === 'gpt-image-1' || request.model === 'gemini-2.5-flash-image-preview' || request.model === 'imagen-4.0' || request.model === 'nano-banana-2' || request.model === 'nano-banana-pro') {
    return linduoImageService.generate(request)
  }
  return imageService.generate(request)
}
ipcMain.handle('image:translate-marketing',async(_event,request:ImageMarketingTranslationRequest):Promise<ImageMarketingTranslationResult>=>{
  if(process.env.CODEX_UI_TEST==='1')return{model:'phase7-mock-translation',targetLanguage:request.targetLanguage,translations:request.texts.map((_text,index)=>index?'Описание товара':'Товар для дома'),status:'TRANSLATED',issues:[]}
  const target=request.targetLanguage==='俄语'?'Russian':request.targetLanguage==='英语'?'English':request.targetLanguage==='西班牙语'?'Spanish':request.targetLanguage
  const domain=`跨境电商图片营销文案。翻译为${request.targetLanguage}。必须完整保留所有数字、尺寸、单位、品牌、型号、SKU和以下术语：${(request.protectedTerms||[]).join('、')||'无'}。不要翻译或改写商品包装上的原文。`
  const translated=await translationService.translateTexts(request.texts,target,domain),translations=request.texts.map(text=>translated.get(text)||text)
  const issues=validateMarketingTranslation(request.texts,translations,request.targetLanguage,request.protectedTerms)
  return{model:'qwen-mt-flash',targetLanguage:request.targetLanguage,translations,status:issues.length?'REVIEW':'TRANSLATED',issues}
})
ipcMain.handle('image:ground', (_event, request: EbayImageGroundingRequest) => ebayImageGroundingService.ground(request))
ipcMain.handle('image:extract-package-text',(_event,request)=>process.env.CODEX_UI_TEST==='1'?{model:'phase9-ocr-mock',observations:[{sourceIndex:0,rawText:'宠物训练垫 M码 50片',fields:{productName:'宠物训练垫',specification:'M码',quantity:'50片'},confidence:96},{sourceIndex:1,rawText:'宠物训练垫 L码 40片',fields:{productName:'宠物训练垫',specification:'L码',quantity:'40片'},confidence:94}],conflicts:['specification','quantity'],combinedText:'图1：宠物训练垫 M码 50片\n图2：宠物训练垫 L码 40片',warnings:['不同参考图存在字段冲突：specification、quantity，必须人工选择正确规格'],analyzedAt:new Date().toISOString()}:ebayImageGroundingService.extractPackageText(request))
let phase6QaReviewCount=0
ipcMain.handle('image:review-candidate', (_event, request: EbayImageCandidateReviewRequest) => {
  if(process.env.CODEX_UI_TEST==='1'&&request.title==='阶段6测试商品'){
    phase6QaReviewCount+=1
    const rejected=phase6QaReviewCount>1
    return {candidateUrl:request.candidateUrl,purpose:request.purpose,status:rejected?'REJECTED' as const:'PASSED' as const,identityScore:rejected?45:96,structuralScore:rejected?40:95,factScore:rejected?35:94,purposeScore:93,diversityScore:90,geometryScore:rejected?40:95,styleScore:91,languageScore:92,reason:rejected?'局部修改引入虚构结构':'局部修改后一致',referenceIndices:[0],newStructures:rejected?['虚构配件']:[],missingStructures:[],geometryMismatch:rejected}
  }
  if(process.env.CODEX_UI_TEST==='1'&&request.title==='阶段7批量商品')return {candidateUrl:request.candidateUrl,purpose:request.purpose,status:'PASSED' as const,identityScore:96,structuralScore:95,factScore:94,purposeScore:93,diversityScore:90,geometryScore:95,styleScore:91,languageScore:92,reason:'批量候选符合四层门禁',referenceIndices:request.referenceIndices,newStructures:[],missingStructures:[],geometryMismatch:false}
  return ebayImageGroundingService.reviewCandidate(request)
})
ipcMain.handle('image:suggest-roles', (_event, request: EbayImageRoleSuggestionRequest) => ebayImageGroundingService.suggestRoles(request))

// ─── 阶段式图片优化 IPC ─────────────────────────────────────────────────────
ipcMain.handle('image:stage-grounding', (_event, request: EbayStageGroundingRequest) => ebayImageGroundingService.stageGround(request))
ipcMain.handle('image:marketing-facts', async (_event, request: { title: string; description: string; itemSpecifics: Array<{ name: string; value: string }>; listingId?: string }) => {
  // 事实卡第一事实源＝产品下载图文页真实内容（与『我的货盘 · 查看页面』同源）；规格只取产品尺寸/颜色/材质原文，特点取模型提炼、未返回时回落页面原文清洗
  const listingId = typeof request.listingId === 'string' ? request.listingId : ''
  const warehouseProductId = palletWarehouseIdFromListingId(listingId)
  const record = warehouseProductId && database ? database.getSupplyDownload(warehouseProductId) : null
  const bundle = record && record.status === 'DOWNLOADED' && record.pageUrl ? await fetchProductPageFacts(record.pageUrl, warehouseProductId, '') : null
  const specLines = pickMarketingSpecifications(bundle?.specs)
  const pageFeatureLines = cleanMarketingFeatureLines(bundle?.features)
  const pageMaterial = bundle ? [(bundle.specs || []).map(item => `${item.key}：${item.value}`).join('；'), (bundle.features || []).join('；'), bundle.descriptionText].filter(Boolean).join('。') : ''
  const facts = await ebayImageGroundingService.marketingFacts({ ...request, pageMaterial })
  if (!facts) return null
  return { ...facts, factsVersion: MARKETING_FACTS_VERSION, specifications: specLines, features: facts.features?.length ? facts.features : pageFeatureLines }
})
ipcMain.handle('image:stage-storyboard', (_event, request: EbayStageStoryboardRequest) => ebayImageGroundingService.generateStageStoryboard(request))
ipcMain.handle('image:stage-model-recommend', (_event, stage: EbayImageStage) => ebayImageGroundingService.recommendStageModels(stage))
// 同类出图雷同检测：像素只能主进程解码（渲染器读跨域图会被 canvas 污染）
ipcMain.handle('image:fingerprints', (_event, urls: unknown) => imageHashService.fingerprintImages(urls))

ipcMain.handle('image:realshift', (_event, request: RealShiftRequest) => new RealShiftService().process(request))
ipcMain.handle('image:realshift:preflight', () => new RealShiftService().preflight())
ipcMain.handle('image:realshift:select', (_event, reportPath: string, choice: 'original' | 'processed') => new RealShiftService().saveSelection(reportPath, choice))
ipcMain.handle('image:realshift:pick', async () => {
  const result = await dialog.showOpenDialog({ properties:['openFile'], filters:[{ name:'图片', extensions:['png','jpg','jpeg','webp','bmp','tif','tiff'] }] })
  return result.canceled ? null : result.filePaths[0]
})
ipcMain.handle('image:source:pick-local', async ():Promise<ImportedProductSource|null> => {
  const result = await dialog.showOpenDialog({ title:'选择商品图片', properties:['openFile','multiSelections'], filters:[{ name:'商品图片', extensions:['png','jpg','jpeg','webp'] }] })
  if (result.canceled || !result.filePaths.length) return null
  const mimeByExtension:Record<string,ImportedProductImage['mimeType']>={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp'}
  let totalBytes=0
  const images:ImportedProductImage[]=[]
  for (const filePath of result.filePaths) {
    const extension=path.extname(filePath).toLocaleLowerCase()
    const mimeType=mimeByExtension[extension]
    if(!mimeType)throw new Error(`不支持的图片格式：${path.basename(filePath)}`)
    const stats=fs.statSync(filePath)
    if(stats.size>15*1024*1024)throw new Error(`图片超过 15MB：${path.basename(filePath)}`)
    totalBytes+=stats.size
    if(totalBytes>48*1024*1024)throw new Error('本次图片总大小不能超过 48MB')
    const bytes=fs.readFileSync(filePath)
    images.push({id:crypto.randomUUID(),name:path.basename(filePath),dataUrl:`data:${mimeType};base64,${bytes.toString('base64')}`,source:filePath,mimeType,role:images.length===0?'PRIMARY':'DETAIL'})
  }
  const first=images[0]
  const title=path.basename(first.name,path.extname(first.name))
  return {sourceKind:'LOCAL',sourceLabel:'本地图片',title,productId:`LOCAL-${Date.now()}`,priceText:'价格待补充',imageUrl:first.dataUrl,images,evidence:[{field:'title',value:title,source:first.source},...images.map(image=>({field:'imageUrl' as const,value:image.source,source:image.source}))]}
})
ipcMain.handle('image:source:read-url', async(_event, value:string):Promise<ImportedProductSource> => {
  const supplySession=session.fromPartition('persist:supply:1688:default')
  const cookies=await supplySession.cookies.get({domain:'.1688.com'})
  const cookieHeader=cookies.map(cookie=>`${cookie.name}=${cookie.value}`).join('; ')
  let prefetchedHtml:string|undefined
  if(/https?:\/\/[^/]*1688\.com\//i.test(value)){
    // 优先复用内置1688浏览器的真实登录态与渲染结果；服务器公网IP会被1688直接风控。
    if(workspace)prefetchedHtml=await workspace.read1688ProductPage(value)
    else try{
      const response=await supplySession.fetch(value,{headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36','accept-language':'zh-CN,zh;q=0.9'}})
      if(response.ok)prefetchedHtml=await response.text()
    }catch{/* 服务层继续使用安全回退 */}
  }
  return importProductUrl(value,cookieHeader,prefetchedHtml)
})

ipcMain.handle('task:start', async (event, taskId: string) => {
  const task = tasks.get(taskId) ?? database?.getTask(taskId)
  if (!task) throw new Error('任务不存在，请重新创建')
  return executeTask(task, progress => event.sender.send('task:progress', progress))
})
ipcMain.handle('task:preview', async (event, taskId: string) => {
  const task = tasks.get(taskId) ?? database?.getTask(taskId)
  if (!task) throw new Error('任务不存在，请重新创建')
  // UI验收 mock：CODEX_UI_TEST 下关键词为 AC-UI-MOCK 的任务返回确定性预采集列表，不做真实网络采集（tools/verify-ai-collect-nav-ui.cjs）
  if (process.env.CODEX_UI_TEST === '1' && task.keyword === 'AC-UI-MOCK') {
    return {
      task,
      products: [
        { productId: 'P-1', url: 'https://example.com/p/1', title: 'Mock 商品一 · 宠物美容刷套装', priceText: '¥19.9', originalPriceText: '¥25.9', imageUrl: '', brand: 'MockBrand', attributeCount: 3 },
        { productId: 'P-2', url: 'https://example.com/p/2', title: 'Mock 商品二 · 不锈钢宠物碗', priceText: '¥29.9', originalPriceText: '¥39.9', imageUrl: '', brand: 'MockBrand', attributeCount: 2 }
      ],
      supplyProducts: [
        { platformCode: '1688', productId: '699100100', url: 'https://detail.1688.com/offer/699100100.html', title: '1688 Mock 货源 · 阶梯价批发', imageUrl: '', priceText: '¥8.50', salesText: '月销 120', supplierName: 'Mock工厂', supplierBadges: [], categoryTopRank: null, returnRate: null, networkSalesCount: null, serviceRating: null, serviceDetails: {}, dataCompleteness: 80, score: 80, grade: 'A', dimensionScores: {}, recommendation: 'UI验收样本', riskFlags: [], selected: false }
      ]
    }
  }
  return previewTask(task, progress => event.sender.send('task:progress', progress))
})
ipcMain.handle('task:confirm-preview', async (event, request: CollectionPreviewConfirmRequest) => {
  const task = tasks.get(request.taskId) ?? database?.getTask(request.taskId)
  if (!task) throw new Error('任务不存在，请重新创建')
  return executeTask(task, progress => event.sender.send('task:progress', progress), request.selectedUrls)
})

app.on('second-instance', () => {
  if (mainWindow) {
    mainWindow.restore()
    mainWindow.focus()
  } else if (app.isReady()) {
    createWindow()
  }
})

const serverProcessManager = new ServerProcessManager(app.getAppPath())
const YANDU_SERVER_HOST = '114.55.149.192'
const YANDU_SERVER_CERT_FINGERPRINTS = new Set([
  '25:71:B5:1C:C2:8F:EA:19:21:58:A2:2D:CC:AA:D0:F6:64:50:02:B2',
  '46:5C:54:0A:F9:ED:69:F5:10:46:21:51:09:D8:8E:A8:AF:FA:91:F1:8D:A6:3E:41:B3:8D:87:C1:6F:C5:04:CA',
  'sha256/RlxUCvntafUQRiFRCdiOqK/6kfGNpj5Bs42HwW/FBMo='
])
// 服务器地址配置 IPC（S2 远程模式）：渲染层启动时同步 localStorage 值，登录页保存时写回
ipcMain.handle('server-config:get', () => readServerUrl())
ipcMain.handle('server-config:set', (_event, url: unknown) => {
  if (typeof url !== 'string' || !url.trim()) return readServerUrl()
  writeServerUrl(url)
  // 从本地模式切到远程模式时，停掉已拉起的本地服务栈（stop 幂等，未启动时直接返回）
  if (!isLocalServerUrl(url)) serverProcessManager.stop().catch(() => undefined)
  return readServerUrl()
})
// 登录页版本信息（S4）：当前版本取应用自身，最新版本从 OSS 更新源 latest.yml 读取比对（与 electron-builder.yml publish.url 一致）
const UPDATE_BASE_URL = 'https://yandu-download.oss-cn-hangzhou.aliyuncs.com/'
function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff > 0 ? 1 : -1
  }
  return 0
}
// 平台对应 feed：mac 读 latest-mac.yml、win 读 latest.yml（旧实现 mac 也读 latest.yml，win 断更时 mac 会误判）
function updateFeedName(): string {
  return process.platform === 'darwin' ? 'latest-mac.yml' : 'latest.yml'
}

async function readFeedVersion(): Promise<{ current: string; latest: string; isLatest: boolean; error: string }> {
  const current = app.getVersion()
  try {
    const response = await net.fetch(`${UPDATE_BASE_URL}${updateFeedName()}`, { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const text = await response.text()
    const matched = text.match(/^version:\s*([0-9][^\s]*)/m)
    const latest = matched ? matched[1] : ''
    return { current, latest, isLatest: !latest || compareVersions(current, latest) >= 0, error: '' }
  } catch (error) {
    return { current, latest: '', isLatest: false, error: error instanceof Error ? error.message : String(error) }
  }
}

ipcMain.handle('app:check-update', async () => {
  const result = await readFeedVersion()
  if (result.error) return { ...result, isLatest: true } // 登录门禁语义：检查失败不拦截登录（SessionGate 依 error 展示失败态）
  return result
})
ipcMain.handle('app:open-download', () => {
  void shell.openExternal(`${readServerUrl().replace(/\/+$/, '')}/download/`).catch(() => undefined)
  return true
})

// 顶栏 IP chip：查询出口公网 IP 与所在国家（主进程侧，避免渲染器 CORS）
let publicIpCache: (PublicIpInfo & { fetchedAt: number }) | null = null
const PUBLIC_IP_CACHE_TTL_MS = 5 * 60 * 1000

// Chromium 网络栈跟随系统代理，代理环境下这条才通
function probePublicIpViaChromium(): Promise<PublicIpInfo | null> {
  return new Promise((resolve) => {
    const request = net.request({ url: PUBLIC_IP_PROBE_URL, method: 'GET' })
    let settled = false
    const timer = setTimeout(() => { request.abort(); finish(null) }, PUBLIC_IP_PROBE_TIMEOUT_MS.chromium)
    function finish(info: PublicIpInfo | null) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(info)
    }
    request.on('response', (response) => {
      if (response.statusCode !== 200) { finish(null); return }
      let body = ''
      response.on('data', (chunk) => { body += chunk.toString() })
      response.on('end', () => finish(parsePublicIpBody(body)))
      response.on('error', () => finish(null))
    })
    request.on('error', () => finish(null))
    request.end()
  })
}

// Node https 只走直连，留作代理不可用时的回落
function probePublicIpDirect(): Promise<PublicIpInfo | null> {
  return new Promise((resolve) => {
    const req = https.get(PUBLIC_IP_PROBE_URL, { timeout: PUBLIC_IP_PROBE_TIMEOUT_MS.direct, family: 4 }, (res) => {
      let body = ''
      res.on('data', (chunk) => { body += chunk })
      res.on('end', () => resolve(parsePublicIpBody(body)))
    })
    req.on('error', () => resolve(null))
    req.on('timeout', () => { req.destroy(); resolve(null) })
  })
}

async function fetchPublicIp(): Promise<PublicIpInfo | null> {
  for (const transport of PUBLIC_IP_TRANSPORTS) {
    const info = transport === 'chromium' ? await probePublicIpViaChromium() : await probePublicIpDirect()
    console.log(`[ip-probe] ${transport} ${info ? '命中' : '未取到'}`)
    if (info) return info
  }
  return null
}

ipcMain.handle('app:public-ip', async () => {
  if (publicIpCache && Date.now() - publicIpCache.fetchedAt < PUBLIC_IP_CACHE_TTL_MS) {
    return publicIpCache
  }
  const result = await fetchPublicIp()
  if (result) {
    publicIpCache = { ...result, fetchedAt: Date.now() }
  }
  return result
})
// 登录页「检查更新」按钮：既回读 feed 版本，也真正驱动 autoUpdater 检查+自动下载（根治项 C）
ipcMain.handle('app:check-update-now', async () => {
  if (app.isPackaged) {
    void autoUpdater.checkForUpdates().catch(error => {
      sendUpdateStatus({ phase: 'error', version: app.getVersion(), message: error instanceof Error ? error.message : String(error) })
    })
  }
  return readFeedVersion()
})
if (hasSingleInstanceLock) app.whenReady().then(async () => {
  session.defaultSession.setCertificateVerifyProc((request, callback) => {
    const cert = request.certificate as { fingerprint?: string }
    const trusted = request.hostname === YANDU_SERVER_HOST && YANDU_SERVER_CERT_FINGERPRINTS.has(cert.fingerprint ?? '')
    if (request.hostname === YANDU_SERVER_HOST) {
      console.info(`[tls] Harness certificate pin matched=${trusted}; fingerprint-present=${Boolean(cert.fingerprint)}`)
    }
    callback(trusted ? 0 : -3)
  })
  if (!(await instanceGuard)) return
  warmSecretStorage()
  const serverUrl = readServerUrl()
  if (isLocalServerUrl(serverUrl)) {
    serverProcessManager.start().catch(error => console.error('[server-manager] 本地服务自动拉起失败：', error))
  } else {
    console.log(`[server-manager] 服务器地址为远程（${serverUrl}），跳过本地服务拉起`)
  }
  initAutoUpdate()
  // 知识库守卫：分钟级调度 + 启动 60s 后补跑错过周期的技能（不依赖打包态，独立于自动更新）
  kbGuardianService.startScheduler()
  kbGuardianService.scheduleCatchup()
  // I.2 阶段新增：启动时幂等保证「报告样例库自动同步」预置技能存在（仅 ensure，不主动 runNow）
  void SampleLibraryKbGuardianLauncher.ensure(maxkbKnowledgeService, kbGuardianService)
    .catch(error => console.warn('[sample-library-kb-guardian] 预置技能注册失败：', (error as Error).message))
  createWindow()
  // M1: 把 enabled Linduo 模型注入 AdvisorRuntime 模型档位。
  // server 进程可能晚于 Electron 就绪,重试 3 次(间隔 5s);
  // reloadLinduoChatModels 内部不抛错,失败返回 added=0,保持 Codex 默认档位。
  void (async () => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const result = await reloadLinduoChatModels()
      if (result.added > 0) {
        console.log(`[advisor] 已加载 ${result.added} 个 Linduo 模型,共 ${result.total} 个模型档位`)
        return
      }
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, 5000))
      }
    }
    console.log('[advisor] 未加载到 Linduo 模型(服务未就绪或账号无授权),保持 Codex 默认档位')
  })()
})

// ── mac 自托管安装：Squirrel 在应用进程内解包 2.2GB（数分钟），quitAndInstall 立即退出会杀死解包 ditto，
// 留半成品并静默跳过安装；且 feed zip 为未签名产物，Squirrel 签名校验层亦会拒绝。改为 detached 脚本：
// 等应用退出后解包 → 替换 bundle → 拉起新版（根治项 E）。
function macUpdaterZipPath(): string | null {
  // electron-updater 在 mac 的缓存目录 = ~/Library/Caches/<app.name>-updater（Electron 类型无 'cache' 路径名）
  const cacheDir = path.join(app.getPath('home'), 'Library', 'Caches', `${app.name}-updater`)
  return resolveMacUpdaterZipPath(cacheDir)
}

function startMacSelfInstall(): boolean {
  const zipPath = macUpdaterZipPath()
  if (!zipPath) return false
  const execPath = app.getPath('exe')
  const marker = `${path.sep}Contents${path.sep}MacOS${path.sep}`
  const markerAt = execPath.lastIndexOf(marker)
  if (markerAt < 0) return false
  const appBundle = execPath.slice(0, markerAt)
  const script = path.join(process.resourcesPath, 'mac-updater', 'install-update.sh')
  if (!fs.existsSync(script)) return false
  const child = spawn('bash', [script, zipPath, appBundle, String(process.pid)], { detached: true, stdio: 'ignore' })
  child.unref()
  console.log(`[updater] mac self-install spawned: zip=${zipPath} app=${appBundle}`)
  return true
}

// 自动更新：更新源为阿里云 OSS（electron-builder.yml 的 publish.generic）；
// 下载进度/失败原因通过 app:update-status 推给渲染层（右下角悬浮提示），避免静默失败无感知
type AppUpdateStatus = { phase: 'downloading' | 'downloaded' | 'error'; version: string; percent?: number; message?: string }
function sendUpdateStatus(status: AppUpdateStatus) {
  shellWebContents?.send('app:update-status', status)
}
// 已下载完成待安装的目标版本；退出时若存在则静默安装（Windows NSIS），避免用户反复点「稍后」停留在旧版
let updateDownloadedVersion = ''
let updateInstallStarted = false
function initAutoUpdate() {
  if (!app.isPackaged) return // 开发模式跳过
  attachUpdaterDiagnostics(autoUpdater)
  autoUpdater.autoDownload = true
  let pendingVersion = ''
  autoUpdater.on('update-available', info => {
    pendingVersion = info.version
    console.log(`[updater] 发现新版本 v${info.version}，开始后台下载`)
    sendUpdateStatus({ phase: 'downloading', version: info.version, percent: 0 })
  })
  // 进度事件触发频繁，仅整数百分比变化时推送
  let lastSentPercent = -1
  autoUpdater.on('download-progress', progress => {
    const percent = Math.floor(progress.percent)
    if (percent === lastSentPercent) return
    lastSentPercent = percent
    console.log(formatDownloadProgress(progress))
    sendUpdateStatus({ phase: 'downloading', version: pendingVersion, percent })
  })
  autoUpdater.on('update-downloaded', info => {
    lastSentPercent = -1
    updateDownloadedVersion = info.version
    sendUpdateStatus({ phase: 'downloaded', version: info.version })
    void dialog.showMessageBox({
      type: 'info',
      title: '发现新版本',
      message: `新版本 v${info.version} 已下载完成，重启应用即可安装。`,
      buttons: ['立即重启安装', '稍后'],
      defaultId: 0
    }).then(({ response }) => {
      if (response === 0) {
        if (!hasFreeSpaceForUpdate(app.getPath('userData'))) {
          sendUpdateStatus({ phase: 'error', version: info.version, message: `磁盘空间不足：安装更新至少需要 ${Math.round(UPDATE_REQUIRED_FREE_BYTES / 1024 / 1024 / 1024)}GB 可用空间，请清理后重试` })
          return
        }
        updateInstallStarted = true
        if (process.platform === 'darwin' && startMacSelfInstall()) {
          app.quit()
        } else {
          autoUpdater.quitAndInstall()
        }
      }
    })
  })
  autoUpdater.on('error', error => {
    const message = /No space left on device/.test(error.message)
      ? '磁盘空间不足，更新包解包中断；请清理磁盘空间后重试'
      : error.message
    console.error('[updater] 自动更新失败：', message)
    sendUpdateStatus({ phase: 'error', version: pendingVersion || app.getVersion(), message })
  })
  // 启动即查；失败（断网/源抖动）后自动补查一次，避免「静默错过本轮更新窗口」（根治项 C）
  const scheduleRetry = (delayMs: number) => setTimeout(() => { void autoUpdater.checkForUpdates().catch(() => undefined) }, delayMs)
  void autoUpdater.checkForUpdates().then(result => {
    if (!result || !result.updateInfo) scheduleRetry(UPDATE_RETRY_DELAY_MS)
  }).catch(() => scheduleRetry(UPDATE_RETRY_DELAY_MS))
  setInterval(() => { void autoUpdater.checkForUpdates().catch(() => undefined) }, UPDATE_POLL_INTERVAL_MS)
}
// 渲染层悬浮提示/登录门禁点「重启安装」时触发（与弹窗的「立即重启安装」等价）
ipcMain.handle('app:install-update', () => {
  if (!hasFreeSpaceForUpdate(app.getPath('userData'))) {
    sendUpdateStatus({ phase: 'error', version: updateDownloadedVersion || app.getVersion(), message: `磁盘空间不足：安装更新至少需要 ${Math.round(UPDATE_REQUIRED_FREE_BYTES / 1024 / 1024 / 1024)}GB 可用空间，请清理后重试` })
    return false
  }
  updateInstallStarted = true
  if (process.platform === 'darwin' && startMacSelfInstall()) {
    app.quit()
    return true
  }
  autoUpdater.quitAndInstall()
  return true
})
let serverShutdownDone = false
app.on('will-quit', event => {
  if (serverShutdownDone) return
  event.preventDefault()
  const shutdown = Promise.all([
    serverProcessManager.stop().catch(error => console.error('[server-manager] 关闭本地服务失败：', error)),
    shutdownAdvisorRuntime().catch(error => console.error('[advisor] 关闭在线参谋运行时失败：', error))
  ])
  // 退出链挂死防护：本地服务/参谋运行时 stop 曾挂住导致 SIGTERM/osascript quit 30s+ 不退出（更新与换装被阻）；8s 强制继续退出流程
  Promise.race([shutdown, new Promise(resolve => setTimeout(resolve, 8_000))]).finally(() => {
    serverShutdownDone = true
    // Windows 下更新包已下载完成时，退出即静默安装并启动新版（差量下载由 blockmap 自动生效）；
    // macOS 为 dmg 分发无法静默安装，仍走下载完成弹窗流程
    if (process.platform === 'win32' && updateDownloadedVersion && !updateInstallStarted) {
      updateInstallStarted = true
      console.log(`[updater] 退出时静默安装 v${updateDownloadedVersion}`)
      autoUpdater.quitAndInstall(true, true)
    } else {
      app.quit()
    }
  })
})
app.on('window-all-closed', () => {
  feishuBot?.close()
  if(complianceSyncTimer)clearInterval(complianceSyncTimer)
  app.quit()
})
app.on('activate', () => {
  if (!mainWindow) createWindow()
  else if (!mainWindow.isVisible() || mainWindow.isMinimized()) revealMainWindow()
})
