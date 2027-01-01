import { FormEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useSession } from './SessionGate'
import { friendlyEbayError, friendlySupplyError, unwrapIpcError, type FriendlyError } from './friendlyError'
import { UpdateStatusPill } from './UpdateStatusPill'
import { BrowserFullscreenToggle, useBrowserFullscreenBounds, useBrowserSurfaceRegistration, type BrowserSurface } from './BrowserFullscreen'
import { activeTabIdOf, createKeepAliveRegistry, ebayBrowserLaunchKey } from './pageKeepAlive'
import { createSectionPageMemory, resolveSectionTarget, sectionOfPage } from './sectionMemory'
import { SECTION_HOME_PAGES } from './sectionMemory'
import { RENDERABLE_EXTRA_PAGES, resolveProfileLandingTarget } from './pageLanding'
import { addressAfterPush } from './addressDraft'
import { PageFrame, PagePortal } from './PageFrame'
import { EMPLOYEE_HUB_PREFILL_EVENT, publishEmployeeHubPrefill } from './employeePrefill'
import { dispatchPageRefresh, PAGE_REFRESH_EVENT, usePageRefresh } from './pageRefresh'
import { Button, EmptyState as PrimitiveEmptyState, LoadingState, Notice } from './ui/primitives'
import { getTokens, getCachedProfile, hasPermission, getServerBaseUrl, apiFetch } from './serverApi'
import { collectorDisplayText, firstNonEmptyText, mergeSupplyDisplayFacts } from '../shared/supplyCardFacts'
import { runPacedBatchReread } from '../shared/supplyRereadBatch'
import { EBAY_STORE_KEY_MISSING_MESSAGE, EBAY_VERSION_CONFLICT_MESSAGE, formatEbayOfflineBanner, isEbayVersionConflictError, mergeEbayListingSyncStateToLocal } from '../shared/ebayCloudSyncState'
import { resolveUnsavedEbayExchangeRate } from '../shared/ebayProfitRate'
import { buildEbayAppScope, buildEbayLibraryApiSyncConfirmMessage, buildEbayLibraryCategorySyncConfirmMessage, buildEbayLibraryProductSyncConfirmMessage, isEbayListingInAppScope, type EbayAppScope, type EbayLibrarySourceFilter } from '../shared/ebayLibrarySyncScope'
import { EBAY_LIBRARY_PAGE_SIZE_STORAGE_KEY } from '../shared/ebayLibraryPagination'
import ListPaginationBar, { listPageSizeStorageKey, useListPagination } from './ListPaginationBar'
import { areAllListKeysSelected, toggleListPageKeys } from '../shared/listSelection'
import { collectSharedPoolSourceUrls, mergeSharedPoolReviewRows, type SupplyReviewProduct } from '../shared/sharedPoolMerge'
import DevRuleModal from './DevRuleModal'
import { installModalBrowserSuppression } from './modalSuppression'
import { COLLECT_PLATFORM_RULE_OPTIONS, DEV_RULE_REGISTRY, EBAY_CLOUD_SYNC_PAGE_KEYS, EBAY_CLOUD_SYNC_RULE_OPTIONS, SYSTEM_ADMIN_RULE_OPTIONS, isCollectPublicRuleKey, resolveCollectPlatformRuleKey, resolveDevRuleKey } from '../shared/devRules'
import { versionBaselineSuffix } from '../shared/versionBadge'
import { LinduoAssignmentModal } from './LinduoAssignmentModal'
import { LinduoPreferenceModal } from './LinduoPreferenceModal'
import { MENU_PERMISSION_TREE, hasMenuAccess } from '../shared/menuPermissionTree'
import { PALLET_HOME_URLS } from '../shared/supplyPlatformSessions'
import type { BrowserState, BrowserTab, BrowserTranslationMode, CandidateCollectionRecord, CandidateCollectionRun, CandidateArea, CollectionMethod, CollectionProtectionMode, CollectedOzonProduct, CollectedSupplyProduct, CollectorPluginProduct, ComparisonCostSettings, ComparisonDecision, ComparisonRecordView, ComparisonUpdateRequest, ComplianceAlertStatus, ComplianceCategoryTemplateDraft, ComplianceCheckRequest, ComplianceCheckResult, ComplianceDocumentDraft, ComplianceDocumentRecord, ComplianceEnforcementStatus, ComplianceKnowledgeWorkspace, ComplianceProductProfileDraft, ComplianceReviewStatus, ComplianceRiskLevel, ComplianceRule, ComplianceRuleDraft, ComplianceTaskStatus, EbayCategoryWorkspace, EbayConfigurationStatus, EbayContentOptimizationResult, EbayContentTranslationResult, EbayDeliveryCountry, EbayDirectoryProductSyncCheckpoint, EbayDirectoryProductSyncProgress, EbayDirectoryProductSyncResult, EbayImageCandidateReview, EbayImageGenerationPurpose, EbayImageInspectionReport, EbayImageVisualInspectionReport, EbayListing, EbayLocalProduct, EbayLocalProductUpdateInput, EbayLocalRevisionPreparationResult, EbayLoginResult, EbayMarketResearchSnapshot, EbayOptimizationDraft, EbayProductSyncRun, EbayPublishTask, EbayStoreBusinessPolicy, EbayStore, EbayTitleOptimizationResult, GigaReturnRateFilter, GigaSellerIndexFilter, ImageModelProfile, ImageReferenceRole, InboundProcessingItem, ImportedProductImage, ImportedProductSource, MarketplaceAccountProfile, MarketplaceMediaAsset, MarketplacePlatformCode, MarketplacePlatformProfile, MarketplacePublishAudit, MarketplacePublishDraft, MarketplacePublishStatus, MarketplaceSelectionProduct, NetworkStrategy, PalletWarehouseItem, Platform, RealShiftProfile, RealShiftResult, SelectionCatalogItem, SelectionDecision, SelectionTask, SelectionTaskDraft, SupplyActivationResult, SupplyPlatformCode, SupplyProductDownload, SupplyWarehouseProduct, TaskProgress, WorkflowCounts, WorkflowHistoryExport, WorkflowMigrationResult } from '../shared/contracts'
import { evaluateEbayCompliance } from '../shared/ebayComplianceKnowledge'
import { applyEbayDownloadedMedia, mergeEbayPublishMedia } from '../shared/ebayLocalMedia'
import { resolveEbayPublishRecoveryHint } from '../shared/ebayPublishRecoveryHint'
import { EBAY_DELIVERY_OPTIONS, ebayDeliveryCountryFromLanguage, ebayDeliveryCountryStorageKey, parseStoredEbayDeliveryCountry, shouldAutoApplyEbayDeliveryNow, type EbayDeliveryAutoApplyAttempt } from '../shared/ebayDeliveryCountry'
import type { EbayItemSpecificsSection, EbaySuggestedSpecificsCard } from '../shared/ebayItemSpecificsModel'
import { complianceCheckFingerprint } from '../shared/complianceFingerprint'
import { buildEbayMarketDecisionReport, confirmedEbayMarketTerms } from '../shared/ebayMarketDecision'
import { ebayMarketTermDisplayGloss, isEbayMarketTermNumericSpec } from '../shared/ebayMarketTermTranslation'
import { EBAY_MARKET_QUERY_MAX_LENGTH, normalizeEbayMarketQuery } from '../shared/ebayMarketResearchQuery'
import { EBAY_GLOSS_FAILURE_UNKNOWN, describeEbayGlossFailure } from '../shared/ebayGlossFailure'
import { auditEbayTitle } from '../shared/ebayTitleAudit'
import { describeEbayTitleFactsFailure, formatEbayTitleFactsSourceDetail, formatEbayTitleFactsSummary } from '../shared/ebayTitleFactsSource'
import { reconcileProductPageOriginalInfoTranslation } from '../shared/productPageFacts'
import { buildEbayTitleStageDraftFingerprint, isEbayTitleStageDraftFresh, pendingEbayTitleVariantTranslations } from '../shared/ebayTitleStageDraft'
import { EBAY_TITLE_SOURCE_VARIANT_IDS, ebayTitleDecisionSource, ebayTitleVariantsMatchSource } from '../shared/ebayTitleSourceVariants'
import { topMarketingSearchTerms } from '../shared/ebayImageCategoryPlan'
import { buildSourceComplianceChecks } from '../shared/ebayImageSimpleLane'
import { declaredRemoteImageSize } from '../shared/ebayImageSourceSize'
import { isDefinitelyDeadImage } from '../shared/ebayDeadImage'
import { resolveFinalImageInspectionIssues } from '../shared/ebayOptimizeFlow'
import type { EbayTitleAudit, EbayTitleDecision } from '../shared/contracts'
import type { EbayTitleFactsPreview, EbayTitleStageDraftInput } from '../shared/contracts'
import { badgeFallbackScore } from '../shared/badgeScore'
import { shouldAutoEnterGigaLogin } from '../shared/supplyAutoEnter'
import { supplyRegionOptions } from '../shared/supplyWarehouseRegion'
import { inferCandidateGigaIndex, missingCandidateFacts } from '../shared/candidateFactsGate'
import { isSupplyDownloadOpenable, palletCoreTermsForListing, palletWarehouseIdFromListingId, collectSentPalletIds, withPalletCoreTerms } from '../shared/palletToEbayLocal'
import { buildEbayCategorySearchText, deriveEbayCostAutoFill, ebayCategoryFeeRule, ebayPlatformFeeBreakdown, toEbayProfitCostUsd } from '../shared/ebayPricingAutoFill'
import { computeEbayProfitCards } from '../shared/ebayProfitCards'
import { US_SALES_TAX_NATIONAL, US_SALES_TAX_TABLE, US_SALES_TAX_TABLE_VERSION, usSalesTaxCombinedRate, usSalesTaxLabel, usSalesTaxNationalAverageRate } from '../shared/usSalesTax'
import { ebayMarketResearchChannelLabel, ebayMarketResearchChannelShortLabel } from '../shared/ebayMarketResearchParse'
import { EBAY_SITE_ALLOWED_MESSAGE, isEbaySiteUrl } from '../shared/ebaySites'
import { ebayHardRequiredFieldsForRoute, formatFormGaps, formValuesFromInput, isEbayPolicyId, requiredFormGaps } from '../shared/ebayListingForm'
import { resolveEbayListingTarget, resolveEbayListingTargetForProduct, ebayPublishRefFromUrl, buildEbayDraftContinueUrl, readEbayPublishedLanding } from '../shared/ebayListingTarget'
import { beginEbayPublishDraftCheck, failEbayPublishDraftCheck, type EbayPublishDraftVerificationState, type EbayVerifiedPublishDraft } from '../shared/ebayDraftDedup'
import { applyLlmSpecificAnswers, ebaySpecificsLlmOptions, ebaySpecificsUnfilledRows, planEbaySpecificsFill } from '../shared/ebaySpecificsFillPlan'
import { describeEbayFitmentPlan, type EbayFitmentPlan } from '../shared/ebayFitmentPlan'
import { defaultEbayFixedFillPreset, migrateEbayFixedFillPresetV1, normalizeEbayFixedFillPreset, type EbayFixedFillPreset } from '../shared/ebayAutoFillPlan'
import type { EbayProfitAutoFill } from '../shared/ebayPricingAutoFill'
import { riskBadge } from '../shared/riskBadge'
import { applyWarehouseQuickFilter, warehouseQuickCounts } from '../shared/warehouseQuickFilter'
import { copiedWarehouseIds } from '../shared/copiedPallet'
import { shouldForceSupplyAreaOnEnter } from '../shared/candidateAreaGuard'
import { readCandidateViewSession, writeCandidateViewSession } from '../shared/candidateViewSession'
import { applyPackageTextExtraction, buildImageOperationsSummary, buildImageProductionTasks, buildImageTaskQualityLayers, calculateContainPlacement, cloneImageStylePreset, confirmedImageFactContext, createDefaultImageLayout, deriveImageProjectStatus, getPlatformImageRule, imageStyleTaskPrompt, imageTaskAllowsTypography, IMAGE_STYLE_CONTRACTS, IMAGE_STYLE_PRESETS, isImageTaskExportReady, normalizeImageProductFacts, overallImageTaskQuality, platformImagePlanningWarnings, protectedCommerceTokens, selectTaskReferenceImages, summarizeImageTaskQuality, taskReviewPurpose, validateImageLayoutDraft, validateImageProductFacts, validateImageProductionProject, validateImageSizeOutput } from '../shared/imageProduction'
import type { ImageFactSource, ImageFactStatus, ImageLayoutDraft, ImageLocalEditOperation, ImageLocalEditRecord, ImageProductFacts, ImageProductionProject, ImageProductionTask, ImageSizeVariant, ImageStyleLock, ImageStylePresetId } from '../shared/imageProduction'
import gigaCatalog from './gigaCatalog.json'
import EbayLocalListingEditor from './EbayLocalListingEditor'
import EbayVideoStudio from './EbayVideoStudio'
import EbayImageStagePanel from './EbayImageStagePanel'
import { mergeStoredSourceUrls, originalSourceUrl, swapCurationKeys, swapSourceUrls, type StoredSourceUrlPair } from './ebayImageSourceRemap'
import SystemAdmin from './SystemAdmin'
import Dashboard from './Dashboard'
import { LlmApiKeysPage } from './LlmApiKeysPage'
import { BailianModelMallPage } from './BailianModelMallPage'
import { LinduoModelMallPage } from './LinduoModelMallPage'
import OnlineAdvisor from './OnlineAdvisor'
import AIEmployee from './AIEmployee'
import AIEmployeeHub from './AIEmployeeHub'
import KnowledgeHub from './KnowledgeHub'
import { MigrationBanner } from './MigrationBanner'
import SampleLibrary from './SampleLibrary'
import EliminatedProductsPage from './EliminatedProductsPage'
import { EliminateReasonDialog } from './EliminateReasonDialog'
import { FactsGateDialog } from './FactsGateDialog'
import { describeTranslateError, isBailianKeyMissing } from './translateError'
import { readScopedItem, scopedStorageKey, writeScopedItem } from './scopedStorage'
import { normalizeScheduledPublish, toggleScheduledPublish, applyScheduleConfigToAll, applyOwnScheduleToProduct, scheduleBeijingText, normalizeSchedulePlan, validateSchedulePlan, clearScheduleFailure, clearScheduleRunTraces, scheduleStatus, allocateBatches, nextRunBeijingText, customRunIso, zonedDisplay, DEFAULT_SCHEDULE_PLAN, SCHEDULE_TZ_OPTIONS, type EbayScheduledPublishMap, type EbaySchedulePlan } from '../shared/ebayScheduledPublish'
import WindowTitleControls from './WindowTitleControls'
import { IEBrowserPanel } from './IEBrowserPanel'
import { ShortlistPanel, KeywordHotPanel } from './EbayResearchPanels'
import { ArticleCrawlerPanel } from './ArticleCrawlerPanel'
import { PalletWarehousePage } from './erp/PalletWarehousePage'
import { fetchErpCapabilities } from './erp/erpApi'
import { runWithSessionRetry, SESSION_EXPIRED_EVENT, updateOrgAiSettings } from './serverApi'
import { sharedCollectedUrls, sortSupplyCandidatesByRecency, type SharedCandidateSyncState, type SharedCandidateView } from '@sourcing/candidate-domain/workspace'
import { startSharedCandidatePolling } from './sharedCandidatePolling'
import SharedCandidateSyncBar from './SharedCandidateSyncBar'
import { CollectWorkbench } from './erp/CollectWorkbench'
import { PanelCollapseButton, PanelExpandRail, TitlebarPanelToggle, usePanelCollapse } from './panel-collapse'
import { isCollectContentFullscreenPage } from './collectContentFullscreen'
import type { PanelCollapseControl } from './panel-collapse'
import { useEbayPlatformCategory } from './useEbayPlatformCategory'
import { readThemePreference, resolveTheme, THEME_STORAGE_KEY, type ThemePreference } from './ui/theme'
import './ebay-image-stage-panel.css'
import './migration-banner.css'
import './ai-collect.css'
import './eliminated-products.css'
import logoGigacloud from './assets/logos/gigacloud.png'
import logoQufenxiao from './assets/logos/qufenxiao.png'
import logoKjds from './assets/logos/kjds.png'
import logoBigbuy from './assets/logos/bigbuy.png'
import logoAliexpress from './assets/logos/aliexpress.png'
import logo1688 from './assets/logos/1688.png'
import logoEbay from './assets/logos/ebay.svg'
import { siteLogoFallbackText, siteLogoFor } from './siteLogos'

type AppPage = 'dashboard' | 'ebay' | 'ebay-search-collect' | 'ai-crossborder' | 'compliance-knowledge' | 'ops-knowledge' | 'system-admin' | 'warehouse-dashboard' | 'tasks' | 'ozon' | 'sourcing' | 'comparison' | 'eliminated' | 'review' | 'catalog' | 'image-studio' | 'realshift' | 'publishing' | 'procurement' | 'finance' | 'ai-support' | 'feishu' | 'ai-advisor' | 'online-advisor' | 'ai-collect' | 'ai-search-collect' | 'ai-art' | 'ai-video' | 'ai-video-watch' | 'ai-video-resource' | 'ai-tasks' | 'ai-employee' | 'ai-employee-workspace' | 'ai-employee-listing' | 'ai-employee-guardian' | 'ai-planet' | 'ai-hq' | 'amazon-data-source' | 'llm-keys' | 'linduo-mall' | 'bailian-mall' | 'ai-sample-library' | 'cb-news' | 'ie-browser' | 'ai-hub-warehouse' | 'ai-hub-my-pallet' | 'article-crawler' | 'erp-collect'
type EbayWorkspaceTab = 'browser' | 'library' | 'local' | 'optimize' | 'premium' | 'publish'

// AI跨境之下的七个 AI 模块一级菜单（当前均为“功能建设中”占位页）
// hidden：入口已移入 AI员工 Hub「三、视觉传媒部」部门卡片，侧边栏不再单列（注册保留供页面渲染/权限判定）
const aiModuleNav: { page: AppPage; label: string; icon: string; perm: string; hidden?: boolean }[] = [
  { page: 'ie-browser', label: 'IE浏览', icon: 'ie-browser', perm: 'menu.ie-browser' },
  { page: 'ai-collect', label: '货盘采集', icon: 'ai-collect', perm: 'menu.collect' },
  { page: 'ai-search-collect', label: '搜索采集', icon: 'ai-search-collect', perm: 'menu.search-collect' },
  { page: 'ai-hub-warehouse', label: '货盘仓库', icon: 'archive', perm: 'menu.warehouse.hub' },
  { page: 'ai-hub-my-pallet', label: '我的货盘', icon: 'my-pallet', perm: 'menu.warehouse.hub' },
  { page: 'ai-crossborder', label: 'AI跨境', icon: 'ai-crossborder', perm: 'menu.crossborder' },
  { page: 'cb-news', label: 'CB资讯', icon: 'cb-news', perm: 'menu.cb-news', hidden: true },
  { page: 'ai-advisor', label: 'AI参谋', icon: 'ai-advisor', perm: 'menu.advisor' },
  { page: 'ai-employee', label: 'AI员工', icon: 'ai-employee', perm: 'menu.employee' },
  { page: 'ai-art', label: 'AI美工', icon: 'ai-art', perm: 'menu.art', hidden: true },
  { page: 'ai-video', label: 'AI视频', icon: 'ai-video', perm: 'menu.video', hidden: true },
  { page: 'ai-planet', label: 'AI星球', icon: 'ai-planet', perm: 'menu.planet' },
  { page: 'ai-hq', label: 'AI总部', icon: 'ai-hq', perm: 'menu.hq' }
]
type ImageSourceProduct = CollectedOzonProduct | CollectedSupplyProduct | SupplyWarehouseProduct | ImportedProductSource
type ProductWarehouseCode = 'GIGACLOUD' | 'ALIEXPRESS' | '1688' | 'OZON' | 'QUFENXIAO' | 'KJDS' | 'KJDS_EU' | 'KJDS_AU' | 'KJDS_CN' | 'BIGBUY' | 'SALEYEE_NA' | 'SALEYEE_EU' | 'SALEYEE_AS' | 'SALEYEE_OCE' | 'SALEYEE_LATAM' | 'SALEYEE_ME' | 'YIMAI' | 'HAIBEI' | 'XIZHIYUE_NA' | 'XIZHIYUE_AU' | 'XIZHIYUE_EU' | 'XIZHIYUE_LATAM' | 'XIZHIYUE_AS' | 'XIZHIYUE_CN' | 'CJDROP_NA' | 'CJDROP_EU' | 'CJDROP_AU' | 'CJDROP_LATAM' | 'CJDROP_CN' | 'FAIRE' | 'JOYB2B' | 'SYNCEE_NA' | 'SYNCEE_EU' | 'SYNCEE_AU' | 'DSERS' | 'HAIBEI_NA' | 'HAIBEI_EU' | 'VANTA_LATAM' | 'VANTA_AFRICA' | 'VANTA_AS' | 'BOTACLOUD' | 'FORTUNE_NA' | 'FORTUNE_EU' | 'FORTUNE_LATAM' | 'FORTUNE_AFRICA' | 'FORTUNE_AS' | 'FORTUNE_CN' | '4SUPPLY' | 'DROPSHIP' | 'XUNFENG' | 'ALIBABA_US' | 'ALIDROP_NA' | 'ALIDROP_EU' | 'ALIDROP_AS' | 'ALIDROP_CN' | 'HICUSTOM' | 'ARKSWIFT' | 'HERTWILL' | 'MATTERHORN' | 'APPSCENIC' | 'STOCKETIK' | 'DROPXL' | 'DOBA' | 'TOPDAWG' | 'SPOCKET' | 'ZENDROP' | 'WHOLESALE2B' | 'SODALEMONS' | 'EBOXMAN' | 'AUTODS' | 'USDIRECT' | 'WHOLESALECENTRAL' | 'DROPCOMMERCE' | 'OBERLO' | 'MODALYST' | 'GREENDROPSHIP' | 'SALEHOO' | 'WORLDWIDEBRANDS' | 'MISSIONIMPRINTABLES' | 'INVENTORYSOURCE' | 'SHIPSTATION' | 'DSMTOOL' | 'DIECASTDROPSHIPPER' | 'RITHUM' | 'SHOPIFY' | 'BRANDSGATEWAY' | 'BDROPPY' | 'BRANDSDISTRIBUTION' | 'WAVEGO' | 'M5AZN' | 'DROPSHIPSA' | 'EMIRATEFULFIL' | 'CODPARTNER' | 'TRADELING' | 'DROPI' | 'DROPLATAM' | 'DEPDROP' | 'DROPPING' | 'DROPI_BR' | 'NOCNOC' | 'TEJARAA' | 'KSADROP' | 'SMMD' | 'YALLAHSELL' | 'ATSUM' | 'CARPARTS' | 'MADEINCHINA' | 'YIWUGO' | 'VIDAXL' | 'DUBLAA' | 'SAAZ' | 'TRIPLEA' | 'EMEX' | '1688GLOBAL' | 'TOYBABA' | 'ICHUNT' | 'HQEW' | 'BOQII' | 'POPFASHION' | 'YUNCHEPIN'
type EbayImagePurpose = EbayImageGenerationPurpose
type EbayImageSourceRole = 'HERO'|'FRONT'|'SIDE'|'BACK'|'DETAIL'|'INSTALLATION'|'SIZE'|'PAIN_POINT'|'SCENE'|'UNUSED'
type EbayImageSourceCurationEntry = { enabled:boolean; role:EbayImageSourceRole }
type EbayImageSourceCuration = Record<string,EbayImageSourceCurationEntry>

const ebayImagePurposes:EbayImagePurpose[]=['HERO','PRODUCT','PAIN_POINT','SCENE']
// 「确认所有最终图片」落盘回灌：面板把 keptByCategory/preConfirmKept 存 ebay-image-simplified:v1:<listingId>，
// 切页签/重启后不依赖面板挂载即可恢复采纳态与人工采纳键（Win 机发布环节重现「尚未返回」的根因之一）
function readPersistedFinalAdoption(listingId:string):{mapped:Partial<Record<EbayImagePurpose,string[]>>;manual:Record<string,string>}|null{
  try{
    const parsed=JSON.parse(localStorage.getItem(`ebay-image-simplified:v1:${listingId}`)||'null')
    if(!parsed||!parsed.preConfirmKept||typeof parsed.keptByCategory!=='object')return null
    const mapped:Partial<Record<EbayImagePurpose,string[]>>={}
    const manual:Record<string,string>={}
    for(const purpose of ebayImagePurposes){
      const urls=((parsed.keptByCategory||{})[purpose]||[]).filter((url:unknown)=>typeof url==='string'&&url)
      if(!urls.length)continue
      mapped[purpose]=urls
      urls.forEach((url:string,index:number)=>{manual[`STAGE-${purpose}-${index}`]=url})
    }
    return Object.keys(mapped).length?{mapped,manual}:null
  }catch{return null}
}
const ebayImagePurposeLabels:Record<EbayImagePurpose,string>={HERO:'产品主图',PRODUCT:'产品图',PAIN_POINT:'解决痛点图',SCENE:'应用场景图'}
const ebayImageSourceRoles:EbayImageSourceRole[]=['HERO','FRONT','SIDE','BACK','DETAIL','INSTALLATION','SIZE','PAIN_POINT','SCENE','UNUSED']
const ebayImageSourceRoleLabels:Record<EbayImageSourceRole,string>={HERO:'主图',FRONT:'正面',SIDE:'侧面',BACK:'背面',DETAIL:'细节',INSTALLATION:'安装/结构',SIZE:'尺寸参照',PAIN_POINT:'痛点依据',SCENE:'应用场景',UNUSED:'不使用'}
const ebayDefaultImageModelId='wan2.7-image-pro'
// 参照图上限优先读 BailianImageService 随 connection() 返回的 maxReferenceImages 元数据（显式判断 number 以保留 0：0 表示纯文生图模型不支持参照图，不能回退成默认值）；缺失时按 id 回退（wan2.7 系列 8 张、Z-Image 1 张），未知模型默认 3 张，与服务端裁剪规则保持一致
const ebayImageModelReferenceLimit=(model?:ImageModelProfile)=>typeof model?.maxReferenceImages==='number'?model.maxReferenceImages:(model?.id.startsWith('wan2.7')?8:model?.id==='z-image-turbo'?1:3)
// 按商品/店铺维度落地的本地配置统一走 scopedStorage：加 `scoped:v1:` 前缀 + 写入时按 LRU 裁剪，
// 避免键数量随商品/店铺无限增长；历史键在首次读取时自动迁移（见 scopedStorage.ts）。
const ebayImageSourceCurationKey=(listingId:string)=>scopedStorageKey('ebay-image-source-curation:v1',listingId)

function readEbayImageSourceCuration(listingId:string):EbayImageSourceCuration {
  if(!listingId)return {}
  try {
    const value=JSON.parse(readScopedItem(localStorage,ebayImageSourceCurationKey(listingId))||'{}')
    return value&&typeof value==='object'?value as EbayImageSourceCuration:{}
  } catch { return {} }
}

function saveEbayImageSourceCuration(listingId:string,curation:EbayImageSourceCuration) {
  if(listingId)writeScopedItem(localStorage,ebayImageSourceCurationKey(listingId),JSON.stringify(curation))
}

// 手动改过角色的原图 URL 集合，单独存 key，不侵入 ebay-image-source-curation:v1 的条目结构；AI 建议永不覆盖这些条目。
const ebayImageSourceTouchedKey=(listingId:string)=>scopedStorageKey('ebay-image-source-curation-touched:v1',listingId)

function readEbayImageSourceTouched(listingId:string):Set<string> {
  if(!listingId)return new Set()
  try {
    const value=JSON.parse(readScopedItem(localStorage,ebayImageSourceTouchedKey(listingId))||'[]')
    return new Set(Array.isArray(value)?value.map(String):[])
  } catch { return new Set() }
}

function saveEbayImageSourceTouched(listingId:string,urls:Set<string>) {
  if(listingId)writeScopedItem(localStorage,ebayImageSourceTouchedKey(listingId),JSON.stringify([...urls]))
}

// 用户手动勾选的参考图 URL 列表，按商品持久化；生成分镜时优先使用这些参照
const ebayImageReferenceSelectionKey=(listingId:string)=>scopedStorageKey('ebay-image-reference-selection:v1',listingId)

function readEbayImageReferenceSelection(listingId:string):string[] {
  if(!listingId)return []
  try {
    const value=JSON.parse(readScopedItem(localStorage,ebayImageReferenceSelectionKey(listingId))||'[]')
    return Array.isArray(value)?value.map(String):[]
  } catch { return [] }
}

function saveEbayImageReferenceSelection(listingId:string,urls:string[]) {
  if(listingId)writeScopedItem(localStorage,ebayImageReferenceSelectionKey(listingId),JSON.stringify(urls))
}

// 用户在「02 选择原图」点击“确定”后提交的原图 URL 列表，按商品持久化；返回 null 表示从未确定过（用于严格闸门：未确定前不进入生成选择区）
const ebaySourceSelectionKey=(listingId:string)=>scopedStorageKey('ebay-source-selection:v1',listingId)

function readEbaySourceSelection(listingId:string):string[]|null {
  if(!listingId)return null
  try {
    const raw=readScopedItem(localStorage,ebaySourceSelectionKey(listingId))
    if(raw===null)return null
    const value=JSON.parse(raw)
    return Array.isArray(value)?value.map(String):[]
  } catch { return null }
}

function saveEbaySourceSelection(listingId:string,urls:string[]) {
  if(listingId)writeScopedItem(localStorage,ebaySourceSelectionKey(listingId),JSON.stringify(urls))
}

// 原图转存地址映射：面板回写不了原图列表（props.sourceImages 由 App 持有），转存成功后由 App 自己把原图地址换成转存地址；按商品持久化，重启后仍生效
const ebayStoredSourceUrlKey=(listingId:string)=>scopedStorageKey('ebay-image-source-stored:v1',listingId)

function readEbayStoredSourceUrls(listingId:string):Record<string,string> {
  if(!listingId)return {}
  try {
    const value=JSON.parse(readScopedItem(localStorage,ebayStoredSourceUrlKey(listingId))||'{}')
    if(!value||typeof value!=='object'||Array.isArray(value))return {}
    const remap:Record<string,string>={}
    for(const [source,url] of Object.entries(value as Record<string,unknown>)){
      if(source&&typeof url==='string'&&url&&source!==url)remap[source]=url
    }
    return remap
  } catch { return {} }
}

function saveEbayStoredSourceUrls(listingId:string,remap:Record<string,string>) {
  if(listingId)writeScopedItem(localStorage,ebayStoredSourceUrlKey(listingId),JSON.stringify(remap))
}

function normalizeEbayImageSourceCuration(images:string[],saved:EbayImageSourceCuration):EbayImageSourceCuration {
  return Object.fromEntries(images.map((url,index)=>{
    const existing=saved[url]
    const defaultEnabled=true
    const role=existing&&ebayImageSourceRoles.includes(existing.role)?existing.role:(index===0?'HERO':defaultEnabled?'DETAIL':'UNUSED')
    return [url,{enabled:role==='UNUSED'?false:(existing?.enabled??defaultEnabled),role}]
  })) as EbayImageSourceCuration
}

const ebayImageDefaultModelKey='ebay-image-default-model:v1'

function readEbayImageDefaultModel() {
  return localStorage.getItem(ebayImageDefaultModelKey)||''
}

// R1：政策抓取的载体商品编号按店铺记住——政策是店铺级资产，填一次即长期复用，不该绑在某个本地产品上。
const ebayPolicyCarrierKey=(storeId:string)=>`ebay-policy-carrier:${storeId}`

function readPolicyCarrierItemId(storeId:string) {
  if(!storeId)return ''
  try { return localStorage.getItem(ebayPolicyCarrierKey(storeId))||'' } catch { return '' }
}

function writePolicyCarrierItemId(storeId:string,itemId:string) {
  if(!storeId)return
  try { localStorage.setItem(ebayPolicyCarrierKey(storeId),itemId) } catch { /* 本地存储不可用时仅本次会话生效 */ }
}


function ebayContentTranslationSource(englishDescription:string) {
  return englishDescription.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map((english,index)=>({id:`P${String(index+1).padStart(3,'0')}`,english}))
}

function reconcileEbayContentTranslation(englishDescription:string,translation:EbayContentTranslationResult):EbayContentTranslationResult {
  const reusable=new Map<string,typeof translation.segments>()
  for(const segment of translation.segments)reusable.set(segment.english,[...(reusable.get(segment.english)||[]),segment])
  const segments=ebayContentTranslationSource(englishDescription).map(source=>{
    const pool=reusable.get(source.english)||[]
    const previous=pool.shift()
    reusable.set(source.english,pool)
    return previous?{...previous,id:source.id}:{id:source.id,english:source.english,chinese:'',sourceHash:'',status:'STALE' as const}
  })
  return {...translation,segments}
}

function ebayDisplayImage(url:string) {
  return url.replace(/\/s-l\d+(?=\.[a-z]+(?:\?|$))/i,'/s-l1600')
}

function ebayDisplayPrice(currency:string,price:string) {
  const code=currency.trim()||'USD'
  const numeric=Number(price.replace(/,/g,''))
  return Number.isFinite(numeric)&&numeric>0?`${code} ${new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(numeric)}`:`${code} --`
}

function ebayLocalMediaUrl(localPath:string,remoteUrl:string) {
  return localPath?`cross-media://local/${encodeURIComponent(localPath)}`:remoteUrl
}

function ebayLocalProductDraft(product:EbayLocalProduct):EbayLocalProductUpdateInput {
  const {details,sourceListing}=product.snapshot
  return {
    ...ebayLocalProductFormSeed(product),
    title:details.title||sourceListing.title,
    descriptionText:details.descriptionText||'',
    descriptionHtml:details.descriptionHtml||'',
    price:details.price||sourceListing.price,
    currency:details.currency||sourceListing.currency,
    media:[...product.snapshot.media].sort((left,right)=>left.sortOrder-right.sortOrder)
  }
}

function readPublishEditorDraft(product:EbayLocalProduct):EbayLocalProductUpdateInput {
  try{
    const cached=JSON.parse(readScopedItem(localStorage,scopedStorageKey('ebay-publish-editor-draft:v1',product.id))||'null')
    if(cached?.snapshotId===product.latestSnapshotId&&cached.draft)return cached.draft
  }catch{}
  return ebayLocalProductDraft(product)
}

function ebayLocalProductFormSeed(product:EbayLocalProduct):Pick<EbayLocalProductUpdateInput,'quantity'|'condition'|'listingFormat'|'sku'|'itemLocation'|'postalCode'|'handlingTime'|'itemSpecifics'|'policyIds'> {
  const {details,sourceListing}=product.snapshot
  // 政策三项只认纯数字政策 id：快照里这三格可能是采集页面读到的整段文字，灌进下拉既会伪装成「已填」也会让灌值引擎按 id 命不中政策
  const policyId=(value?:string)=>{const text=(value||'').trim();return isEbayPolicyId(text)?text:''}
  const payment=policyId(details.paymentPolicy),shipping=policyId(details.shippingPolicy),returns=policyId(details.returnPolicy)
  // 数量沿用编辑器的正整数判据：售罄快照的 '0' 灌进表单会被缺口读数认成「已填」，而编辑器同时报「数量必须是大于 0 的整数」，两处互相打脸，故非正整数一律灌空。
  const seedQuantity=(details.quantity??String(sourceListing.quantity??'')).trim()
  return {
    quantity:/^[1-9]\d{0,5}$/.test(seedQuantity)?seedQuantity:'',
    condition:details.condition||'',
    listingFormat:details.listingFormat||'FIXED_PRICE',
    sku:details.sku||'',
    itemLocation:details.itemLocation||'',
    postalCode:details.postalCode||'',
    handlingTime:details.handlingTime||'',
    itemSpecifics:(details.itemSpecifics||[]).map(item=>({...item})),
    policyIds:{...(payment?{payment}:{}),...(shipping?{shipping}:{}),...(returns?{returns}:{})}
  }
}

type EbayResearchQuerySource = 'PRODUCT_TYPE'|'TITLE'|'CATEGORY'|'MANUAL'|'AI'
type EbayResearchQueryPreference = {query:string;source:EbayResearchQuerySource;locked:boolean}
type EbayProfitFeeMode = 'CATEGORY_RULE'|'MANUAL'
type EbayProfitAssumptions = {
  exchangeRate:number
  purchaseCostUsd:number
  logisticsCostUsd:number
  packagingCostCny:number
  fulfillmentCostCny:number
  otherCostCny:number
  platformFeeMode:EbayProfitFeeMode
  platformFeeRate:number
  platformFixedFeeCny:number
  salesTaxJurisdiction:string
  salesTaxRate:number
  salesTaxRateTouched?:boolean
  internationalShippingRate:number
  promotionFeeRate:number
  returnLossRate:number
  targetMarginRate:number
  /** 采用「建议销售价」后的核算售价；null 表示按本地快照售价核算 */
  salePriceOverride?:number|null
  /** 用户是否已在售价设定页点过「采用为核算售价」或「恢复快照售价」，两种口径都算确认 */
  salePriceConfirmed?:boolean
  autoFill?:EbayProfitAutoFill
}

type EbayNumericProfitField=Exclude<keyof EbayProfitAssumptions,'platformFeeMode'|'autoFill'|'salesTaxJurisdiction'|'salesTaxRateTouched'|'salePriceOverride'|'salePriceConfirmed'>

const defaultEbayProfitAssumptions:EbayProfitAssumptions={
  exchangeRate:7.2,
  purchaseCostUsd:0,
  logisticsCostUsd:0,
  packagingCostCny:0,
  fulfillmentCostCny:0,
  otherCostCny:0,
  platformFeeMode:'CATEGORY_RULE',
  platformFeeRate:13.6,
  platformFixedFeeCny:2.88,
  salesTaxJurisdiction:US_SALES_TAX_NATIONAL,
  salesTaxRate:usSalesTaxNationalAverageRate(),
  internationalShippingRate:1.3,
  promotionFeeRate:5,
  returnLossRate:0,
  targetMarginRate:20
}
// 旧版默认值：自动填充时若仍是这两个旧默认，一并升到新默认档，用户手动改过的数值不动
const legacyEbayProfitPromotionFeeRate=0
const legacyEbayProfitTargetMarginRate=25
const ebayProfitAssumptionsKey=(productId:string)=>scopedStorageKey('ebay-profit-assumptions',productId)

/** 旧版按人民币口径存的两项成本，读档时迁移为美元；风险缓冲已下线，读档时丢弃 */
type LegacyEbayProfitCostFields = { purchaseCostCny?: number; logisticsCostCny?: number; riskBufferRate?: number }

// 未保存利润假设的商品卡片人民币参考价默认取实时汇率（模块级缓存由本地产品/线上产品页拉取刷新），手改或已保存的核算汇率仍优先
let liveDefaultCnyPerUsd=0

function readEbayProfitAssumptions(productId:string):EbayProfitAssumptions {
  if(!productId)return defaultEbayProfitAssumptions
  try {
    const parsed=JSON.parse(readScopedItem(localStorage,ebayProfitAssumptionsKey(productId))||'null') as (Partial<EbayProfitAssumptions>&LegacyEbayProfitCostFields)|null
    if(!parsed)return {...defaultEbayProfitAssumptions,exchangeRate:resolveUnsavedEbayExchangeRate(liveDefaultCnyPerUsd,defaultEbayProfitAssumptions.exchangeRate)}
    const {purchaseCostCny,logisticsCostCny,riskBufferRate:_legacyRiskBuffer,...saved}=parsed
    const rate=Number(saved.autoFill?.cnyPerUsd)||Number(saved.exchangeRate)||defaultEbayProfitAssumptions.exchangeRate
    const merged:EbayProfitAssumptions={
      ...defaultEbayProfitAssumptions,
      ...saved,
      purchaseCostUsd:saved.purchaseCostUsd??toEbayProfitCostUsd(purchaseCostCny,saved.autoFill?.purchaseUsd,rate),
      logisticsCostUsd:saved.logisticsCostUsd??toEbayProfitCostUsd(logisticsCostCny,saved.autoFill?.logisticsUsd,rate)
    }
    // 销售税按收货州法定税率自动带出：只有用户手改过（touched）才保留手填值，辖区无法识别时保原值
    const tableRate=usSalesTaxCombinedRate(merged.salesTaxJurisdiction)
    if(!merged.salesTaxRateTouched&&tableRate!==null)merged.salesTaxRate=tableRate
    return merged
  } catch { return defaultEbayProfitAssumptions }
}

function saveEbayProfitAssumptions(productId:string,assumptions:EbayProfitAssumptions) {
  if(productId)writeScopedItem(localStorage,ebayProfitAssumptionsKey(productId),JSON.stringify(assumptions))
}

function ebayMoneyNumber(value:string|undefined) {
  const numeric=Number(String(value||'').replace(/[^0-9.-]/g,''))
  return Number.isFinite(numeric)?numeric:0
}

type EbayPricingStrategy='SELL_THROUGH'|'BALANCED'|'PROFIT'
type EbayCompetitivePricingDecision={researchSnapshotId:string;strategy:EbayPricingStrategy;recommendedPrice:number;currency:string;comparableSampleCount:number;marketLow:number;marketMedian:number;marketHigh:number;expectedProfitCny:number;expectedMarginRate:number;savedAt:string}

const ebayCompetitivePricingKey=(productId:string)=>scopedStorageKey('ebay-competitive-pricing',productId)

function readEbayCompetitivePricingDecision(productId:string):EbayCompetitivePricingDecision|null {
  if(!productId)return null
  try {
    const value=JSON.parse(readScopedItem(localStorage,ebayCompetitivePricingKey(productId))||'null') as Partial<EbayCompetitivePricingDecision>|null
    if(!value||!value.researchSnapshotId||!['SELL_THROUGH','BALANCED','PROFIT'].includes(String(value.strategy)))return null
    const recommendedPrice=Number(value.recommendedPrice)
    if(!Number.isFinite(recommendedPrice)||recommendedPrice<=0)return null
    return {researchSnapshotId:String(value.researchSnapshotId),strategy:value.strategy as EbayPricingStrategy,recommendedPrice,currency:String(value.currency||'USD').toUpperCase(),comparableSampleCount:Math.max(0,Number(value.comparableSampleCount)||0),marketLow:Math.max(0,Number(value.marketLow)||0),marketMedian:Math.max(0,Number(value.marketMedian)||0),marketHigh:Math.max(0,Number(value.marketHigh)||0),expectedProfitCny:Number(value.expectedProfitCny)||0,expectedMarginRate:Number(value.expectedMarginRate)||0,savedAt:String(value.savedAt||'')}
  } catch { return null }
}

function saveEbayCompetitivePricingDecision(productId:string,decision:EbayCompetitivePricingDecision) {
  if(productId)writeScopedItem(localStorage,ebayCompetitivePricingKey(productId),JSON.stringify(decision))
}

function ebayMarketPriceNumber(value:string) {
  const values=(String(value||'').match(/\d[\d,.]*/g)||[]).map(token=>Number(token.replace(/,/g,''))).filter(number=>Number.isFinite(number)&&number>0)
  return values.length?values.reduce((sum,number)=>sum+number,0)/values.length:0
}

function ebayPercentile(values:number[],ratio:number) {
  if(!values.length)return 0
  const sorted=[...values].sort((a,b)=>a-b)
  const position=(sorted.length-1)*Math.min(1,Math.max(0,ratio))
  const lower=Math.floor(position)
  const upper=Math.ceil(position)
  return sorted[lower]+(sorted[upper]-sorted[lower])*(position-lower)
}

function ebayPricingTokens(value:string) {
  const stopWords=new Set(['with','from','this','that','the','and','for','new','item','product'])
  return [...new Set(value.toLowerCase().replace(/[^a-z0-9]+/g,' ').split(/\s+/).filter(token=>token.length>2&&!stopWords.has(token)))]
}

// 市场调研词偏好：按「店铺 + 商品」双维度落地，id 用 `${storeId}:${listingId}` 拼成单段
const ebayResearchQueryPreferenceKey=(storeId:string,listingId:string)=>scopedStorageKey('ebay-research-query',`${storeId}:${listingId}`)

function readEbayResearchQueryPreference(storeId:string,listingId:string):EbayResearchQueryPreference|undefined {
  try {
    const value=JSON.parse(readScopedItem(localStorage,ebayResearchQueryPreferenceKey(storeId,listingId))||'null') as Partial<EbayResearchQueryPreference>|null
    const query=normalizeEbayMarketQuery(String(value?.query||''))
    const source=value?.source
    if(!query||!source||!['PRODUCT_TYPE','TITLE','CATEGORY','MANUAL','AI'].includes(source))return undefined
    return {query,source,locked:Boolean(value.locked)}
  } catch { return undefined }
}

function saveEbayResearchQueryPreference(storeId:string,listingId:string,preference:EbayResearchQueryPreference) {
  writeScopedItem(localStorage,ebayResearchQueryPreferenceKey(storeId,listingId),JSON.stringify(preference))
}

// 标题中译缓存：同样按「店铺 + 商品」双维度落地，纳入统一前缀与 LRU 裁剪
const ebayTitleZhKey=(storeId:string,listingId:string)=>scopedStorageKey('ebay-title-zh',`${storeId}:${listingId}`)

// 核心词输入释义缓存：跨重启不重复付费翻同一个输入词；只存释义，不写市场快照
const ebayResearchQueryZhKey=(storeId:string,listingId:string)=>scopedStorageKey('ebay-research-query-zh',`${storeId}:${listingId}`)

function readEbayResearchQueryZhCache(storeId:string,listingId:string):Record<string,string>{
  try{
    const value=JSON.parse(readScopedItem(localStorage,ebayResearchQueryZhKey(storeId,listingId))||'{}') as Record<string,unknown>
    const cache:Record<string,string>={}
    for(const [term,zh] of Object.entries(value||{}))if(typeof zh==='string'&&zh.trim())cache[term]=zh
    return cache
  }catch{return {}}
}

function saveEbayResearchQueryZhCache(storeId:string,listingId:string,cache:Record<string,string>){
  writeScopedItem(localStorage,ebayResearchQueryZhKey(storeId,listingId),JSON.stringify(cache))
}

// 未核实词人工核认：按「店铺 + 商品」落地，内部以标题文本为键；标题一变，旧核认自动不适用
const ebayTitleManualVerifyKey=(storeId:string,listingId:string)=>scopedStorageKey('ebay-title-manual-verify:v1',`${storeId}:${listingId}`)

function readEbayTitleManualVerify(storeId:string,listingId:string):Record<string,string[]>{
  try{
    const value=JSON.parse(readScopedItem(localStorage,ebayTitleManualVerifyKey(storeId,listingId))||'{}') as Record<string,unknown>
    const verified:Record<string,string[]>={}
    for(const [title,terms] of Object.entries(value||{}))if(Array.isArray(terms))verified[title]=terms.filter(item=>typeof item==='string'&&item.trim())
    return verified
  }catch{return {}}
}

function saveEbayTitleManualVerify(storeId:string,listingId:string,verified:Record<string,string[]>){
  writeScopedItem(localStorage,ebayTitleManualVerifyKey(storeId,listingId),JSON.stringify(verified))
}

const ebayResearchQueryDropWords=new Set(['with','for','and','the','a','an','of','to','in','on','by','at','pcs','pc','pack','set','sets','lot','lots','free','shipping','new','hot','sale','best','selling','premium','professional','high','quality','durable','heavy','duty','convenient','wholesale','fashion','multi','functional'])
const ebayResearchQueryInvalidSpecificValue=/^(?:does not apply|not applicable|n\/a|unbranded|unknown|other|none|no|-)$/i

// 商品词单复数归一，仅用于核心名词锚定匹配，不影响输出大小写
function ebayResearchQuerySingular(word:string):string {
  if(word.length<=4)return word
  if(/ves$/.test(word))return `${word.slice(0,-3)}fe`
  if(/sses$/.test(word))return word.slice(0,-2)
  if(/(?:ch|sh|x)es$/.test(word))return word.slice(0,-2)
  if(/ies$/.test(word))return `${word.slice(0,-3)}y`
  if(/s$/.test(word)&&!/us$|is$/.test(word))return word.slice(0,-1)
  return word
}

function ebayResearchQuerySuggestion(listing:EbayListing):{query:string;source:Exclude<EbayResearchQuerySource,'MANUAL'>} {
  const specifics=listing.itemSpecifics||[]
  const specificValue=(pattern:RegExp)=>{const value=specifics.find(item=>pattern.test(item.name.trim()))?.value.replace(/\s+/g,' ').trim()||'';return ebayResearchQueryInvalidSpecificValue.test(value)?'':value}
  const categoryAnchor=(listing.categoryName.split(/\s*>+\s*/).pop()||listing.categoryName).trim()
  const fallback:{query:string;source:'CATEGORY'}={query:normalizeEbayMarketQuery(categoryAnchor),source:'CATEGORY'}
  const original=(listing.originalTitle||listing.title).replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim()
  if(!original)return fallback
  const brandTokens=new Set((specificValue(/^brand$/i).toLowerCase().match(/[a-z0-9]+/g)||[]))
  const isDimensionToken=(token:string)=>/\d/.test(token)&&(/^\d+(?:\.\d+)?x\d/i.test(token)||/^[a-z]?\d+(?:\.\d+)?(?:["”']|in(?:ch(?:es)?)?\.?|cm|mm|ft|feet|foot|pcs?|packs?|ml|cl|l|oz|lb|kg|g|mah)?$/i.test(token))
  const tokens=original.split(' ').map(raw=>raw.replace(/^[\s"'“”‘’()[\]{}.,;:!?|/\\&-]+|[\s"'“”‘’()[\]{}.,;:!?|/\\&-]+$/g,'')).filter(raw=>{
    const lower=raw.toLowerCase()
    if(!/[a-z0-9]/i.test(raw))return false
    if(ebayResearchQueryDropWords.has(lower)||brandTokens.has(lower)||isDimensionToken(raw))return false
    if(raw.includes('-')&&raw.split('-').every(part=>!part||ebayResearchQueryDropWords.has(part.toLowerCase())))return false
    return true
  })
  if(tokens.length<2)return fallback
  const type=specificValue(/^(?:product\s*)?type$|^item\s*type$/i)
  const anchorText=type||categoryAnchor
  const anchorTokens=(anchorText.toLowerCase().match(/[a-z0-9]+/g)||[]).map(ebayResearchQuerySingular).filter(token=>!ebayResearchQueryDropWords.has(token))
  const lowered=tokens.map(token=>ebayResearchQuerySingular(token.toLowerCase()))
  let anchorStart=-1
  if(anchorTokens.length){
    searchAnchor:for(let start=0;start+anchorTokens.length<=lowered.length;start+=1){
      for(let offset=0;offset<anchorTokens.length;offset+=1)if(lowered[start+offset]!==anchorTokens[offset])continue searchAnchor
      anchorStart=start;break
    }
  }
  let queryTokens:string[]
  let source:'PRODUCT_TYPE'|'TITLE'|'CATEGORY'
  if(anchorStart>=0){
    queryTokens=[...tokens.slice(Math.max(0,anchorStart-2),anchorStart),...tokens.slice(anchorStart,anchorStart+anchorTokens.length)]
    source=type?'PRODUCT_TYPE':'TITLE'
  }else if(type){
    queryTokens=[...tokens.slice(0,2),...type.split(' ').filter(Boolean)]
    source='PRODUCT_TYPE'
  }else{
    queryTokens=tokens.slice(0,3)
    source='TITLE'
  }
  if(queryTokens.length<2){const extra=tokens.find(token=>!queryTokens.includes(token));if(extra)queryTokens=[...queryTokens,extra]}
  const query=normalizeEbayMarketQuery(queryTokens.slice(0,5).join(' '))
  return query?{query,source}:fallback
}


function ebayCountryForMarketplace(marketplaceId:string) {
  const suffix=marketplaceId.replace(/^EBAY_/,'').toUpperCase()
  const countries:Record<string,string>={US:'US',GB:'GB',DE:'DE',FR:'FR',IT:'IT',ES:'ES',AU:'AU',CA:'CA',AT:'AT',BE:'BE',CH:'CH',IE:'IE',NL:'NL',PL:'PL'}
  return countries[suffix]||'US'
}

function ebayCurrencyForMarketplace(marketplaceId:string) {
  const code=marketplaceId.trim().toUpperCase()
  if(code==='EBAY_GB')return 'GBP'
  if(['EBAY_DE','EBAY_FR','EBAY_IT','EBAY_ES','EBAY_AT','EBAY_IE','EBAY_NL','EBAY_BE'].includes(code))return 'EUR'
  if(code==='EBAY_CA')return 'CAD'
  if(code==='EBAY_AU')return 'AUD'
  return 'USD'
}

type ProductWarehouseRegion = 'DOMESTIC'|'NORTH_AMERICA'|'EUROPE'|'OCEANIA'|'MIDDLE_EAST'|'ASIA'|'LATIN_AMERICA'|'AFRICA'|'MARKET'
const productWarehouses: Array<{code:ProductWarehouseCode;name:string;kind:'SUPPLY'|'MARKET';region:ProductWarehouseRegion;description:string}> = [
  {code:'GIGACLOUD',name:'大健云仓',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国货盘(已注册)'},
  {code:'QUFENXIAO',name:'趣分销',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国货盘(已注册)'},
  {code:'KJDS',name:'越域网',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国货盘(已注册)'},
  {code:'KJDS_EU',name:'越域网',kind:'SUPPLY',region:'EUROPE',description:'英国|法国|德国|西班牙√'},
  {code:'KJDS_AU',name:'越域网',kind:'SUPPLY',region:'OCEANIA',description:'澳大利亚√'},
  {code:'BIGBUY',name:'BigBuy',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国货盘√'},
  {code:'ALIEXPRESS',name:'AliExpress',kind:'MARKET',region:'DOMESTIC',description:'跨境货盘(已注册)'},
  {code:'1688',name:'1688',kind:'SUPPLY',region:'DOMESTIC',description:'国内采购(已注册)'},
  {code:'KJDS_CN',name:'越域网',kind:'SUPPLY',region:'DOMESTIC',description:'国内发货√'},
  {code:'OZON',name:'Ozon',kind:'MARKET',region:'MARKET',description:'Ozon市场商品、成本与利润机会'},
  {code:'SALEYEE_NA',name:'赛盈',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓|加拿大仓'},
  {code:'SALEYEE_EU',name:'赛盈',kind:'SUPPLY',region:'EUROPE',description:'英国|德国|法国|捷克仓'},
  {code:'SALEYEE_AS',name:'赛盈',kind:'SUPPLY',region:'ASIA',description:'日本仓'},
  {code:'SALEYEE_OCE',name:'赛盈',kind:'SUPPLY',region:'OCEANIA',description:'澳大利亚仓'},
  {code:'SALEYEE_LATAM',name:'赛盈',kind:'SUPPLY',region:'LATIN_AMERICA',description:'墨西哥仓'},
  {code:'SALEYEE_ME',name:'赛盈',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特仓'},
  {code:'YIMAI',name:'亿迈',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'HAIBEI',name:'海贝',kind:'SUPPLY',region:'ASIA',description:'韩国|印尼|泰国|菲律宾|马来西亚仓'},
  {code:'HAIBEI_NA',name:'海贝',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓|加拿大仓'},
  {code:'HAIBEI_EU',name:'海贝',kind:'SUPPLY',region:'EUROPE',description:'英国仓|欧盟仓'},
  {code:'XIZHIYUE_NA',name:'西之月',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'XIZHIYUE_AU',name:'西之月',kind:'SUPPLY',region:'OCEANIA',description:'澳大利亚仓|新西兰仓'},
  {code:'XIZHIYUE_EU',name:'西之月',kind:'SUPPLY',region:'EUROPE',description:'欧盟仓'},
  {code:'XIZHIYUE_LATAM',name:'西之月',kind:'SUPPLY',region:'LATIN_AMERICA',description:'墨西哥仓'},
  {code:'XIZHIYUE_AS',name:'西之月',kind:'SUPPLY',region:'ASIA',description:'中亚|马来西亚|越南|印尼|泰国|菲律宾仓'},
  {code:'XIZHIYUE_CN',name:'西之月',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'CJDROP_NA',name:'CJdropshipping',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓|加拿大仓'},
  {code:'CJDROP_EU',name:'CJdropshipping',kind:'SUPPLY',region:'EUROPE',description:'英国仓|德国仓|法国仓'},
  {code:'CJDROP_AU',name:'CJdropshipping',kind:'SUPPLY',region:'OCEANIA',description:'澳大利亚仓'},
  {code:'CJDROP_LATAM',name:'CJdropshipping',kind:'SUPPLY',region:'LATIN_AMERICA',description:'墨西哥仓'},
  {code:'CJDROP_CN',name:'CJdropshipping',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'FAIRE',name:'Faire',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国|英国仓'},
  {code:'JOYB2B',name:'JOYB2B',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'SYNCEE_NA',name:'Syncee',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓|加拿大仓'},
  {code:'SYNCEE_EU',name:'Syncee',kind:'SUPPLY',region:'EUROPE',description:'英国仓|欧盟仓'},
  {code:'SYNCEE_AU',name:'Syncee',kind:'SUPPLY',region:'OCEANIA',description:'澳大利亚仓'},
  {code:'DSERS',name:'DSers',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'VANTA_LATAM',name:'VANTA',kind:'SUPPLY',region:'LATIN_AMERICA',description:'智利仓|墨西哥仓'},
  {code:'VANTA_AFRICA',name:'VANTA',kind:'SUPPLY',region:'AFRICA',description:'南非仓'},
  {code:'VANTA_AS',name:'VANTA',kind:'SUPPLY',region:'ASIA',description:'哈萨克斯坦仓|乌兹别克斯坦仓'},
  {code:'BOTACLOUD',name:'Botacloud',kind:'SUPPLY',region:'ASIA',description:'哈萨克斯坦仓'},
  {code:'FORTUNE_NA',name:'Fortune',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓|加拿大仓'},
  {code:'FORTUNE_EU',name:'Fortune',kind:'SUPPLY',region:'EUROPE',description:'英国|法国|德国|意大利|葡萄牙|西班牙仓'},
  {code:'FORTUNE_LATAM',name:'Fortune',kind:'SUPPLY',region:'LATIN_AMERICA',description:'巴西仓'},
  {code:'FORTUNE_AFRICA',name:'Fortune',kind:'SUPPLY',region:'AFRICA',description:'南非|尼日利亚|加纳仓'},
  {code:'FORTUNE_AS',name:'Fortune',kind:'SUPPLY',region:'ASIA',description:'马来西亚仓'},
  {code:'FORTUNE_CN',name:'Fortune',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'4SUPPLY',name:'4supply',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'DROPSHIP',name:'Dropshipping',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'XUNFENG',name:'迅蜂',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'ALIBABA_US',name:'阿里巴巴美国盘',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'ALIDROP_NA',name:'阿里一件代发',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'ALIDROP_EU',name:'阿里一件代发',kind:'SUPPLY',region:'EUROPE',description:'德国|西班牙|意大利|法国|荷兰|波兰仓'},
  {code:'ALIDROP_AS',name:'阿里一件代发',kind:'SUPPLY',region:'ASIA',description:'印度|越南仓'},
  {code:'ALIDROP_CN',name:'阿里一件代发',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'HICUSTOM',name:'指纹科技',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'ARKSWIFT',name:'ArkSwift',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国|加拿大|英国|法国|德国|意大利|西班牙仓'},
  {code:'HERTWILL',name:'Hertwill',kind:'SUPPLY',region:'EUROPE',description:'十六国欧洲仓'},
  {code:'MATTERHORN',name:'Matterhorn',kind:'SUPPLY',region:'NORTH_AMERICA',description:'十二国海外仓'},
  {code:'APPSCENIC',name:'Appscenic',kind:'SUPPLY',region:'NORTH_AMERICA',description:'二十国全球仓'},
  {code:'STOCKETIK',name:'Stocketik',kind:'SUPPLY',region:'EUROPE',description:'法国|荷兰|德国|西班牙|葡萄牙|意大利|波兰|欧盟仓'},
  {code:'DROPXL',name:'dropXL',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国|欧盟|澳大利亚|阿联酋|日本仓'},
  {code:'DOBA',name:'doba',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'TOPDAWG',name:'TopDawg',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'SPOCKET',name:'spocket',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国|欧盟仓'},
  {code:'ZENDROP',name:'Zendrop',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'WHOLESALE2B',name:'Wholesale2b',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'SODALEMONS',name:'Sodalemons',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'EBOXMAN',name:'Eboxman',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'AUTODS',name:'Autods',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'USDIRECT',name:'US Direct',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'WHOLESALECENTRAL',name:'Wholesalecentral',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'DROPCOMMERCE',name:'DropCommerce',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'OBERLO',name:'Oberlo',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'MODALYST',name:'Modalyst',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'GREENDROPSHIP',name:'GreenDropShip',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'SALEHOO',name:'SaleHoo',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'WORLDWIDEBRANDS',name:'Worldwide Brands',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'MISSIONIMPRINTABLES',name:'Missionimprintables',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'INVENTORYSOURCE',name:'Inventory Source',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'SHIPSTATION',name:'ShipStation',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'DSMTOOL',name:'DSMTool',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'DIECASTDROPSHIPPER',name:'Diecastdropshipper',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'RITHUM',name:'Rithum',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'SHOPIFY',name:'Shopify',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓'},
  {code:'BRANDSGATEWAY',name:'Brandsgateway',kind:'SUPPLY',region:'EUROPE',description:'欧洲仓'},
  {code:'BDROPPY',name:'BDroppy',kind:'SUPPLY',region:'NORTH_AMERICA',description:'加拿大|法国|德国|荷兰|丹麦|意大利|西班牙|葡萄牙|比利时仓'},
  {code:'BRANDSDISTRIBUTION',name:'BrandsDistribution',kind:'SUPPLY',region:'EUROPE',description:'欧洲仓'},
  {code:'WAVEGO',name:'WaveGo',kind:'SUPPLY',region:'EUROPE',description:'欧洲仓'},
  {code:'M5AZN',name:'M5azn',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特仓'},
  {code:'DROPSHIPSA',name:'Dropship',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特仓'},
  {code:'EMIRATEFULFIL',name:'Emiratefulfil',kind:'SUPPLY',region:'MIDDLE_EAST',description:'海湾六仓'},
  {code:'CODPARTNER',name:'Cod Partner',kind:'SUPPLY',region:'MIDDLE_EAST',description:'海湾六仓'},
  {code:'TRADELING',name:'Tradeling',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特|阿联酋仓'},
  {code:'TEJARAA',name:'Tejaraa',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特|阿联酋仓'},
  {code:'KSADROP',name:'Ksa Drop',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特|阿联酋仓'},
  {code:'SMMD',name:'SMMD Dropshipping',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特仓'},
  {code:'YALLAHSELL',name:'YallahSell',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特|阿联酋|卡塔尔|阿曼|科威特|巴林仓'},
  {code:'ATSUM',name:'ATSUM',kind:'SUPPLY',region:'MIDDLE_EAST',description:'沙特仓'},
  {code:'DROPI',name:'dropi',kind:'SUPPLY',region:'LATIN_AMERICA',description:'拉美+欧洲22仓'},
  {code:'DROPLATAM',name:'DropLatam',kind:'SUPPLY',region:'LATIN_AMERICA',description:'十四国海外仓'},
  {code:'DEPDROP',name:'Depdrop',kind:'SUPPLY',region:'LATIN_AMERICA',description:'巴西仓'},
  {code:'DROPPING',name:'Dropping',kind:'SUPPLY',region:'LATIN_AMERICA',description:'巴西仓'},
  {code:'DROPI_BR',name:'Dropi',kind:'SUPPLY',region:'LATIN_AMERICA',description:'巴西仓'},
  {code:'NOCNOC',name:'Nocnoc',kind:'SUPPLY',region:'LATIN_AMERICA',description:'北美+拉美7仓'},
  {code:'CARPARTS',name:'carparts',kind:'SUPPLY',region:'NORTH_AMERICA',description:'美国仓 汽配'},
  {code:'MADEINCHINA',name:'中国制造网',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'YIWUGO',name:'义乌购',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'VIDAXL',name:'vidaXL',kind:'SUPPLY',region:'EUROPE',description:'欧盟|北美|澳洲|日本仓'},
  {code:'DUBLAA',name:'Dublaa',kind:'SUPPLY',region:'MIDDLE_EAST',description:'中东八国仓'},
  {code:'SAAZ',name:'SAAZ',kind:'SUPPLY',region:'MIDDLE_EAST',description:'迪拜|沙迦仓'},
  {code:'TRIPLEA',name:'Triple-A',kind:'SUPPLY',region:'MIDDLE_EAST',description:'迪拜仓 汽配'},
  {code:'EMEX',name:'eMEX',kind:'SUPPLY',region:'MIDDLE_EAST',description:'迪拜仓'},
  {code:'1688GLOBAL',name:'1688跨境专供',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'TOYBABA',name:'玩具巴巴',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'ICHUNT',name:'猎芯网',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'HQEW',name:'华强电子网',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'BOQII',name:'波奇网',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'POPFASHION',name:'POP趋势',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'},
  {code:'YUNCHEPIN',name:'云车品',kind:'SUPPLY',region:'DOMESTIC',description:'中国仓'}
]
const palletHomeUrls: Partial<Record<ProductWarehouseCode,string>> = PALLET_HOME_URLS

// AI采集模块四个货源平台的图标与主题色
const aiCollectPlatformThemes: Record<ProductWarehouseCode,{color:string;icon:ReactNode}> = {
  GIGACLOUD:{color:'#0891b2',icon:<><path d="M3 21V9l9-6 9 6v12"/><path d="M3 21h18"/><path d="M7 21v-8h10v8"/></>},
  '1688':{color:'#f97316',icon:<><path d="M2 21h20"/><path d="M4 21V11l5 3v-3l5 3v-3l6 3v7"/></>},
  ALIEXPRESS:{color:'#e11d48',icon:<><path d="M6 7h12l1.2 13H4.8L6 7z"/><path d="M9 7a3 3 0 016 0"/></>},
  OZON:{color:'#2563eb',icon:<><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></>},
  QUFENXIAO:{color:'#7c3aed',icon:<><circle cx="12" cy="5" r="2.5"/><path d="M12 7.5v4"/><path d="M12 11.5L6 17"/><path d="M12 11.5L18 17"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></>},
  KJDS:{color:'#0d9488',icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 010 18M12 3a13 13 0 000 18"/></>},
  KJDS_EU:{color:'#ca8a04',icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 010 18M12 3a13 13 0 000 18"/></>},
  KJDS_AU:{color:'#db2777',icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 010 18M12 3a13 13 0 000 18"/></>},
  KJDS_CN:{color:'#65a30d',icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 010 18M12 3a13 13 0 000 18"/></>},
  BIGBUY:{color:'#4f46e5',icon:<><path d="M4 10v10h16V10"/><path d="M2 10l2-6h16l2 6"/><path d="M9 20v-6h6v6"/></>},
  SALEYEE_NA:{color:'#9333ea',icon:<><path d="M1 8h13v8H1z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></>},
  SALEYEE_EU:{color:'#9333ea',icon:<><path d="M1 8h13v8H1z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></>},
  SALEYEE_AS:{color:'#9333ea',icon:<><path d="M1 8h13v8H1z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></>},
  SALEYEE_OCE:{color:'#9333ea',icon:<><path d="M1 8h13v8H1z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></>},
  SALEYEE_LATAM:{color:'#9333ea',icon:<><path d="M1 8h13v8H1z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></>},
  SALEYEE_ME:{color:'#9333ea',icon:<><path d="M1 8h13v8H1z"/><path d="M14 11h4l3 3v2h-7z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></>},
  YIMAI:{color:'#0ea5e9',icon:<><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></>},
  HAIBEI:{color:'#16a34a',icon:<><path d="M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></>},
  HAIBEI_NA:{color:'#16a34a',icon:<><path d="M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></>},
  HAIBEI_EU:{color:'#16a34a',icon:<><path d="M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></>},
  XIZHIYUE_NA:{color:'#c026d3',icon:<><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></>},
  XIZHIYUE_AU:{color:'#c026d3',icon:<><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></>},
  XIZHIYUE_EU:{color:'#c026d3',icon:<><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></>},
  XIZHIYUE_LATAM:{color:'#c026d3',icon:<><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></>},
  XIZHIYUE_AS:{color:'#c026d3',icon:<><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></>},
  XIZHIYUE_CN:{color:'#c026d3',icon:<><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></>},
  CJDROP_NA:{color:'#dc2626',icon:<><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/></>},
  CJDROP_EU:{color:'#dc2626',icon:<><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/></>},
  CJDROP_AU:{color:'#dc2626',icon:<><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/></>},
  CJDROP_LATAM:{color:'#dc2626',icon:<><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/></>},
  CJDROP_CN:{color:'#dc2626',icon:<><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/></>},
  FAIRE:{color:'#18181b',icon:<><path d="M20.6 13.4L11 3.8A2 2 0 009.6 3H4a1 1 0 00-1 1v5.6c0 .53.21 1.04.59 1.41l9.6 9.6a2 2 0 002.82 0l3.6-3.6a2 2 0 000-2.82z"/><circle cx="7.5" cy="7.5" r="1.5"/></>},
  JOYB2B:{color:'#64748b',icon:<><rect x="4" y="3" width="10" height="18"/><path d="M14 9h6v12h-6"/><path d="M7 7h1M7 11h1M7 15h1M17 13h1M17 17h1"/><path d="M2 21h20"/></>},
  SYNCEE_NA:{color:'#1e3a8a',icon:<><path d="M21 12a9 9 0 01-15.5 6.2M3 12a9 9 0 0115.5-6.2"/><path d="M21 3v6h-6M3 21v-6h6"/></>},
  SYNCEE_EU:{color:'#1e3a8a',icon:<><path d="M21 12a9 9 0 01-15.5 6.2M3 12a9 9 0 0115.5-6.2"/><path d="M21 3v6h-6M3 21v-6h6"/></>},
  SYNCEE_AU:{color:'#1e3a8a',icon:<><path d="M21 12a9 9 0 01-15.5 6.2M3 12a9 9 0 0115.5-6.2"/><path d="M21 3v6h-6M3 21v-6h6"/></>},
  DSERS:{color:'#f59e0b',icon:<><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></>},
  VANTA_LATAM:{color:'#7c2d12',icon:<><path d="M12 21s-7-5.1-7-11a7 7 0 0114 0c0 5.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></>},
  VANTA_AFRICA:{color:'#7c2d12',icon:<><path d="M12 21s-7-5.1-7-11a7 7 0 0114 0c0 5.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></>},
  VANTA_AS:{color:'#7c2d12',icon:<><path d="M12 21s-7-5.1-7-11a7 7 0 0114 0c0 5.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></>},
  BOTACLOUD:{color:'#0c4a6e',icon:<><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/></>},
  FORTUNE_NA:{color:'#065f46',icon:<><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="M12 21L9 9M12 21l3-12"/></>},
  FORTUNE_EU:{color:'#065f46',icon:<><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="M12 21L9 9M12 21l3-12"/></>},
  FORTUNE_LATAM:{color:'#065f46',icon:<><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="M12 21L9 9M12 21l3-12"/></>},
  FORTUNE_AFRICA:{color:'#065f46',icon:<><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="M12 21L9 9M12 21l3-12"/></>},
  FORTUNE_AS:{color:'#065f46',icon:<><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="M12 21L9 9M12 21l3-12"/></>},
  FORTUNE_CN:{color:'#065f46',icon:<><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="M12 21L9 9M12 21l3-12"/></>},
  '4SUPPLY':{color:'#b45309',icon:<><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></>},
  DROPSHIP:{color:'#0e7490',icon:<><path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/></>},
  XUNFENG:{color:'#9f1239',icon:<><path d="M12 2l8 4.5v9L12 20l-8-4.5v-9z"/><circle cx="12" cy="11" r="3"/></>},
  ALIBABA_US:{color:'#c2410c',icon:<><path d="M4 8h16l-1.5 12h-13z"/><path d="M8 8a4 4 0 018 0"/><path d="M9 13h6"/></>},
  ALIDROP_NA:{color:'#334155',icon:<><path d="M3 10a9 9 0 0118 0"/><path d="M3 10l9 6 9-6"/><path d="M12 16v3"/><rect x="9.5" y="19" width="5" height="3" rx="0.8"/></>},
  ALIDROP_EU:{color:'#334155',icon:<><path d="M3 10a9 9 0 0118 0"/><path d="M3 10l9 6 9-6"/><path d="M12 16v3"/><rect x="9.5" y="19" width="5" height="3" rx="0.8"/></>},
  ALIDROP_AS:{color:'#334155',icon:<><path d="M3 10a9 9 0 0118 0"/><path d="M3 10l9 6 9-6"/><path d="M12 16v3"/><rect x="9.5" y="19" width="5" height="3" rx="0.8"/></>},
  ALIDROP_CN:{color:'#334155',icon:<><path d="M3 10a9 9 0 0118 0"/><path d="M3 10l9 6 9-6"/><path d="M12 16v3"/><rect x="9.5" y="19" width="5" height="3" rx="0.8"/></>},
  HICUSTOM:{color:'#6b21a8',icon:<><path d="M12 11a4 4 0 014 4v2"/><path d="M12 11a4 4 0 00-4 4v3"/><path d="M12 7a8 8 0 018 8v2"/><path d="M12 7a8 8 0 00-8 8v2"/><path d="M12 15v4"/></>},
  ARKSWIFT:{color:'#365314',icon:<><path d="M3 5l8 7-8 7V5z"/><path d="M13 5l8 7-8 7V5z"/></>},
  HERTWILL:{color:'#57534e',icon:<><path d="M12 21s-7.5-4.9-9.8-9.2A5.6 5.6 0 0112 6.4a5.6 5.6 0 019.8 5.4C19.5 16.1 12 21 12 21z"/></>},
  MATTERHORN:{color:'#312e81',icon:<><path d="M3 20L10 6l4 7 3-4 4 11H3z"/></>},
  APPSCENIC:{color:'#9d174d',icon:<><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/></>},
  STOCKETIK:{color:'#0369a1',icon:<><rect x="3" y="4" width="18" height="5" rx="1"/><rect x="3" y="13" width="18" height="5" rx="1"/></>},
  DROPXL:{color:'#a16207',icon:<><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 17v3h16v-3"/></>},
  DOBA:{color:'#15803d',icon:<><path d="M4 8h16v12H4z"/><path d="M4 8l2-4h12l2 4"/><path d="M10 12h4"/></>},
  TOPDAWG:{color:'#be123c',icon:<><path d="M4 18h16"/><path d="M4 18L3 8l5 4 4-6 4 6 5-4-1 10z"/></>},
  SPOCKET:{color:'#7e22ce',icon:<><path d="M6 4h12v8a6 6 0 01-12 0z"/><path d="M6 8h12"/></>},
  ZENDROP:{color:'#0f766e',icon:<><path d="M12 3v10"/><path d="M7 9l5 5 5-5"/><circle cx="12" cy="19" r="2"/></>},
  WHOLESALE2B:{color:'#475569',icon:<><rect x="3.5" y="12" width="7.5" height="7.5" rx="1"/><rect x="13" y="12" width="7.5" height="7.5" rx="1"/><rect x="8.25" y="4" width="7.5" height="7.5" rx="1"/></>},
  SODALEMONS:{color:'#84cc16',icon:<><circle cx="11.5" cy="14" r="6"/><path d="M12 8V6"/><path d="M12 6c2.2 0 3.5-1.4 3.5-1.4"/></>},
  EBOXMAN:{color:'#6d28d9',icon:<><rect x="4" y="6" width="16" height="14" rx="1.5"/><path d="M4 11h16"/><path d="M10 6v5"/></>},
  AUTODS:{color:'#b91c1c',icon:<><circle cx="12" cy="12" r="8"/><path d="M12 4v8"/><path d="M4.5 14.5L12 12M19.5 14.5L12 12"/></>},
  USDIRECT:{color:'#1d4ed8',icon:<><path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/></>},
  WHOLESALECENTRAL:{color:'#92400e',icon:<><path d="M3 21h18"/><path d="M5 21V10M9.5 21V10M14.5 21V10M19 21V10"/><path d="M3 10l9-6 9 6"/></>},
  DROPCOMMERCE:{color:'#155e75',icon:<><path d="M4 5h2l2.2 10h9.6L20 8H7"/><circle cx="9.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/></>},
  OBERLO:{color:'#4338ca',icon:<><path d="M12 3l9 9-9 9-9-9z"/></>},
  MODALYST:{color:'#a21caf',icon:<><path d="M4 20V8l4 6 4-8 4 8 4-6v12"/></>},
  GREENDROPSHIP:{color:'#059669',icon:<><path d="M5 19C5 9 13 4 20 4c0 8-5 15-15 15z"/><path d="M5 19c3-6 8-10 12-12"/></>},
  SALEHOO:{color:'#0284c7',icon:<><path d="M4 4h16v4H4z"/><path d="M6 8v12h12V8"/><path d="M10 12h4"/></>},
  WORLDWIDEBRANDS:{color:'#a855f7',icon:<><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17"/><path d="M12 3v18"/></>},
  MISSIONIMPRINTABLES:{color:'#78350f',icon:<><path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="8" rx="1.5"/><path d="M7 13h10v7H7z"/></>},
  INVENTORYSOURCE:{color:'#14b8a6',icon:<><rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4h6v3H9z"/><path d="M9 11h6M9 15h6"/></>},
  SHIPSTATION:{color:'#f43f5e',icon:<><circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21"/><path d="M4 14c1 4 4 7 8 7s7-3 8-7"/><path d="M2 14h4M18 14h4"/></>},
  DSMTOOL:{color:'#6366f1',icon:<><path d="M4 14a8 8 0 0116 0"/><path d="M12 14l4-4"/><path d="M4 18h16"/></>},
  DIECASTDROPSHIPPER:{color:'#71717a',icon:<><path d="M4 16l1.5-5h13L20 16"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/></>},
  RITHUM:{color:'#d946ef',icon:<><path d="M3 12h4l2-6 4 12 2-6h6"/></>},
  SHOPIFY:{color:'#95bf47',icon:<><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 016 0v2"/></>},
  BRANDSGATEWAY:{color:'#1e40af',icon:<><path d="M4 20V10a8 8 0 0116 0v10"/><path d="M2 20h20"/><path d="M9 20v-6h6v6"/></>},
  BDROPPY:{color:'#047857',icon:<><rect x="4" y="8" width="16" height="12" rx="1.5"/><path d="M4 12h16"/><path d="M12 8v12"/><path d="M8 8c0-3 8-3 8 0"/></>},
  BRANDSDISTRIBUTION:{color:'#831843',icon:<><path d="M4 4v16M20 4v16"/><path d="M4 9h16M4 15h16"/></>},
  WAVEGO:{color:'#075985',icon:<><circle cx="17" cy="7" r="2.5"/><path d="M2 16c3-5 6-5 9 0s6 5 9 0"/></>},
  M5AZN:{color:'#ef4444',icon:<><path d="M5 20v-8a7 7 0 0114 0v8"/><path d="M3 20h18"/><path d="M12 5V3"/></>},
  DROPSHIPSA:{color:'#115e59',icon:<><path d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M4 12l8 4.5 8-4.5"/><path d="M4 16.5L12 21l8-4.5"/></>},
  EMIRATEFULFIL:{color:'#854d0e',icon:<><rect x="10" y="6" width="4" height="14"/><path d="M10 6a2 2 0 014 0"/><path d="M6 20h12"/><path d="M12 3v1"/></>},
  CODPARTNER:{color:'#3730a3',icon:<><rect x="3" y="7" width="18" height="10" rx="1.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/></>},
  TRADELING:{color:'#be185d',icon:<><path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/></>},
  TEJARAA:{color:'#0f766e',icon:<><path d="M4 19V7l8-4 8 4v12"/><path d="M9 19v-6h6v6"/></>},
  KSADROP:{color:'#b45309',icon:<><path d="M12 3v10"/><path d="m8 9 4 4 4-4"/><path d="M4 19h16"/></>},
  SMMD:{color:'#1d4ed8',icon:<><rect x="4" y="6" width="16" height="10" rx="2"/><path d="M8 20h8"/></>},
  YALLAHSELL:{color:'#7c3aed',icon:<><circle cx="12" cy="10" r="5"/><path d="M5 20c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5"/></>},
  ATSUM:{color:'#065f46',icon:<><path d="M6 4h12v16H6z"/><path d="M9 9h6"/><path d="M9 13h6"/></>},
  DROPI:{color:'#ea580c',icon:<><path d="M12 2c3 3 4 7 4 10l-4 4-4-4c0-3 1-7 4-10z"/><path d="M8 12l-4 4M16 12l4 4"/><path d="M12 16v6"/></>},
  DROPLATAM:{color:'#166534',icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c-4 4-4 14 0 18"/></>},
  DEPDROP:{color:'#8b5cf6',icon:<><rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M12 3v8"/><path d="M9 8l3 3 3-3"/></>},
  DROPPING:{color:'#06b6d4',icon:<><path d="M7 3h10v7H7z"/><path d="M12 10v4"/><path d="M9 17l3 3 3-3"/></>},
  DROPI_BR:{color:'#d97706',icon:<><path d="M12 4l8 8-8 8-8-8z"/><path d="M12 8l4 4-4 4-4-4z"/></>},
  NOCNOC:{color:'#78716c',icon:<><rect x="6" y="3" width="12" height="18" rx="1"/><circle cx="15" cy="12" r="1"/></>},
  CARPARTS:{color:'#dc2626',icon:<><path d="M3 15h18"/><path d="M5 15l2-5h10l2 5"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="16.5" cy="18" r="1.8"/></>},
  MADEINCHINA:{color:'#ea580c',icon:<><path d="M4 20V9l6 4V9l6 4v7z"/><path d="M16 20V6l4 3v11"/></>},
  YIWUGO:{color:'#f59e0b',icon:<><path d="M3 9h18l-2 4H5z"/><path d="M5 13v7M19 13v7"/><path d="M3 9l2-4h14l2 4"/></>},
  VIDAXL:{color:'#334155',icon:<><path d="M4 12h16"/><path d="M6 12V8a2 2 0 012-2h8a2 2 0 012 2v4"/><path d="M4 12v5h16v-5"/><path d="M7 17v2M17 17v2"/></>},
  DUBLAA:{color:'#0ea5e9',icon:<><rect x="4" y="7" width="16" height="12" rx="1.5"/><path d="M4 11h16"/><path d="M12 7v12"/></>},
  SAAZ:{color:'#a16207',icon:<><path d="M4 16l2-6h12l2 6"/><path d="M3 19h18"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/></>},
  TRIPLEA:{color:'#4f46e5',icon:<><path d="m12 4 7 16H5z"/><path d="M9 15h6"/></>},
  EMEX:{color:'#be123c',icon:<><path d="M13 3 6 13h5l-1 8 7-10h-5z"/></>},
  '1688GLOBAL':{color:'#0b7285',icon:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3.5 3.5 3.5 14.5 0 18"/><path d="M12 3c-3.5 3.5-3.5 14.5 0 18"/></>},
  TOYBABA:{color:'#ec4899',icon:<><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><circle cx="12" cy="7" r="4"/></>},
  ICHUNT:{color:'#1e293b',icon:<><rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/></>},
  HQEW:{color:'#9a3412',icon:<><path d="M3 12h3l2-5 3 10 3-10 2 5h5"/></>},
  BOQII:{color:'#4d7c0f',icon:<><circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.5" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 11c3.5 0 6 2.4 6 5 0 2-1.6 3-3.4 2.6-1.7-.4-3.5-.4-5.2 0C7.6 19 6 18 6 16c0-2.6 2.5-5 6-5z"/></>},
  POPFASHION:{color:'#5b21b6',icon:<><path d="M12 7a2.5 2.5 0 1 1 2.5-2.5"/><path d="M12 7v3"/><path d="M12 10 3 16.5V19h18v-2.5z"/></>},
  YUNCHEPIN:{color:'#164e63',icon:<><path d="M7 15a4 4 0 0 1 .6-8 5 5 0 0 1 9.6 1.4A3.3 3.3 0 0 1 17 15z"/><path d="M6 18h12"/><circle cx="8.5" cy="20" r="1.3"/><circle cx="15.5" cy="20" r="1.3"/></>}
}

// AI采集顶页：平台权限映射与分区（9 大货盘 + 市场平台），分区对应导航站白卡区域
const aiCollectPermMap: Record<ProductWarehouseCode,string> = {GIGACLOUD:'menu.collect.gigacloud','1688':'menu.collect.1688',ALIEXPRESS:'menu.collect.aliexpress',OZON:'menu.collect.ozon',QUFENXIAO:'menu.collect.qufenxiao',KJDS:'menu.collect.kjds',KJDS_EU:'menu.collect.kjdseu',KJDS_AU:'menu.collect.kjdsau',KJDS_CN:'menu.collect.kjdscn',BIGBUY:'menu.collect.bigbuy',SALEYEE_NA:'menu.collect.saleyeena',SALEYEE_EU:'menu.collect.saleyeeeu',SALEYEE_AS:'menu.collect.saleyeeas',SALEYEE_OCE:'menu.collect.saleyeeoce',SALEYEE_LATAM:'menu.collect.saleyeelatam',SALEYEE_ME:'menu.collect.saleyeeme',YIMAI:'menu.collect.yimai',HAIBEI:'menu.collect.haibei',HAIBEI_NA:'menu.collect.haibeina',HAIBEI_EU:'menu.collect.haibeeeu',XIZHIYUE_NA:'menu.collect.xizhiyuena',XIZHIYUE_AU:'menu.collect.xizhiyueau',XIZHIYUE_EU:'menu.collect.xizhiyueeu',XIZHIYUE_LATAM:'menu.collect.xizhiyuelatam',XIZHIYUE_AS:'menu.collect.xizhiyueas',XIZHIYUE_CN:'menu.collect.xizhiyuecn',CJDROP_NA:'menu.collect.cjdropna',CJDROP_EU:'menu.collect.cjdropeu',CJDROP_AU:'menu.collect.cjdropau',CJDROP_LATAM:'menu.collect.cjdroplatam',CJDROP_CN:'menu.collect.cjdropcn',FAIRE:'menu.collect.faire',JOYB2B:'menu.collect.joyb2b',SYNCEE_NA:'menu.collect.synceena',SYNCEE_EU:'menu.collect.synceeeu',SYNCEE_AU:'menu.collect.synceeau',DSERS:'menu.collect.dsers',VANTA_LATAM:'menu.collect.vantalatam',VANTA_AFRICA:'menu.collect.vantafrica',VANTA_AS:'menu.collect.vantaas',BOTACLOUD:'menu.collect.botacloud',FORTUNE_NA:'menu.collect.fortunena',FORTUNE_EU:'menu.collect.fortuneeu',FORTUNE_LATAM:'menu.collect.fortunelatam',FORTUNE_AFRICA:'menu.collect.fortuneafrica',FORTUNE_AS:'menu.collect.fortuneas',FORTUNE_CN:'menu.collect.fortunecn','4SUPPLY':'menu.collect.4supply',DROPSHIP:'menu.collect.dropship',XUNFENG:'menu.collect.xunfeng',ALIBABA_US:'menu.collect.alibabaus',ALIDROP_NA:'menu.collect.alidropna',ALIDROP_EU:'menu.collect.alidropeu',ALIDROP_AS:'menu.collect.alidropas',ALIDROP_CN:'menu.collect.alidropcn',HICUSTOM:'menu.collect.hicustom',ARKSWIFT:'menu.collect.arkswift',HERTWILL:'menu.collect.hertwill',MATTERHORN:'menu.collect.matterhorn',APPSCENIC:'menu.collect.appscenic',STOCKETIK:'menu.collect.stocketik',DROPXL:'menu.collect.dropxl',DOBA:'menu.collect.doba',TOPDAWG:'menu.collect.topdawg',SPOCKET:'menu.collect.spocket',ZENDROP:'menu.collect.zendrop',WHOLESALE2B:'menu.collect.wholesale2b',SODALEMONS:'menu.collect.sodalemons',EBOXMAN:'menu.collect.eboxman',AUTODS:'menu.collect.autods',USDIRECT:'menu.collect.usdirect',WHOLESALECENTRAL:'menu.collect.wholesalecentral',DROPCOMMERCE:'menu.collect.dropcommerce',OBERLO:'menu.collect.oberlo',MODALYST:'menu.collect.modalyst',GREENDROPSHIP:'menu.collect.greendropship',SALEHOO:'menu.collect.salehoo',WORLDWIDEBRANDS:'menu.collect.worldwidebrands',MISSIONIMPRINTABLES:'menu.collect.missionimprintables',INVENTORYSOURCE:'menu.collect.inventorysource',SHIPSTATION:'menu.collect.shipstation',DSMTOOL:'menu.collect.dsmtool',DIECASTDROPSHIPPER:'menu.collect.diecastdropshipper',RITHUM:'menu.collect.rithum',SHOPIFY:'menu.collect.shopify',BRANDSGATEWAY:'menu.collect.brandsgateway',BDROPPY:'menu.collect.bdroppy',BRANDSDISTRIBUTION:'menu.collect.brandsdistribution',WAVEGO:'menu.collect.wavego',M5AZN:'menu.collect.m5azn',DROPSHIPSA:'menu.collect.dropshipsa',EMIRATEFULFIL:'menu.collect.emiratefulfil',CODPARTNER:'menu.collect.codpartner',TRADELING:'menu.collect.tradeling',TEJARAA:'menu.collect.tejaraa',KSADROP:'menu.collect.ksadrop',SMMD:'menu.collect.smmd',YALLAHSELL:'menu.collect.yallahsell',ATSUM:'menu.collect.atsum',DROPI:'menu.collect.dropi',DROPLATAM:'menu.collect.droplatam',DEPDROP:'menu.collect.depdrop',DROPPING:'menu.collect.dropping',DROPI_BR:'menu.collect.dropibr',NOCNOC:'menu.collect.nocnoc',CARPARTS:'menu.collect.carparts',MADEINCHINA:'menu.collect.madeinchina',YIWUGO:'menu.collect.yiwugo',VIDAXL:'menu.collect.vidaxl',DUBLAA:'menu.collect.dublaa',SAAZ:'menu.collect.saaz',TRIPLEA:'menu.collect.triplea',EMEX:'menu.collect.emex','1688GLOBAL':'menu.collect.1688global',TOYBABA:'menu.collect.toybaba',ICHUNT:'menu.collect.ichunt',HQEW:'menu.collect.hqew',BOQII:'menu.collect.boqii',POPFASHION:'menu.collect.popfashion',YUNCHEPIN:'menu.collect.yunchepin'}
// 国家仓维度：顶部 Tab 按国家仓筛选、站点卡片唯一（一个站点聚合多个采集 code，避免同站多地区重复入口）
type WarehouseCountry = '中国仓'|'美国仓'|'加拿大仓'|'英国仓'|'法国仓'|'德国仓'|'西班牙仓'|'捷克仓'|'澳大利亚仓'|'墨西哥仓'|'日本仓'|'沙特仓'|'马来西亚仓'|'欧盟仓'|'中亚仓'|'越南仓'|'印尼仓'|'泰国仓'|'菲律宾仓'|'新西兰仓'|'韩国仓'|'智利仓'|'南非仓'|'哈萨克斯坦仓'|'乌兹别克斯坦仓'|'意大利仓'|'葡萄牙仓'|'巴西仓'|'尼日利亚仓'|'加纳仓'|'荷兰仓'|'波兰仓'|'印度仓'|'瑞典仓'|'罗马尼亚仓'|'克罗地亚仓'|'芬兰仓'|'比利时仓'|'立陶宛仓'|'丹麦仓'|'匈牙利仓'|'奥地利仓'|'阿联酋仓'|'以色列仓'|'土耳其仓'|'卡塔尔仓'|'阿曼仓'|'巴林仓'|'科威特仓'|'哥伦比亚仓'|'巴拿马仓'|'厄瓜多尔仓'|'秘鲁仓'|'巴拉圭仓'|'委内瑞拉仓'|'阿根廷仓'|'危地马拉仓'|'哥斯达黎加仓'|'希腊仓'|'斯洛文尼亚仓'|'保加利亚仓'|'斯洛伐克仓'|'乌拉圭仓'|'伊拉克仓'|'约旦仓'|'迪拜仓'|'沙迦仓'
type AiCollectRegionKey = 'CN'|'NA'|'EU'|'AU'|'LATAM'|'ME'|'AFRICA'|'ASIA'|'POD'|'PLATFORM'
const AI_COLLECT_REGIONS: Array<{key:AiCollectRegionKey;title:string;countries:WarehouseCountry[];market?:boolean;pod?:boolean}> = [
  {key:'CN',title:'中国盘货',countries:['中国仓']},
  {key:'NA',title:'北美盘货',countries:['美国仓','加拿大仓']},
  {key:'EU',title:'欧洲盘货',countries:['英国仓','德国仓','法国仓','西班牙仓','捷克仓','欧盟仓','意大利仓','葡萄牙仓','荷兰仓','波兰仓','瑞典仓','罗马尼亚仓','克罗地亚仓','芬兰仓','比利时仓','立陶宛仓','丹麦仓','匈牙利仓','奥地利仓','希腊仓','斯洛文尼亚仓','保加利亚仓','斯洛伐克仓']},
  {key:'AU',title:'澳洲盘货',countries:['澳大利亚仓','新西兰仓']},
  {key:'LATAM',title:'拉美盘货',countries:['墨西哥仓','智利仓','巴西仓','哥伦比亚仓','巴拿马仓','厄瓜多尔仓','秘鲁仓','巴拉圭仓','委内瑞拉仓','阿根廷仓','危地马拉仓','哥斯达黎加仓','乌拉圭仓']},
  {key:'ME',title:'中东盘货',countries:['沙特仓','阿联酋仓','以色列仓','土耳其仓','卡塔尔仓','阿曼仓','巴林仓','科威特仓','伊拉克仓','约旦仓','迪拜仓','沙迦仓']},
  {key:'AFRICA',title:'非洲盘货',countries:['南非仓','尼日利亚仓','加纳仓']},
  {key:'ASIA',title:'亚洲盘货',countries:['日本仓','马来西亚仓','中亚仓','越南仓','印尼仓','泰国仓','菲律宾仓','韩国仓','哈萨克斯坦仓','乌兹别克斯坦仓','印度仓']},
  {key:'POD',title:'POD货盘',countries:[],pod:true},
  {key:'PLATFORM',title:'平台盘货',countries:[],market:true}
]
const aiCollectSiteInRegion=(site:(typeof aiCollectSites)[number],region:(typeof AI_COLLECT_REGIONS)[number]):boolean=>region.pod?site.pod===true:region.market?site.market===true:aiCollectSiteCountries(site).some(country=>region.countries.includes(country))
const aiCollectSites: Array<{key:ProductWarehouseCode;description?:string;pod?:boolean;market?:boolean;entries:Array<{code:ProductWarehouseCode;countries:WarehouseCountry[]}>}> = [
  {key:'GIGACLOUD',entries:[{code:'GIGACLOUD',countries:['美国仓']}]},
  {key:'SALEYEE_NA',description:'十国海外仓 一站采集',entries:[{code:'SALEYEE_NA',countries:['美国仓','加拿大仓']},{code:'SALEYEE_EU',countries:['英国仓','德国仓','法国仓','捷克仓']},{code:'SALEYEE_AS',countries:['日本仓']},{code:'SALEYEE_OCE',countries:['澳大利亚仓']},{code:'SALEYEE_LATAM',countries:['墨西哥仓']},{code:'SALEYEE_ME',countries:['沙特仓']}]},
  {key:'QUFENXIAO',entries:[{code:'QUFENXIAO',countries:['美国仓']}]},
  {key:'KJDS',description:'八国海外仓+国内发货 一站采集',entries:[{code:'KJDS',countries:['美国仓','墨西哥仓']},{code:'KJDS_EU',countries:['英国仓','法国仓','德国仓','西班牙仓']},{code:'KJDS_AU',countries:['澳大利亚仓']},{code:'KJDS_CN',countries:['中国仓']}]},
  {key:'XIZHIYUE_NA',description:'十二国海外仓 一站采集',entries:[{code:'XIZHIYUE_NA',countries:['美国仓']},{code:'XIZHIYUE_AU',countries:['澳大利亚仓','新西兰仓']},{code:'XIZHIYUE_EU',countries:['欧盟仓']},{code:'XIZHIYUE_LATAM',countries:['墨西哥仓']},{code:'XIZHIYUE_AS',countries:['中亚仓','马来西亚仓','越南仓','印尼仓','泰国仓','菲律宾仓']},{code:'XIZHIYUE_CN',countries:['中国仓']}]},
  {key:'BIGBUY',entries:[{code:'BIGBUY',countries:['美国仓']}]},
  {key:'ALIEXPRESS',entries:[{code:'ALIEXPRESS',countries:['中国仓']}]},
  {key:'1688',entries:[{code:'1688',countries:['中国仓']}]},
  {key:'OZON',market:true,entries:[{code:'OZON',countries:[]}]},
  {key:'YIMAI',entries:[{code:'YIMAI',countries:['美国仓']}]},
  {key:'HAIBEI',entries:[{code:'HAIBEI_NA',countries:['美国仓','加拿大仓']},{code:'HAIBEI_EU',countries:['英国仓','欧盟仓']},{code:'HAIBEI',countries:['韩国仓','印尼仓','泰国仓','菲律宾仓','马来西亚仓']}]},
  {key:'CJDROP_NA',description:'八国海外仓 一站代发',entries:[{code:'CJDROP_NA',countries:['美国仓','加拿大仓']},{code:'CJDROP_EU',countries:['英国仓','德国仓','法国仓']},{code:'CJDROP_AU',countries:['澳大利亚仓']},{code:'CJDROP_LATAM',countries:['墨西哥仓']},{code:'CJDROP_CN',countries:['中国仓']}]},
  {key:'FAIRE',entries:[{code:'FAIRE',countries:['美国仓','英国仓']}]},
  {key:'JOYB2B',entries:[{code:'JOYB2B',countries:['中国仓']}]},
  {key:'SYNCEE_NA',description:'五国海外仓 一站代发',entries:[{code:'SYNCEE_NA',countries:['美国仓','加拿大仓']},{code:'SYNCEE_EU',countries:['英国仓','欧盟仓']},{code:'SYNCEE_AU',countries:['澳大利亚仓']}]},
  {key:'DSERS',entries:[{code:'DSERS',countries:['中国仓']}]},
  {key:'VANTA_LATAM',description:'拉美非洲中亚五仓 一站代发',entries:[{code:'VANTA_LATAM',countries:['智利仓','墨西哥仓']},{code:'VANTA_AFRICA',countries:['南非仓']},{code:'VANTA_AS',countries:['哈萨克斯坦仓','乌兹别克斯坦仓']}]},
  {key:'BOTACLOUD',entries:[{code:'BOTACLOUD',countries:['哈萨克斯坦仓']}]},
  {key:'FORTUNE_NA',description:'十四国海外仓+中国仓 一站代发',entries:[{code:'FORTUNE_NA',countries:['美国仓','加拿大仓']},{code:'FORTUNE_EU',countries:['英国仓','法国仓','德国仓','意大利仓','葡萄牙仓','西班牙仓']},{code:'FORTUNE_LATAM',countries:['巴西仓']},{code:'FORTUNE_AFRICA',countries:['南非仓','尼日利亚仓','加纳仓']},{code:'FORTUNE_AS',countries:['马来西亚仓']},{code:'FORTUNE_CN',countries:['中国仓']}]},
  {key:'4SUPPLY',entries:[{code:'4SUPPLY',countries:['美国仓']}]},
  {key:'DROPSHIP',entries:[{code:'DROPSHIP',countries:['美国仓']}]},
  {key:'XUNFENG',entries:[{code:'XUNFENG',countries:['美国仓']}]},
  {key:'ALIBABA_US',entries:[{code:'ALIBABA_US',countries:['美国仓']}]},
  {key:'ALIDROP_NA',description:'十国仓 一件代发',entries:[{code:'ALIDROP_NA',countries:['美国仓']},{code:'ALIDROP_EU',countries:['德国仓','西班牙仓','意大利仓','法国仓','荷兰仓','波兰仓']},{code:'ALIDROP_AS',countries:['印度仓','越南仓']},{code:'ALIDROP_CN',countries:['中国仓']}]},
  {key:'HICUSTOM',pod:true,entries:[{code:'HICUSTOM',countries:['美国仓']}]},
  {key:'ARKSWIFT',entries:[{code:'ARKSWIFT',countries:['美国仓','加拿大仓','英国仓','法国仓','德国仓','意大利仓','西班牙仓']}]},
  {key:'HERTWILL',description:'十六国欧洲仓 一站采集',entries:[{code:'HERTWILL',countries:['英国仓','法国仓','德国仓','波兰仓','瑞典仓','罗马尼亚仓','荷兰仓','葡萄牙仓','克罗地亚仓','西班牙仓','意大利仓','芬兰仓','比利时仓','立陶宛仓','丹麦仓','匈牙利仓']}]},
  {key:'MATTERHORN',description:'十二国海外仓 一站代发',entries:[{code:'MATTERHORN',countries:['美国仓','加拿大仓','英国仓','法国仓','德国仓','意大利仓','西班牙仓','奥地利仓','比利时仓','丹麦仓','葡萄牙仓','阿联酋仓']}]},
  {key:'APPSCENIC',description:'二十国全球仓 一站代发',entries:[{code:'APPSCENIC',countries:['美国仓','加拿大仓','英国仓','法国仓','荷兰仓','意大利仓','西班牙仓','比利时仓','波兰仓','新西兰仓','澳大利亚仓','巴西仓','捷克仓','南非仓','墨西哥仓','以色列仓','土耳其仓','匈牙利仓','罗马尼亚仓','日本仓']}]},
  {key:'STOCKETIK',description:'八国欧洲仓 一站采集',entries:[{code:'STOCKETIK',countries:['法国仓','荷兰仓','德国仓','西班牙仓','葡萄牙仓','意大利仓','波兰仓','欧盟仓']}]},
  {key:'DROPXL',description:'五区全球仓 一站代发',entries:[{code:'DROPXL',countries:['美国仓','欧盟仓','澳大利亚仓','阿联酋仓','日本仓']}]},
  {key:'DOBA',entries:[{code:'DOBA',countries:['美国仓']}]},
  {key:'TOPDAWG',entries:[{code:'TOPDAWG',countries:['美国仓']}]},
  {key:'SPOCKET',entries:[{code:'SPOCKET',countries:['美国仓','欧盟仓']}]},
  {key:'ZENDROP',entries:[{code:'ZENDROP',countries:['美国仓']}]},
  {key:'WHOLESALE2B',entries:[{code:'WHOLESALE2B',countries:['美国仓']}]},
  {key:'SODALEMONS',entries:[{code:'SODALEMONS',countries:['美国仓']}]},
  {key:'EBOXMAN',entries:[{code:'EBOXMAN',countries:['中国仓']}]},
  {key:'AUTODS',entries:[{code:'AUTODS',countries:['美国仓']}]},
  {key:'USDIRECT',entries:[{code:'USDIRECT',countries:['美国仓']}]},
  {key:'WHOLESALECENTRAL',entries:[{code:'WHOLESALECENTRAL',countries:['美国仓']}]},
  {key:'DROPCOMMERCE',entries:[{code:'DROPCOMMERCE',countries:['美国仓']}]},
  {key:'OBERLO',entries:[{code:'OBERLO',countries:['美国仓']}]},
  {key:'MODALYST',entries:[{code:'MODALYST',countries:['美国仓']}]},
  {key:'GREENDROPSHIP',entries:[{code:'GREENDROPSHIP',countries:['美国仓']}]},
  {key:'SALEHOO',entries:[{code:'SALEHOO',countries:['美国仓']}]},
  {key:'WORLDWIDEBRANDS',entries:[{code:'WORLDWIDEBRANDS',countries:['美国仓']}]},
  {key:'MISSIONIMPRINTABLES',entries:[{code:'MISSIONIMPRINTABLES',countries:['美国仓']}]},
  {key:'INVENTORYSOURCE',entries:[{code:'INVENTORYSOURCE',countries:['美国仓']}]},
  {key:'SHIPSTATION',entries:[{code:'SHIPSTATION',countries:['美国仓']}]},
  {key:'DSMTOOL',entries:[{code:'DSMTOOL',countries:['美国仓']}]},
  {key:'DIECASTDROPSHIPPER',entries:[{code:'DIECASTDROPSHIPPER',countries:['美国仓']}]},
  {key:'RITHUM',entries:[{code:'RITHUM',countries:['美国仓']}]},
  {key:'SHOPIFY',market:true,entries:[{code:'SHOPIFY',countries:['美国仓']}]},
  {key:'BRANDSGATEWAY',description:'欧洲全境 一站采集',entries:[{code:'BRANDSGATEWAY',countries:['欧盟仓']}]},
  {key:'BDROPPY',description:'九国海外仓 一站代发',entries:[{code:'BDROPPY',countries:['加拿大仓','法国仓','德国仓','荷兰仓','丹麦仓','意大利仓','西班牙仓','葡萄牙仓','比利时仓']}]},
  {key:'BRANDSDISTRIBUTION',description:'欧洲全境 一站采集',entries:[{code:'BRANDSDISTRIBUTION',countries:['欧盟仓']}]},
  {key:'WAVEGO',description:'欧洲全境 一站采集',entries:[{code:'WAVEGO',countries:['欧盟仓']}]},
  {key:'M5AZN',description:'沙特仓 一站采集',entries:[{code:'M5AZN',countries:['沙特仓']}]},
  {key:'DROPSHIPSA',description:'沙特仓 一站代发',entries:[{code:'DROPSHIPSA',countries:['沙特仓']}]},
  {key:'EMIRATEFULFIL',description:'海湾六仓 一站代发',entries:[{code:'EMIRATEFULFIL',countries:['沙特仓','阿联酋仓','卡塔尔仓','阿曼仓','巴林仓','科威特仓']}]},
  {key:'CODPARTNER',description:'海湾六仓 货到付款',entries:[{code:'CODPARTNER',countries:['沙特仓','阿联酋仓','卡塔尔仓','阿曼仓','科威特仓','巴林仓']}]},
  {key:'TRADELING',description:'沙特阿联酋双仓 一站代发',entries:[{code:'TRADELING',countries:['沙特仓','阿联酋仓']}]},
  {key:'TEJARAA',entries:[{code:'TEJARAA',countries:['沙特仓','阿联酋仓']}]},
  {key:'KSADROP',entries:[{code:'KSADROP',countries:['沙特仓','阿联酋仓']}]},
  {key:'SMMD',entries:[{code:'SMMD',countries:['沙特仓']}]},
  {key:'YALLAHSELL',entries:[{code:'YALLAHSELL',countries:['沙特仓','阿联酋仓','卡塔尔仓','阿曼仓','科威特仓','巴林仓']}]},
  {key:'ATSUM',entries:[{code:'ATSUM',countries:['沙特仓']}]},
  {key:'DROPI',market:true,description:'拉美+欧洲22仓 一站代发',entries:[{code:'DROPI',countries:['哥伦比亚仓','墨西哥仓','巴拿马仓','厄瓜多尔仓','秘鲁仓','智利仓','巴拉圭仓','委内瑞拉仓','阿根廷仓','危地马拉仓','哥斯达黎加仓','西班牙仓','匈牙利仓','希腊仓','葡萄牙仓','斯洛文尼亚仓','保加利亚仓','罗马尼亚仓','斯洛伐克仓','捷克仓','波兰仓','克罗地亚仓']}]},
  {key:'DROPLATAM',description:'十四国海外仓 一站代发',entries:[{code:'DROPLATAM',countries:['阿根廷仓','智利仓','哥伦比亚仓','厄瓜多尔仓','危地马拉仓','墨西哥仓','巴拿马仓','巴拉圭仓','秘鲁仓','西班牙仓','波兰仓','葡萄牙仓','罗马尼亚仓','匈牙利仓']}]},
  {key:'DEPDROP',entries:[{code:'DEPDROP',countries:['巴西仓']}]},
  {key:'DROPPING',entries:[{code:'DROPPING',countries:['巴西仓']}]},
  {key:'DROPI_BR',entries:[{code:'DROPI_BR',countries:['巴西仓']}]},
  {key:'NOCNOC',description:'北美+拉美7仓 一站代发',entries:[{code:'NOCNOC',countries:['加拿大仓','巴西仓','智利仓','阿根廷仓','哥伦比亚仓','墨西哥仓','乌拉圭仓']}]},
  {key:'CARPARTS',market:true,description:'美国仓 汽配一站采集',entries:[{code:'CARPARTS',countries:['美国仓']}]},
  {key:'MADEINCHINA',entries:[{code:'MADEINCHINA',countries:['中国仓']}]},
  {key:'YIWUGO',entries:[{code:'YIWUGO',countries:['中国仓']}]},
  {key:'VIDAXL',description:'欧盟+北美+澳洲+日本 一站代发',entries:[{code:'VIDAXL',countries:['欧盟仓','美国仓','加拿大仓','澳大利亚仓','日本仓']}]},
  {key:'DUBLAA',description:'中东八国 一站代发',entries:[{code:'DUBLAA',countries:['沙特仓','阿联酋仓','伊拉克仓','卡塔尔仓','约旦仓','巴林仓','科威特仓','阿曼仓']}]},
  {key:'SAAZ',description:'迪拜+沙迦 汽配仓',entries:[{code:'SAAZ',countries:['迪拜仓','沙迦仓']}]},
  {key:'TRIPLEA',description:'迪拜仓 汽配一站采集',entries:[{code:'TRIPLEA',countries:['迪拜仓']}]},
  {key:'EMEX',description:'迪拜仓 汽配一站采集',entries:[{code:'EMEX',countries:['迪拜仓']}]},
  {key:'1688GLOBAL',description:'中国仓 跨境专供货源',entries:[{code:'1688GLOBAL',countries:['中国仓']}]},
  {key:'TOYBABA',entries:[{code:'TOYBABA',countries:['中国仓']}]},
  {key:'ICHUNT',entries:[{code:'ICHUNT',countries:['中国仓']}]},
  {key:'HQEW',entries:[{code:'HQEW',countries:['中国仓']}]},
  {key:'BOQII',entries:[{code:'BOQII',countries:['中国仓']}]},
  {key:'POPFASHION',entries:[{code:'POPFASHION',countries:['中国仓']}]},
  {key:'YUNCHEPIN',entries:[{code:'YUNCHEPIN',countries:['中国仓']}]}
]
const aiCollectSiteCountries=(site:(typeof aiCollectSites)[number]):WarehouseCountry[]=>site.entries.flatMap(entry=>entry.countries)
const aiCollectSiteLogos: Partial<Record<ProductWarehouseCode,string>> = {GIGACLOUD:logoGigacloud,QUFENXIAO:logoQufenxiao,KJDS:logoKjds,BIGBUY:logoBigbuy,ALIEXPRESS:logoAliexpress,'1688':logo1688}

const warehouseRuleProfiles:Record<ProductWarehouseCode,string[]>={
  GIGACLOUD:['海外仓可售库存','仓库位置与配送区域','尾程费用与履约时效','重量体积与破损风险'],
  ALIEXPRESS:['订单量与评价质量','售价及折扣稳定性','配送时效与店铺表现','竞争强度与货源利润'],
  '1688':['超级工厂与源头旗舰','阶梯价格与MOQ','回头率及全网销量','综合服务与发货时效'],
  OZON:['卢布售价与销量表现','评分评论与品牌风险','平台佣金与物流成本','1688同款及预计利润'],
  QUFENXIAO:['注册资质与分销授权','美国仓库存与发货时效','分销价与零售利润空间','售后规则与退换保障'],
  KJDS:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  KJDS_EU:['注册资质与账号状态','英法德西四仓货源深度','分销定价与利润空间','物流时效与售后保障'],
  KJDS_AU:['注册资质与账号状态','澳洲仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  KJDS_CN:['注册资质与账号状态','国内仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  BIGBUY:['注册资质与分销授权','美欧仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEYEE_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEYEE_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEYEE_AS:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEYEE_OCE:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEYEE_LATAM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEYEE_ME:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  YIMAI:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  HAIBEI:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  HAIBEI_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  HAIBEI_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XIZHIYUE_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XIZHIYUE_AU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XIZHIYUE_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XIZHIYUE_LATAM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XIZHIYUE_AS:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XIZHIYUE_CN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CJDROP_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CJDROP_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CJDROP_AU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CJDROP_LATAM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CJDROP_CN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FAIRE:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  JOYB2B:['注册资质与账号状态','中国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SYNCEE_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SYNCEE_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SYNCEE_AU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DSERS:['注册资质与账号状态','中国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  VANTA_LATAM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  VANTA_AFRICA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  VANTA_AS:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  BOTACLOUD:['注册资质与账号状态','哈萨克斯坦仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FORTUNE_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FORTUNE_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FORTUNE_LATAM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FORTUNE_AFRICA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FORTUNE_AS:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  FORTUNE_CN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  '4SUPPLY':['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPSHIP:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  XUNFENG:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ALIBABA_US:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ALIDROP_NA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ALIDROP_EU:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ALIDROP_AS:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ALIDROP_CN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  HICUSTOM:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ARKSWIFT:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  HERTWILL:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  MATTERHORN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  APPSCENIC:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  STOCKETIK:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPXL:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DOBA:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  TOPDAWG:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SPOCKET:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ZENDROP:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  WHOLESALE2B:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SODALEMONS:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  EBOXMAN:['注册资质与账号状态','中国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  AUTODS:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  USDIRECT:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  WHOLESALECENTRAL:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPCOMMERCE:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  OBERLO:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  MODALYST:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  GREENDROPSHIP:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SALEHOO:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  WORLDWIDEBRANDS:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  MISSIONIMPRINTABLES:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  INVENTORYSOURCE:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SHIPSTATION:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DSMTOOL:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DIECASTDROPSHIPPER:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  RITHUM:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SHOPIFY:['注册资质与账号状态','美国仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  BRANDSGATEWAY:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  BDROPPY:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  BRANDSDISTRIBUTION:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  WAVEGO:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  M5AZN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPSHIPSA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  EMIRATEFULFIL:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CODPARTNER:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  TRADELING:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  TEJARAA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  KSADROP:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SMMD:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  YALLAHSELL:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ATSUM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPI:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPLATAM:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DEPDROP:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPPING:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DROPI_BR:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  NOCNOC:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  CARPARTS:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  MADEINCHINA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  YIWUGO:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  VIDAXL:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  DUBLAA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  SAAZ:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  TRIPLEA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  EMEX:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  '1688GLOBAL':['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  TOYBABA:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  ICHUNT:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  HQEW:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  BOQII:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  POPFASHION:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障'],
  YUNCHEPIN:['注册资质与账号状态','各仓货源与库存深度','分销定价与利润空间','物流时效与售后保障']
}

const initialTask: SelectionTaskDraft = {
  selectionMode: 'FORWARD_SUPPLY', marketplacePlatform: 'OZON', marketplaceAccountId: 'ozon-default', networkStrategy: 'LOCAL_DIRECT', selectionRulePreset: 'BALANCED', minimumSelectionScore: 65, selectionDimensions: ['supplier_badge','category_rank','return_rate','network_sales','service_rating'], requiredSupplierBadges: ['SUPER_FACTORY','SOURCE_FLAGSHIP','CATEGORY_TOP'], maxCategoryTopRank: 20, minimumReturnRate: 30, minimumNetworkSales: 10000, minimumServiceRating: 4, collectionMethod: 'KEYWORD', sourceUrl: '', maxPages: 5, supplyPlatforms: ['1688'], maxMoq: 100,
  minSupplierYears: 2, onlyVerifiedSupplier: false, gigaSellerIndexFilter:'GE80', gigaReturnRateFilter:'LOW',
  name: 'Ozon 新选品任务', ozonUrl: 'https://www.ozon.ru/', keyword: '',
  targetQuantity: 100, minPrice: 0, maxPrice: 10000, minRating: 4,
  minReviews: 10, maxProducts: 50, collectionProtectionEnabled:true, collectionProtectionMode:'STANDARD', collectionBatchSize:12, collectionRestMinSeconds:20, collectionRestMaxSeconds:45, collectionMaxRunMinutes:20, collectionAutoPause:true, exchangeRate: 0.09, targetMargin: 25
}

type ProtectionSettings = Pick<SelectionTaskDraft,'collectionProtectionEnabled'|'collectionProtectionMode'|'collectionBatchSize'|'collectionRestMinSeconds'|'collectionRestMaxSeconds'|'collectionMaxRunMinutes'|'collectionAutoPause'>
const protectionPresets:Record<CollectionProtectionMode,Omit<ProtectionSettings,'collectionProtectionEnabled'|'collectionProtectionMode'|'collectionAutoPause'>>={
  CAUTIOUS:{collectionBatchSize:8,collectionRestMinSeconds:45,collectionRestMaxSeconds:90,collectionMaxRunMinutes:15},
  STANDARD:{collectionBatchSize:12,collectionRestMinSeconds:20,collectionRestMaxSeconds:45,collectionMaxRunMinutes:20},
  FAST:{collectionBatchSize:20,collectionRestMinSeconds:8,collectionRestMaxSeconds:20,collectionMaxRunMinutes:25}
}
const protectionModeName:Record<CollectionProtectionMode,string>={CAUTIOUS:'谨慎模式',STANDARD:'标准模式',FAST:'快速模式'}
const protectionSettingsFor=(platform:string):ProtectionSettings=>{
  const fallback:ProtectionSettings={collectionProtectionEnabled:true,collectionProtectionMode:'STANDARD',...protectionPresets.STANDARD,collectionAutoPause:true}
  try { const saved=localStorage.getItem(`collection-protection:${platform}`);if(!saved)return fallback;const parsed=JSON.parse(saved) as Partial<ProtectionSettings>;const mode:CollectionProtectionMode=parsed.collectionProtectionMode==='FAST'?'FAST':'STANDARD';return {...fallback,...protectionPresets[mode],...parsed,collectionProtectionEnabled:true,collectionProtectionMode:mode} } catch{return fallback}
}

const supplyPlatformOptions: { code: SupplyPlatformCode; name: string; ready: boolean }[] = [
  { code: '1688', name: '1688', ready: true },
  { code: 'PINDUODUO', name: '拼多多', ready: false },
  { code: 'YIWUGO', name: '义乌购', ready: false },
  { code: 'GIGACLOUD', name: '大健云仓', ready: true }
]

const supplyPlatformUrls: Record<string, string> = {
  '1688': 'https://www.1688.com/',
  PINDUODUO: 'https://www.pinduoduo.com/',
  YIWUGO: 'https://www.yiwugo.com/',
  GIGACLOUD: 'https://www.gigab2b.com/'
}

const supplyPlatformDomains: Record<string, string[]> = {
  '1688': ['1688.com'],
  PINDUODUO: ['pinduoduo.com', 'yangkeduo.com'],
  YIWUGO: ['yiwugo.com', 'yiwugou.com', 'yiwugocn.com'],
  GIGACLOUD: ['gigab2b.com']
}

const platformSelectionDimensions: Record<string, { code: string; name: string }[]> = {
  '1688': [{code:'supplier_badge',name:'供应商资质'},{code:'category_rank',name:'品类TOP排名'},{code:'return_rate',name:'回头率'},{code:'network_sales',name:'全网销量'},{code:'service_rating',name:'综合服务星级'}],
  PINDUODUO: [{code:'quality',name:'质量反馈'},{code:'reviews',name:'有效评价'},{code:'sales',name:'销售表现'},{code:'shop',name:'店铺稳定'},{code:'price',name:'价格合理'},{code:'risk',name:'异常低价风险'}],
  YIWUGO: [{code:'shop',name:'实体档口'},{code:'supplier',name:'主营匹配'},{code:'inventory',name:'库存稳定'},{code:'price',name:'批发价格'},{code:'moq',name:'起订量'},{code:'fulfillment',name:'发货能力'}],
  GIGACLOUD: [{code:'inventory',name:'海外仓库存'},{code:'fulfillment',name:'履约时效'},{code:'logistics',name:'物流成本'},{code:'quality',name:'商品质量'},{code:'supplier',name:'供应稳定'},{code:'risk',name:'破损退货风险'}]
}

// 产品目录三级树：模块级「只读快照 + 订阅」存储。
// 原实现是两个模块级 let 变量（默认字面量在下一行就被 gigaCatalog 派生值无条件覆盖），
// 编辑时就地改绑：StrictMode/HMR 下跨实例共享可变状态，且只有 CatalogManager 自己靠 revision
// 强制重渲染，其余消费者继续读旧目录（鬼影）。现改为：目录只能经 catalogStore.commit 产生新的
// 冻结快照，组件用 useCatalog 订阅，非组件场景用 catalogStore.getSnapshot 取当前快照。
type CatalogGroup = { name:string; children:string[] }
type TertiaryItem = { name:string; icon:string }
type CatalogSnapshot = { groups:CatalogGroup[]; tertiary:Record<string,TertiaryItem[]> }

const catalogVersion = 'gigab2b-2026-07-13'
const catalogDefinitionKey = 'product-catalog-definition'
const tertiaryKey = (category:string,subcategory:string) => `${category}::${subcategory}`

// 默认目录：由 gigaCatalog.json 派生 + 「类目待核实」兜底组
const defaultCatalogSnapshot:CatalogSnapshot = (()=>{
  const groups:CatalogGroup[] = [...gigaCatalog.map(group=>({name:group.name,children:group.children.map(child=>child.name)})),{name:'类目待核实',children:['待核实']}]
  const tertiary:Record<string,TertiaryItem[]> = Object.fromEntries(gigaCatalog.flatMap(group=>group.children.map(child=>[
    tertiaryKey(group.name,child.name),child.children.map(item=>({name:item.name,icon:item.icon}))
  ])))
  tertiary[tertiaryKey('类目待核实','待核实')] = [{name:'待核实',icon:'❓'}]
  return Object.freeze({groups,tertiary})
})()

// 本地自定义目录：版本号不符或结构不合法时回退默认目录（解析失败同样回退，绝不抛到模块加载）
const savedCatalogSnapshot:CatalogSnapshot|null = (()=>{
  try {
    const saved=localStorage.getItem(catalogDefinitionKey)
    if(!saved)return null
    const parsed=JSON.parse(saved) as {version?:string;groups?:CatalogGroup[];tertiary?:Record<string,TertiaryItem[]>}
    if(parsed.version!==catalogVersion||!Array.isArray(parsed.groups)||!parsed.tertiary)return null
    return Object.freeze({groups:parsed.groups,tertiary:parsed.tertiary})
  } catch { return null }
})()

const catalogStore = (()=>{
  // 快照变量私有于闭包：外部只能整体替换，无法就地改内容或跨实例改绑
  let snapshot:CatalogSnapshot = savedCatalogSnapshot ?? defaultCatalogSnapshot
  const listeners = new Set<()=>void>()
  return {
    subscribe(listener:()=>void) { listeners.add(listener);return ()=>{listeners.delete(listener)} },
    getSnapshot:()=>snapshot,
    /** 目录编辑的唯一入口：替换快照 → 持久化 → 通知全部订阅者 */
    commit(groups:CatalogGroup[],tertiary:Record<string,TertiaryItem[]>) {
      snapshot=Object.freeze({groups,tertiary})
      try{localStorage.setItem(catalogDefinitionKey,JSON.stringify({version:catalogVersion,groups,tertiary}))}catch{ /* 本地存储不可用时仅本次会话生效 */ }
      listeners.forEach(listener=>listener())
    }
  }
})()

/** 组件内订阅目录快照（替代直接读模块级可变变量） */
const useCatalog = ():CatalogSnapshot => useSyncExternalStore(catalogStore.subscribe,catalogStore.getSnapshot)

const tertiaryOptions = (catalog:CatalogSnapshot,subcategory:string,category='') => [...(catalog.tertiary[tertiaryKey(category,subcategory)] || catalog.tertiary[subcategory] || []),{name:'待细分',icon:'❓'}].filter((item,index,array)=>array.findIndex(other=>other.name===item.name)===index)
const CatalogIcon = ({icon}:{icon:string}) => /^https?:\/\//.test(icon)?<img src={icon} alt=""/>:<>{icon}</>
const readableError = (reason:unknown,fallback:string) => {
  const message=(reason instanceof Error ? reason.message : fallback).replace(/^Error invoking remote method '[^']+':\s*(?:[A-Za-z_$][\w$]*)?Error:\s*/, '')
  // undici 的裸串既不可读也不可操作；兜底换成中文说明，主进程已译好的原因原样保留
  if(/fetch failed/i.test(message))return `${fallback}：本机未能连上所需服务，请求没有收到任何响应。请检查网络（含代理或 VPN）后重试；若失败发生在 AI 生成环节，可在「AI总部 › 大模型 API Key 管理」执行连接测试。`
  // 会话失效是应用级问题：外显完整中文，不把 SERVER_SESSION_EXPIRED 这类技术码丢给用户
  if(/SERVER_SESSION_EXPIRED|登录会话已过期|会话已过期|登录会话已失效/.test(message))return `${fallback}：应用登录会话已过期，请重新登录砚都跨境后重试。`
  if(/Provided value cannot be bound|SQLITE_|SqliteError|SQLite error/i.test(message))return `${fallback}：本地缓存数据读写异常，请重新进入该商品后点击重试；若仍失败请重启应用或联系管理员排查本机数据库。`
  return message
}
const isStaleSnapshotInspectionError=(reason:unknown)=>/本地产品内容已变化，请按最新版本重新检查/.test(reason instanceof Error?reason.message:String(reason??''))
const resolveOptimizeVisibleError=(text:string,scope:string|undefined,mode:string)=>!scope||scope===mode?text:''

// 自动角色识别的失败原因一律中文化：超时、取消与英文异常串都不外显给用户
function describeEbayImageRoleRecognitionError(reason:unknown):string {
  const raw=reason instanceof Error?reason.message:''
  if(/abort|timeout|timed out/i.test(raw))return '识别服务超过 90 秒没有返回结果'
  const detail=readableError(reason,'识别服务调用失败')
  return /[\u4e00-\u9fa5]/.test(detail)?detail:'识别服务返回了无法识别的错误'
}

function inferCatalog(title: string) {
  const value = title.toLocaleLowerCase()
  const rules: Array<[string[], string, string]> = [
    [['pet','dog','cat','宠物','猫','狗'], '宠物用品', value.includes('cat') || value.includes('猫') ? '猫爬架' : '宠物床与家具'],
    [['kitchen','cook','cup','厨房','锅','杯'], '厨房用品', '厨房电器'], [['lamp','light','led','灯','照明'], '照明', '照明灯具'],
    [['car','auto','汽车','车载'], '汽车配件与运输', '零部件'], [['toy','玩具'], '玩具', '户外运动'],
    [['sport','fitness','健身','运动'], '健身与运动', '健身'], [['garden','outdoor','花园','户外'], '花园与户外', '园艺用品'],
    [['furniture','chair','table','家具','椅','桌'], '家具', '主要起居空间家具'], [['bath','faucet','shower','卫浴','水龙头'], '卫浴与水龙头', '浴室配件']
  ]
  const matched = rules.find(([keywords]) => keywords.some(keyword => value.includes(keyword)))
  return matched ? { category:matched[1], subcategory:matched[2] } : { category:'未分类', subcategory:'待人工分类' }
}

function exactSupplyCatalog(product: Pick<CollectedSupplyProduct, 'sourceCategory'>) {
  const source = product.sourceCategory
  if (!source || source.status !== 'EXACT') return null
  const [level1Id,level2Id,level3Id] = source.pathIds
  const group = gigaCatalog.find(item=>item.id===level1Id)
  const child = group?.children.find(item=>item.id===level2Id)
  if (!group || !child) return null
  // 原址面包屑可能本就两级：前两级命中内置目录即算读取成功，第三级留「待细分」待人工补
  const tertiary = child.children.find(item=>item.id===level3Id)
  return { category:group.name, subcategory:child.name, tertiaryCategory:tertiary?.name || '待细分' }
}

function supplyCatalog(product: CollectedSupplyProduct) {
  return exactSupplyCatalog(product) || { category:'类目待核实', subcategory:'待核实', tertiaryCategory:'待核实' }
}

function SupplyCandidateCard({ product, candidateKey, sourceCount, sourceText, catalog, batchMode, checked, preferred, rereading, canEdit, onToggle, onRestore, onPurge, onPrefer, onOpen, onReread, onEliminate }: {
  product: CollectedSupplyProduct
  candidateKey: string
  sourceCount: number
  sourceText: string
  catalog: CatalogPath
  batchMode: boolean
  checked: boolean
  preferred: boolean
  rereading: boolean
  canEdit: boolean
  onToggle: () => void
  onRestore: () => void
  onPurge: () => void
  onPrefer: () => void
  onOpen: () => void
  onReread: () => void
  onEliminate: () => void
}) {
  const inferredGigaIndex = inferCandidateGigaIndex(product)
  const grade = inferredGigaIndex === null ? null : Math.round(inferredGigaIndex) >= 80 ? 'A' : Math.round(inferredGigaIndex) >= 65 ? 'B' : 'C'
  const inventoryText = product.sellableInventory !== null && product.sellableInventory !== undefined ? product.sellableInventory.toLocaleString('zh-CN') : product.salesText.replace(/^(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*/i,'') || '待补采'
  const platformName = product.platformCode === 'GIGACLOUD' ? '大健云仓' : product.platformCode
  return <article className={`product-card candidate-product-card supply-source-card${product.candidateDeletedAt?' is-deleted':''}`} key={candidateKey}>
    <div className="candidate-card-tools">{batchMode?<label title="选择商品"><input type="checkbox" checked={checked} onChange={onToggle}/></label>:product.candidateDeletedAt?<><button title="恢复商品" onClick={onRestore}>恢复</button><button className="danger" title="彻底删除" onClick={onPurge}>删除</button></>:null}</div>
    <button type="button" className="product-image" onClick={onOpen}>{product.imageUrl?<img src={product.imageUrl} alt={product.title}/>:<span>无图片</span>}{product.promotionText&&<span className="candidate-promotion">{product.promotionText}</span>}<span className={`score-badge${inferredGigaIndex===null?' pending':''}`} title={inferredGigaIndex===null?'未采集到 GIGA Index，暂不生成默认评分':`评分依据：GIGA Index ${inferredGigaIndex}`}>{inferredGigaIndex===null?'待评分':`${Math.round(inferredGigaIndex)}分 · ${grade}级`}</span></button>
    <div className="product-info supply-source-info">
      <small>{platformName} · Item Code {product.productId || '待补采'} · 来源批次 {sourceCount}</small>
      <b title={product.title}>{product.title}</b>
      <strong>{product.priceText || '价格待补采'}</strong>
      <dl className="candidate-source-facts"><div><dt>物流费</dt><dd>{product.shippingFeeText || '待补采'}</dd></div><div><dt>可售库存</dt><dd>{inventoryText}</dd></div><div><dt>原始类目</dt><dd title={`${catalog.category} / ${catalog.subcategory} / ${catalog.tertiaryCategory}`}>{catalog.category} / {catalog.subcategory} / {catalog.tertiaryCategory}</dd></div><div><dt>GIGA Index</dt><dd>{product.gigaIndexText || (inferredGigaIndex ?? '待补采')}</dd></div><div><dt>采集时间</dt><dd>{formatCollectedAt(product.collectedAt || product.addedAt)}</dd></div><div><dt>采集人</dt><dd>{collectorDisplayText(product.collectedBy)}</dd></div></dl>
      <div className="original-price" title={sourceText}>{sourceText}</div>
      <div className="product-actions candidate-next-actions"><button className="search-1688" disabled={Boolean(product.candidateDeletedAt)} onClick={onPrefer}>{preferred?'已优选':'优选'} <i>→</i></button>{canEdit&&<button disabled={Boolean(product.candidateDeletedAt)||rereading} onClick={onReread} title="登录采集站点后重读价格、可售库存、物流费、原始类目与 GIGA Index">{rereading?'重读中…':'重读数据'}</button>}<button className="candidate-delete" disabled={Boolean(product.candidateDeletedAt)} onClick={onEliminate} title="淘汰商品并记录原因">淘汰</button></div>
    </div>
  </article>
}

// 优选/入库卡复用候选卡的图上徽标与事实参数区，保证三处口径一致
function SupplyImageBadges({ joined, fallbackScore }: { joined?: Partial<CollectedSupplyProduct>; fallbackScore?: number }) {
  const value = joined?.gigaIndex ?? fallbackScore ?? null
  const grade = value === null ? null : Math.round(value) >= 80 ? 'A' : Math.round(value) >= 65 ? 'B' : 'C'
  return <>{joined?.promotionText && <span className="candidate-promotion">{joined.promotionText}</span>}{value === null ? <span className="score-badge pending" title="GIGA Index 未采集，待重读补采">待评分</span> : <span className={`score-badge${joined?.gigaIndex === null || joined?.gigaIndex === undefined ? ' pending' : ''}`} title={joined?.gigaIndex === null || joined?.gigaIndex === undefined ? 'GIGA Index 未采集，显示选品得分' : `评分依据：GIGA Index ${joined.gigaIndex}`}>{Math.round(value)}分 · {grade}级</span>}</>
}

function formatCollectedAt(value?: string) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '—'
}

// 水印悬浮提示用：builtAt 是 UTC ISO（存储格式被 boot 门禁比对依赖），仅显示层换算本地墙钟，与 __BUILD_STAMP__ 同格式
function formatStampLocal(iso?: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace('T', ' ')
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 顶栏实时时钟：与 formatStampLocal 同口径，入参为 Date 对象
function formatClock(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function SupplyFactsDl({ joined, fallbackCatalog, collectedAt, collectedBy }: { joined?: Partial<CollectedSupplyProduct>; fallbackCatalog?: { category: string; subcategory: string; tertiaryCategory: string }; collectedAt?: string; collectedBy?: string }) {
  // 无回联记录也渲染参数区（各项待补采），保证卡片更新可见、口径与候选卡一致
  const inventoryText = joined && joined.sellableInventory !== null && joined.sellableInventory !== undefined ? joined.sellableInventory.toLocaleString('zh-CN') : joined?.salesText?.replace(/^(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*/i,'') || '待补采'
  // 候选回联优先；候选被消费/无 EXACT 类目时回退仓库商品自有类目，杜绝「chips 有真值、原始类目恒占位」的自相矛盾
  const catalog = (joined ? exactSupplyCatalog(joined) : null)
    || (fallbackCatalog && fallbackCatalog.category ? fallbackCatalog : null)
    || { category:'类目待核实', subcategory:'待核实', tertiaryCategory:'待核实' }
  const collectedTime = firstNonEmptyText(collectedAt, joined?.collectedAt, joined?.addedAt)
  return <dl className="candidate-source-facts"><div><dt>物流费</dt><dd>{joined?.shippingFeeText || '待补采'}</dd></div><div><dt>可售库存</dt><dd>{inventoryText}</dd></div><div><dt>原始类目</dt><dd title={`${catalog.category} / ${catalog.subcategory} / ${catalog.tertiaryCategory}`}>{catalog.category} / {catalog.subcategory} / {catalog.tertiaryCategory}</dd></div><div><dt>GIGA Index</dt><dd>{joined?.gigaIndexText || (joined?.gigaIndex ?? '待补采')}</dd></div><div><dt>采集时间</dt><dd>{formatCollectedAt(collectedTime || undefined)}</dd></div><div><dt>采集人</dt><dd>{collectorDisplayText(collectedBy, joined?.collectedBy)}</dd></div></dl>
}
// 整窗 reload（如错误边界重载）后的界面恢复键（会话级：关窗即清，不跨启动残留）；顶栏刷新已改原地重拉，不经过此键
const LAST_PAGE_KEY = 'yd:last-page'

function WatchSkillPage({ onBack }: { onBack: () => void }) {
  type Task={id:string;videoPath:string;createdAt:string;status:'COMPLETED'|'FAILED';report:string;framePaths:string[];error?:string}
  const [checks,setChecks]=useState<Record<string,boolean>>({})
  const [busy,setBusy]=useState(false)
  const [videoPath,setVideoPath]=useState('')
  const [youtubeUrl,setYoutubeUrl]=useState('')
  const [message,setMessage]=useState('正在读取真实安装状态…')
  const [tasks,setTasks]=useState<Task[]>([])
  const [activeTask,setActiveTask]=useState<Task|null>(null)
  const refresh=async()=>{setBusy(true);try{const [result,history]=await Promise.all([window.desktop.system.watchSkillStatus(),window.desktop.system.watchSkillTasks()]);setChecks(result.checks);setTasks(history);setActiveTask(current=>current||history[0]||null);setMessage(result.checks.engine?`Watch Skill ${result.version} 已安装`:'Watch Skill 引擎未安装')}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  useEffect(()=>{void refresh()},[])
  usePageRefresh(refresh)
  const pick=async()=>{const selected=await window.desktop.system.watchSkillPickVideo();if(selected)setVideoPath(selected)}
  const analyze=async()=>{if(!videoPath)return;setBusy(true);setMessage('正在提取语音、媒体信息和关键帧…');try{const result=await window.desktop.system.watchSkillAnalyze(videoPath);setTasks(current=>[result,...current.filter(item=>item.id!==result.id)]);setActiveTask(result);setMessage('解析完成，报告和关键帧已保存')}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const downloadAndAnalyze=async()=>{if(!youtubeUrl.trim())return;setBusy(true);setMessage('正在使用 Chrome Cookie 下载 YouTube 视频…');try{const downloaded=await window.desktop.system.watchSkillDownloadYoutube(youtubeUrl);setVideoPath(downloaded);setMessage('下载完成，正在解析语音和关键帧…');const result=await window.desktop.system.watchSkillAnalyze(downloaded);setTasks(current=>[result,...current.filter(item=>item.id!==result.id)]);setActiveTask(result);setMessage('YouTube 下载与 Watch 解析完成')}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const installed=checks.engine&&checks.ffmpeg&&checks.whisper
  const mark=(key:string,label:string)=>`${checks[key]?'✓':'×'} ${label}`
  const fileName=(value:string)=>value.split(/[\\/]/).pop()||value
  return <section className="ai-crossborder-page watch-skill-page"><div className="ai-crossborder-header"><h2>Watch Skill｜视频解析</h2><p>第一阶段：独立解析视频，提取语音、画面和时间戳</p></div><div className="watch-skill-workspace"><div className="watch-skill-panel"><div className="watch-skill-title"><b>Watch Skill</b><em className={installed?'ready':''}>{installed?'可用':'环境异常'}</em></div><p className="watch-skill-message">{message}</p><div className="watch-skill-checks"><span>{mark('engine','解析引擎')}</span><span>{mark('ffmpeg','FFmpeg')}</span><span>{mark('whisper','Whisper')}</span><span>{mark('ocr','OCR')}</span></div><div className="watch-skill-file"><input aria-label="YouTube 链接" value={youtubeUrl} onChange={event=>setYoutubeUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=..."/><button className="primary" onClick={()=>void downloadAndAnalyze()} disabled={busy||!installed||!youtubeUrl.trim()}>下载并解析</button></div><div className="watch-skill-file"><button onClick={()=>void pick()} disabled={busy}>选择本地视频</button><span>{videoPath||'支持 MP4、MOV、MKV、WebM'}</span></div><div className="watch-skill-actions"><button onClick={onBack}>返回 AI视频</button><button onClick={()=>void refresh()} disabled={busy}>{busy?'处理中…':'重新检查'}</button><button className="primary" onClick={()=>void analyze()} disabled={busy||!videoPath||!installed}>解析本地视频</button></div><small>YouTube 下载使用已授权的 Chrome Cookie；语音转录、关键帧和时间戳结果会持久保存。</small></div><aside className="watch-skill-history"><b>解析记录</b>{tasks.length?tasks.map(task=><button key={task.id} className={activeTask?.id===task.id?'active':''} onClick={()=>setActiveTask(task)}><span>{fileName(task.videoPath)}</span><small>{new Date(task.createdAt).toLocaleString('zh-CN')} · {task.status==='COMPLETED'?'完成':'失败'}</small></button>):<p>暂无解析记录</p>}</aside>{activeTask&&<section className="watch-skill-result"><header><b>{fileName(activeTask.videoPath)}</b><em>{activeTask.framePaths.length} 张关键帧</em></header><div className="watch-skill-frames">{activeTask.framePaths.map(frame=><img key={frame} src={`cross-media://watch/${encodeURIComponent(frame)}`} alt="视频关键帧" />)}</div><pre>{activeTask.error||activeTask.report}</pre></section>}</div></section>
}

function Resource2SkillModelPanel({busy,configured,apiKey,baseUrl,url,onApiKey,onUrl,onSave,onClear,onAnalyze}:{busy:boolean;configured:boolean;apiKey:string;baseUrl:string;url:string;onApiKey:(value:string)=>void;onUrl:(value:string)=>void;onSave:()=>void;onClear:()=>void;onAnalyze:()=>void}){
  return (
    <section className="resource2skill-model">
      <header className="resource2skill-model-head">
        <b>02 官方模型蒸馏</b>
        {configured && <em className="resource2skill-model-badge" aria-label="API Key 已配置">已配置 ✓</em>}
      </header>
      <div className="resource2skill-model-config">
        <label>Gemini API Key<input aria-label="Gemini API Key" type="password" value={apiKey} onChange={event=>onApiKey(event.target.value)} placeholder={configured?'已配置，留空不修改':'输入 API Key'} autoComplete="new-password"/></label>
        <div className="resource2skill-model-actions">
          <button disabled={busy||!apiKey.trim()} onClick={onSave}>保存 Key</button>
          <button disabled={busy||!configured} onClick={onClear}>清除 Key</button>
        </div>
        <label>API Base URL<input aria-label="API Base URL" value={baseUrl} readOnly/></label>
      </div>
      <div className="resource2skill-model-task">
        <label>YouTube URL<input aria-label="YouTube URL" value={url} onChange={event=>onUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=..."/></label>
        <button className="primary resource2skill-model-analyze" disabled={busy||!configured||!url.trim()} onClick={onAnalyze}>{busy?'蒸馏中…':'开始官方模型蒸馏'}</button>
      </div>
      <small>Key 使用系统安全存储；当前通过 api000.com 的 Gemini 兼容接口调用，可能产生费用。</small>
    </section>
  )
}

function Resource2SkillPage({onBack}:{onBack:()=>void}){
  type Task={id:string;videoPath:string;createdAt:string;status:'COMPLETED'|'FAILED';report:string;framePaths:string[]}
  type Draft={id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}
  const [tasks,setTasks]=useState<Task[]>([]),[drafts,setDrafts]=useState<Draft[]>([]),[taskId,setTaskId]=useState(''),[active,setActive]=useState<Draft|null>(null)
  const [domains,setDomains]=useState<string[]>([]),[domain,setDomain]=useState('general')
  const [geminiKey,setGeminiKey]=useState(''),[modelConfigured,setModelConfigured]=useState(false),[baseUrl,setBaseUrl]=useState('https://api000.com'),[youtubeUrl,setYoutubeUrl]=useState('')
  const [name,setName]=useState(''),[content,setContent]=useState(''),[message,setMessage]=useState('正在检查 Resource2Skill…'),[busy,setBusy]=useState(false)
  const refreshPageData=async()=>{try{const [status,history,items,model]=await Promise.all([window.desktop.system.resource2SkillStatus(),window.desktop.system.watchSkillTasks(),window.desktop.system.resource2SkillDrafts(),window.desktop.system.resource2SkillModelSettings()]);setTasks(history.filter(item=>item.status==='COMPLETED'));setDomains(status.domains);setDomain(current=>status.domains.includes(current)?current:(status.domains.includes('general')?'general':status.domains[0]||''));setModelConfigured(model.configured);setBaseUrl(model.baseUrl);setDrafts(items);setMessage(status.note);return {history,items}}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason));return null}}
  useEffect(()=>{void(async()=>{const loaded=await refreshPageData();if(!loaded)return;setTaskId(loaded.history.find(item=>item.status==='COMPLETED')?.id||'');if(loaded.items[0]){setActive(loaded.items[0]);setName(loaded.items[0].name);setContent(loaded.items[0].content)}})()},[])
  usePageRefresh(() => { void refreshPageData() })
  const selectDraft=(item:Draft)=>{setActive(item);setName(item.name);setContent(item.content);setMessage('已载入 Skill 草稿')}
  const generate=async()=>{if(!taskId||!domain)return;setBusy(true);try{const item=await window.desktop.system.resource2SkillGenerate(taskId,domain);setDrafts(current=>[item,...current]);selectDraft(item);setMessage(`已按 ${domain} 官方领域约束生成适配草稿`)}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const distillWatch=async()=>{if(!taskId||!domain)return;setBusy(true);setMessage('正在通过 api000 蒸馏 Watch Skill 报告…');try{const item=await window.desktop.system.resource2SkillDistillWatch({taskId,domain});setDrafts(current=>[item,...current.filter(value=>value.id!==item.id)]);selectDraft(item);setMessage('Gemini 蒸馏完成，已加入内部 Skill 库')}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const save=async()=>{if(!active)return;setBusy(true);try{const item=await window.desktop.system.resource2SkillSave({id:active.id,name,content});setActive(item);setDrafts(current=>[item,...current.filter(value=>value.id!==item.id)]);setMessage(`已保存：${item.filePath}`)}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const saveGeminiKey=async()=>{setBusy(true);try{const result=await window.desktop.system.resource2SkillModelSettingsSave({apiKey:geminiKey,baseUrl});setModelConfigured(result.configured);setBaseUrl(result.baseUrl);setGeminiKey('');setMessage('Gemini API Key 已安全保存')}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const clearGeminiKey=async()=>{setBusy(true);try{await window.desktop.system.resource2SkillModelSettingsClear();setModelConfigured(false);setMessage('Gemini API Key 已清除')}finally{setBusy(false)}}
  const officialAnalyze=async()=>{setBusy(true);setMessage('正在调用 Resource2Skill 官方 Gemini 视频蒸馏…');try{const item=await window.desktop.system.resource2SkillOfficialAnalyze({url:youtubeUrl,domain});setDrafts(current=>[item,...current]);selectDraft(item);setMessage('官方模型蒸馏完成')}catch(reason){setMessage(reason instanceof Error?reason.message:String(reason))}finally{setBusy(false)}}
  const modelPanel=<Resource2SkillModelPanel busy={busy} configured={modelConfigured} apiKey={geminiKey} baseUrl={baseUrl} url={youtubeUrl} onApiKey={setGeminiKey} onUrl={setYoutubeUrl} onSave={()=>void saveGeminiKey()} onClear={()=>void clearGeminiKey()} onAnalyze={()=>void officialAnalyze()}/>
  const fileName=(value:string)=>value.split(/[\\/]/).pop()||value
  if(!domains.length)return modelPanel
  return <section className="ai-crossborder-page resource2skill-page"><div className="ai-crossborder-header"><h2>Resource2Skill｜Skill蒸馏</h2><p>将 Watch Skill 解析记录转换为可编辑、可发布的 SKILL.md</p></div><div className="resource2skill-workspace"><section className="resource2skill-source"><b>01 选择来源与官方领域</b><select aria-label="Watch Skill来源" value={taskId} onChange={event=>setTaskId(event.target.value)}><option value="">请选择 Watch Skill 解析记录</option>{tasks.map(task=><option key={task.id} value={task.id}>{fileName(task.videoPath)} · {new Date(task.createdAt).toLocaleString('zh-CN')}</option>)}</select><select aria-label="Resource2Skill领域" value={domain} onChange={event=>setDomain(event.target.value)}>{domains.map(item=><option key={item} value={item}>{item}</option>)}</select><button disabled={!taskId||!domain||busy} onClick={()=>void generate()}>{busy?'处理中…':'生成本地草稿'}</button><button className="primary" disabled={!taskId||!domain||!modelConfigured||busy} onClick={()=>void distillWatch()}>{busy?'蒸馏中…':'Gemini 蒸馏'}</button><p>{message}</p><small>Gemini 蒸馏使用 Watch Skill 时间轴报告和 api000 安全存储的 Key，不依赖 API 直接读取 YouTube。</small></section><aside className="resource2skill-list"><b>内部 Skill 库</b>{drafts.map(item=><button key={item.id} className={active?.id===item.id?'active':''} onClick={()=>selectDraft(item)}><span>{item.name}</span><small>{new Date(item.updatedAt).toLocaleString('zh-CN')}</small></button>)}</aside>{modelPanel}{active&&<section className="resource2skill-editor"><header><input aria-label="Skill名称" value={name} onChange={event=>setName(event.target.value)}/><div><button onClick={onBack}>返回 AI视频</button><button className="primary" disabled={busy} onClick={()=>void save()}>保存 SKILL.md</button></div></header><textarea aria-label="SKILL.md内容" value={content} onChange={event=>setContent(event.target.value)}/></section>}</div></section>
}

export function App() {
  const { signOut, profile } = useSession()
  // 两级使用权限：一级菜单访问判断（主帐号经 hasPermission 直通）
  // 树外权限码（如 dashboard.view）退化为 hasPermission 直接判断，避免永久不可达
  const canMenu = (code: string) => {
    const node = MENU_PERMISSION_TREE.find(n => n.code === code)
    if (!node) return hasPermission(profile, code)
    return hasMenuAccess(c => hasPermission(profile, c), node)
  }
  const PAGE_PERM: Partial<Record<AppPage, string>> = {
    dashboard: 'dashboard.view',
    ebay: 'menu.crossborder.login',
    'ebay-search-collect': 'menu.search-collect.ebay',
    'online-advisor': 'menu.advisor.online',
    'image-studio': 'menu.art.studio',
    realshift: 'menu.art.realshift',
    'ops-knowledge': 'menu.planet.ops',
    'compliance-knowledge': 'menu.planet.compliance',
    'system-admin': 'menu.hq.admin',
    finance: 'menu.hq.finance',
    'ai-support': 'menu.hq.support',
    feishu: 'menu.hq.feishu',
    'ai-employee-workspace': 'menu.employee',
    'ai-employee-listing': 'menu.employee',
    'ai-employee-guardian': 'menu.employee',
    'ai-sample-library': 'menu.advisor',
    'ai-hub-warehouse': 'menu.warehouse.hub',
    'ai-hub-my-pallet': 'menu.warehouse.hub',
    'ai-tasks': 'menu.tasks',
    // AI视频在 MENU_PERMISSION_TREE 中没有二级卡码（menu.video 的 cards 为空），
    // 故 Watch Skill 页映射到最接近的既有一级码 menu.video；因该节点无子卡，
    // pageAllowed 的 hasPermission 判断与同级 ai-video / ai-video-resource 用的 canMenu('menu.video') 等价。
    'ai-video-watch': 'menu.video'
  }
  const pageAllowed = (p: AppPage) => {
    const code = PAGE_PERM[p]
    // 货盘仓库与 AI仓库 同级：显式持有父权限也可进入，不把其他仓库子权限抬升为本页权限；我的货盘与货盘仓库同口径。
    // 系统管理是个人自助页（修改密码等）全员可达；管理员模块在页内按 menu.hq.admin 门禁。
    return !code || p === 'system-admin' || hasPermission(profile, code) || ((p === 'ai-hub-warehouse' || p === 'ai-hub-my-pallet') && hasPermission(profile, 'menu.warehouse'))
  }
  // 权限变更后的页面可达性（成员端免重登即时生效用）：
  // 1) PAGE_PERM 映射的门槛失效即越权；
  // 2) 侧边栏一级栏目整体被收回同样越权——仅对顶层节点码判定，
  //    货盘仓库/我的货盘共用卡码 menu.warehouse.hub，持父码者由 pageAllowed 放行，不做回退跳页。
  const pageReachable = (p: AppPage) => {
    if (!pageAllowed(p)) return false
    if (p === 'system-admin') return true
    const nav = aiModuleNav.find(item => item.page === p)
    return !nav || !MENU_PERMISSION_TREE.some(node => node.code === nav.perm) || canMenu(nav.perm)
  }
  const [page, setPage] = useState<AppPage>('ie-browser')
  // 一级栏目界面记忆：切到别的栏目再回来时回到本栏目上次所在界面（货盘采集→采集候选不被清掉）。
  const sectionMemoryRef = useRef(createSectionPageMemory())
  useEffect(()=>{ sectionMemoryRef.current.record(page) },[page])
  useEffect(()=>{
    const push=()=>{
      const tokens=getTokens()
      const cached=getCachedProfile()||profile
      const stores=cached?.stores
      const scopeKey=(cached?(cached.isOwner?'all':JSON.stringify(stores?stores.map(s=>s.id).sort():null)):'')+':'+(cached?.id||'')
      window.desktop.ebay.pushEbayCloudSession({accessToken:tokens?.accessToken||'',orgId:cached?.org?.id||'',scopeKey,isOwner:Boolean(cached?.isOwner),userId:cached?.id||''})
    }
    push()
    const timer=window.setInterval(push,5000)
    window.addEventListener('storage',push)
    window.addEventListener('focus',push)
    document.addEventListener('visibilitychange',push)
    return ()=>{window.clearInterval(timer);window.removeEventListener('storage',push);window.removeEventListener('focus',push);document.removeEventListener('visibilitychange',push)}
  },[profile?.org?.id,profile?.isOwner,JSON.stringify(profile?.stores?.map(s=>s.id).sort()||null)])
  // 栏目保活：首次进入即常驻挂载，之后切栏目只隐藏不卸载，页面内状态与进行中任务原样保留。
  const keepAliveRef = useRef(createKeepAliveRegistry([page]))
  keepAliveRef.current.visit(page)
  const alive = (key: AppPage) => keepAliveRef.current.alive(key)
  const [ebayEntryTab, setEbayEntryTab] = useState<EbayWorkspaceTab|undefined>(undefined)
  const [supplyGroup,setSupplyGroup]=useState('')
  const [devRuleModalOpen,setDevRuleModalOpen]=useState(false)
  const [ebayRuleLocation,setEbayRuleLocation]=useState<{activeTab:string|null;optimizeMode:string|null}>({activeTab:null,optimizeMode:null})
  const [myPalletRuleTab,setMyPalletRuleTab]=useState<string|null>('全部产品')
  const [warehouseRuleTab,setWarehouseRuleTab]=useState<string|null>('全部产品')
  const [systemAdminRuleTab,setSystemAdminRuleTab]=useState<string|null>('members')
  const [ieBrowserNavRuleTab,setIeBrowserNavRuleTab]=useState<string|null>(null)
  const [devRuleContent,setDevRuleContent]=useState('')
  const [devRuleLoading,setDevRuleLoading]=useState(false)
  const [devRuleError,setDevRuleError]=useState('')
  const pagePublicDevRuleKey=resolveDevRuleKey({page,ebayTab:ebayRuleLocation.activeTab,optimizeMode:ebayRuleLocation.optimizeMode,subTab:page==='ai-hub-my-pallet'?myPalletRuleTab:page==='ai-hub-warehouse'?warehouseRuleTab:page==='system-admin'?systemAdminRuleTab:page==='ie-browser'?ieBrowserNavRuleTab:undefined})
  const collectRuleScopeOptions=isCollectPublicRuleKey(pagePublicDevRuleKey)?[{pageKey:pagePublicDevRuleKey!,label:'当前页公共规则'},...COLLECT_PLATFORM_RULE_OPTIONS.map(o=>({pageKey:o.pageKey,label:o.label}))]:undefined
  const systemAdminRuleScopeOptions=page==='system-admin'&&pagePublicDevRuleKey?SYSTEM_ADMIN_RULE_OPTIONS:undefined
  const ebayCloudRuleScopeOptions=pagePublicDevRuleKey&&EBAY_CLOUD_SYNC_PAGE_KEYS.has(pagePublicDevRuleKey)?[{pageKey:pagePublicDevRuleKey,label:'当前页规则'},...EBAY_CLOUD_SYNC_RULE_OPTIONS]:undefined
  const [pinnedDevRuleKey,setPinnedDevRuleKey]=useState<string|null>(null)
  const devRuleScopeOptions=pinnedDevRuleKey?undefined:(collectRuleScopeOptions??systemAdminRuleScopeOptions??ebayCloudRuleScopeOptions)
  const defaultDevRuleKey=collectRuleScopeOptions?resolveCollectPlatformRuleKey(supplyGroup)??pagePublicDevRuleKey:pagePublicDevRuleKey
  const [devRuleScopeChoice,setDevRuleScopeChoice]=useState<{baseKey:string|null;pageKey:string}|null>(null)
  const activeDevRuleKey=pinnedDevRuleKey??(devRuleScopeChoice&&devRuleScopeChoice.baseKey===pagePublicDevRuleKey?devRuleScopeChoice.pageKey:defaultDevRuleKey)
  const handleDevRuleScopeChange=useCallback((pageKey:string)=>{setDevRuleScopeChoice({baseKey:pagePublicDevRuleKey,pageKey})},[pagePublicDevRuleKey])
  const devRuleLoadSeqRef=useRef(0)
  const loadDevRule=useCallback(async(pageKey:string)=>{
    const seq=++devRuleLoadSeqRef.current
    setDevRuleLoading(true);setDevRuleError('')
    try{
      const doc=await window.desktop.devRules.read(pageKey,getTokens()?.accessToken??'')
      if(seq!==devRuleLoadSeqRef.current)return
      setDevRuleContent(doc.content)
    }catch(reason){if(seq===devRuleLoadSeqRef.current)setDevRuleError(readableError(reason,'开发规则读取失败（仅主帐号可用）'))}finally{if(seq===devRuleLoadSeqRef.current)setDevRuleLoading(false)}
  },[])
  useEffect(()=>{if(devRuleModalOpen&&activeDevRuleKey)void loadDevRule(activeDevRuleKey)},[devRuleModalOpen,activeDevRuleKey,loadDevRule])
  useEffect(()=>installModalBrowserSuppression(document,(token,suppressed)=>{const bridge=window.desktop.browser as {setModalSuppressed?: (id:string,flag:boolean)=>Promise<void>};if(bridge.setModalSuppressed)void bridge.setModalSuppressed(token,suppressed).catch(()=>{})}),[])
  const saveDevRuleSection=async(index:number,heading:string,body:string)=>{
    if(!activeDevRuleKey)throw new Error('本页暂未配置开发规则')
    const saved=await window.desktop.devRules.saveSection(activeDevRuleKey,index,heading,body,getTokens()?.accessToken??'')
    setDevRuleContent(saved.content)
  }
  const appendDevRule=async(title:string,body:string)=>{
    if(!activeDevRuleKey)throw new Error('本页暂未配置开发规则')
    const added=await window.desktop.devRules.append(activeDevRuleKey,title,body,getTokens()?.accessToken??'')
    setDevRuleContent(added.content)
  }
  const optimizeDevRule=async(draft:string)=>{
    const res=await window.desktop.devRules.optimize(draft,getTokens()?.accessToken??'')
    return res.content
  }
  const [ebaySentPalletIds,setEbaySentPalletIds]=useState<ReadonlySet<string>>(()=>new Set())
  // 已送判定：跨店铺读本地产品+优品草稿的同源 listingId（PALLET-<货盘编号>）；产品在任一 eBay 环节即算已送，线上产品无同源字段不纳入。
  // 仅在货盘页可见时轮询刷新；读取失败保留上次标记，避免把已送误判为未送。
  useEffect(()=>{if(page!=='ai-hub-my-pallet'&&page!=='ai-hub-warehouse')return;let alive=true;const load=async()=>{try{const stores=await window.desktop.ebay.stores();const localLists=await Promise.all(stores.map(store=>window.desktop.ebay.localProducts(store.id)));const draftLists=await Promise.all(stores.map(store=>window.desktop.ebay.optimizationDrafts(store.id)));if(!alive)return;setEbaySentPalletIds(collectSentPalletIds(localLists,draftLists))}catch{/* 保留上次标记 */}};void load();const timer=window.setInterval(()=>void load(),30000);return()=>{alive=false;window.clearInterval(timer)}},[page])
  // 全局侧面板收起/展开：AI采集工作台左栏（标题栏开关经注册表作用于当前页主面板）
  const collectPanel = usePanelCollapse('collect-workbench', { active: page === 'tasks' })
  const candidatesPanel = usePanelCollapse('candidates-panel', { active: page === 'ozon' })
  const selectionPanel = usePanelCollapse('selection-panel', { active: page === 'comparison' })
  const catalogPanel = usePanelCollapse('catalog-panel', { active: page === 'review' })
  // 淘汰操作人快照：写入淘汰记录供追溯
  const operatorLabel = profile ? `${profile.name}（${profile.email}）` : '未知操作人'
  const sharedOrgId = profile?.org?.id ?? ''
  const readSharedCandidates = () => runWithSessionRetry(token => window.desktop.candidates.list(sharedOrgId, token))
  const loadSharedSelections = () => runWithSessionRetry(token => window.desktop.selections.list(sharedOrgId, token))
  const loadSharedWarehouse = () => runWithSessionRetry(token => window.desktop.warehouses.list(sharedOrgId, token))
  const loadSharedInboundQueue = () => runWithSessionRetry(token => window.desktop.inbound.list(sharedOrgId, token))
  const loadSharedDelisted = () => runWithSessionRetry(token => window.desktop.warehouses.listDelisted(sharedOrgId, token))
  const loadSharedComparisons = () => runWithSessionRetry(token => window.desktop.comparisons.list(sharedOrgId, token))
  // AI采集顶页分区筛选（对应导航站 region-tabs）；切换后滚动定位到对应分区白卡
  const [collectRegion,setCollectRegion]=useState<'ALL'|AiCollectRegionKey>('ALL')
  const [collectQuery,setCollectQuery]=useState('')
  const [collectCountry,setCollectCountry]=useState<''|WarehouseCountry>('')
  const [regionMenuOpen,setRegionMenuOpen]=useState<''|AiCollectRegionKey>('')
  useEffect(()=>{if(!regionMenuOpen)return;const close=()=>setRegionMenuOpen('');document.addEventListener('mousedown',close);return()=>document.removeEventListener('mousedown',close)},[regionMenuOpen])
  // 默认落地 IE浏览；无 menu.ie-browser 权限时回退到第一个可访问的一级菜单，
  // 全无权限时退回 dashboard，避免首屏越权或空白（profile 加载前不动，防止误跳）。
  // 整窗 reload（如错误边界重载）后回到本页：优先恢复会话存储里的上次界面（仍过权限门禁），
  // 不再一律回退 IE浏览首页（2026-10-04 根治项）；顶栏刷新为原地重拉，不触发整窗 reload。
  // <main> 内真实渲染门禁：在 pageReachable 之上补齐各分支 JSX 内层二次条件与挂载白名单，
  // 防止恢复到 IIFE 或内层条件 return null 的页面导致空白主内容区。
  const canRenderPageContent = (p: AppPage): boolean => {
    if (!pageReachable(p)) return false
    if (p === 'dashboard') return hasPermission(profile, 'dashboard.view')
    if (p === 'system-admin') return true
    const nav = aiModuleNav.find(item => item.page === p)
    if (nav) return p === 'ai-hub-warehouse' || p === 'ai-hub-my-pallet' ? pageAllowed(p) : canMenu(nav.perm)
    if (!RENDERABLE_EXTRA_PAGES.has(p)) return false
    if (p === 'ai-video-resource') return canMenu('menu.video')
    return pageAllowed(p)
  }
  useEffect(() => {
    if (!profile) return
    let saved: string | null = null
    try { saved = sessionStorage.getItem(LAST_PAGE_KEY) } catch { /* ignore */ }
    // 当前页可达且无需恢复上次页时 next 为 null（原地不动）；越权/不可渲染时落到真实可渲染的栏目首页、dashboard 或个人自助页
    const next = resolveProfileLandingTarget(page, saved, {
      navItems: aiModuleNav,
      canMenu,
      canViewDashboard: hasPermission(profile, 'dashboard.view'),
      isPageRenderable: key => canRenderPageContent(key as AppPage),
      sectionHomePages: SECTION_HOME_PAGES
    })
    if (next && next !== page) setPage(next as AppPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])
  // 当前界面写入会话存储：供整窗 reload 后恢复（越权/失效值在恢复处被 pageAllowed 挡下）
  useEffect(() => {
    try { sessionStorage.setItem(LAST_PAGE_KEY, page) } catch { /* ignore quota */ }
  }, [page])
  // 顶栏「刷新」：先查新版本（复用登录页 checkUpdateNow，打包态同时驱动 autoUpdater 自动下载）；
  // 发现新版本走更新流并保留当前页（UpdateStatusPill 展示下载进度与重启安装入口），否则原地派发刷新事件，
  // 由当前可见页重拉本页数据（不整窗 reload、不跳页、页内状态原样保留）
  const [refreshBusy, setRefreshBusy] = useState(false)
  const [updateHint, setUpdateHint] = useState('')
  const runTitlebarRefresh = useCallback(async () => {
    if (refreshBusy) return
    setRefreshBusy(true)
    setUpdateHint('')
    try {
      const result = await window.desktop.appInfo.checkUpdateNow()
      if (!result.error && !result.isLatest) {
        setUpdateHint(`发现新版本 v${result.latest}：后台自动下载中（右下角可见进度），完成后提示重启安装；本次刷新保留当前页面。`)
        return
      }
      dispatchPageRefresh()
    } catch {
      dispatchPageRefresh()
    } finally {
      setRefreshBusy(false)
    }
  }, [refreshBusy])
  // App 持有数据的采集族页面：按当前 page 重拉服务端真源；组件自取数的页面各自经 usePageRefresh 订阅
  const refreshAppOwnedData = () => {
    void window.desktop.workflow.counts().then(setWorkflowCounts)
    if (page === 'tasks' || page === 'ozon') {
      void readSharedCandidates().then(next => { setProducts(next.products); setSupplyProducts(next.supplyProducts); setCandidateRuns(next.runs); setCandidateRecords(next.records) }).catch(() => undefined)
      return
    }
    if (page === 'comparison') { void loadSharedSelections().then(setSelectionItems).catch(() => undefined); return }
    if (page === 'sourcing') { void loadSharedComparisons().then(setComparisons).catch(() => undefined); return }
    if (page === 'review') {
      void loadSharedWarehouse().then(setWarehouseProducts).catch(() => undefined)
      void loadSharedInboundQueue().then(setInboundQueueItems).catch(() => undefined)
      return
    }
    if (page === 'ai-hub-warehouse' || page === 'ai-hub-my-pallet' || page === 'ebay') {
      void (async () => {
        try {
          const stores = await window.desktop.ebay.stores()
          const localLists = await Promise.all(stores.map(store => window.desktop.ebay.localProducts(store.id)))
          const draftLists = await Promise.all(stores.map(store => window.desktop.ebay.optimizationDrafts(store.id)))
          setEbaySentPalletIds(collectSentPalletIds(localLists, draftLists))
        } catch { /* 保留上次标记 */ }
      })()
    }
  }
  const refreshAppOwnedDataRef = useRef(refreshAppOwnedData)
  refreshAppOwnedDataRef.current = refreshAppOwnedData
  useEffect(() => {
    const run = () => refreshAppOwnedDataRef.current()
    window.addEventListener(PAGE_REFRESH_EVENT, run)
    return () => window.removeEventListener(PAGE_REFRESH_EVENT, run)
  }, [])
  // AI员工独立工作台：角色 chips 行跨工作台导航（占位员工在组件层灰态，不会触达）
  // 支持可选的预填 query：非空暂存、空值清旧键并派发事件；AIEmployee 仅在可见态消费并立即 removeItem
  const navigateEmployeePosition = (name: string, prefillQuery?: string) => {
    publishEmployeeHubPrefill(prefillQuery, sessionStorage, () => {
      try { window.dispatchEvent(new Event(EMPLOYEE_HUB_PREFILL_EVENT)) } catch { /* ignore */ }
    })
    if (name === '知识库守卫') setPage('ai-employee-guardian')
    else if (name === 'Listing精造师') setPage('ai-employee-listing')
    else setPage('ai-employee-workspace')
  }
  // 主题：浅色/深色/砚石/跟随系统（system 实时监听 prefers-color-scheme），持久化 app-theme:v1
  const [appTheme,setAppTheme]=useState<ThemePreference>(()=>{try{return readThemePreference(localStorage.getItem(THEME_STORAGE_KEY))}catch{return 'light'}})
  const [systemDark,setSystemDark]=useState(()=>window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(()=>{const query=window.matchMedia('(prefers-color-scheme: dark)');const onChange=(event:MediaQueryListEvent)=>setSystemDark(event.matches);query.addEventListener('change',onChange);return()=>query.removeEventListener('change',onChange)},[])
  const [themeMenuOpen,setThemeMenuOpen]=useState(false)
  // R-2：齿轮点开的 Linduo 选用 modal（admin → assignment, 普通用户 → preference）
  const [linduoModal, setLinduoModal] = useState<'assignment' | 'preference' | null>(null)
  // data-theme 记主题名、data-theme-mode 记明暗模式：深色覆盖层按 mode 命中，新增第三套主题只需一份 token 块
  const { theme:themeName, mode:themeMode } = resolveTheme(appTheme, systemDark)
  useEffect(()=>{document.documentElement.dataset.theme=themeName;document.documentElement.dataset.themeMode=themeMode;try{localStorage.setItem(THEME_STORAGE_KEY,appTheme)}catch{}},[themeName,themeMode,appTheme])
  const themeMenuOptions=[
    {id:'system' as const,label:'跟随系统',icon:<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>},
    {id:'light' as const,label:'浅色',icon:<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>},
    {id:'graphite' as const,label:'砚石',icon:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 8v8l8 5 8-5V8Z"/><path d="M4 8l8 5 8-5M12 13v8"/></svg>},
    {id:'dark' as const,label:'深色',icon:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>}
  ]
  const [platform, setPlatform] = useState<Platform>('1688')
  const [state, setState] = useState<BrowserState | null>(null)
  const [browserTabs, setBrowserTabs] = useState<BrowserTab[]>([
    { id: 'home-1688', platform: '1688', title: '1688 采购', closable: false, active: true }
  ])
  const [address, setAddress] = useState('https://www.1688.com/')
  // 地址栏跟随基准：用户敲了还没回车的网址是草稿，状态推送不得覆盖（见 addressDraft）
  const collectorAddressPushedUrl = useRef<string | null>(null)
  const [task, setTask] = useState(initialTask)
  const [created, setCreated] = useState(false)
  const [activeTask, setActiveTask] = useState<SelectionTask | null>(null)
  const [progress, setProgress] = useState<TaskProgress | null>(null)
  const [running, setRunning] = useState(false)
  const [previewProducts, setPreviewProducts] = useState<CollectedOzonProduct[]>([])
  const [previewSupplyProducts, setPreviewSupplyProducts] = useState<CollectedSupplyProduct[]>([])
  const [previewSelectedUrls, setPreviewSelectedUrls] = useState<Set<string>>(new Set())
  const [previewQuery, setPreviewQuery] = useState('')
  const [previewOnlySelected, setPreviewOnlySelected] = useState(false)
  // 切换货盘平台即清空上一平台预采集列表：旧列表会占住确认按钮，使新平台永远无法提交预采集
  useEffect(()=>{setPreviewProducts([]);setPreviewSupplyProducts([]);setPreviewSelectedUrls(new Set());setPreviewQuery('')},[task.supplyPlatforms[0]])
  const [products, setProducts] = useState<CollectedOzonProduct[]>([])
  const [supplyProducts, setSupplyProducts] = useState<CollectedSupplyProduct[]>([])
  const [supplySync, setSupplySync] = useState<SharedCandidateSyncState>({ status: 'SIGNED_OUT', pendingCount: 0, lastSyncedAt: null, message: '登录后查看共享候选' })
  const candidateViewSession = readCandidateViewSession(key => { try { return sessionStorage.getItem(key) } catch { return null } })
  const [candidateArea, setCandidateArea] = useState<'SUPPLY' | 'MARKET'>(candidateViewSession?.area ?? 'MARKET')
  const [candidateView, setCandidateView] = useState<'ALL' | 'BATCH' | 'METHOD'>('ALL')
  const [candidateQuery, setCandidateQuery] = useState('')
  const [candidateCategory, setCandidateCategory] = useState('ALL')
  const [candidateStatus, setCandidateStatus] = useState<'ALL' | 'DELETED'>('ALL')
  const [candidateMethod, setCandidateMethod] = useState<'ALL' | CollectionMethod>('ALL')
  const [candidateRunId, setCandidateRunId] = useState('ALL')
  const [candidatePlatform, setCandidatePlatform] = useState(candidateViewSession?.platform ?? 'OZON')
  useEffect(() => {
    writeCandidateViewSession((key, value) => { try { sessionStorage.setItem(key, value) } catch { /* 忽略配额/隐私模式 */ } }, { area: candidateArea, platform: candidatePlatform })
  }, [candidateArea, candidatePlatform])
  const [candidateRuns, setCandidateRuns] = useState<CandidateCollectionRun[]>([])
  const [candidateRecords, setCandidateRecords] = useState<CandidateCollectionRecord[]>([])
  const [candidateBatchMode, setCandidateBatchMode] = useState(false)
  const [selectedCandidateKeys, setSelectedCandidateKeys] = useState<Set<string>>(new Set())
  const [selectionItems, setSelectionItems] = useState<SelectionCatalogItem[]>([])
  const [warehouseProducts, setWarehouseProducts] = useState<SupplyWarehouseProduct[]>([])
  const [inboundQueueItems, setInboundQueueItems] = useState<InboundProcessingItem[]>([])
  const [warehouseHubTabRequest, setWarehouseHubTabRequest] = useState<{ tab: string; nonce: number } | null>(null)
  const [delistedWarehouseProducts, setDelistedWarehouseProducts] = useState<SupplyWarehouseProduct[]>([])
  const [supplyDownloads, setSupplyDownloads] = useState<SupplyProductDownload[]>([])
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set())
  const [erpCanEdit, setErpCanEdit] = useState(false)
  const [reviewNotices, setReviewNotices] = useState<Record<string, string>>({})
  const [supplyErrorModal, setSupplyErrorModal] = useState<(FriendlyError & { warehouse: '1688' | 'GIGACLOUD' }) | null>(null)
  const [comparisons, setComparisons] = useState<ComparisonRecordView[]>([])
  const [,setCatalogRevision] = useState(0)
  const [workflowCounts, setWorkflowCounts] = useState<WorkflowCounts>({ collected: 0, compared: 0, selected: 0, stocked: 0, listed: 0, purchasing: 0, reconciled: 0 })
  const [error, setError] = useState('')
  const [navRetry, setNavRetry] = useState<{ platform: Platform; address: string } | null>(null)
  const [gigaExpired, setGigaExpired] = useState(false)
  const [mainStamp, setMainStamp] = useState<{ version: string; builtAt: string; installedVersion: string; installedBuiltAt: string; hot: boolean } | null>(null)
  const [translationActive, setTranslationActive] = useState(false)
  const [translationMode, setTranslationMode] = useState<BrowserTranslationMode>('BILINGUAL')
  const [translationCount, setTranslationCount] = useState(0)
  const [translationMenuOpen, setTranslationMenuOpen] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [translationKeyMissing, setTranslationKeyMissing] = useState(false)
  const [imageProduct, setImageProduct] = useState<ImageSourceProduct | null>(null)
  const [imageMarketplaceSelection, setImageMarketplaceSelection] = useState<MarketplaceSelectionProduct | null>(null)
  const [activeWarehouse,setActiveWarehouse] = useState<ProductWarehouseCode>(() => {
    // 整窗 reload 后同步恢复刷新前平台 scope，避免首帧闪现默认 1688（错页签/错计数）约1秒才跳回 GIGACLOUD
    try {
      const saved = sessionStorage.getItem('yd.activeWarehouse')
      if (saved === '1688' || saved === 'GIGACLOUD' || saved === 'OZON' || saved === 'ALIEXPRESS') return saved as ProductWarehouseCode
    } catch { /* ignore */ }
    return '1688'
  })
  useEffect(() => { try { sessionStorage.setItem('yd.activeWarehouse', activeWarehouse) } catch { /* ignore quota */ } }, [activeWarehouse])
  const [marketplacePlatforms, setMarketplacePlatforms] = useState<MarketplacePlatformProfile[]>([])
  const [marketplaceAccounts, setMarketplaceAccounts] = useState<MarketplaceAccountProfile[]>([])
  const [builtInCollectorActive, setBuiltInCollectorActive] = useState(false)
  const [builtInCollectorProducts, setBuiltInCollectorProducts] = useState<CollectorPluginProduct[]>([])
  const [builtInCollectorRecognized, setBuiltInCollectorRecognized] = useState(0)
  const [builtInCollectorMessage, setBuiltInCollectorMessage] = useState('')
  const [builtInCollectorConfirming, setBuiltInCollectorConfirming] = useState(false)
  const [supplyActivation,setSupplyActivation] = useState<SupplyActivationResult|null>(null)
  const browserSlot = useRef<HTMLDivElement>(null)
  // 顶栏「全屏」只有一个开关，作用在当前可见的内嵌浏览器界面上；界面注销后自动退出全屏
  const [browserSurface, setBrowserSurface] = useState<BrowserSurface | null>(null)
  const [browserFullscreen, setBrowserFullscreen] = useState(false)
  const [collectContentFullscreen, setCollectContentFullscreen] = useState(false)
  const collectContentFullscreenActive = collectContentFullscreen && isCollectContentFullscreenPage(page)
  useEffect(() => { setCollectContentFullscreen(false) }, [page])
  useEffect(() => { if (!browserSurface) setBrowserFullscreen(false) }, [browserSurface])
  useBrowserSurfaceRegistration(page === 'tasks' ? 'collector' : null, setBrowserSurface)
  useBrowserFullscreenBounds(browserSlot, page === 'tasks', browserFullscreen)
  const addressInput = useRef<HTMLInputElement>(null)
  const translationRunning = useRef(false)
  const taskSubmitRunning = useRef(false)
  const supplyActivationRequest = useRef(0)

  // 采集工作台只跟随自己页签的状态：IE浏览/eBay 等他页状态推送不得劫持 platform/address（11-28 nav 串台根因）
  const collectorActiveTabRef = useRef<BrowserTab | null>(null)
  const [collectorActiveTabId, setCollectorActiveTabId] = useState<string | null>(null)
  useEffect(() => window.desktop.browser.onState(next => {
    const own = collectorActiveTabRef.current
    const owns = Boolean(own) && own!.platform === next.platform && own!.platform !== 'ie' && !own!.scopeId && (next.platform !== 'web' || Boolean(own!.group))
    if (!owns) return
    setState(next)
    setPlatform(next.platform)
    const basis = collectorAddressPushedUrl.current
    collectorAddressPushedUrl.current = next.url
    setAddress(prev => addressAfterPush(prev, basis, next.url))
  }), [])

  useEffect(() => window.desktop.browser.onTabs(next => { setBrowserTabs(next); const activeTab = next.find(tab => tab.active) || null; if (activeTab?.id !== collectorActiveTabRef.current?.id) collectorAddressPushedUrl.current = null; collectorActiveTabRef.current = activeTab; setCollectorActiveTabId(activeTab?.id ?? null) }), [])

  // 站点会话失效（站点响应头回 X-ORI-Redirect，页面弹原生 alert）：主进程已掐掉弹窗，这里翻转会话徽标并给中文提示与重登动作
  const gigaNoticeTextRef = useRef('')
  useEffect(() => window.desktop.browser.onGigaPageExpired(notice => {
    if (notice.restored) {
      // 主进程自愈成功：收起失效提示与重登动作，把徽标翻回会话有效
      setGigaExpired(false)
      setError(prev => prev === gigaNoticeTextRef.current ? '' : prev)
      setSupplyActivation(prev => prev?.platformCode === 'GIGACLOUD' ? { ...prev, loginStatus:'ONLINE', message:'大健云仓会话已恢复，可继续采集', autoLoginAttempted:true } : prev)
      return
    }
    setGigaExpired(true)
    gigaNoticeTextRef.current = notice.message
    setError(notice.message)
    setSupplyActivation({ platformCode: 'GIGACLOUD', loginStatus:'OFFLINE', message: notice.kind === 'LOGIN_REQUIRED' ? '大健云仓登录状态已失效，请重新登录后重试' : '大健云仓页面会话已过期，正在自动刷新恢复，请重新登录后重试', url: notice.actualUrl, autoLoginAttempted: false })
  }), [])

  useEffect(() => window.desktop.tasks.onProgress(next => setProgress(next)), [])
  useEffect(() => { void window.desktop.workflow.counts().then(setWorkflowCounts) }, [products.length, supplyProducts.length])
  useEffect(()=>{if(task.selectionMode==='FORWARD_SUPPLY'){const code=task.supplyPlatforms[0];if(code==='1688'||code==='GIGACLOUD')setActiveWarehouse(code)}else if(task.marketplacePlatform==='OZON'||task.marketplacePlatform==='ALIEXPRESS')setActiveWarehouse(task.marketplacePlatform)},[task.selectionMode,task.supplyPlatforms[0],task.marketplacePlatform])
  useEffect(() => {
    if (!translationActive || page !== 'tasks') return
    const timer = window.setInterval(() => { void translateBrowserPage(translationMode, true) }, 5000)
    return () => window.clearInterval(timer)
  }, [translationActive, translationMode, page])
  useEffect(() => {
    void window.desktop.marketplace.profiles().then(async profiles => {
      setMarketplacePlatforms(profiles.platforms)
      setMarketplaceAccounts(profiles.accounts)
    }).catch(reason => setError(reason instanceof Error ? reason.message : '跨境平台配置加载失败'))
  }, [])

  useEffect(() => {
    void Promise.all([window.desktop.tasks.latest(), readSharedCandidates()]).then(([saved, candidates]) => {
      setProducts(candidates.products)
      setSupplyProducts(candidates.supplyProducts)
      setCandidateRuns(candidates.runs)
      setCandidateRecords(candidates.records)
      if (!candidateViewSession && candidates.products.length === 0 && candidates.supplyProducts.length > 0) { setCandidateArea('SUPPLY'); const restoredPlatform = saved?.task?.supplyPlatforms?.[0]; setCandidatePlatform(restoredPlatform === 'GIGACLOUD' || restoredPlatform === '1688' ? restoredPlatform : '1688') }
      if (!saved) return
      setActiveTask(saved.task)
      setPlatform('1688')
      setTask(current => ({
        ...current,
        selectionMode: saved.task.selectionMode || 'REVERSE_MARKET',
        marketplacePlatform: saved.task.marketplacePlatform || 'OZON',
        marketplaceAccountId: saved.task.marketplaceAccountId || 'ozon-default',
        networkStrategy: saved.task.networkStrategy || 'LOCAL_DIRECT',
        selectionRulePreset: saved.task.selectionRulePreset || 'BALANCED',
        minimumSelectionScore: saved.task.minimumSelectionScore || 65,
        selectionDimensions: saved.task.supplyPlatforms?.[0] === '1688' && !saved.task.selectionDimensions?.some(code => ['supplier_badge','category_rank','return_rate','network_sales','service_rating'].includes(code)) ? ['supplier_badge','category_rank','return_rate','network_sales','service_rating'] : saved.task.selectionDimensions?.length ? saved.task.selectionDimensions : ['supplier_badge','category_rank','return_rate','network_sales','service_rating'],
        requiredSupplierBadges: saved.task.requiredSupplierBadges?.length ? saved.task.requiredSupplierBadges : ['SUPER_FACTORY','SOURCE_FLAGSHIP','CATEGORY_TOP'],
        maxCategoryTopRank: saved.task.maxCategoryTopRank || 20,
        minimumReturnRate: saved.task.minimumReturnRate || 30,
        minimumNetworkSales: saved.task.minimumNetworkSales || 10000,
        minimumServiceRating: saved.task.minimumServiceRating || 4,
        collectionMethod: saved.task.collectionMethod || 'KEYWORD',
        sourceUrl: saved.task.sourceUrl || '',
        maxPages: saved.task.maxPages || 5,
        supplyPlatforms: supplyPlatformOptions.some(option => option.code === saved.task.supplyPlatforms?.[0]) ? [saved.task.supplyPlatforms[0]] : ['1688'],
        maxMoq: saved.task.maxMoq || 100,
        minSupplierYears: saved.task.minSupplierYears || 2,
        onlyVerifiedSupplier: saved.task.onlyVerifiedSupplier || false,
        gigaSellerIndexFilter: saved.task.gigaSellerIndexFilter || 'GE80',
        gigaReturnRateFilter: saved.task.gigaReturnRateFilter || 'LOW',
        name: saved.task.name,
        ozonUrl: saved.task.ozonUrl,
        keyword: saved.task.keyword,
        targetQuantity: saved.task.targetQuantity,
        minPrice: saved.task.minPrice,
        maxPrice: saved.task.maxPrice,
        minRating: saved.task.minRating,
        minReviews: saved.task.minReviews,
        maxProducts: saved.task.maxProducts,
        exchangeRate: saved.task.exchangeRate,
        targetMargin: saved.task.targetMargin
      }))
      if (saved.task.selectionMode === 'FORWARD_SUPPLY') {
        const warehouse = saved.task.supplyPlatforms?.[0]
        if (warehouse === '1688' || warehouse === 'GIGACLOUD') {
          setActiveWarehouse(warehouse)
        }
      } else if (saved.task.marketplacePlatform === 'OZON' || saved.task.marketplacePlatform === 'ALIEXPRESS') {
        setActiveWarehouse(saved.task.marketplacePlatform)
      }
      setCreated(true)
      setProgress({
        taskId: saved.task.id,
        stage: saved.task.stage,
        message: saved.task.stage === 'OZON_LIST_COMPLETED' ? `已恢复 ${saved.products.length} 个商品` : '已恢复上次任务',
        collected: saved.products.length
      })
    }).catch(reason => setError(reason instanceof Error ? reason.message : '恢复本地候选数据失败'))
  }, [])

  useEffect(() => { if (!sharedOrgId) { setSelectionItems([]); return } void loadSharedSelections().then(setSelectionItems).catch(reason => setError(reason instanceof Error ? reason.message : '选品库加载失败')) }, [sharedOrgId])
  useEffect(() => { if (!sharedOrgId) { setWarehouseProducts([]); return } void loadSharedWarehouse().then(setWarehouseProducts).catch(reason => setError(reason instanceof Error ? reason.message : '供应仓库加载失败')) }, [sharedOrgId])
  useEffect(() => {
    if (!sharedOrgId) { setInboundQueueItems([]); return }
    let alive = true
    loadSharedInboundQueue().then(items => { if (alive) setInboundQueueItems(items) }).catch(() => undefined)
    if (page==='review') void loadSharedWarehouse().then(setWarehouseProducts).catch(() => undefined)
    return () => { alive = false }
  }, [sharedOrgId, page])
  useEffect(() => { void window.desktop.member.announce(profile?.name || '') }, [profile?.name])
  useEffect(() => { void window.desktop.appInfo.buildStamp().then(setMainStamp).catch(() => setMainStamp(null)) }, [])
  const [publicIp, setPublicIp] = useState<{ ip: string; country: string; org: string; isVpn: boolean } | null>(null)
  const [publicIpLoading, setPublicIpLoading] = useState(false)
  const refreshPublicIp = useCallback(() => {
    setPublicIpLoading(true)
    window.desktop.appInfo.publicIp()
      .then(setPublicIp)
      .catch(() => undefined)
      .finally(() => setPublicIpLoading(false))
  }, [])
  useEffect(() => {
    refreshPublicIp()
    const timer = setInterval(refreshPublicIp, 5 * 60 * 1000)
    return () => clearInterval(timer)
  }, [refreshPublicIp])
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => { if (!sharedOrgId) return; void loadSharedDelisted().then(setDelistedWarehouseProducts).catch(() => undefined) }, [sharedOrgId])
  useEffect(() => { void window.desktop.warehouses.downloads().then(setSupplyDownloads).catch(() => undefined) }, [])
  useEffect(() => {
    if (page !== 'review') return
    void Promise.all([loadSharedWarehouse(), loadSharedDelisted()])
      .then(([active, delisted]) => { setWarehouseProducts(active); setDelistedWarehouseProducts(delisted) })
      .catch(reason => setError(reason instanceof Error ? reason.message : '正式入库加载失败'))
  }, [page])
  useEffect(() => {
    fetchErpCapabilities().then(caps => setErpCanEdit(caps.canEdit)).catch(() => setErpCanEdit(false))
  }, [])

  const [copiedPalletIds, setCopiedPalletIds] = useState<readonly string[]>([])
  useEffect(() => {
    if (page !== 'review' || !sharedOrgId) return
    let alive = true
    runWithSessionRetry(token => window.desktop.inbound.list(sharedOrgId, token)).then(items => { if (alive) setCopiedPalletIds(copiedWarehouseIds(items)) }).catch(() => {})
    return () => { alive = false }
  }, [page, sharedOrgId])
  const reviewNotice = useCallback((id: string, text: string) => setReviewNotices(current => ({ ...current, [id]: text })), [])
  const handleCopyPallet = useCallback(async (item: SupplyWarehouseProduct) => {
    try {
      await runWithSessionRetry(token => window.desktop.warehouses.copyPallet(sharedOrgId, item.id, token))
      setCopiedPalletIds(prev => prev.includes(item.id) ? prev : [...prev, item.id])
      reviewNotice(item.id, '已抄送货盘仓库「入库处理」')
    } catch (reason) {
      reviewNotice(item.id, reason instanceof Error ? reason.message : '抄送货盘失败')
    }
  }, [reviewNotice])
  const handleWarehouseDownload = useCallback(async (item: SupplyWarehouseProduct) => {
    setDownloadingIds(current => new Set(current).add(item.id))
    reviewNotice(item.id, '')
    try {
      const record = await runWithSessionRetry(token => window.desktop.warehouses.download(sharedOrgId, item.id, token))
      setSupplyDownloads(current => [record, ...current.filter(entry => entry.warehouseProductId !== item.id)])
      reviewNotice(item.id, '')
    } catch (reason) {
      raiseSupplyError(reason, item.warehouseCode, item.id)
    } finally {
      setDownloadingIds(current => { const next = new Set(current); next.delete(item.id); return next })
    }
  }, [reviewNotice])
  const handleSetRegion = useCallback(async (item: SupplyWarehouseProduct, region: string) => {
    try {
      await runWithSessionRetry(token => window.desktop.warehouses.setRegion(sharedOrgId, item.id, region, token))
      setWarehouseProducts(await loadSharedWarehouse())
      reviewNotice(item.id, `已标记地区货盘：${region}`)
    } catch (reason) {
      reviewNotice(item.id, reason instanceof Error ? reason.message : '地区货盘标记失败')
    }
  }, [reviewNotice])
  const handleRestoreProduct = useCallback(async (item: SupplyWarehouseProduct) => {
    try {
      await runWithSessionRetry(token => window.desktop.warehouses.restore(sharedOrgId, item.id, token))
      const [active, delisted] = await Promise.all([loadSharedWarehouse(), loadSharedDelisted()])
      setWarehouseProducts(active)
      setDelistedWarehouseProducts(delisted)
      reviewNotice(item.id, '已重新上架到正式入库')
    } catch (reason) {
      reviewNotice(item.id, reason instanceof Error ? reason.message : '重新上架失败')
    }
  }, [reviewNotice])
  const handleDeleteProduct = useCallback(async (item: SupplyWarehouseProduct) => {
    if (!window.confirm(`确认永久删除「${item.title}」？删除后不可恢复。`)) return
    try {
      await runWithSessionRetry(token => window.desktop.warehouses.deleteProduct(item.id, token))
      setDelistedWarehouseProducts(await loadSharedDelisted())
      reviewNotice(item.id, '')
    } catch (reason) {
      reviewNotice(item.id, reason instanceof Error ? reason.message : '删除产品失败')
    }
  }, [reviewNotice])
  const handleReturnPreferred = useCallback(async (item: SupplyWarehouseProduct) => {
    if (!window.confirm(`确认将「${item.title}」打回优选？将离开正式入库并回到优选产品列表。`)) return
    try {
      await runWithSessionRetry(token => window.desktop.warehouses.returnPreferred(sharedOrgId, item.id, token))
      const [active, selections] = await Promise.all([loadSharedWarehouse(), loadSharedSelections()])
      setWarehouseProducts(active)
      setSelectionItems(selections)
      reviewNotice(item.id, '已打回优选，可在优选产品列表重新审核')
    } catch (reason) {
      reviewNotice(item.id, reason instanceof Error ? reason.message : '打回优选失败')
    }
  }, [reviewNotice])
  const handleDelistWarehouse = useCallback(async (item: SupplyWarehouseProduct, reason: string) => {
    try {
      await runWithSessionRetry(token => window.desktop.warehouses.delist(sharedOrgId, item.id, reason, token))
      const [active, delisted] = await Promise.all([loadSharedWarehouse(), loadSharedDelisted()])
      setWarehouseProducts(active)
      setDelistedWarehouseProducts(delisted)
      reviewNotice(item.id, '')
    } catch (cause) {
      reviewNotice(item.id, cause instanceof Error ? cause.message : '下架失败')
      throw cause
    }
  }, [reviewNotice])
  useEffect(() => { if (!sharedOrgId) { setComparisons([]); return } void loadSharedComparisons().then(setComparisons).catch(reason => setError(reason instanceof Error ? reason.message : '比价数据加载失败')) }, [sharedOrgId])

  useEffect(() => {
    const collectorInstalled = page === 'tasks' && task.selectionMode === 'FORWARD_SUPPLY' && task.supplyPlatforms[0] === 'GIGACLOUD'
    if (!builtInCollectorActive && !collectorInstalled) return
    const refresh = async () => {
      try {
        const state = await window.desktop.browser.collectorState()
        setBuiltInCollectorActive(state.active)
        setBuiltInCollectorProducts(state.products)
        setBuiltInCollectorRecognized(state.recognizedCount)
      } catch (reason) { setBuiltInCollectorMessage(reason instanceof Error ? reason.message : '商品选择状态读取失败') }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 700)
    return () => window.clearInterval(timer)
  }, [builtInCollectorActive, page, task.selectionMode, task.supplyPlatforms[0]])

  useEffect(() => {
    // IE浏览/文章抓取自管 show/attach（面板挂载即 show）：此处既不能 hide（会摘掉面板刚 attach 的视图），
    // 也不能 fall-through 到 show(platform)（platform 初值 1688 会抢挂供应视图，造成 nav 与 1688 闪动）。
    if (page === 'ebay' || page === 'ie-browser' || page === 'ebay-search-collect' || page === 'article-crawler') return
    if (page !== 'tasks') {
      void window.desktop.browser.hide()
      return
    }
    void window.desktop.browser.show(page === 'tasks' && collectorActiveTabRef.current && collectorActiveTabRef.current.platform !== 'ie' ? collectorActiveTabRef.current.platform : platform)
    void window.desktop.browser.getState(page === 'tasks' && collectorActiveTabRef.current && collectorActiveTabRef.current.platform !== 'ie' ? collectorActiveTabRef.current.platform : platform).then(next => {
      if (next) { setState(next); const basis = collectorAddressPushedUrl.current; collectorAddressPushedUrl.current = next.url; setAddress(prev => addressAfterPush(prev, basis, next.url)) }
    })
  }, [platform, page, collectorActiveTabId])

  useEffect(() => {
    if (activeWarehouse === 'GIGACLOUD' && page === 'sourcing') setPage('review')
  }, [activeWarehouse, page])

  useEffect(() => {
    if (!shouldAutoEnterGigaLogin(page, activeWarehouse)) return
    const requestId = ++supplyActivationRequest.current
    void window.desktop.browser.ensureSupplyLogin().then(result => {
      if (supplyActivationRequest.current === requestId) setSupplyActivation(result)
    }).catch(reason => {
      if (supplyActivationRequest.current === requestId) setError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason), '大健云仓').text)
    })
  }, [page, activeWarehouse])

  useEffect(() => {
    if (page !== 'tasks') return
    const update = () => {
      const rect = browserSlot.current?.getBoundingClientRect()
      // 视图边界只在插槽真正有宽度时上报，隐藏界面的 0 宽会把可见栏目的视图缩到最小尺寸。
      if (rect && rect.width > 0) void window.desktop.browser.setBounds({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    if (browserSlot.current) observer.observe(browserSlot.current)
    window.addEventListener('resize', update)
    return () => { observer.disconnect(); window.removeEventListener('resize', update) }
  }, [page])

  const createTask = async (event: FormEvent) => {
    event.preventDefault()
    if (taskSubmitRunning.current) return
    taskSubmitRunning.current = true
    setError('')
    try {
      if (task.selectionMode === 'FORWARD_SUPPLY' && task.supplyPlatforms[0] === 'GIGACLOUD') {
        const state = await window.desktop.browser.startCollector()
        setBuiltInCollectorActive(state.active)
        setBuiltInCollectorProducts(state.products)
        setBuiltInCollectorRecognized(state.recognizedCount)
        setBuiltInCollectorMessage(state.recognizedCount ? `当前页已识别 ${state.recognizedCount} 个商品，请点击图片右上角的“采集”` : '当前页面暂未识别到商品，可继续浏览大健云仓')
        return
      }
      if (task.collectionProtectionEnabled && task.collectionRestMaxSeconds < task.collectionRestMinSeconds) throw new Error('采集保护的最长休息时间不能小于最短休息时间')
      if (task.selectionMode === 'FORWARD_SUPPLY' && task.collectionMethod !== 'KEYWORD') {
        const hostname = new URL(task.sourceUrl).hostname
        const platformCode = task.supplyPlatforms[0] || '1688'
        if (!supplyPlatformDomains[platformCode].some(domain => hostname === domain || hostname.endsWith(`.${domain}`))) {
          throw new Error('链接与当前选择的供应链平台不一致，请检查后重试')
        }
      }
      const nextTask = await window.desktop.tasks.create(task)
      setActiveTask(nextTask)
      setCreated(true)
      await runPreview(nextTask)
    } catch (reason) {
      setError(readableError(reason,'任务创建失败'))
    } finally { taskSubmitRunning.current = false }
  }

  const runPreview = async (selectedTask = activeTask) => {
    if (!selectedTask || running) return
    setPage('tasks'); setError(''); setRunning(true)
    try {
      const result = await window.desktop.tasks.preview(selectedTask.id)
      setPreviewProducts(result.products)
      setPreviewSupplyProducts(result.supplyProducts)
      setPreviewSelectedUrls(new Set([...result.products, ...result.supplyProducts].map(item => item.url)))
      setPreviewQuery('')
      setPreviewOnlySelected(false)
    } catch (reason) { setError(readableError(reason,'预采集失败')) }
    finally { setRunning(false) }
  }

  const confirmPreview = async () => {
    if (!activeTask || running || !previewSelectedUrls.size) return
    setError(''); setRunning(true)
    try {
      await window.desktop.tasks.confirmPreview({ taskId:activeTask.id, selectedUrls:[...previewSelectedUrls] })
      const candidates = await readSharedCandidates()
      setProducts(candidates.products)
      setSupplyProducts(candidates.supplyProducts)
      setCandidateRuns(candidates.runs)
      setCandidateRecords(candidates.records)
      await window.desktop.workflow.counts().then(setWorkflowCounts)
    } catch (reason) { setError(readableError(reason,'正式采集失败')) }
    finally { setRunning(false) }
  }

  const togglePreviewItem = (url: string, source: 'MARKET'|'SUPPLY'|'PLUGIN') => {
    if (source === 'PLUGIN') { void removeBuiltInCollectorProduct(url); return }
    setPreviewSelectedUrls(current=>{const next=new Set(current);next.has(url)?next.delete(url):next.add(url);return next})
  }

  const startTask = async (selectedTask = activeTask) => {
    if (!selectedTask || running) return
    if (selectedTask.selectionMode === 'FORWARD_SUPPLY') {
      setPage('tasks'); setPlatform('1688'); setError(''); setRunning(true)
      try {
        await window.desktop.tasks.start(selectedTask.id)
        const candidates = await readSharedCandidates()
        setProducts(candidates.products)
        setSupplyProducts(candidates.supplyProducts)
        setCandidateRuns(candidates.runs)
        setCandidateRecords(candidates.records)
        if (candidates.products.length === 0 && candidates.supplyProducts.length > 0) { setCandidateArea('SUPPLY'); setCandidatePlatform(selectedTask.supplyPlatforms[0]||'1688') }
        await window.desktop.workflow.counts().then(setWorkflowCounts)
      } catch (reason) { setError(readableError(reason,'供应链采集失败')) }
      finally { setRunning(false) }
      return
    }
    setRunning(true); setError('')
    try {
      await window.desktop.tasks.start(selectedTask.id)
      const candidates = await readSharedCandidates()
      setProducts(candidates.products)
      setSupplyProducts(candidates.supplyProducts)
      setCandidateRuns(candidates.runs)
      setCandidateRecords(candidates.records)
      if (candidates.products.length === 0 && candidates.supplyProducts.length > 0) { setCandidateArea('SUPPLY'); setCandidatePlatform(selectedTask.supplyPlatforms[0]||'1688') }
      await window.desktop.workflow.counts().then(setWorkflowCounts)
    }
    catch (reason) { setError(readableError(reason,'采集执行失败')) }
    finally { setRunning(false) }
  }

  const navTargetName = (url: string) => (/gigab2b\.com/i.test(url) ? '大健云仓' : /1688\.com/i.test(url) ? '1688' : /ozon\.ru/i.test(url) ? 'Ozon' : '目标站点')

  const navigate = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    collectorAddressPushedUrl.current = address
    try { await window.desktop.browser.navigate(platform, address); markGigaSessionRestored(address) }
    catch (reason) {
      const raw = reason instanceof Error ? reason.message : String(reason)
      applySupplyNavError(raw, { platform, address })
    }
  }

  const retryNavigate = async () => {
    const target = navRetry
    if (!target) return
    setNavRetry(null); setError('')
    try { await window.desktop.browser.navigate(target.platform, target.address); markGigaSessionRestored(target.address) }
    catch (reason) {
      const raw = reason instanceof Error ? reason.message : String(reason)
      applySupplyNavError(raw, target)
    }
  }

  // 大健云仓页面再次打开成功即视为会话已恢复：收起失效提示与重登动作，把徽标翻回会话有效
  const markGigaSessionRestored = (address: string) => {
    if (!/gigab2b\.com/i.test(address)) return
    setGigaExpired(false)
    setSupplyActivation(prev => prev?.platformCode === 'GIGACLOUD' ? { ...prev, loginStatus:'ONLINE', message:'大健云仓会话已恢复', autoLoginAttempted:true } : prev)
  }

  // 导航失败统一落点：中文全文 + 重试入口
  const applySupplyNavError = (raw: string, target: { platform: Platform; address: string }) => {
    setNavRetry(target)
    setError(friendlySupplyError(raw, navTargetName(target.address)).text)
  }

  const switchPlatform = (next: Platform) => {
    setPlatform(next)
    const home = next === 'ozon' ? 'https://www.ozon.ru/' : 'https://www.1688.com/'
    setAddress(home)
    collectorAddressPushedUrl.current = home
  }

  const openProduct = (product: CollectedOzonProduct) => {
    setPage('tasks'); setPlatform('ozon')
    setTimeout(() => void window.desktop.browser.openTab('ozon', product.url, product.title).catch(reason => {
      setError(reason instanceof Error ? reason.message : 'Ozon 详情标签打开失败')
    }), 80)
  }

  const searchOn1688 = async (product: CollectedOzonProduct) => {
    await startComparison(product)
  }

  const openSupplyProduct = (product: Pick<CollectedSupplyProduct,'platformCode'|'url'|'title'>) => {
    const browserPlatform:Platform=product.platformCode==='1688'?'1688':'web'
    setPage('tasks'); setPlatform(browserPlatform)
    setTimeout(() => void window.desktop.browser.openTab(browserPlatform, product.url, product.title).catch(reason => {
      setError(reason instanceof Error ? reason.message : `${product.platformCode}详情打开失败`)
    }), 80)
  }

  // 正式入库卡片「原址 ↗」：与货盘卡同范式，复用对应平台会话打开原网址
  const openWarehouseInboundQueue = () => {
    setWarehouseHubTabRequest(prev => ({ tab: '入库处理', nonce: (prev?.nonce ?? 0) + 1 }))
    setPage('ai-hub-warehouse')
  }
  const openWarehouseSource = async (item: SupplyWarehouseProduct) => {
    const browserPlatform: Platform = item.warehouseCode === '1688' ? '1688' : 'web'
    // 先建标签再切页：tasks 页挂载即调 browser:show/state，标签不存在会抛「通用网页标签不存在」
    try {
      await window.desktop.browser.openTab(browserPlatform, item.sourceUrl, item.title)
    } catch (reason) {
      setError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason), item.warehouseCode === 'GIGACLOUD' ? '大健云仓' : '1688').text)
      return
    }
    setPage('tasks'); setPlatform(browserPlatform)
  }

  // 未登录提示的「去登录」：供应会话视图直接加载站内登录页，登录完回正式入库重试即可
  const openSupplySessionHome = async (warehouseCode: '1688' | 'GIGACLOUD') => {
    const url = warehouseCode === 'GIGACLOUD' ? 'https://www.gigab2b.com/' : 'https://www.1688.com/'
    try {
      await window.desktop.browser.openSupply(warehouseCode, url)
      setPage('tasks'); setPlatform('1688'); setSupplyGroup(warehouseCode); setActiveWarehouse(warehouseCode)
    } catch (reason) {
      setError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason), warehouseCode === 'GIGACLOUD' ? '大健云仓' : '1688').text)
    }
  }
  const openSupplyLogin = async (warehouseCode: '1688' | 'GIGACLOUD') => {
    const url = warehouseCode === 'GIGACLOUD'
      ? 'https://www.gigab2b.com/index.php?route=account/login'
      : 'https://login.1688.com/member/signin.htm'
    try {
      await window.desktop.browser.openSupply(warehouseCode, url)
      setPage('tasks'); setPlatform('1688'); setSupplyGroup(warehouseCode); setActiveWarehouse(warehouseCode)
    } catch (reason) {
      setError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason), warehouseCode === 'GIGACLOUD' ? '大健云仓' : '1688').text)
    }
  }

  // 行内单行区只放短摘要，完整文案与动作交给模态弹窗，避免截断后用户看不到入口
  const raiseSupplyError = (reason: unknown, warehouse: '1688' | 'GIGACLOUD', noticeId?: string): FriendlyError => {
    const friendly = friendlySupplyError(reason instanceof Error ? reason.message : String(reason), warehouse === 'GIGACLOUD' ? '大健云仓' : '1688')
    if (noticeId) reviewNotice(noticeId, friendly.brief)
    if (friendly.kind !== 'other') setSupplyErrorModal({ ...friendly, warehouse })
    return friendly
  }

  useEffect(() => {
    if (!supplyErrorModal) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setSupplyErrorModal(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [supplyErrorModal])

  const activateBrowserTab = (tab: BrowserTab) => {
    setPlatform(tab.platform)
    if(tab.group)setSupplyGroup(tab.group)
    void window.desktop.browser.switchTab(tab.id)
  }

  const createBrowserTab = async () => {
    setError('')
    try {
      await window.desktop.browser.newTab('web',supplyGroup||undefined)
      setPlatform('web')
      window.setTimeout(() => {
        setAddress('')
        addressInput.current?.focus()
        addressInput.current?.select()
      }, 120)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '新建浏览页失败') }
  }

  const priceInCny = (priceText: string) => {
    const rub = Number(priceText.replace(/[^\d]/g, ''))
    return Number.isFinite(rub) && rub > 0 ? `¥${(rub * task.exchangeRate).toFixed(2)}` : '价格待采集'
  }

  const selectMode = (mode: SelectionTaskDraft['selectionMode']) => {
    const forward = mode === 'FORWARD_SUPPLY'
    setTask(current=>({
      ...current,
      selectionMode: mode,
      collectionMethod: forward ? current.collectionMethod : 'KEYWORD',
      supplyPlatforms: current.supplyPlatforms.length ? current.supplyPlatforms : ['1688'],
      name: forward ? '供应链多平台采集任务' : 'Ozon 跨境平台采集任务'
    }))
    setPlatform(forward ? '1688' : 'ozon')
  }

  const selectSupplyPlatform = (code: SupplyPlatformCode, name: string) => {
    const requestId = ++supplyActivationRequest.current
    setTask(current=>({ ...current, ...protectionSettingsFor(code), selectionMode:'FORWARD_SUPPLY', supplyPlatforms: [code], name: `${name} 供应链采集任务`, selectionDimensions: platformSelectionDimensions[code].map(item=>item.code) }))
    setPage('tasks')
    setError('')
    if (code === '1688' || code === 'GIGACLOUD') {
      setSupplyGroup(code)
      setPlatform('1688')
      void window.desktop.browser.activateSupply(code).then(result => {
        if (supplyActivationRequest.current === requestId) setSupplyActivation(result)
      }).catch(reason => {
        if (supplyActivationRequest.current === requestId) setError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason), name).text)
      })
      return
    }
    setSupplyGroup(code)
    // 平台态不等整页加载：openTab 要等 loadURL 完成才 resolve，等它再切会让地址栏与占位一直停在旧站点
    setPlatform('web')
    const existing = browserTabs.find(tab => tab.generic && tab.title.includes(name))
    if (existing) {
      activateBrowserTab(existing)
      return
    }
    setTimeout(() => void window.desktop.browser.openTab('web', supplyPlatformUrls[code], `${name}采购`, code).catch(reason => {
      setError(reason instanceof Error ? reason.message : `${name} 网站打开失败`)
    }), 80)
  }

  const updateProtection=(changes:Partial<ProtectionSettings>)=>setTask(current=>{
    const next={...current,...changes}
    const platform=current.selectionMode==='FORWARD_SUPPLY'?(current.supplyPlatforms[0]||'1688'):current.marketplacePlatform
    const settings:ProtectionSettings={collectionProtectionEnabled:next.collectionProtectionEnabled,collectionProtectionMode:next.collectionProtectionMode,collectionBatchSize:next.collectionBatchSize,collectionRestMinSeconds:next.collectionRestMinSeconds,collectionRestMaxSeconds:next.collectionRestMaxSeconds,collectionMaxRunMinutes:next.collectionMaxRunMinutes,collectionAutoPause:next.collectionAutoPause}
    try { localStorage.setItem(`collection-protection:${platform}`,JSON.stringify(settings)) } catch { /* 使用当前会话配置 */ }
    return next
  })

  const selectProtectionMode=(mode:CollectionProtectionMode)=>updateProtection({collectionProtectionEnabled:true,collectionProtectionMode:mode,...protectionPresets[mode]})

  const useCurrentSupplyPage = () => {
    const platformCode=task.supplyPlatforms[0]||'1688'
    const currentUrl=state?.url||''
    let valid=false
    try { const hostname=new URL(currentUrl).hostname;valid=Boolean(currentUrl&&supplyPlatformDomains[platformCode]?.some(domain=>hostname===domain||hostname.endsWith(`.${domain}`))) } catch { valid=false }
    if (!valid) {
      setError('请先在右侧供应链浏览器中打开商品或类目页面')
      return
    }
    setTask({ ...task, sourceUrl: currentUrl })
    setError('')
  }

  const activeMarketplace = marketplacePlatforms.find(item => item.code === task.marketplacePlatform)
  const visibleMarketplaceAccounts = marketplaceAccounts.filter(item => item.platformCode === task.marketplacePlatform)
  const activeSupplyPlatform = supplyPlatformOptions.find(item => item.code === task.supplyPlatforms[0]) || (()=>{const meta=productWarehouses.find(item=>item.code===task.supplyPlatforms[0]);return meta?{code:meta.code,name:meta.name,ready:false}:undefined})() || supplyPlatformOptions[0]
  const isGigaCloudCollector = task.selectionMode === 'FORWARD_SUPPLY' && task.supplyPlatforms[0] === 'GIGACLOUD' && task.collectionMethod === 'KEYWORD'
  const activeFilterCount = task.selectionMode === 'FORWARD_SUPPLY'
    ? task.supplyPlatforms[0] === 'GIGACLOUD'
      ? Number(task.gigaSellerIndexFilter !== 'ANY') + Number(task.gigaReturnRateFilter !== 'ANY')
      : 2 + Number(task.onlyVerifiedSupplier)
    : 4
  const collectionCompleted=progress?.stage==='OZON_LIST_COMPLETED'||progress?.stage==='SUPPLY_LIST_COMPLETED'
  const regularPreviewItems=[...previewProducts.map(item=>({source:'MARKET' as const,...item,meta:item.brand||'Ozon 商品'})),...previewSupplyProducts.map(item=>({source:'SUPPLY' as const,...item,meta:[item.supplierName,item.salesText].filter(Boolean).join(' · ')||item.platformCode}))]
  const pluginPreviewItems=builtInCollectorProducts.map(item=>({source:'PLUGIN' as const,...item,meta:[item.sourceCategory?.status==='EXACT'?item.sourceCategory.pathNames.join(' / '):'类目待核实',item.supplierName,item.salesText].filter(Boolean).join(' · ')||'大健云仓'}))
  const allPreviewItems=pluginPreviewItems.length?pluginPreviewItems:regularPreviewItems
  const normalizedPreviewQuery=previewQuery.trim().toLocaleLowerCase()
  const visiblePreviewItems=allPreviewItems.filter(item=>(!normalizedPreviewQuery||`${item.title} ${item.productId} ${item.meta}`.toLocaleLowerCase().includes(normalizedPreviewQuery))&&(!previewOnlySelected||item.source==='PLUGIN'||previewSelectedUrls.has(item.url)))
  const previewSelectedCount=pluginPreviewItems.length||previewSelectedUrls.size
  const previewListRef=useRef<HTMLDivElement|null>(null)
  const previewPg=useListPagination(listPageSizeStorageKey('collect-tasks-preview'),[previewQuery,previewOnlySelected,activeTask?.id])
  const previewSlice=previewPg.paginate(visiblePreviewItems)
  const previewPageUrls=previewSlice.items.map(item=>item.url)
  const previewVisibleUrlsKey=visiblePreviewItems.map(item=>item.url).join('\n')
  useEffect(()=>{
    const allowed=new Set(previewVisibleUrlsKey?previewVisibleUrlsKey.split('\n'):[])
    setPreviewSelectedUrls(current=>{
      if([...current].every(url=>allowed.has(url)))return current
      return new Set([...current].filter(url=>allowed.has(url)))
    })
  },[previewVisibleUrlsKey])
  const hasPendingCollection=allPreviewItems.length>0&&previewSelectedCount>0
  const completedCollectorMessage=builtInCollectorMessage.startsWith('采集完成')?builtInCollectorMessage:''
  const collectionResultState=running?'running':error?'failed':progress?.stage==='PAUSED'?'paused':progress?.stage==='FAILED'?'failed':hasPendingCollection?'ready':completedCollectorMessage?'success':collectionCompleted&&(progress?.collected||0)<task.maxProducts?'partial':collectionCompleted?'success':'idle'
  const collectionResultText=running?(progress?.message||`正在采集 ${progress?.collected||0} / ${task.maxProducts}`):error?error:hasPendingCollection?'待确认正式采集':completedCollectorMessage||progress?.message||'尚未开始'
  const collectionResultIcon={idle:'●',ready:'→',running:'◉',success:'✓',partial:'!',paused:'⏸',failed:'×'}[collectionResultState]
  const collectionActionLabel=running?(progress?.stage==='CONFIRM_RUNNING'?'正在正式采集…':'正在预采集…'):allPreviewItems.length?`确认正式采集（${previewSelectedCount}）`:'开始预采集'
  const normalizedCandidateQuery = candidateQuery.trim().toLocaleLowerCase()
  const candidateAreaRuns = candidateRuns.filter(run => run.candidateArea === candidateArea)
  const candidateAreaRecords = candidateRecords.filter(record => record.candidateArea === candidateArea)
  const preferredSupplyKeys = new Set(selectionItems.filter(item => item.sourceArea === 'SUPPLY').map(item => `${item.platformCode}:${item.sourceUrl}`))
  const isPreferredSupply = (product: CollectedSupplyProduct) => preferredSupplyKeys.has(`${product.platformCode}:${product.url}`)
  const stockedSupplyKeys = new Set(warehouseProducts.map(item => `${item.warehouseCode}:${item.sourceUrl}`))
  const isStockedSupply = (product: CollectedSupplyProduct) => stockedSupplyKeys.has(`${product.platformCode}:${product.url}`)
  const gigaSharedPoolUrls = collectSharedPoolSourceUrls('GIGACLOUD', warehouseProducts, inboundQueueItems)
  const isExcludedSupply = (product: CollectedSupplyProduct) => isPreferredSupply(product) || isStockedSupply(product) || (product.platformCode==='GIGACLOUD' && gigaSharedPoolUrls.has(product.url.trim()))
  const preferredHiddenCandidateCount = supplyProducts.filter(product => !product.candidateDeletedAt && isExcludedSupply(product)).length
  const candidatePlatformOptions = candidateArea === 'SUPPLY'
    ? supplyPlatformOptions.map(option => ({ code: option.code, name: option.name, count: supplyProducts.filter(product => product.platformCode === option.code && (candidateStatus === 'DELETED' ? Boolean(product.candidateDeletedAt) : !product.candidateDeletedAt) && !isExcludedSupply(product)).length }))
    : (marketplacePlatforms.length ? marketplacePlatforms : [{ code: 'OZON' as MarketplacePlatformCode, name: 'Ozon / 欧众', homeUrl: '', defaultNetworkStrategy: 'LOCAL_DIRECT' as NetworkStrategy, collectorReady: true }]).map(option => ({ code: option.code, name: option.name, count: option.code === 'OZON' ? products.filter(product => candidateStatus === 'DELETED' ? Boolean(product.candidateDeletedAt) : !product.candidateDeletedAt).length : 0 }))
  const candidatePlatformRuns = candidateAreaRuns.filter(run => candidatePlatform === 'ALL' || run.platformCode === candidatePlatform)
  const methodName = (method: CollectionMethod) => method === 'KEYWORD' ? '关键词搜索' : method === 'PRODUCT_URL' ? '单链接采集' : '类目页采集'
  const provenanceMatches = (candidateKey: string) => {
    const records = candidateAreaRecords.filter(record => record.candidateKey === candidateKey)
    if (!records.length) return candidateMethod === 'ALL' && candidateRunId === 'ALL' && candidatePlatform === 'ALL'
    return records.some(record => (candidateMethod === 'ALL' || record.collectionMethod === candidateMethod) && (candidateRunId === 'ALL' || record.collectionRunId === candidateRunId) && (candidatePlatform === 'ALL' || record.platformCode === candidatePlatform))
  }
  const supplyCandidatePool = sortSupplyCandidatesByRecency(supplyProducts.filter(product => {
    const queryMatches = !normalizedCandidateQuery || `${product.title} ${product.productId} ${product.supplierName}`.toLocaleLowerCase().includes(normalizedCandidateQuery)
    const deletionMatches = candidateStatus === 'DELETED' ? Boolean(product.candidateDeletedAt) : !product.candidateDeletedAt
    return queryMatches && deletionMatches && !isExcludedSupply(product) && provenanceMatches(`${product.platformCode}:${product.url}`)
  }))
  const marketCandidatePool = products.filter(product => (candidateStatus === 'DELETED' ? Boolean(product.candidateDeletedAt) : !product.candidateDeletedAt) && (!normalizedCandidateQuery || `${product.title} ${product.productId} ${product.brand}`.toLocaleLowerCase().includes(normalizedCandidateQuery)) && provenanceMatches(`OZON:${product.url}`))
  const deletedCandidateCount = candidateArea === 'SUPPLY'
    ? supplyProducts.filter(product => Boolean(product.candidateDeletedAt) && !isExcludedSupply(product) && provenanceMatches(`${product.platformCode}:${product.url}`)).length
    : products.filter(product => Boolean(product.candidateDeletedAt) && provenanceMatches(`OZON:${product.url}`)).length
  const candidateCatalogPaths = (candidateArea === 'SUPPLY' ? supplyCandidatePool : marketCandidatePool).map(candidateCatalogPath)
  const candidateCategoryMatches = (product: CollectedSupplyProduct | CollectedOzonProduct) => {
    const catalog = candidateCatalogPath(product)
    return candidateCategory === 'ALL' || catalog.category === candidateCategory || catalog.subcategory === candidateCategory || catalog.tertiaryCategory === candidateCategory
  }
  const visibleSupplyCandidates = supplyCandidatePool.filter(candidateCategoryMatches)
  const visibleMarketCandidates = marketCandidatePool.filter(candidateCategoryMatches)
  const candidateMethodGroups = (['KEYWORD','PRODUCT_URL','CATEGORY_URL'] as CollectionMethod[]).map(method => {
    const runs = candidatePlatformRuns.filter(run => run.collectionMethod === method)
    const keys = new Set(candidateAreaRecords.filter(record => record.collectionMethod === method && (candidatePlatform === 'ALL' || record.platformCode === candidatePlatform)).map(record => record.candidateKey))
    return { method, runs, productCount: keys.size, selectedCount: runs.reduce((sum, run) => sum + run.selectedCount, 0) }
  }).filter(group => group.runs.length > 0)
  const candidateProvenance = (candidateKey: string) => candidateAreaRecords.filter(record => record.candidateKey === candidateKey)
  const visibleCandidateKeys = candidateArea === 'SUPPLY' ? visibleSupplyCandidates.map(product => `${product.platformCode}:${product.url}`) : visibleMarketCandidates.map(product => `OZON:${product.url}`)
  const candidateResetDeps = [candidateArea, candidateCategory, candidateQuery, candidateRunId, candidateMethod, candidateStatus, candidatePlatform, candidateView, activeWarehouse]
  const supplyCandidatePg = useListPagination(listPageSizeStorageKey('collect-candidates:SUPPLY'), candidateResetDeps)
  const marketCandidatePg = useListPagination(listPageSizeStorageKey('collect-candidates:MARKET'), candidateResetDeps)
  const supplyCandidateSlice = supplyCandidatePg.paginate(visibleSupplyCandidates)
  const marketCandidateSlice = marketCandidatePg.paginate(visibleMarketCandidates)
  const supplyCandidateGridRef = useRef<HTMLDivElement|null>(null)
  const marketCandidateGridRef = useRef<HTMLDivElement|null>(null)
  const candidatePageKeys = candidateArea === 'SUPPLY' ? supplyCandidateSlice.items.map(product => `${product.platformCode}:${product.url}`) : marketCandidateSlice.items.map(product => `OZON:${product.url}`)
  const visibleCandidateKeysJoined = visibleCandidateKeys.join('\n')
  useEffect(() => {
    const allowed = new Set(visibleCandidateKeysJoined ? visibleCandidateKeysJoined.split('\n') : [])
    setSelectedCandidateKeys(current => {
      if ([...current].every(key => allowed.has(key))) return current
      return new Set([...current].filter(key => allowed.has(key)))
    })
  }, [visibleCandidateKeysJoined, candidateArea])

  const applyCandidateWorkspace = (workspace: SharedCandidateView) => {
    setProducts(workspace.products)
    setSupplyProducts(workspace.supplyProducts)
    setCandidateRuns(workspace.runs)
    setCandidateRecords(workspace.records)
    setSupplySync(workspace.sync)
    setSelectedCandidateKeys(new Set())
    void window.desktop.browser.syncServerCollected(sharedCollectedUrls(workspace, 'GIGACLOUD')).catch(() => undefined)
    void window.desktop.workflow.counts().then(setWorkflowCounts)
  }

  const updateCandidates = async (action: 'delete' | 'restore' | 'purge', candidateKeys: string[]) => {
    if (!candidateKeys.length) return
    const prompt = action === 'delete' ? `确定将这 ${candidateKeys.length} 个商品移入已删除状态吗？` : action === 'restore' ? `确定恢复这 ${candidateKeys.length} 个商品吗？` : `确定永久删除选中的 ${candidateKeys.length} 个候选商品吗？\n\n候选商品及候选来源将从数据库物理删除，但保留最小收录指纹，防止相同商品再次采集。优选产品和正式入库数据不受影响。此操作不可恢复。`
    if (!window.confirm(prompt)) return
    setError('')
    try {
      const workspace = await runWithSessionRetry(token => window.desktop.candidates[action]({ orgId: sharedOrgId, candidateArea, candidateKeys }, token))
      applyCandidateWorkspace(workspace)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '候选商品操作失败') }
  }

  // 采集候选淘汰：原因对话框 → 写入淘汰记录（主进程内部完成候选软删）→ 刷新候选工作台
  const [eliminateCandidate, setEliminateCandidate] = useState<CollectedSupplyProduct | null>(null)
  const confirmEliminateCandidate = async (reason: string) => {
    const product = eliminateCandidate
    if (!product) return
    setEliminateCandidate(null)
    setError('')
    try {
      await runWithSessionRetry(token => window.desktop.eliminations.eliminate(sharedOrgId, { origin: 'CANDIDATE', url: product.url, platformCode: product.platformCode, productId: product.productId, title: product.title, imageUrl: product.imageUrl || '', priceText: product.priceText || '', reason, operator: operatorLabel }, token))
      applyCandidateWorkspace(await readSharedCandidates())
    } catch (reasonError) { setError(reasonError instanceof Error ? reasonError.message : '淘汰失败') }
  }

  // 淘汰产品页重新启用会回滚原记录决策：同步刷新优选/候选内存态，避免返回旧页看到陈旧状态
  const refreshSelectionAndCandidates = async () => {
    setSelectionItems(await loadSharedSelections())
    applyCandidateWorkspace(await readSharedCandidates())
  }

  const toggleCandidateSelection = (candidateKey: string) => setSelectedCandidateKeys(current => {
    const next = new Set(current)
    if (next.has(candidateKey)) next.delete(candidateKey); else next.add(candidateKey)
    return next
  })

  const [rereadingCandidateKeys, setRereadingCandidateKeys] = useState<Set<string>>(new Set())
  // 优选/入库卡回联候选原记录：url 精确优先，productId 二级键防归一差异
  const supplyByUrl = new Map(supplyProducts.map(item => [item.url, item] as const))
  const supplyByProductId = new Map(supplyProducts.filter(item => item.productId).map(item => [item.productId, item] as const))
  const joinSupply = (url: string, productId?: string) => supplyByUrl.get(url) || (productId ? supplyByProductId.get(productId) : undefined)
  // 选品得分快照：入库/下架卡徽标与优选阶段同口径（候选活记录被重采或清除后仍保留审批时所见的分）
  const selectionScoreById = new Map(selectionItems.map(item => [item.id, item.score] as const))
  const candidateSourceText = (url: string) => {
    const joined = joinSupply(url)
    const source = candidateProvenance(`${joined?.platformCode || 'GIGACLOUD'}:${url}`)[0]
    return source ? `${methodName(source.collectionMethod)} · ${source.sourceEntry}` : '采集来源待补充'
  }
  const rereadSource = async (platformCode: string, url: string) => {
    const candidateKey = `${platformCode}:${url}`
    setRereadingCandidateKeys(current => new Set(current).add(candidateKey))
    try {
      await runWithSessionRetry(token => window.desktop.candidates.reread({ orgId: sharedOrgId, platformCode, url }, token))
      const [active, delisted] = await Promise.all([
        loadSharedWarehouse(),
        loadSharedDelisted()
      ])
      setWarehouseProducts(active)
      setDelistedWarehouseProducts(delisted)
      await refreshSelectionAndCandidates()
    } catch (reason) {
      const friendly = friendlySupplyError(reason instanceof Error ? reason.message : String(reason), platformCode === 'GIGACLOUD' ? '大健云仓' : '1688')
      if (friendly.kind === 'other') window.alert(friendly.text)
      else setSupplyErrorModal({ ...friendly, warehouse: platformCode === 'GIGACLOUD' ? 'GIGACLOUD' : '1688' })
    } finally {
      setRereadingCandidateKeys(current => { const next = new Set(current); next.delete(candidateKey); return next })
    }
  }
  const rereadCandidate = (product: CollectedSupplyProduct) => void rereadSource(product.platformCode, product.url)
  // 优选入链闸口：大健云仓红框五要素未读全时拦截，模态列缺失项并给「重读数据」动作
  const [factsGate, setFactsGate] = useState<{ product: CollectedSupplyProduct; missing: string[] } | null>(null)
  const preferSupplyCandidate = (product: CollectedSupplyProduct) => {
    const missing = missingCandidateFacts({
      platformCode: product.platformCode,
      priceText: product.priceText,
      shippingFeeText: product.shippingFeeText,
      sellableInventory: product.sellableInventory,
      salesText: product.salesText,
      exactCatalog: Boolean(exactSupplyCatalog(product)),
      gigaIndex: inferCandidateGigaIndex(product),
      gigaIndexText: product.gigaIndexText
    })
    if (missing.length) { setFactsGate({ product, missing }); return }
    void importCandidate('SUPPLY', product)
  }
  // 正式入库卡「重读数据」：无回联候选时也能按仓库行源址补采（物流费/GIGA/库存等）
  const rereadWarehouseSource = (item: SupplyWarehouseProduct) => void rereadSource(item.warehouseCode, item.sourceUrl)

  // 优选+正式入库缺值小批限速重读：URL 去重串行限速，遇登录失效/安全验证立即停止剩余批次并引导去大健云仓采集会话/对应供应视图处理
  const [batchRereadMissingBusy, setBatchRereadMissingBusy] = useState(false)
  const batchRereadMissingFacts = async (warehouseCode: 'GIGACLOUD' | '1688') => {
    if (batchRereadMissingBusy) return
    setBatchRereadMissingBusy(true)
    try {
      const hasMissing = (url: string, productId?: string, own?: Partial<CollectedSupplyProduct>) => {
        const merged = mergeSupplyDisplayFacts(own, joinSupply(url, productId))
        return !firstNonEmptyText(merged.shippingFeeText) || merged.gigaIndex === undefined || merged.gigaIndex === null
      }
      const urls: string[] = []
      for (const item of selectionItems.filter(entry => entry.platformCode === warehouseCode && entry.decision !== 'APPROVED' && entry.decision !== 'REJECTED')) {
        if (hasMissing(item.sourceUrl, item.productId, item.sourceFacts) && !urls.includes(item.sourceUrl)) urls.push(item.sourceUrl)
      }
      for (const item of warehouseProducts.filter(entry => entry.warehouseCode === warehouseCode)) {
        if (hasMissing(item.sourceUrl, item.productId, item.sourceFacts) && !urls.includes(item.sourceUrl)) urls.push(item.sourceUrl)
      }
      if (!urls.length) {
        window.alert('当前优选与正式入库的物流费/GIGA Index 均已齐全，无需补采。')
        return
      }
      const name = warehouseCode === 'GIGACLOUD' ? '大健云仓' : '1688'
      const summary = await runPacedBatchReread(
        urls,
        url => runWithSessionRetry(token => window.desktop.candidates.reread({ orgId: sharedOrgId, platformCode: warehouseCode, url }, token)),
        { itemDelayMs: 4000, batchSize: 3, batchDelayMs: 9000 }
      )
      const [active, delisted] = await Promise.all([loadSharedWarehouse(), loadSharedDelisted()])
      setWarehouseProducts(active)
      setDelistedWarehouseProducts(delisted)
      await refreshSelectionAndCandidates()
      if (summary.stoppedByRiskControl) {
        const friendly = friendlySupplyError(summary.stopReason, name)
        setSupplyErrorModal({ ...friendly, text: `${friendly.text}（本轮共 ${summary.total} 条：成功 ${summary.succeeded} 条，风控停止后剩余 ${summary.remaining} 条未执行）`, warehouse: warehouseCode })
      } else {
        window.alert(`缺值小批重读完成：共 ${summary.total} 条，成功 ${summary.succeeded} 条，失败 ${summary.failed} 条，数据已刷新。`)
      }
    } finally {
      setBatchRereadMissingBusy(false)
    }
  }

  const activateMarketplace = async (platformCode: MarketplacePlatformCode, accountId: string, strategy: NetworkStrategy) => {
    setTask(current => ({ ...current, ...protectionSettingsFor(platformCode), selectionMode:'REVERSE_MARKET', collectionMethod:'KEYWORD', marketplacePlatform: platformCode, marketplaceAccountId: accountId, networkStrategy: strategy, name: `${marketplacePlatforms.find(item => item.code === platformCode)?.name || platformCode} 砚都跨境任务` }))
    setPage('tasks'); setPlatform('ozon'); setError('')
    try { await window.desktop.marketplace.activate(platformCode, accountId, strategy) }
    catch (reason) { setError(reason instanceof Error ? reason.message : '跨境平台浏览器打开失败') }
  }

  const selectMarketplace = async (platformCode: MarketplacePlatformCode) => {
    const profile = marketplacePlatforms.find(item => item.code === platformCode)
    if (!profile) return
    let account = marketplaceAccounts.find(item => item.platformCode === platformCode)
    if (!account) {
      account = await window.desktop.marketplace.addAccount(platformCode, `${profile.name} 采集账号1`)
      setMarketplaceAccounts(current => [...current, account!])
    }
    await activateMarketplace(platformCode, account.id, account.networkStrategy)
  }

  const addMarketplaceAccount = async () => {
    const name = window.prompt('请输入新采集账号名称')?.trim()
    if (!name) return
    try {
      const account = await window.desktop.marketplace.addAccount(task.marketplacePlatform, name)
      setMarketplaceAccounts(current => [...current, account])
      await activateMarketplace(task.marketplacePlatform, account.id, account.networkStrategy)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '新增账号失败') }
  }

  const activateProductWarehouse = async(code:ProductWarehouseCode,nextPage:AppPage='tasks')=>{
    const homeUrl=palletHomeUrls[code]
    if(homeUrl){
      const homeName=productWarehouses.find(item=>item.code===code)?.name??code
      setPage('tasks'); setPlatform('web'); setSupplyGroup(code); setActiveWarehouse(code)
      setTask(current=>({ ...current, ...protectionSettingsFor(code), selectionMode:'FORWARD_SUPPLY', supplyPlatforms:[code as unknown as SupplyPlatformCode], name:`${homeName} 供应链采集任务`, selectionDimensions:(platformSelectionDimensions[code]||[]).map(item=>item.code) }))
      const existing=browserTabs.find(tab=>tab.group===code)
      if(existing){ activateBrowserTab(existing); return }
      setTimeout(() => void window.desktop.browser.openTab('web',homeUrl,homeName,code).catch(reason => {
        setError(reason instanceof Error ? reason.message : `${homeName}打开失败`)
      }), 80)
      return
    }
    supplyActivationRequest.current += 1
    setActiveWarehouse(code)
    setCandidateRunId('ALL');setCandidateMethod('ALL');setCandidateStatus('ALL');setCandidateCategory('ALL');setCandidateBatchMode(false);setSelectedCandidateKeys(new Set())
    if(code==='1688'||code==='GIGACLOUD'){
      setCandidateArea('SUPPLY');setCandidatePlatform(code)
      selectMode('FORWARD_SUPPLY')
      selectSupplyPlatform(code,code==='1688'?'1688':'大健云仓')
    }else{
      setCandidateArea('MARKET');setCandidatePlatform(code)
      selectMode('REVERSE_MARKET')
      // QUFENXIAO/KJDS 等 SUPPLY 新平台经 palletHomeUrls 提前返回，运行期不会进入此分支
      if(code==='ALIEXPRESS'||code==='OZON') await selectMarketplace(code)
    }
    setPage(nextPage)
  }

  const openWarehouseCandidates=(code:ProductWarehouseCode)=>{
    setActiveWarehouse(code)
    setCandidateRunId('ALL');setCandidateMethod('ALL');setCandidateStatus('ALL');setCandidateCategory('ALL');setCandidateBatchMode(false);setSelectedCandidateKeys(new Set())
    setCandidateArea(code==='1688'||code==='GIGACLOUD'?'SUPPLY':'MARKET')
    setCandidatePlatform(code)
    setPage('ozon')
  }

  const translateBrowserPage = async (mode: BrowserTranslationMode, silent = false) => {
    if (translationRunning.current) return
    translationRunning.current = true
    if (!silent) setTranslating(true)
    try {
      const status = await window.desktop.browser.translate(mode)
      setTranslationCount(current => current + status.translated)
      setTranslationActive(true)
      setTranslationMode(mode)
      setTranslationKeyMissing(false)
    } catch (reason) {
      setTranslationKeyMissing(isBailianKeyMissing(reason))
      if (!silent) setError(describeTranslateError(reason))
    } finally {
      translationRunning.current = false
      if (!silent) setTranslating(false)
    }
  }

  const restoreBrowserTranslation = async () => {
    await window.desktop.browser.restoreTranslation()
    setTranslationActive(false)
    setTranslationCount(0)
    setTranslationMenuOpen(false)
  }

  const startBuiltInCollector = async () => {
    setError('')
    setBuiltInCollectorMessage('')
    try {
      const state = await window.desktop.browser.startCollector()
      setBuiltInCollectorActive(state.active)
      setBuiltInCollectorProducts(state.products)
      setBuiltInCollectorRecognized(state.recognizedCount)
      setBuiltInCollectorMessage(state.recognizedCount ? `当前页已识别 ${state.recognizedCount} 个商品，请点击图片右上角的“采集”` : '当前页面暂未识别到商品，可继续浏览大健云仓')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '无法开启商品选择模式') }
  }

  const removeBuiltInCollectorProduct = async (url: string) => {
    const state = await window.desktop.browser.removeCollectorProduct(url)
    setBuiltInCollectorProducts(state.products)
    setBuiltInCollectorRecognized(state.recognizedCount)
  }

  // 共享候选轮询读取：刷新 SUPPLY 列表、同步状态与红勾，保留用户当前勾选；失败保留现有视图
  const refreshSharedWorkflow = async () => {
    const [sel, wh, cmp] = await Promise.allSettled([loadSharedSelections(), loadSharedWarehouse(), loadSharedComparisons()])
    if (sel.status === 'fulfilled') setSelectionItems(sel.value)
    if (wh.status === 'fulfilled') setWarehouseProducts(wh.value)
    if (cmp.status === 'fulfilled') setComparisons(cmp.value)
    void loadSharedInboundQueue().then(setInboundQueueItems).catch(() => undefined)
  }
  const readSharedCandidateView = async () => {
    const workspace = await runWithSessionRetry(token => window.desktop.candidates.sync(sharedOrgId, token))
    setProducts(workspace.products)
    setSupplyProducts(workspace.supplyProducts)
    setCandidateRuns(workspace.runs)
    setCandidateRecords(workspace.records)
    setSupplySync(workspace.sync)
    await window.desktop.browser.syncServerCollected(sharedCollectedUrls(workspace, 'GIGACLOUD')).catch(() => undefined)
    await refreshSharedWorkflow()
  }
  // 组织切换：先清空旧组织 SUPPLY 与红勾，再按固定 60 秒轮询新组织（不依赖采集器开关）
  useEffect(() => {
    setSupplyProducts([])
    setSelectedCandidateKeys(new Set())
    void window.desktop.browser.syncServerCollected([]).catch(() => undefined)
    if (!sharedOrgId) { setSupplySync({ status: 'SIGNED_OUT', pendingCount: 0, lastSyncedAt: null, message: '登录后查看共享候选' }); return }
    return startSharedCandidatePolling(readSharedCandidateView, { intervalMs: 60_000, enabled: true })
  }, [sharedOrgId])
  // 历史工作流登录自动迁移：本机历史优选/入库一次性保真合并进组织共享（仅新增、不覆盖既有共享数据）。
  // 先 dryRun 取只读 diff，弹确认框经用户确认后才写生产；本地标记保证每组织只提示一次（取消则下次登录再试）。
  const [historyMigration, setHistoryMigration] = useState<{ history: WorkflowHistoryExport; preview: WorkflowMigrationResult } | null>(null)
  const [historyMigrationBusy, setHistoryMigrationBusy] = useState(false)
  const [historyMigrationNotice, setHistoryMigrationNotice] = useState('')
  useEffect(() => {
    if (!sharedOrgId) return
    const flagKey = `yd.workflowHistoryMigrated:v2:${sharedOrgId}`
    let cancelled = false
    void (async () => {
      try {
        if (localStorage.getItem(flagKey)) return
        const history = await window.desktop.workflow.exportLocalHistory()
        if (!history.selections.length && !history.warehouse.length && !history.inbound.length && !(history.eliminations?.length)) { localStorage.setItem(flagKey, '1'); return }
        const preview = await runWithSessionRetry(token => window.desktop.workflow.migrateHistory(sharedOrgId, token, history, true))
        if (cancelled) return
        if (!preview.selToCreate && !preview.whToCreate && !preview.inboundToCreate && !(preview.elimToCreate ?? 0)) { localStorage.setItem(flagKey, '1'); return }
        setHistoryMigration({ history, preview })
      } catch { /* 预览失败不打断登录，下次登录再试 */ }
    })()
    return () => { cancelled = true }
  }, [sharedOrgId])
  useEffect(() => {
    if (!historyMigrationNotice) return
    const timer = window.setTimeout(() => setHistoryMigrationNotice(''), 6000)
    return () => window.clearTimeout(timer)
  }, [historyMigrationNotice])
  const confirmHistoryMigration = async () => {
    if (!historyMigration || historyMigrationBusy) return
    setHistoryMigrationBusy(true)
    try {
      const result = await runWithSessionRetry(token => window.desktop.workflow.migrateHistory(sharedOrgId, token, historyMigration.history, false))
      localStorage.setItem(`yd.workflowHistoryMigrated:v2:${sharedOrgId}`, '1')
      setHistoryMigration(null)
      setHistoryMigrationNotice(`已合并 ${result.selCreated} 条优选、${result.whCreated} 条入库、${result.inboundCreated} 条队列、${result.elimCreated ?? 0} 条淘汰到组织共享`)
      await refreshSharedWorkflow()
    } catch (reason) {
      setHistoryMigrationNotice(reason instanceof Error ? reason.message : '合并失败，请稍后重试')
    } finally {
      setHistoryMigrationBusy(false)
    }
  }
  const syncSharedCandidates = () => {
    if (!sharedOrgId) return Promise.resolve()
    return runWithSessionRetry(token => supplySync.status === 'BLOCKED'
      ? window.desktop.candidates.retry(sharedOrgId, token)
      : window.desktop.candidates.sync(sharedOrgId, token)
    ).then(applyCandidateWorkspace).catch(reason => setError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason)).text))
  }
  const confirmBuiltInCollector = async () => {
    if (!builtInCollectorProducts.length || builtInCollectorConfirming) return
    setBuiltInCollectorConfirming(true)
    setError('')
    try {
      const result = await runWithSessionRetry(token => window.desktop.browser.confirmCollector(sharedOrgId, token))
      applyCandidateWorkspace(await readSharedCandidates())
      setCandidateArea('SUPPLY')
      setCandidatePlatform('GIGACLOUD')
      const collectorState = await window.desktop.browser.startCollector()
      setBuiltInCollectorActive(collectorState.active)
      setBuiltInCollectorProducts(collectorState.products)
      setBuiltInCollectorRecognized(collectorState.recognizedCount)
      const duplicateDetail=result.duplicates.slice(0,6).map(item=>`${item.productId||'无ID'}：${item.message}`).join('；')
      setBuiltInCollectorMessage(`采集完成：新增 ${result.imported} 个，阻止重复 ${result.blocked} 个；候选总数 ${result.total} 个${duplicateDetail?`。${duplicateDetail}`:''}`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : '确认采集失败') }
    finally { setBuiltInCollectorConfirming(false) }
  }

  const importCandidate = async (sourceArea: CandidateArea, product: CollectedOzonProduct | CollectedSupplyProduct) => {
    setError('')
    try {
      const catalog = sourceArea === 'SUPPLY' ? supplyCatalog(product as CollectedSupplyProduct) : { ...inferCatalog(product.title), tertiaryCategory:'待细分' }
      const imported = await runWithSessionRetry(token => window.desktop.selections.import(sharedOrgId, { sourceArea, product, ...catalog }, token))
      setSelectionItems(current => [imported, ...current.filter(item => item.id !== imported.id)])
      await window.desktop.workflow.counts().then(setWorkflowCounts)
      setPage('comparison')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '加入AI选品失败') }
  }

  const returnSelectionToCandidates = async (item: SelectionCatalogItem) => {
    setError('')
    try {
      await runWithSessionRetry(token => window.desktop.selections.returnToCandidates(sharedOrgId, item.id, token))
      setSelectionItems(current => current.filter(entry => entry.id !== item.id))
      await window.desktop.workflow.counts().then(setWorkflowCounts)
    } catch (reason) { setError(reason instanceof Error ? reason.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : '返回AI候选失败') }
  }

  const startComparison = async (product: CollectedOzonProduct) => {
    setError('')
    try {
      const record = await runWithSessionRetry(token => window.desktop.comparisons.import(sharedOrgId, { product }, token))
      setComparisons(current => [record,...current.filter(item=>item.id!==record.id)])
      await window.desktop.workflow.counts().then(setWorkflowCounts)
      setPage('sourcing')
    } catch (reason) { setError(reason instanceof Error ? reason.message : '发起比价失败') }
  }

  const selectionModulePages: AppPage[] = ['warehouse-dashboard','tasks','ozon','sourcing','comparison','eliminated','review','catalog']
  const inSelectionModule = selectionModulePages.includes(page)
  const activeWarehouseProfile=productWarehouses.find(item=>item.code===activeWarehouse)!
  // 进入采集候选自愈：供应仓且跨境方无数据时纠正停留在跨境侧的空态（默认 area=MARKET 残留）
  useEffect(() => {
    if (!shouldForceSupplyAreaOnEnter(page, activeWarehouseProfile.kind, candidateArea, products.length)) return
    setCandidateArea('SUPPLY')
    if (activeWarehouse === '1688' || activeWarehouse === 'GIGACLOUD') setCandidatePlatform(activeWarehouse)
  }, [page, activeWarehouseProfile.kind, candidateArea, products.length, activeWarehouse])
  const warehouseSelectionItems=selectionItems.filter(item=>item.platformCode===activeWarehouse)
  const activeSelectionItems=warehouseSelectionItems.filter(item=>item.decision!=='APPROVED'&&item.decision!=='REJECTED')
  const warehouseComparisons=activeWarehouse==='OZON'?comparisons:[]
  const warehouseCount=(code:ProductWarehouseCode)=>code==='GIGACLOUD'
    ? mergeSharedPoolReviewRows(code, warehouseProducts, inboundQueueItems).length
    : code==='1688'
      ? warehouseProducts.filter(item=>item.warehouseCode===code).length
      : selectionItems.filter(item=>item.platformCode===code&&item.decision==='APPROVED').length
  const warehouseCandidateCount=(code:ProductWarehouseCode)=>code==='1688'||code==='GIGACLOUD'
    ? supplyProducts.filter(item=>item.platformCode===code&&!item.candidateDeletedAt&&!isExcludedSupply(item)).length
    : code==='OZON'?products.filter(item=>!item.candidateDeletedAt).length:0
  const warehouseSelectedCount=(code:ProductWarehouseCode)=>selectionItems.filter(item=>item.platformCode===code&&item.decision==='APPROVED').length
  const warehouseComparedCount=(code:ProductWarehouseCode)=>code==='OZON'?comparisons.length:0
  const warehouseLastRun=(code:ProductWarehouseCode)=>candidateRuns.find(run=>run.platformCode===code)
  const dashboardToday=new Date().toISOString().slice(0,10)
  const dashboardTodayNew=candidateRuns.filter(run=>run.completedAt?.slice(0,10)===dashboardToday).reduce((sum,run)=>sum+run.newCount,0)
  const dashboardCandidateTotal=warehouseCandidateCount('1688')+warehouseCandidateCount('GIGACLOUD')+warehouseCandidateCount('OZON')
  const dashboardSelectedTotal=selectionItems.filter(item=>item.decision==='APPROVED').length
  const recentDashboardRuns=[...candidateRuns].sort((a,b)=>b.startedAt.localeCompare(a.startedAt)).slice(0,6)
  const mergeWarehouseSelections=(next:SelectionCatalogItem[])=>setSelectionItems(current=>[...current.filter(item=>item.platformCode!==activeWarehouse),...next])

  return <div className={`app-shell${collectContentFullscreenActive?' collect-content-fullscreen':''}`}>
    <UpdateStatusPill />
    <DevRuleModal open={devRuleModalOpen} pageKey={activeDevRuleKey} pageLabel={activeDevRuleKey?DEV_RULE_REGISTRY[activeDevRuleKey]?.label??'':''} markdown={devRuleContent} loading={devRuleLoading} error={devRuleError} onSaveSection={saveDevRuleSection} onAppend={appendDevRule} onOptimize={optimizeDevRule} onReload={()=>{if(activeDevRuleKey)void loadDevRule(activeDevRuleKey)}} onClose={()=>{setDevRuleScopeChoice(null);setPinnedDevRuleKey(null);setDevRuleModalOpen(false)}} ruleOptions={devRuleScopeOptions} onPageKeyChange={devRuleScopeOptions?handleDevRuleScopeChange:undefined} />
    {updateHint && <div className="update-pill update-pill--info" role="status" aria-live="polite">
      <span>{updateHint}</span>
      <button type="button" className="update-pill-close" aria-label="关闭提示" onClick={() => setUpdateHint('')}>×</button>
    </div>}
    <div className="app-titlebar" role="banner">
      <div className="app-titlebar-left">
        <strong className="app-titlebar-title">砚都跨境</strong>
        {profile && <span className="operator-chip" title={`当前操作账号：${profile.name}（${profile.email}）`}>👤 {profile.name}</span>}
        {mainStamp && <span className={mainStamp.version !== mainStamp.installedVersion ? 'version-chip version-chip--mismatch' : 'version-chip'} title={`运行构建 v${mainStamp.version}${mainStamp.hot ? '（热更）' : '（内置）'} · ${formatStampLocal(mainStamp.builtAt)}｜安装基线 v${mainStamp.installedVersion}${mainStamp.installedBuiltAt ? ` · ${formatStampLocal(mainStamp.installedBuiltAt)}` : ''}`}>v{mainStamp.version}{versionBaselineSuffix(mainStamp.version, mainStamp.installedVersion)}</span>}
        <button type="button" className="ip-chip" title={publicIp ? `${publicIp.ip} · ${publicIp.country}${publicIp.isVpn ? ' (VPN)' : ''} · 点击刷新` : '点击查询出口 IP'} disabled={publicIpLoading} onClick={() => refreshPublicIp()}>
          {publicIpLoading ? '⏳' : publicIp ? `🌐 ${publicIp.ip.includes(':') ? 'IPv6 网络' : publicIp.ip} · ${publicIp.country}${publicIp.isVpn ? ' (VPN)' : ''}` : '🌐 未知'}
        </button>
        <span className="build-stamp" title={`渲染包构建 ${__BUILD_STAMP__}${mainStamp ? ` · 主进程构建 ${formatStampLocal(mainStamp.builtAt)} v${mainStamp.version}` : ' · 主进程水印缺失（旧主进程）'}`}>{formatClock(now)}</span>
      </div>
      <div className="app-titlebar-actions">
        {browserSurface&&<BrowserFullscreenToggle fullscreen={browserFullscreen} onToggle={()=>setBrowserFullscreen(value=>!value)} />}
        {isCollectContentFullscreenPage(page)&&<BrowserFullscreenToggle fullscreen={collectContentFullscreenActive} onToggle={()=>setCollectContentFullscreen(value=>!value)} title={collectContentFullscreenActive?'恢复原来界面':'内容区铺满顶栏以下区域（隐藏主导航与左目录）'} />}
        <TitlebarPanelToggle />
        <button type="button" title="刷新当前界面（先检查新版本：有新版本走更新流并保留当前页）" disabled={refreshBusy} onClick={() => void runTitlebarRefresh()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>{refreshBusy ? '检查中…' : '刷新'}
        </button>
        <div className="titlebar-theme-wrap">
          <button type="button" title="主题" aria-haspopup="menu" aria-expanded={themeMenuOpen} onClick={()=>setThemeMenuOpen(value=>!value)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/></svg>主题
          </button>
          {themeMenuOpen&&<>
            <div className="titlebar-menu-backdrop" onClick={()=>setThemeMenuOpen(false)}/>
            <div className="titlebar-theme-menu" role="menu" aria-label="主题">
              {themeMenuOptions.map(item=><button key={item.id} type="button" role="menuitemradio" aria-checked={appTheme===item.id} className={appTheme===item.id?'active':''} onClick={()=>{setAppTheme(item.id);setThemeMenuOpen(false)}}>{item.icon}{item.label}{appTheme===item.id&&<span className="check">✓</span>}</button>)}
            </div>
          </>}
        </div>
        <button type="button" title="设置" onClick={() => setPage('system-admin')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>设置
        </button>
        {profile?.isOwner&&<button type="button" title="开发规则" onClick={()=>setDevRuleModalOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>开发规则</button>}
        <button type="button" title="退出登录" onClick={()=>void signOut()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>退出
        </button>
        <WindowTitleControls />
      </div>
    </div>
    <aside className="sidebar">
      <nav>
        {aiModuleNav.filter(item=>!item.hidden).filter(item=>item.page==='ai-hub-warehouse'?pageAllowed(item.page):canMenu(item.perm)).map(item=><NavButton key={item.page} label={item.label} icon={item.icon} active={sectionOfPage(page)===item.page} onClick={()=>{
          setPage(resolveSectionTarget(item.page,sectionMemoryRef.current,candidate=>pageAllowed(candidate as AppPage)) as AppPage)
        }} />)}
      </nav>
      {profile?.isOwner&&<button type="button" className="sidebar-dev-rule-entry" title="APP 总开发规则" onClick={()=>{setDevRuleScopeChoice(null);setPinnedDevRuleKey('app-global');setDevRuleModalOpen(true)}}><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg></span><span className="nav-label">开发规则</span></button>}
    </aside>

    <main>
      {/* 阶段 3.9：RAGFlow → MaxKB 30 天迁移公告 banner（截止 2026-09-23 隐藏） */}
      <MigrationBanner />
      {/* 导航功能统一直接渲染工作区，不使用占用顶部空间的全局页面头部。 */}
      {alive('ebay')&&<PageFrame show={page==='ebay'}>{pageAllowed('ebay')&&<EbayPlatformWorkspace active={page==='ebay'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} initialTab={ebayEntryTab} onOpenMyPallet={()=>setPage('ai-hub-my-pallet')} onOpenAmazonDataSource={()=>setPage('amazon-data-source')} onOpenLlmKeys={()=>setPage('llm-keys')} onDevRuleContextChange={setEbayRuleLocation}/>}</PageFrame>}
      {alive('ebay-search-collect')&&<PageFrame show={page==='ebay-search-collect'}>{pageAllowed('ebay-search-collect')&&<EbayPlatformWorkspace browserOnly workspace="search-collect" active={page==='ebay-search-collect'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} initialTab="browser"/>}</PageFrame>}
      {alive('ie-browser')&&<PageFrame show={page==='ie-browser'}>{canMenu('menu.ie-browser')&&<IEBrowserPanel active={page==='ie-browser'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} onDevRuleTabChange={setIeBrowserNavRuleTab}/>}</PageFrame>}
      {page==='ai-crossborder'&&canMenu('menu.crossborder')&&<section className="ai-crossborder-page">
        <div className="ai-crossborder-header"><h2>AI跨境</h2><p>7大跨境电商平台智能运营中心</p></div>
        <div className="ai-crossborder-grid">
          {[
            {name:'Amazon',sub:'',color:'#FF9900',icon:<svg viewBox="0 0 64 30" fill="none"><text x="32" y="15" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="700" fontSize="14" fill="#232F3E">amazon</text><path d="M15 21c8 5 26 5 34 0" stroke="#FF9900" strokeWidth="2.4" strokeLinecap="round"/><path d="M46 19.5c2.2 1.3 3 2.6 2.4 4" stroke="#FF9900" strokeWidth="2" strokeLinecap="round"/></svg>},
            {name:'eBay',sub:'',color:'#E53238',icon:<svg viewBox="0 0 52 24" fill="none"><text x="26" y="17" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="700" fontSize="16"><tspan fill="#E53238">e</tspan><tspan fill="#0064D2">b</tspan><tspan fill="#F5AF02">a</tspan><tspan fill="#86B817">y</tspan></text></svg>},
            {name:'Ozon',sub:'',color:'#005BFF',icon:<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.5" fill="#005BFF"/><path d="M7.5 9.5a5.5 5.5 0 015-3" stroke="#8FBBFF" strokeWidth="2" strokeLinecap="round"/></svg>},
            {name:'Temu',sub:'',color:'#FB7701',icon:<svg viewBox="0 0 24 24" fill="none"><path d="M5.5 8.5h13L17 20H7L5.5 8.5z" fill="#FB7701"/><path d="M9 8.5V7a3 3 0 016 0v1.5" stroke="#FB7701" strokeWidth="2" strokeLinecap="round"/><path d="M9.5 13h5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/></svg>},
            {name:'TikTok',sub:'',color:'#010101',icon:<svg viewBox="0 0 24 24" fill="none"><path d="M14 4v10.5a3.5 3.5 0 11-3-3.46" stroke="#25F4EE" strokeWidth="2.2" strokeLinecap="round" transform="translate(-0.9,0.9)"/><path d="M14 4v10.5a3.5 3.5 0 11-3-3.46" stroke="#FE2C55" strokeWidth="2.2" strokeLinecap="round" transform="translate(0.9,-0.9)"/><path d="M14 4v10.5a3.5 3.5 0 11-3-3.46" stroke="#010101" strokeWidth="2.2" strokeLinecap="round"/><path d="M14 4c.5 2.4 2.4 4 4.8 4.2" stroke="#010101" strokeWidth="2.2" strokeLinecap="round"/></svg>},
            {name:'eMAG',sub:'',color:'#D91E2E',icon:<svg viewBox="0 0 56 24" fill="none"><text x="28" y="17" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="700" fontSize="15" fill="#D91E2E">eMAG</text></svg>},
            {name:'Lazada',sub:'',color:'#0F146D',icon:<svg viewBox="0 0 60 24" fill="none"><text x="30" y="17" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="700" fontSize="14" fill="#0F146D">Lazada</text></svg>}
          ].map(platform=>{
            if(platform.name==='eBay'&&!canMenu('menu.crossborder'))return null
            const target=platform.name==='eBay'?('ebay' as AppPage):undefined
            return <div className={`ai-crossborder-card${target?' clickable':''}`} key={platform.name} onClick={target?()=>{setEbayEntryTab('browser');setPage(target)}:undefined}>
              <span className="ai-crossborder-logo" style={{color:platform.color,background:`${platform.color}14`,borderColor:`${platform.color}30`}}>{platform.icon}</span>
              <b>{platform.name}</b>
              {platform.sub&&<small>{platform.sub}</small>}
              <em className={target?'ready':''}>{target?'进入平台':'即将上线'}</em>
            </div>
          })}
        </div>
      </section>}
      {(()=>{if(page==='dashboard')return hasPermission(profile,'dashboard.view')?<Dashboard/>:null;const current=aiModuleNav.find(item=>item.page===page);if(!current)return null;if(!canMenu(current.perm))return null;if(page==='ai-crossborder')return null;if(page==='ai-hub-warehouse')return null;if(page==='ai-hub-my-pallet')return null;if(page==='ie-browser')return null;if(page==='ai-employee')return <AIEmployeeHub onEnterAgent={navigateEmployeePosition} onOpenPage={target=>setPage(target as AppPage)} agentAccess={agent=>!agent.perm||hasPermission(profile,agent.perm)}/>;if(page==='ai-art')return <section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI美工</h2><p>商品视觉生成与图片优化入口</p></div><div className="ai-crossborder-entries">{hasPermission(profile,'menu.art.studio')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('image-studio')}><span className="ai-crossborder-logo" style={{color:'#e11d48',background:'#e11d4814',borderColor:'#e11d4830'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M4 17l5-5 4 4 2-2 5 4"/></svg></span><b>AI生图</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.art.realshift')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('realshift')}><span className="ai-crossborder-logo" style={{color:'#9333ea',background:'#9333ea14',borderColor:'#9333ea30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 18l7-7M9 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM17 12l1.2 2.8L21 16l-2.8 1.2L17 20l-1.2-2.8L13 16l2.8-1.2z"/><path d="M5 21l-2-2 9-9 2 2z"/></svg></span><b>AI洗图</b><em className="ready">进入</em></div>}</div></section>;if(page==='ai-hq')return <section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI总部</h2><p>管理与服务功能入口</p></div><div className="ai-crossborder-entries">{hasPermission(profile,'menu.hq.finance')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('finance')}><span className="ai-crossborder-logo" style={{color:'#2563eb',background:'#2563eb14',borderColor:'#2563eb30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h16M6 17V9M10 17V5M14 17v-4M18 17V7"/></svg></span><b>AI财务</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.hq.support')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-support')}><span className="ai-crossborder-logo" style={{color:'#0891b2',background:'#0891b214',borderColor:'#0891b230'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 13v-2a8 8 0 0116 0v2M4 13h3v6H5a2 2 0 01-2-2v-2a2 2 0 011-2zM20 13h-3v6h2a2 2 0 002-2v-2a2 2 0 00-1-2zM17 19c0 2-2 2-5 2"/></svg></span><b>AI客服</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.hq.feishu')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('feishu')}><span className="ai-crossborder-logo" style={{color:'#7c3aed',background:'#7c3aed14',borderColor:'#7c3aed30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12h8M12 8v8"/></svg></span><b>AI飞书</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.hq.crossborder')&&<div className="ai-crossborder-card clickable" onClick={() => void window.desktop.system.openExternal('http://114.55.149.192/nav/')}><span className="ai-crossborder-logo" style={{color:'#ff6a00',background:'#ff6a0014',borderColor:'#ff6a0030'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 010 18M12 3a13 13 0 000 18"/></svg></span><b>跨境导航</b><small>amz123 镜像 · 12区 130+ 平台</small><em className="ready">打开 <i>↗</i></em></div>}{hasPermission(profile,'menu.hq.vpn')&&<div className="ai-crossborder-card clickable" onClick={()=>void window.desktop.system.openVpnPanel()}><span className="ai-crossborder-logo" style={{color:'#0f766e',background:'#0f766e14',borderColor:'#0f766e30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 109 9"/><path d="M12 3a9 9 0 019 9M3 12h18M12 3c2.2 2.5 3.3 5.5 3.3 9S14.2 18.5 12 21M12 3C9.8 5.5 8.7 8.5 8.7 12S9.8 18.5 12 21"/></svg></span><b>翻墙管理</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.advisor')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-sample-library')}><span className="ai-crossborder-logo" style={{color:'#0ea5e9',background:'#0ea5e914',borderColor:'#0ea5e930'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/><path d="M9 7h7M9 11h5"/></svg></span><b>报告样例库</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.tasks')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-tasks')}><span className="ai-crossborder-logo" style={{color:'#8b5cf6',background:'#8b5cf614',borderColor:'#8b5cf630'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4.5H7A2.5 2.5 0 004.5 7v12A2.5 2.5 0 007 21.5h10a2.5 2.5 0 002.5-2.5V7A2.5 2.5 0 0017 4.5h-2"/><rect x="9" y="2.5" width="6" height="4" rx="1.2"/><path d="M9 13.5l2.2 2.2 4.3-4.7"/></svg></span><b>AI任务</b><em className="ready">进入</em></div>}<div className="ai-crossborder-card clickable" onClick={()=>setPage('llm-keys')}><span className="ai-crossborder-logo" style={{color:'#d97706',background:'#d9770614',borderColor:'#d9770630'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/></svg></span><b>大模型API Key</b><em className="ready">进入</em></div><div className="ai-crossborder-card clickable" onClick={()=>setPage('linduo-mall')}><span className="ai-crossborder-logo" style={{color:'#7e22ce',background:'#7e22ce14',borderColor:'#7e22ce30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.39 6.96H22l-6.19 4.5 2.36 6.94L12 15.9l-6.17 4.5 2.36-6.94L2 8.96h7.61z"/></svg></span><b>模型广场</b><small>零度API 旗下 28 个大模型浏览与筛选</small><em className="ready">进入</em></div><div className="ai-crossborder-card clickable" onClick={()=>setPage('bailian-mall')}><span className="ai-crossborder-logo" style={{color:'#2563eb',background:'#2563eb14',borderColor:'#2563eb30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/></svg></span><b>百炼模型广场</b><small>阿里百炼 24 个大模型浏览与筛选</small><em className="ready">进入</em></div><div className="ai-crossborder-card clickable" onClick={() => void window.desktop.system.openExternal('http://114.55.149.192:8080/admin/login')}><span className="ai-crossborder-logo" style={{color:'#7c3aed',background:'#7c3aed14',borderColor:'#7c3aed30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 4.5A3.5 3.5 0 006 8v1a3 3 0 00-2 2.83V13a3 3 0 002 2.83V17a3 3 0 003 3h1V4.5z"/><path d="M14.5 4.5A3.5 3.5 0 0118 8v1a3 3 0 012 2.83V13a3 3 0 01-2 2.83V17a3 3 0 01-3 3h-1V4.5z"/><path d="M10 8H8.5A2.5 2.5 0 006 10.5M14 8h1.5a2.5 2.5 0 012.5 2.5M10 15H8.5A2.5 2.5 0 016 12.5M14 15h1.5a2.5 2.5 0 002.5-2.5"/></svg></span><b>MaxKB智体</b><em className="ready"> 打开 <i>↗</i></em></div>{hasPermission(profile,'menu.planet.compliance')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('compliance-knowledge')}><span className="ai-crossborder-logo" style={{color:'#0d9488',background:'#0d948814',borderColor:'#0d948830'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.8-2.8 8.2-7 10-4.2-1.8-7-5.2-7-10V6z"/><path d="M9 12l2 2 4-5"/></svg></span><b>合规知识库</b><em className="ready">进入</em></div>}{hasPermission(profile,'menu.hq.crawler')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('article-crawler')}><span className="ai-crossborder-logo" style={{color:'#10b981',background:'#10b98114',borderColor:'#10b98130'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5a2 2 0 012-2h11a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2z"/><path d="M8 7h8M8 11h8M8 15h5"/><path d="M19 8l-1 2 2 1-1 1"/></svg></span><b>文章抓取</b><small>NewsCrawler · 12 平台一键抓取</small><em className="ready">进入</em></div>}{hasPermission(profile,'menu.hq.admin')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('system-admin')}><span className="ai-crossborder-logo" style={{color:'#64748b',background:'#64748b14',borderColor:'#64748b30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg></span><b>系统管理</b><em className="ready">进入</em></div>}{hasPermission(profile,'dashboard.view')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('dashboard')}><span className="ai-crossborder-logo" style={{color:'#db2777',background:'#db277714',borderColor:'#db277730'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span><b>团队工作台</b><em className="ready">进入</em></div>}</div></section>;if(page==='ai-planet')return <section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI星球</h2><p>聚合AI能力入口</p></div><div className="ai-crossborder-entries">{hasPermission(profile,'menu.planet.ops')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('ops-knowledge')}><span className="ai-crossborder-logo" style={{color:'#2563eb',background:'#2563eb14',borderColor:'#2563eb30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/><path d="M9 7h7M9 11h5"/></svg></span><b>知识库</b><small>智能体知识库 · 自定义知识库</small><em className="ready">进入</em></div>}{hasPermission(profile,'menu.cb-news')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('cb-news')}><span className="ai-crossborder-logo" style={{color:'#f2635f',background:'#f2635f14',borderColor:'#f2635f30'}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="4.5" y="4" width="15" height="16" rx="1.5"/><path d="M19.5 8h1a1 1 0 0 1 1 1v9.5a1.5 1.5 0 0 1-3 0"/><rect x="7" y="7" width="6" height="4.5" rx="1" fill="currentColor" stroke="none"/><path d="M15 8h2.5M15 10.5h2.5"/><path d="M7 14.5h10.5M7 17.5h7"/></svg></span><b>CB资讯</b><small>跨境行业资讯聚合</small><em className="ready">进入</em></div>}</div></section>;if(page==='ai-search-collect')return <section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>搜索采集</h2><p>在平台站内搜索商品，发现潜在货源</p></div><div className="ai-crossborder-entries">{hasPermission(profile,'menu.search-collect.ebay')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('ebay-search-collect')}><span className="ai-crossborder-logo" style={{color:'#0064D2',background:'#0064D214',borderColor:'#0064D230'}}><svg viewBox="0 0 52 24" fill="none"><text x="26" y="17" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontWeight="700" fontSize="16"><tspan fill="#E53238">e</tspan><tspan fill="#0064D2">b</tspan><tspan fill="#F5AF02">a</tspan><tspan fill="#86B817">y</tspan></text></svg></span><b>ebay搜索</b><em className="ready">进入</em></div>}</div></section>;if(page==='ai-collect')return (()=>{const visibleSites=aiCollectSites.filter(site=>site.entries.some(entry=>hasPermission(profile,aiCollectPermMap[entry.code])));const activeRegion=AI_COLLECT_REGIONS.find(item=>item.key===collectRegion);const sites=visibleSites.filter(site=>(collectRegion==='ALL'||(activeRegion&&aiCollectSiteInRegion(site,activeRegion)))&&(!collectCountry||aiCollectSiteCountries(site).includes(collectCountry)));const query=collectQuery.trim().toLowerCase();const siteMatchesQuery=(site:(typeof aiCollectSites)[number]):boolean=>{if(!query)return true;const meta=productWarehouses.find(item=>item.code===site.key);const codes=[site.key,...site.entries.map(entry=>entry.code)];const urls=codes.map(code=>palletHomeUrls[code]).filter((url):url is string=>Boolean(url));return (meta?.name??site.key).toLowerCase().includes(query)||codes.some(code=>code.toLowerCase().includes(query))||urls.some(url=>url.toLowerCase().includes(query))||aiCollectSiteCountries(site).some(country=>country.toLowerCase().includes(query)||country.replace(/仓$/,'').toLowerCase().includes(query))};const shownSites=query?visibleSites.filter(siteMatchesQuery):sites;return <section className="ai-collect-page"><nav className="ai-collect-tabs"><button type="button" className={`ai-collect-tab${collectRegion==='ALL'?' active':''}`} onClick={()=>{setCollectRegion('ALL');setCollectCountry('');setRegionMenuOpen('')}}>全部<span className="ai-collect-tab-count">{visibleSites.length}</span></button>{AI_COLLECT_REGIONS.map(region=>{const regionSites=visibleSites.filter(site=>aiCollectSiteInRegion(site,region));const shownCount=collectRegion===region.key&&collectCountry?regionSites.filter(site=>aiCollectSiteCountries(site).includes(collectCountry)).length:regionSites.length;return <span className="ai-collect-tab-wrap" key={region.key} onMouseDown={event=>event.stopPropagation()}><button type="button" className={`ai-collect-tab${collectRegion===region.key?' active':''}`} onClick={()=>{setCollectRegion(region.key);setCollectCountry('');setRegionMenuOpen(open=>open===region.key?'':region.key)}}>{region.title}{collectRegion===region.key&&collectCountry?`·${collectCountry}`:''}<span className="ai-collect-tab-count">{shownCount}</span></button>{regionMenuOpen===region.key&&<span className="ai-collect-tab-menu"><button type="button" className={!collectCountry?' active':''} onClick={()=>{setCollectRegion(region.key);setCollectCountry('');setRegionMenuOpen('')}}>全部{region.title}<em>{regionSites.length}</em></button>{region.countries.map(country=><button key={country} type="button" className={collectCountry===country?' active':''} onClick={()=>{setCollectRegion(region.key);setCollectCountry(country);setRegionMenuOpen('')}}>{country}<em>{regionSites.filter(site=>aiCollectSiteCountries(site).includes(country)).length}</em></button>)}</span>}</span>})}</nav><div className="ai-collect-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input value={collectQuery} onChange={event=>setCollectQuery(event.target.value)} placeholder="搜索货盘名称 / 网址 / 代码 / 国家，录入前先查重"/><button type="button" className="ai-collect-search-btn">搜索</button></div><div className="ai-collect-main">{shownSites.length?<div className="ai-collect-grid">{shownSites.map(site=>{const meta=productWarehouses.find(item=>item.code===site.key);const theme=aiCollectPlatformThemes[site.key];const candidates=site.entries.reduce((sum,entry)=>sum+warehouseCandidateCount(entry.code),0);return <div className="ai-collect-card-cell" key={site.key}><button type="button" className="ai-collect-card" onClick={()=>void activateProductWarehouse(site.key,'tasks')}><span className="ai-collect-card-logo" style={{color:theme.color,background:`${theme.color}14`,borderColor:`${theme.color}30`}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{theme.icon}</svg></span><b className="ai-collect-card-name">{meta?.name??site.key}</b></button>{aiCollectSiteCountries(site).length>0?<span className="ai-collect-card-countries">{site.entries.flatMap(entry=>entry.countries.map(country=>({country,code:entry.code}))).map(({country,code})=><button key={country} type="button" className="ai-collect-country-chip" title={`以${country}入口进入采集`} onClick={()=>void activateProductWarehouse(code,'tasks')}>{country.replace(/仓$/,'')}</button>)}</span>:<span className="ai-collect-card-countries"><button type="button" className="ai-collect-country-chip">跨境站</button></span>}<span className="ai-collect-site-logo">{(()=>{const siteLogo=siteLogoFor(site.key,aiCollectSiteLogos[site.key]);return siteLogo?<img src={siteLogo} alt={meta?.name??site.key}/>:<b className="ai-collect-site-logo-fallback">{siteLogoFallbackText(meta?.name??site.key)}</b>})()}</span><span className="ai-collect-card-count">候选 {candidates}</span></div>})}</div>:<p className="ai-collect-region-empty">{query?'无匹配货盘':'暂无站点'}</p>}</div></section>})();return <section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>{current.label}</h2><p>功能建设中…</p></div></section>})()}
      {alive('ai-hub-warehouse')&&<PageFrame show={page==='ai-hub-warehouse'}>{pageAllowed('ai-hub-warehouse')&&<PalletWarehousePage canEdit={erpCanEdit} hubTabRequest={warehouseHubTabRequest} onDevRuleTabChange={setWarehouseRuleTab} onReturn={async item => { await runWithSessionRetry(token => window.desktop.inbound.return(sharedOrgId, item.warehouseProductId, token)) }}/>}</PageFrame>}
      {alive('ai-hub-my-pallet')&&<PageFrame show={page==='ai-hub-my-pallet'}>{pageAllowed('ai-hub-my-pallet')&&<PalletWarehousePage scope="mine" canEdit={erpCanEdit} ebaySentIds={ebaySentPalletIds} onDevRuleTabChange={setMyPalletRuleTab} onSendToEbay={async warehouseProductId=>{const product=await window.desktop.myPallet.sendToEbay(undefined,warehouseProductId);const sentId=palletWarehouseIdFromListingId(product.listingId)||warehouseProductId;setEbaySentPalletIds(prev=>{const next=new Set(prev);next.add(sentId);return next});setEbayEntryTab('local');setPage('ebay')}}/>}</PageFrame>}
      {alive('article-crawler')&&<PageFrame show={page==='article-crawler'}>{<ArticleCrawlerPanel active={page==='article-crawler'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} onBack={()=>setPage('ai-hq')} />}</PageFrame>}
      {alive('erp-collect')&&<PageFrame show={page==='erp-collect'}>{<CollectWorkbench onBack={()=>setPage('ai-hub-warehouse')} onOpenPool={()=>setPage('ai-hub-warehouse')} />}</PageFrame>}
      {page==='ai-tasks'&&pageAllowed('ai-tasks')&&<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI任务</h2><p>功能建设中…</p></div></section>}
      {page==='ai-video'&&canMenu('menu.video')&&<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI视频</h2><p>视频理解与智能创作能力</p></div><div className="ai-crossborder-entries"><div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-video-watch')}><b>Watch Skill</b><small>独立解析视频</small><em className="ready">进入</em></div><div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-video-resource')}><b>Resource2Skill</b><small>生成 SKILL.md</small><em className="ready">进入</em></div></div></section>}
      {alive('ai-video-watch')&&<PageFrame show={page==='ai-video-watch'}>{pageAllowed('ai-video-watch')&&<WatchSkillPage onBack={()=>setPage('ai-video')} />}</PageFrame>}
      {alive('ai-video-resource')&&<PageFrame show={page==='ai-video-resource'}>{canMenu('menu.video')&&<Resource2SkillPage onBack={()=>setPage('ai-video')} />}</PageFrame>}
      {alive('online-advisor')&&<PageFrame show={page==='online-advisor'}>{pageAllowed('online-advisor')&&<OnlineAdvisor/>}</PageFrame>}
      {alive('ai-employee-workspace')&&<PageFrame show={page==='ai-employee-workspace'}>{pageAllowed('ai-employee-workspace')&&<AIEmployee position="选品调研员" onBackToHub={()=>setPage('ai-employee')} onSelfLink={()=>setPage('ai-employee-workspace')} onNavigatePosition={navigateEmployeePosition}/>}</PageFrame>}
      {alive('ai-employee-listing')&&<PageFrame show={page==='ai-employee-listing'}>{pageAllowed('ai-employee-listing')&&<AIEmployee position="Listing精造师" initialTab="workbench" onBackToHub={()=>setPage('ai-employee')} onSelfLink={()=>setPage('ai-employee-listing')} onNavigatePosition={navigateEmployeePosition}/>}</PageFrame>}
      {alive('ai-employee-guardian')&&<PageFrame show={page==='ai-employee-guardian'}>{pageAllowed('ai-employee-guardian')&&<AIEmployee position="知识库守卫" onBackToHub={()=>setPage('ai-employee')} onNavigatePosition={navigateEmployeePosition}/>}</PageFrame>}
      {alive('ai-sample-library')&&<PageFrame show={page==='ai-sample-library'}>{pageAllowed('ai-sample-library')&&<SampleLibrary onBackToHub={()=>setPage('ai-hq')}/>}</PageFrame>}
      {alive('compliance-knowledge')&&<PageFrame show={page==='compliance-knowledge'}>{pageAllowed('compliance-knowledge')&&<ComplianceKnowledgePage/>}</PageFrame>}
      {alive('ops-knowledge')&&<PageFrame show={page==='ops-knowledge'}>{pageAllowed('ops-knowledge')&&<KnowledgeHub onOpenEmployee={()=>setPage('ai-employee')}/>}</PageFrame>}
      {alive('system-admin')&&<PageFrame show={page==='system-admin'}>{pageAllowed('system-admin')&&<SystemAdmin onDevRuleTabChange={setSystemAdminRuleTab}/>}</PageFrame>}
      {inSelectionModule && <>{page!=='warehouse-dashboard'&&<div className="selection-module-nav warehouse-flow-nav"><button type="button" className="section-home-entry" aria-label="回到货盘采集栏目首页" title="回到货盘采集栏目首页" onClick={()=>setPage('ai-collect')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10.5V20h12v-9.5"/><path d="M10 20v-5.5h4V20"/></svg><span>栏目首页</span></button><button className={page==='tasks'?'active':''} onClick={()=>setPage('tasks')}><span>AI采集</span></button><button className={page==='ozon'?'active':''} onClick={()=>setPage('ozon')}><span>采集候选</span></button><button className={page==='comparison'?'active':''} onClick={()=>setPage('comparison')}><span>优选产品</span>{activeSelectionItems.length>0&&<em>{activeSelectionItems.length}</em>}</button>{activeWarehouse!=='GIGACLOUD'&&<button className={page==='sourcing'?'active':''} onClick={()=>setPage('sourcing')}><span>AI比价</span>{warehouseComparisons.length>0&&<em>{warehouseComparisons.length}</em>}</button>}{page==='eliminated'&&<button className="active" onClick={()=>setPage('eliminated')}><span>淘汰产品</span></button>}<button className={page==='review'?'active':''} onClick={()=>setPage('review')}><span>正式入库</span>{warehouseCount(activeWarehouse)>0&&<em>{warehouseCount(activeWarehouse)}</em>}</button></div>}</>}
      {page==='warehouse-dashboard'&&<section className="warehouse-dashboard">
        <div className="warehouse-dashboard-heading"><div><small>WAREHOUSE OVERVIEW</small><h2>供应仓库总览</h2><p>本页只读取本地业务数据，不连接或登录任何供应平台。</p></div><span>本地数据</span></div>
        <div className="warehouse-dashboard-metrics">
          <article><small>采集候选</small><b>{dashboardCandidateTotal}</b><span>全部仓库</span></article>
          <article><small>优选产品</small><b>{dashboardSelectedTotal}</b><span>已通过决策</span></article>
          <article><small>待比价商品</small><b>{Math.max(0,dashboardSelectedTotal-comparisons.length)}</b><span>尚未形成比价</span></article>
          <article><small>正式入库</small><b>{workflowCounts.stocked}</b><span>本地库存记录</span></article>
          <article><small>今日新增</small><b>{dashboardTodayNew}</b><span>采集新增商品</span></article>
        </div>
        <div className="warehouse-dashboard-grid">{productWarehouses.map(item=>{const lastRun=warehouseLastRun(item.code);const status=lastRun?.status||'IDLE';return <article key={item.code} className="warehouse-dashboard-card">
          <header><div><b>{item.name}</b><small>{item.description}</small></div><i className={status.toLowerCase()}>{status==='FAILED'?'异常':status==='RUNNING'?'执行中':status==='PAUSED'?'已暂停':lastRun?'已完成':'空闲'}</i></header>
          <dl><div><dt>采集候选</dt><dd>{warehouseCandidateCount(item.code)}</dd></div><div><dt>优选产品</dt><dd>{warehouseSelectedCount(item.code)}</dd></div>{item.code!=='GIGACLOUD'&&<div><dt>待比价</dt><dd>{Math.max(0,warehouseSelectedCount(item.code)-warehouseComparedCount(item.code))}</dd></div>}<div><dt>正式入库</dt><dd>{warehouseCount(item.code)}</dd></div></dl>
          <p>{lastRun?`最近采集：${lastRun.collectedCount} 个 · ${new Date(lastRun.startedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}`:'暂无采集任务记录'}</p>
          <footer><button onClick={()=>openWarehouseCandidates(item.code)}>查看本地候选</button><button className="primary" onClick={()=>void activateProductWarehouse(item.code,'tasks')}>进入{item.name}</button></footer>
        </article>})}</div>
        <div className="warehouse-dashboard-bottom">
          <section><div className="dashboard-section-title"><b>选品流程</b><small>全部仓库本地数据</small></div><div className="warehouse-flow-funnel"><span><b>{dashboardCandidateTotal}</b><small>采集候选</small></span><i>→</i><span><b>{dashboardSelectedTotal}</b><small>优选产品</small></span><i>→</i><span><b>{comparisons.length}</b><small>AI比价</small></span><i>→</i><span><b>{workflowCounts.stocked}</b><small>正式入库</small></span></div></section>
          <section><div className="dashboard-section-title"><b>最近任务</b><small>仅展示本地执行记录</small></div>{recentDashboardRuns.length?<div className="dashboard-run-list">{recentDashboardRuns.map(run=><article key={run.id}><span>{productWarehouses.find(item=>item.code===run.platformCode)?.name||run.platformCode}</span><b>{run.collectedCount} 个</b><small>{run.status}</small></article>)}</div>:<p className="dashboard-empty">暂无采集任务</p>}</section>
        </div>
      </section>}
      {alive('tasks')&&<PageFrame show={page==='tasks'}><div className={`workspace${collectPanel.collapsed?' side-collapsed':''}`}>
        {collectPanel.collapsed?<PanelExpandRail panel={collectPanel} label="采集工作台"/>:<section className="task-panel collapsible-aside">
          <PanelCollapseButton panel={collectPanel}/>
          <div className="task-workbench-heading"><h2>采集工作台</h2></div>
          <form onSubmit={createTask}>
            <section className="task-config-card">
              <div className="config-card-title"><span>01</span><div><b>平台与采集身份</b><small>查看登录状态和管理登录凭据</small></div></div>
              <div className="config-card-body">
                {task.selectionMode === 'FORWARD_SUPPLY' ? <>
                  <div className="identity-summary"><span className="dot"/><div><b>{activeSupplyPlatform.name} · {task.supplyPlatforms[0]==='GIGACLOUD'&&supplyActivation?supplyActivation.loginStatus==='ONLINE'?'会话有效':supplyActivation.loginStatus==='VERIFICATION_REQUIRED'?'需要人工验证':supplyActivation.loginStatus==='OFFLINE'?'登录已失效':supplyActivation.loginStatus==='UNKNOWN'?'登录状态待确认':'正在检查登录':activeSupplyPlatform.ready?'已接入':'采集器待接入'}</b><small>{task.supplyPlatforms[0]==='GIGACLOUD'&&supplyActivation?supplyActivation.message:'浏览器登录状态保留 · 跟随本地网络'}</small></div></div>
                  <CredentialPanel accountId={`supply:${task.supplyPlatforms[0] || '1688'}:default`} platformCode={task.supplyPlatforms[0] || '1688'} />
                </> : <div className="marketplace-config">
                  <label>当前市场仓<select value={task.marketplacePlatform} disabled><option value={activeWarehouse}>{activeWarehouseProfile.name}{activeMarketplace?.collectorReady?'':'（采集器待接入）'}</option></select></label>
                  <div className="account-row"><label>采集账号<select value={task.marketplaceAccountId} onChange={e=>{ const account = marketplaceAccounts.find(item=>item.id===e.target.value); if (account) void activateMarketplace(task.marketplacePlatform, account.id, account.networkStrategy) }}>{visibleMarketplaceAccounts.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><button type="button" onClick={()=>void addMarketplaceAccount()}>＋ 添加</button></div>
                  <label>网络策略<select value={task.networkStrategy} onChange={e=>void activateMarketplace(task.marketplacePlatform, task.marketplaceAccountId, e.target.value as NetworkStrategy)}><option value="LOCAL_DIRECT">本地网络直连</option><option value="SYSTEM">跟随系统网络</option><option value="PROXY_PROFILE" disabled>指定代理（请先配置线路）</option></select></label>
                  <div className="identity-summary"><span className="dot"/><div><b>{activeMarketplace?.name || '跨境平台'} · 账号会话独立</b><small>{task.networkStrategy === 'LOCAL_DIRECT' ? '本地网络直连' : '跟随系统网络'} · 登录状态保留</small></div></div>
                  <CredentialPanel accountId={task.marketplaceAccountId} platformCode={task.marketplacePlatform} />
                </div>}
              </div>
            </section>

            <section className="task-config-card">
              <div className="config-card-title"><span>02</span><div><b>采集入口</b><small>{isGigaCloudCollector?'在右侧浏览器选择商品并统一确认':'配置关键词、商品链接或类目入口'}</small></div></div>
              <div className="config-card-body">
                <label className="compact-select-field">采集方式<select value={task.collectionMethod} onChange={e=>setTask({...task,collectionMethod:e.target.value as SelectionTaskDraft['collectionMethod']})}><option value="KEYWORD">关键词搜索</option>{task.selectionMode === 'FORWARD_SUPPLY' && <><option value="PRODUCT_URL">单链接采集</option><option value="CATEGORY_URL">类目页采集</option></>}</select></label>
                {isGigaCloudCollector&&<div className="collector-entry-guide"><div><span>🤖</span><p><b>浏览器采集插件已开启</b><small>请先使用大健云仓原生条件筛选，再点击商品“采集”，选好后统一确认。</small></p></div><dl><div><dt>当前已选</dt><dd>{previewSelectedCount} 个</dd></div><div><dt>任务上限</dt><dd>{task.maxProducts} 个</dd></div></dl></div>}
                {task.selectionMode === 'FORWARD_SUPPLY' && task.supplyPlatforms[0]==='GIGACLOUD'&&<p className="giga-filter-note">内置插件选择确认与单链接采集任务的商品均归入采集候选的“单链接采集”分类。</p>}
                {task.collectionMethod === 'KEYWORD' ? (isGigaCloudCollector?null:<label>{task.selectionMode === 'FORWARD_SUPPLY' ? '商品关键词' : `${activeMarketplace?.name || '跨境平台'}搜索词`}<input required placeholder="例如：宠物食品" value={task.keyword} onChange={e => setTask({ ...task, keyword: e.target.value })} /></label>) : <label>{task.collectionMethod === 'PRODUCT_URL' ? '商品详情链接' : '产品类目页链接'}<div className="url-input-row"><input required type="url" placeholder="https://" value={task.sourceUrl} onChange={e=>setTask({...task,sourceUrl:e.target.value})} />{task.selectionMode === 'FORWARD_SUPPLY' && <button type="button" onClick={useCurrentSupplyPage}>当前页面</button>}</div></label>}
                <div className="field-row"><label>最多采集商品<input type="number" min="1" value={task.maxProducts} onChange={e=>setTask({...task,maxProducts:+e.target.value})} /></label>{task.collectionMethod === 'CATEGORY_URL' && <label>最多采集页数<input type="number" min="1" value={task.maxPages} onChange={e=>setTask({...task,maxPages:+e.target.value})} /></label>}</div>
              </div>
            </section>

            {!isGigaCloudCollector&&<details className="task-filter-card">
              <summary><span><b>03　商品筛选条件</b><small>已设置 {activeFilterCount} 项</small></span><i>⌄</i></summary>
              <div className="filter-card-body"><div className="warehouse-rule-chips">{warehouseRuleProfiles[activeWarehouse].map(rule=><span key={rule}>{rule}</span>)}</div>{task.selectionMode === 'FORWARD_SUPPLY' ? task.supplyPlatforms[0] === 'GIGACLOUD' ? <>
                <div className="field-row"><label>Seller GIGA Index<select value={task.gigaSellerIndexFilter} onChange={e=>setTask({...task,gigaSellerIndexFilter:e.target.value as GigaSellerIndexFilter})}><option value="ANY">不限</option><option value="NEW">新Seller</option><option value="GE90">≥90</option><option value="GE80">≥80</option><option value="GE70">≥70</option><option value="GE60">≥60</option><option value="LT60">＜60</option></select></label><label>店铺退货率<select value={task.gigaReturnRateFilter} onChange={e=>setTask({...task,gigaReturnRateFilter:e.target.value as GigaReturnRateFilter})}><option value="ANY">不限</option><option value="LOW">低</option><option value="MEDIUM">中</option><option value="HIGH">高</option></select></label></div>
                <p className="giga-filter-note">以上为选品建议值。请先使用大健云仓原生筛选，再通过右上角“选择采集”标记商品。</p>
              </> : <>
                <div className="field-row"><label>可接受最大 MOQ<input type="number" min="1" value={task.maxMoq} onChange={e=>setTask({...task,maxMoq:+e.target.value})}/></label><label>供应商最低年限<input type="number" min="0" value={task.minSupplierYears} onChange={e=>setTask({...task,minSupplierYears:+e.target.value})}/></label></div>
                <label className="check-field"><input type="checkbox" checked={task.onlyVerifiedSupplier} onChange={e=>setTask({...task,onlyVerifiedSupplier:e.target.checked})}/>只采集认证或实力供应商</label>
              </> : <>
                <div className="field-row"><label>最低评分<input type="number" step="0.1" value={task.minRating} onChange={e=>setTask({...task,minRating:+e.target.value})}/></label><label>最低评论数<input type="number" min="0" value={task.minReviews} onChange={e=>setTask({...task,minReviews:+e.target.value})}/></label></div>
                <div className="field-row"><label>最低价格<input type="number" min="0" value={task.minPrice} onChange={e=>setTask({...task,minPrice:+e.target.value})}/></label><label>最高价格<input type="number" min="0" value={task.maxPrice} onChange={e=>setTask({...task,maxPrice:+e.target.value})}/></label></div>
              </>}</div>
            </details>}

            <details className="task-filter-card protection-config-card">
              <summary><span><b>{isGigaCloudCollector?'03':'04'}　采集保护</b><small>{protectionModeName[task.collectionProtectionMode]} · 分批执行 · 异常自动暂停</small></span><div className="protection-mode-buttons"><button type="button" className={task.collectionProtectionMode==='STANDARD'?'active':''} onClick={event=>{event.preventDefault();event.stopPropagation();selectProtectionMode('STANDARD')}}>标准模式</button><button type="button" className={task.collectionProtectionMode==='FAST'?'active':''} onClick={event=>{event.preventDefault();event.stopPropagation();selectProtectionMode('FAST')}}>快速模式</button></div><i>⌄</i></summary>
              <div className="collection-protection-body"><div className="protection-grid"><label>每批商品<input type="number" min="1" max="50" value={task.collectionBatchSize} onChange={event=>updateProtection({collectionBatchSize:+event.target.value})}/></label><label>休息最短（秒）<input type="number" min="1" value={task.collectionRestMinSeconds} onChange={event=>updateProtection({collectionRestMinSeconds:+event.target.value})}/></label><label>休息最长（秒）<input type="number" min={task.collectionRestMinSeconds} value={task.collectionRestMaxSeconds} onChange={event=>updateProtection({collectionRestMaxSeconds:+event.target.value})}/></label><label>最长运行（分钟）<input type="number" min="1" max="120" value={task.collectionMaxRunMinutes} onChange={event=>updateProtection({collectionMaxRunMinutes:+event.target.value})}/></label></div><label className="protection-check"><input type="checkbox" checked={task.collectionAutoPause} onChange={event=>updateProtection({collectionAutoPause:event.target.checked})}/><span>检测到验证码、登录失效、访问频繁或页面异常时自动暂停</span></label><p>不处理验证码、不伪造浏览器指纹；暂停后请在右侧浏览器人工完成验证再重新启动。</p></div>
            </details>

            {allPreviewItems.length>0&&<section className="collection-preview-card">
              <div className="collection-preview-title"><span className="ai-collect-bar"/><b>预采集产品</b><small>确认前不会进入采集候选</small><em className="collection-preview-count">已选 {previewSelectedCount} / {allPreviewItems.length}</em><button type="button" className={previewOnlySelected?'active':''} onClick={()=>setPreviewOnlySelected(value=>!value)}>仅看已选</button></div>
              <div className="collection-preview-tools"><input value={previewQuery} onChange={event=>setPreviewQuery(event.target.value)} placeholder="筛选标题、商品ID或供应商"/>{!pluginPreviewItems.length&&<><button type="button" aria-label="全选当前页预采集商品" title="只勾选当前页商品，翻页保留已选" onClick={()=>{const checked=!areAllListKeysSelected(previewSelectedUrls,previewPageUrls);setPreviewSelectedUrls(current=>toggleListPageKeys(current,previewPageUrls,checked))}}>{areAllListKeysSelected(previewSelectedUrls,previewPageUrls)?'取消本页':'全选当前页'}</button><button type="button" onClick={()=>setPreviewSelectedUrls(new Set())}>清空</button></>}</div>
              <div className="collection-preview-list" ref={previewListRef}>{previewSlice.items.map(item=><div key={item.url} className={`collection-preview-row${item.source==='PLUGIN'||previewSelectedUrls.has(item.url)?' selected':''}`}>
                <label className="row-check" title={item.source==='PLUGIN'?'移除':'选择'}><input type="checkbox" checked={item.source==='PLUGIN'||previewSelectedUrls.has(item.url)} onChange={()=>togglePreviewItem(item.url,item.source)}/></label>
                <button type="button" className="row-thumb" title={item.title} onClick={()=>item.source==='MARKET'?openProduct(item):openSupplyProduct(item)}>{item.imageUrl?<img src={item.imageUrl} alt=""/>:<span>无图</span>}</button>
                <div className="row-main"><div className="row-line"><b title={item.title}>{item.title}</b><strong className="row-price">{item.priceText||'价格待采集'}</strong></div><div className="row-line"><code title={item.url}>{item.url}</code><small className="row-meta" title={item.meta}>{item.meta}</small></div></div>
                <div className="row-actions"><button type="button" className="row-action" title="打开原址" onClick={()=>item.source==='MARKET'?openProduct(item):openSupplyProduct(item)}>↗</button><button type="button" className="row-action" title="复制网址" onClick={()=>void navigator.clipboard.writeText(item.url)}>⧉</button></div>
              </div>)}</div>
              {!visiblePreviewItems.length&&<p className="collection-preview-empty">没有符合当前筛选条件的商品</p>}
              {visiblePreviewItems.length>0&&<ListPaginationBar slice={previewSlice} onPageChange={previewPg.setPage} onPageSizeChange={previewPg.setPageSize} ariaLabel="预采集商品分页" scrollTargetRef={previewListRef}/>}
            </section>}

            <section className="task-summary-card compact">
              <b>采集执行</b>
              <dl><div><dt>采集目标</dt><dd>最多 {task.maxProducts} 个商品</dd></div>{hasPendingCollection&&<div><dt>本次已选</dt><dd>{previewSelectedCount} 个商品</dd></div>}<div className={`collection-result ${collectionResultState}`}><dt>{hasPendingCollection?'当前状态':'采集结果'}</dt><dd title={collectionResultText}><i>{collectionResultIcon}</i><span>{collectionResultText}</span></dd></div></dl>
              {allPreviewItems.length?<button className="primary full" type="button" disabled={running||builtInCollectorConfirming||previewSelectedCount===0} onClick={()=>void (pluginPreviewItems.length?confirmBuiltInCollector():confirmPreview())}>{builtInCollectorConfirming?'正在正式采集…':collectionActionLabel}</button>:<button className="primary full" type="submit" disabled={running}>{task.supplyPlatforms[0]==='GIGACLOUD'?(builtInCollectorActive?'请在右侧选择商品':'开始预采集'):collectionActionLabel}</button>}
            </section>
          </form>
        </section>}

        <section className={`browser-panel${browserSurface==='collector'&&browserFullscreen?' app-browser-fullscreen':''}`}>
          <div className="browser-workspace-heading"><div><small>WORKSPACE BROWSER</small><b>采集浏览器</b></div><div className="browser-heading-actions">{task.supplyPlatforms[0]==='GIGACLOUD'&&<button title={builtInCollectorActive?'采集插件已自动安装；点击可重新加载':'点击启用内置采集插件'} className={`built-in-collector-trigger${builtInCollectorActive?' active':''}`} onClick={()=>void startBuiltInCollector()}>{builtInCollectorActive?`🤖 采集插件 · 已开启 · 已选 ${builtInCollectorProducts.length} / 当前页识别 ${builtInCollectorRecognized}`:'🤖 启用采集插件'}</button>}<div className="browser-translation"><button className={`translation-trigger ${translationActive?'active':''}`} disabled={translating} onClick={()=>translationActive?setTranslationMenuOpen(open=>!open):void translateBrowserPage('BILINGUAL')}><span>{translating?'翻译中…':translationActive?`中文 ✓${translationCount?` · ${translationCount}`:''}`:'译 · 中文'}</span><i>{translationMenuOpen?'⌃':'⌄'}</i></button>{translationMenuOpen&&<div className="translation-menu"><b>网页翻译</b><small>Qwen-MT Flash · 自动识别语种</small><button className={translationMode==='BILINGUAL'?'active':''} onClick={()=>{setTranslationMenuOpen(false);void translateBrowserPage('BILINGUAL')}}><span>原文 + 中文</span><em>推荐</em></button><button className={translationMode==='CHINESE'?'active':''} onClick={()=>{setTranslationMenuOpen(false);void translateBrowserPage('CHINESE')}}><span>仅显示中文</span></button><button onClick={()=>void translateBrowserPage(translationMode)}><span>翻译新增内容</span></button><button className="restore" onClick={()=>void restoreBrowserTranslation()}><span>恢复原网页</span></button><p>滚动加载的新内容每5秒自动翻译；品牌、型号、SKU和数字将尽量保留。</p></div>}</div></div></div>
          <div className="tabs"><div className="tab-scroll">{browserTabs.filter(tab=>!tab.scopeId&&tab.platform!=='ie'&&(tab.platform==='web'?(tab.group||'')===supplyGroup:tab.id==='home-1688'?(supplyGroup===''||supplyGroup==='1688'||supplyGroup==='GIGACLOUD'):true)).map(tab=><button key={tab.id} className={tab.active?'active':''} onClick={()=>activateBrowserTab(tab)}><span>{tab.generic?'◎':tab.platform === 'ozon' ? '◉' : '淘'}</span><b>{tab.title}</b>{tab.closable && <i onClick={event=>{event.stopPropagation();void window.desktop.browser.closeTab(tab.id)}}>×</i>}</button>)}</div><button className="new-browser-tab" title="新建浏览页" aria-label="新建浏览页" onClick={()=>void createBrowserTab()}>＋</button>{state?.loading&&<span className="run-state loading"><i/>页面加载中</span>}</div>
          <form className="address-bar" onSubmit={navigate}><button type="button" title="后退" disabled={!state?.canGoBack} onClick={()=>window.desktop.browser.back(platform)}>←</button><button type="button" title="前进" disabled={!state?.canGoForward} onClick={()=>window.desktop.browser.forward(platform)}>→</button><button type="button" title="刷新" onClick={()=>window.desktop.browser.reload(platform)}>↻</button><input ref={addressInput} aria-label="网页地址" placeholder="输入网址并访问" value={address} onChange={e=>setAddress(e.target.value)} /><button className="address-go" type="submit">打开 <span>↗</span></button></form>
          {error && <div className="error">{error}{navRetry&&<button type="button" style={{marginLeft:8}} onClick={()=>void retryNavigate()}>重试</button>}{gigaExpired&&<button type="button" style={{marginLeft:8}} onClick={()=>{setGigaExpired(false);void openSupplyLogin('GIGACLOUD')}}>重新登录大健云仓</button>}{translationKeyMissing&&<button type="button" style={{marginLeft:8}} onClick={()=>{setError('');setTranslationKeyMissing(false);setPage('llm-keys')}}>去配置 →</button>}</div>}
          <div className="browser-slot" ref={browserSlot}>{!state?.viewAttached&&<div className="browser-placeholder">正在打开 {navTargetName(state?.url||address)}…</div>}</div>
        </section>
      </div></PageFrame>}
      {alive('ozon')&&<PageFrame show={page==='ozon'}><section className={`candidate-page candidate-pool-page${candidatesPanel.collapsed?' side-collapsed':''}`}>
        <ThreeLevelCatalog paths={candidateCatalogPaths} selected={candidateCategory} onSelect={setCandidateCategory} panel={candidatesPanel} railLabel="候选目录" alignHeading/>
        <div className="candidate-catalog-main">
        <div className="warehouse-page-heading candidate-heading-merged"><div className="candidate-heading-title-row"><b>{activeWarehouseProfile.name} · 采集候选</b><em>{candidateArea==='SUPPLY'?visibleSupplyCandidates.length:visibleMarketCandidates.length}</em></div><div className={`candidate-filterbar${deletedCandidateCount>0||candidateStatus==='DELETED'?' has-deleted-entry':''}`}><input value={candidateQuery} onChange={event=>setCandidateQuery(event.target.value)} placeholder="搜索商品标题、商品ID或供应商"/><select value={candidateRunId} onChange={event=>setCandidateRunId(event.target.value)}><option value="ALL">全部采集批次</option>{candidatePlatformRuns.filter(run=>candidateMethod==='ALL'||run.collectionMethod===candidateMethod).map(run=><option key={run.id} value={run.id}>{new Date(run.completedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}｜{methodName(run.collectionMethod)}｜{run.collectedCount}个</option>)}</select>{candidateStatus==='DELETED'?<button type="button" className="active candidate-deleted-entry" onClick={()=>{setCandidateStatus('ALL');setCandidateBatchMode(false);setSelectedCandidateKeys(new Set())}}>返回全部</button>:deletedCandidateCount>0?<button type="button" className="candidate-deleted-entry" onClick={()=>{setCandidateStatus('DELETED');setCandidateBatchMode(true);setSelectedCandidateKeys(new Set())}}>已删除 <em>{deletedCandidateCount}</em></button>:null}<button className={candidateBatchMode?'active candidate-batch-toggle':'candidate-batch-toggle'} onClick={()=>{setCandidateBatchMode(!candidateBatchMode);setSelectedCandidateKeys(new Set())}}>{candidateBatchMode?'退出批量':'批量管理'}</button></div><div className="candidate-heading-bottom"><div className="candidate-zone-summary"><span>候选商品 <b>{candidatePlatformOptions.find(option=>option.code===candidatePlatform)?.count || 0}</b></span><span>采集批次 <b>{candidatePlatformRuns.length}</b></span><span>采集方式 <b>{candidateMethodGroups.length}</b></span><span>当前显示 <b>{candidateArea==='SUPPLY'?visibleSupplyCandidates.length:visibleMarketCandidates.length}</b></span></div><div className="candidate-heading-switch"><button type="button" className="eliminated-entry-link" onClick={()=>setPage('eliminated')}>淘汰产品 →</button><div className="candidate-view-switch"><button className={candidateMethod==='ALL'?'active':''} onClick={()=>{setCandidateMethod('ALL');setCandidateRunId('ALL');setCandidateView('ALL')}}>全部商品</button><button className={candidateMethod==='KEYWORD'?'active':''} onClick={()=>{setCandidateMethod('KEYWORD');setCandidateRunId('ALL');setCandidateView('ALL')}}>关键词搜索</button><button className={candidateMethod==='PRODUCT_URL'?'active':''} onClick={()=>{setCandidateMethod('PRODUCT_URL');setCandidateRunId('ALL');setCandidateView('ALL')}}>单链接采集</button><button className={candidateMethod==='CATEGORY_URL'?'active':''} onClick={()=>{setCandidateMethod('CATEGORY_URL');setCandidateRunId('ALL');setCandidateView('ALL')}}>类目页采集</button></div></div></div></div>
        {candidateArea==='SUPPLY'&&<SharedCandidateSyncBar sync={supplySync} onSync={()=>void syncSharedCandidates()}/>}
        {candidateBatchMode&&<div className="candidate-batchbar"><label><input type="checkbox" aria-label="全选当前页候选" checked={areAllListKeysSelected(selectedCandidateKeys,candidatePageKeys)} ref={el=>{if(el)el.indeterminate=!areAllListKeysSelected(selectedCandidateKeys,candidatePageKeys)&&candidatePageKeys.some(key=>selectedCandidateKeys.has(key))}} onChange={event=>setSelectedCandidateKeys(current=>toggleListPageKeys(current,candidatePageKeys,event.target.checked))}/>全选当前页</label><span>已选 <b>{selectedCandidateKeys.size}</b> 个</span><button type="button" disabled={!selectedCandidateKeys.size} onClick={()=>setSelectedCandidateKeys(new Set())}>清空勾选</button><button className={candidateStatus==='DELETED'?'':'danger'} disabled={!selectedCandidateKeys.size} onClick={()=>void updateCandidates(candidateStatus==='DELETED'?'restore':'purge',[...selectedCandidateKeys])}>{candidateStatus==='DELETED'?'恢复已选':'删除已选'}</button>{candidateStatus==='DELETED'&&<button className="danger" disabled={!selectedCandidateKeys.size} onClick={()=>void updateCandidates('purge',[...selectedCandidateKeys])}>彻底删除</button>}</div>}
        {candidateView === 'BATCH' ? <div className="candidate-group-grid">{candidatePlatformRuns.length===0?<EmptyState title="暂无采集批次" description="该平台完成采集后，会在这里形成独立批次。" action="去采集" onAction={()=>setPage('tasks')}/>:candidatePlatformRuns.map(run=><button key={run.id} className="candidate-group-card" onClick={()=>{setCandidateRunId(run.id);setCandidateMethod('ALL');setCandidateView('ALL')}}><small>{new Date(run.completedAt).toLocaleString('zh-CN')}</small><b>{run.platformCode} · {methodName(run.collectionMethod)}</b><p>{run.sourceEntry || '未记录采集入口'}</p><div><span>采集 {run.collectedCount}</span><span>新增 {run.newCount}</span><span>更新 {run.updatedCount}</span><span>AI入选 {run.selectedCount}</span></div></button>)}</div> : candidateView === 'METHOD' ? <div className="candidate-group-grid">{candidateMethodGroups.length===0?<EmptyState title="暂无采集方式记录" description="该平台完成采集后会按关键词、单链接和类目页自动归类。" action="去采集" onAction={()=>setPage('tasks')}/>:candidateMethodGroups.map(group=><button key={group.method} className="candidate-group-card" onClick={()=>{setCandidateMethod(group.method);setCandidateRunId('ALL');setCandidateView('ALL')}}><small>COLLECTION METHOD</small><b>{methodName(group.method)}</b><p>共 {group.runs.length} 个采集批次</p><div><span>去重商品 {group.productCount}</span><span>AI入选 {group.selectedCount}</span></div></button>)}</div> : candidateArea === 'SUPPLY' ? <>
          {visibleSupplyCandidates.length === 0 ? <EmptyState title="暂无供应链候选" description={preferredHiddenCandidateCount>0?'已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选。':'当前筛选条件下没有候选商品。'} action="清除筛选" onAction={()=>{setCandidateRunId('ALL');setCandidateMethod('ALL');setCandidateStatus('ALL')}} /> : <div className="product-grid" ref={supplyCandidateGridRef}>{supplyCandidateSlice.items.map(product=>{const candidateKey=`${product.platformCode}:${product.url}`;const sources=candidateProvenance(candidateKey);const source=sources[0];const catalog=candidateCatalogPath(product);const preferred=isPreferredSupply(product);return <SupplyCandidateCard key={`supply-${product.url}`} product={product} candidateKey={candidateKey} sourceCount={sources.length} sourceText={source?`${methodName(source.collectionMethod)} · ${source.sourceEntry}`:'采集来源待补充'} catalog={catalog} batchMode={candidateBatchMode} checked={selectedCandidateKeys.has(candidateKey)} preferred={preferred} canEdit={erpCanEdit} onToggle={()=>toggleCandidateSelection(candidateKey)} onRestore={()=>void updateCandidates('restore',[candidateKey])} onPurge={()=>void updateCandidates('purge',[candidateKey])} onPrefer={()=>preferred?setPage('comparison'):preferSupplyCandidate(product)} onOpen={()=>openSupplyProduct(product)} rereading={rereadingCandidateKeys.has(candidateKey)} onReread={()=>void rereadCandidate(product)} onEliminate={()=>setEliminateCandidate(product)}/>})}</div>}
          {visibleSupplyCandidates.length>0&&<ListPaginationBar slice={supplyCandidateSlice} onPageChange={supplyCandidatePg.setPage} onPageSizeChange={supplyCandidatePg.setPageSize} ariaLabel="供应链候选分页" scrollTargetRef={supplyCandidateGridRef}/>}
        </> : <>
          {visibleMarketCandidates.length === 0 ? <EmptyState title="暂无跨境方候选" description="当前筛选条件下没有候选商品。" action="清除筛选" onAction={()=>{setCandidateRunId('ALL');setCandidateMethod('ALL');setCandidateStatus('ALL')}} /> : <div className="product-grid" ref={marketCandidateGridRef}>{marketCandidateSlice.items.map(product=>{const candidateKey=`OZON:${product.url}`;const sources=candidateProvenance(candidateKey);const source=sources[0];return <article className={`product-card candidate-product-card${product.candidateDeletedAt?' is-deleted':''}`} key={`market-${product.url}`}><div className="candidate-card-tools">{candidateBatchMode?<label title="选择商品"><input type="checkbox" checked={selectedCandidateKeys.has(candidateKey)} onChange={()=>toggleCandidateSelection(candidateKey)}/></label>:product.candidateDeletedAt?<><button title="恢复商品" onClick={()=>void updateCandidates('restore',[candidateKey])}>恢复</button><button className="danger" title="彻底删除" onClick={()=>void updateCandidates('purge',[candidateKey])}>删除</button></>:<button className="danger" title="从AI候选删除" onClick={()=>void updateCandidates('delete',[candidateKey])}>×</button>}</div><button type="button" className="product-image" title="打开 Ozon 原商品详情" aria-label={`打开 Ozon 商品：${product.title}`} onClick={()=>openProduct(product)}>{product.imageUrl ? <img src={product.imageUrl} alt={product.title} /> : <span>无图片</span>}<span className="image-link-hint">查看 Ozon 详情 ↗</span></button><div className="product-info"><small>Ozon · ID {product.productId || '待识别'} · 来源批次 {sources.length}</small><b title={product.title}>{product.title}</b><strong>{priceInCny(product.priceText)}</strong><div className="original-price">{source ? `${methodName(source.collectionMethod)} · ${source.sourceEntry}` : '采集来源待补充'}</div><div className="product-tags"><span>{product.candidateDeletedAt?'已删除':'待市场分析'}</span><span>{product.brand || '品牌待识别'}</span></div><div className="product-actions candidate-next-actions"><button className="search-1688" disabled={Boolean(product.candidateDeletedAt)} onClick={()=>importCandidate('MARKET', product)}>进入AI选品 <i>→</i></button><button disabled={Boolean(product.candidateDeletedAt)} onClick={()=>searchOn1688(product)}>搜同款</button><button onClick={()=>openProduct(product)}>详情 <i>↗</i></button></div></div></article>})}</div>}
          {visibleMarketCandidates.length>0&&<ListPaginationBar slice={marketCandidateSlice} onPageChange={marketCandidatePg.setPage} onPageSizeChange={marketCandidatePg.setPageSize} ariaLabel="跨境候选分页" scrollTargetRef={marketCandidateGridRef}/>}
        </>}
        </div>
      </section></PageFrame>}
      {alive('sourcing')&&<PageFrame show={page==='sourcing'}>{ activeWarehouse!=='GIGACLOUD' && (activeWarehouseProfile.kind==='SUPPLY'?<SupplyPlatformComparisonWorkspace warehouse={activeWarehouse} products={supplyProducts.filter(item=>item.platformCode===activeWarehouse&&!item.candidateDeletedAt&&!isExcludedSupply(item))} onCandidates={()=>setPage('ozon')} onSelection={product=>void importCandidate('SUPPLY',product)} onOpen={openSupplyProduct}/>:<ComparisonWorkspace warehouseName={activeWarehouseProfile.name} warehouseRules={warehouseRuleProfiles[activeWarehouse]} records={warehouseComparisons} onRecordsChange={next=>setComparisons(current=>[...current.filter(item=>!warehouseComparisons.some(entry=>entry.id===item.id)),...next])} onUpdate={request=>runWithSessionRetry(token=>window.desktop.comparisons.update(sharedOrgId,request,token))} onCandidates={()=>setPage('ozon')} onSearch={async product=>{const url=await window.desktop.browser.create1688SearchUrl(product.title);setPage('tasks');setPlatform('1688');setTimeout(()=>void window.desktop.browser.openTab('1688',url,`${product.title} · 1688搜款`),80)}} onSelection={async record=>{const imported=await runWithSessionRetry(token=>window.desktop.selections.import(sharedOrgId,{sourceArea:'MARKET',product:record.marketProduct,...inferCatalog(record.marketProduct.title),comparison:record},token));setSelectionItems(current=>[imported,...current.filter(item=>item.id!==imported.id)]);setPage('comparison')}} onPromote={async record=>{const result=await runWithSessionRetry(token=>window.desktop.comparisons.promote(sharedOrgId,{id:record.id,...inferCatalog(record.marketProduct.title),tertiaryCategory:'待细分'},token));setComparisons(current=>current.map(item=>item.id===record.id?result.comparison:item));setSelectionItems(current=>[result.selection,...current.filter(item=>item.id!==result.selection.id)]);setWorkflowCounts(await window.desktop.workflow.counts())}} onOpenMarket={product=>openProduct(product)} onOpenSupply={url=>{setPage('tasks');setPlatform('1688');void window.desktop.browser.openTab('1688',url,'1688货源')}} />)}</PageFrame>}
      {alive('comparison')&&<PageFrame show={page==='comparison'}>{ <>{error && <div className="error">{error}{error.includes('货盘仓库')&&<button type="button" style={{marginLeft:8}} onClick={()=>{setError('');setPage('review')}}>去正式入库处理 →</button>}</div>}<SelectionWorkspace panel={selectionPanel} warehouseName={activeWarehouseProfile.name} items={warehouseSelectionItems} onItemsChange={mergeWarehouseSelections} onDecision={()=>{void window.desktop.workflow.counts().then(setWorkflowCounts);void loadSharedWarehouse().then(setWarehouseProducts)}} onCandidates={()=>setPage('ozon')} onReturnCandidate={returnSelectionToCandidates} onOpen={item=>{const browserPlatform:Platform=item.platformCode==='1688'?'1688':item.platformCode==='OZON'?'ozon':'web';setPage('tasks');setPlatform(browserPlatform);void window.desktop.browser.openTab(browserPlatform,item.sourceUrl,item.title)}} operator={operatorLabel} joinSupply={joinSupply} sourceTextFor={candidateSourceText} onBatchRereadMissing={()=>void batchRereadMissingFacts(activeWarehouse as '1688'|'GIGACLOUD')} batchRereadBusy={batchRereadMissingBusy} /></>}</PageFrame>}
      {alive('eliminated')&&<PageFrame show={page==='eliminated'}>{<EliminatedProductsPage onBack={()=>setPage('comparison')} onDataChange={refreshSelectionAndCandidates}/>}</PageFrame>}
      {alive('review')&&<PageFrame show={page==='review'}>{ <CatalogWorkspace panel={catalogPanel} paths={activeWarehouseProfile.kind==='SUPPLY'?(activeWarehouse==='GIGACLOUD'?mergeSharedPoolReviewRows(activeWarehouse, warehouseProducts, inboundQueueItems):warehouseProducts.filter(item=>item.warehouseCode===activeWarehouse)).map(item=>({id:item.id,category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory})):warehouseSelectionItems.filter(item=>item.decision==='APPROVED').map(item=>({id:item.id,category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory||'待细分'}))}>{category=>activeWarehouseProfile.kind==='SUPPLY'?<SupplyWarehouseWorkspace products={(activeWarehouse==='GIGACLOUD'?mergeSharedPoolReviewRows(activeWarehouse, warehouseProducts, inboundQueueItems):warehouseProducts.filter(item=>item.warehouseCode===activeWarehouse)).filter(item=>catalogSelectionMatches(item,category))} onOpenInboundPending={()=>openWarehouseInboundQueue()} warehouse={activeWarehouse as '1688'|'GIGACLOUD'} onOpenSelection={()=>setPage('comparison')} onOpenCatalog={()=>setPage('catalog')} downloads={Object.fromEntries(supplyDownloads.map(record=>[record.warehouseProductId,record]))} downloadingIds={downloadingIds} notices={reviewNotices} onDownload={item=>void handleWarehouseDownload(item)} onOpenDownload={id=>void window.desktop.warehouses.openDownload(id).catch(reason=>reviewNotice(id,reason instanceof Error?reason.message:'打开下载目录失败'))} delistedProducts={delistedWarehouseProducts.filter(item=>item.warehouseCode===activeWarehouse)} canEdit={erpCanEdit} onSetRegion={(item,region)=>void handleSetRegion(item,region)} onCopyPallet={item=>void handleCopyPallet(item)} copiedIds={copiedPalletIds} onOpenSource={openWarehouseSource} onReturnPreferred={item=>void handleReturnPreferred(item)} onRestoreProduct={item=>void handleRestoreProduct(item)} onDeleteProduct={item=>void handleDeleteProduct(item)} onDelist={handleDelistWarehouse} joinSupply={joinSupply} sourceTextFor={candidateSourceText} selectionScores={selectionScoreById} onRereadSource={rereadWarehouseSource} rereadingKeys={rereadingCandidateKeys} onGoLogin={code=>void openSupplyLogin(code)} onBatchRereadMissing={()=>void batchRereadMissingFacts(activeWarehouse as '1688'|'GIGACLOUD')} batchRereadBusy={batchRereadMissingBusy} />:<MarketOpportunityWarehouse warehouse={activeWarehouse as 'ALIEXPRESS'|'OZON'} items={warehouseSelectionItems.filter(item=>item.decision==='APPROVED'&&catalogSelectionMatches(item,category))} onOpenSelection={()=>setPage('comparison')} onOpen={item=>{setPage('tasks');setPlatform(item.platformCode==='OZON'?'ozon':'web');void window.desktop.browser.openTab(item.platformCode==='OZON'?'ozon':'web',item.sourceUrl,item.title)}} />}</CatalogWorkspace>}</PageFrame>}
      {createPortal(supplyErrorModal ? (
        <div className="supply-error-overlay" onClick={() => setSupplyErrorModal(null)}>
          <div className="supply-error-modal" role="dialog" aria-modal="true" onClick={event => event.stopPropagation()}>
            <b>{supplyErrorModal.kind === 'login' ? `需要登录${supplyErrorModal.warehouse === 'GIGACLOUD' ? '大健云仓' : '1688'}` : supplyErrorModal.kind === 'network' ? '网络连接失败' : supplyErrorModal.kind === 'verify' ? '需要安全验证' : supplyErrorModal.kind === 'server' ? '服务器处理失败' : '登录会话已过期'}</b>
            <p>{supplyErrorModal.text}</p>
            <div className="supply-error-modal-actions">
              {supplyErrorModal.kind === 'login' ? <button type="button" className="primary" onClick={() => { const target = supplyErrorModal.warehouse; setSupplyErrorModal(null); void openSupplyLogin(target) }}>去登录</button> : null}
              {supplyErrorModal.kind === 'verify' && supplyErrorModal.warehouse === 'GIGACLOUD' ? <button type="button" className="primary" onClick={() => { const target = supplyErrorModal.warehouse; setSupplyErrorModal(null); void openSupplySessionHome(target) }}>去大健云仓会话处理</button> : null}
              <button type="button" onClick={() => setSupplyErrorModal(null)}>{supplyErrorModal.kind === 'login' ? '稍后再说' : '知道了'}</button>
            </div>
          </div>
        </div>
      ) : null, document.body)}
      {alive('catalog')&&<PageFrame show={page==='catalog'}>{ <CatalogManager usagePaths={[...selectionItems.map(item=>({id:item.id,category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory||'待细分'})),...supplyProducts.filter(item=>item.selected).map(stockCatalogPath)]} onChanged={()=>setCatalogRevision(value=>value+1)} />}</PageFrame>}
      {alive('image-studio')&&<PageFrame show={page==='image-studio'}>{ pageAllowed('image-studio') && <ImageStudio product={imageProduct} marketplaceSelection={imageMarketplaceSelection} onOpenInventory={()=>setPage(imageMarketplaceSelection?'publishing':'review')} />}</PageFrame>}
      {alive('realshift')&&<PageFrame show={page==='realshift'}>{ pageAllowed('realshift') && <RealShiftWorkbench />}</PageFrame>}
      {alive('publishing')&&<PageFrame show={page==='publishing'}>{ <PublishingWorkspace products={warehouseProducts} onInventory={()=>setPage('review')} onCreateImage={(item,selection)=>{setImageMarketplaceSelection(selection);setImageProduct(item);setPage('image-studio')}} />}</PageFrame>}
      {page === 'procurement' && <section className="content-page"><div className="page-toolbar"><div><b>采购与履约数据库</b><small>销售订单、供应商采购单、采购明细、物流单号和履约状态</small></div></div><EmptyState title="暂无采购发货任务" description="跨境订单进入后，按 SKU 和供应商自动生成采购及发货履约记录。" action="查看AI发布" onAction={()=>setPage('publishing')} /></section>}
      {page === 'finance' && pageAllowed('finance') && <section className="content-page"><div className="page-toolbar"><div><b>财务成本利润台账</b><small>销售、采购、运费、平台费、退款、汇率和利润对账</small></div></div><EmptyState title="暂无待核算账期" description="订单、采购和物流产生的费用会自动进入财务流水并按账期对账。" action="查看采购发货" onAction={()=>setPage('procurement')} /></section>}
      {alive('ai-support')&&<PageFrame show={page==='ai-support'}>{ pageAllowed('ai-support') && <AiSupportFramework />}</PageFrame>}
      {alive('feishu')&&<PageFrame show={page==='feishu'}>{ pageAllowed('feishu') && <FeishuBotPage activeTask={activeTask} />}</PageFrame>}
      {alive('amazon-data-source')&&<PageFrame show={page==='amazon-data-source'}>{ <AmazonDataSourcePage onBack={()=>setPage('llm-keys')} />}</PageFrame>}
      {alive('llm-keys')&&<PageFrame show={page==='llm-keys'}>{<LlmApiKeysPage onBack={()=>setPage('ai-hq')} onOpenAmazonDataSource={()=>setPage('amazon-data-source')}/>}</PageFrame>}
      {alive('linduo-mall')&&<PageFrame show={page==='linduo-mall'}>{<LinduoModelMallPage onBack={()=>setPage('ai-hq')} onOpenLlmKeys={()=>setPage('llm-keys')} onOpenLinduo={mode => setLinduoModal(mode)} />}</PageFrame>}
      {alive('bailian-mall')&&<PageFrame show={page==='bailian-mall'}>{<BailianModelMallPage onBack={()=>setPage('ai-hq')} />}</PageFrame>}
      {eliminateCandidate&&<EliminateReasonDialog kind="candidate" title={eliminateCandidate.title} meta={`${eliminateCandidate.platformCode} · ID ${eliminateCandidate.productId||'待识别'} · ${eliminateCandidate.url}`} onCancel={()=>setEliminateCandidate(null)} onConfirm={reason=>void confirmEliminateCandidate(reason)} />}
      {factsGate&&<FactsGateDialog title={factsGate.product.title} meta={`${factsGate.product.platformCode} · ID ${factsGate.product.productId||'待识别'} · ${factsGate.product.url}`} missing={factsGate.missing} canEdit={erpCanEdit} onCancel={()=>setFactsGate(null)} onReread={()=>{const target=factsGate.product;setFactsGate(null);rereadCandidate(target)}} />}
      {linduoModal === 'assignment' && (
        <LinduoAssignmentModal onClose={() => setLinduoModal(null)} />
      )}
      {linduoModal === 'preference' && (
        <LinduoPreferenceModal onClose={() => setLinduoModal(null)} />
      )}
      {historyMigration && (
        <div className="eliminate-dialog-backdrop" onClick={() => { if (!historyMigrationBusy) setHistoryMigration(null) }}>
          <div className="eliminate-dialog" role="dialog" aria-label="合并本地历史数据到组织共享" onClick={event => event.stopPropagation()}>
            <header>
              <div><small>SHARED WORKFLOW</small><h3>合并本地历史数据</h3><p>发现本机历史优选/入库尚未共享到组织</p></div>
              <button type="button" disabled={historyMigrationBusy} onClick={() => setHistoryMigration(null)}>×</button>
            </header>
            <div className="eliminate-reason-group">
              <p style={{ lineHeight: 1.8, margin: 0 }}>
                待合并：<b>{historyMigration.preview.selToCreate}</b> 条优选、<b>{historyMigration.preview.whToCreate}</b> 条入库、<b>{historyMigration.preview.inboundToCreate}</b> 条入库队列、<b>{historyMigration.preview.elimToCreate ?? 0}</b> 条淘汰。<br />
                合并后全组织实时可见，避免重复加工。<b>仅新增、不覆盖</b>既有共享数据；已存在的 {historyMigration.preview.selSkipped + historyMigration.preview.whSkipped + historyMigration.preview.inboundSkipped + (historyMigration.preview.elimSkipped ?? 0)} 条自动跳过。
              </p>
            </div>
            <footer>
              <button type="button" disabled={historyMigrationBusy} onClick={() => setHistoryMigration(null)}>暂不合并</button>
              <button type="button" className="primary" disabled={historyMigrationBusy} onClick={() => void confirmHistoryMigration()}>{historyMigrationBusy ? '合并中…' : '确认合并'}</button>
            </footer>
          </div>
        </div>
      )}
      {historyMigrationNotice && <div className="workflow-migration-toast" role="status">{historyMigrationNotice}</div>}
    </main>
  </div>
}

type PublishSection = 'SELECTION'|'IMAGES'|'WASH'|'CENTER'|'PRODUCTS'|'STORES'|'ISSUES'|'AUDIT'
type LocalPublishStore = { id:string; name:string; sellerId:string; enabled:boolean }

function CredentialPanel({ accountId, platformCode, onStatusChange }: { accountId:string; platformCode:string; onStatusChange?:()=>void|Promise<void> }) {
  const [open,setOpen] = useState(false)
  const [username,setUsername] = useState('')
  const [password,setPassword] = useState('')
  const [passwordSaved,setPasswordSaved] = useState(false)
  const [autoFill,setAutoFill] = useState(false)
  const [message,setMessage] = useState('')
  const [vaultBlocked,setVaultBlocked] = useState(false)
  const [loginUrlOverride,setLoginUrlOverride] = useState('')
  useEffect(()=>{setLoginUrlOverride(localStorage.getItem(`supply-login-url:${accountId}`)||'')},[accountId])
  const passwordRef = useRef<HTMLInputElement>(null)
  const failWith = (reason: unknown, fallback: string) => { const text = unwrapIpcError(reason instanceof Error ? reason.message : fallback); setVaultBlocked(/钥匙串|解密/.test(text)); setMessage(text || fallback) }
  useEffect(()=>{let active=true;void window.desktop.marketplace.credentialStatus(accountId).then(status=>{if(!active)return;setUsername(status.username);setPasswordSaved(status.passwordSaved);setAutoFill(status.mode==='AUTO_FILL')}).catch(()=>undefined);return()=>{active=false}},[accountId])
  const save = async()=>{try{const status=await window.desktop.marketplace.saveCredential({accountId,platformCode,username,password:password||undefined,mode:autoFill?'AUTO_FILL':'SESSION_ONLY'});setPasswordSaved(status.passwordSaved);setPassword('');setVaultBlocked(false);await onStatusChange?.();window.dispatchEvent(new CustomEvent('credential-status-change',{detail:{accountId}}));setMessage('凭据已使用系统安全存储保存')}catch(reason){failWith(reason,'凭据保存失败')}}
  const openLogin = async()=>{try{await window.desktop.marketplace.openCredentialLogin(accountId,platformCode,loginUrl);setMessage('已打开平台专用登录页，等页面加载后可填写或登录')}catch(reason){failWith(reason,'登录页打开失败')}}
  const fill = async(submit=false)=>{try{const result=await window.desktop.marketplace.fillCredential(accountId,submit);setVaultBlocked(false);setMessage(result.verificationRequired?'已提交，当前需要验证码/邮箱/短信人工验证':result.submitted?'已填写并点击登录，请等待页面返回结果':result.usernameFilled||result.passwordFilled?'已安全填入，请人工确认后提交':'当前页未找到可用的登录输入框')}catch(reason){failWith(reason,'自动填充失败')}}
  const clear = async()=>{if(!window.confirm('确定删除当前账号已保存的登录凭据？'))return;await window.desktop.marketplace.deleteCredential(accountId);setUsername('');setPassword('');setPasswordSaved(false);setAutoFill(false);await onStatusChange?.();window.dispatchEvent(new CustomEvent('credential-status-change',{detail:{accountId}}));setMessage('凭据已删除')}
  const loginUrl=loginUrlOverride||(platformCode==='GIGACLOUD'?'https://www.gigab2b.com/index.php?route=account/login':platformCode==='1688'?'https://login.1688.com/':platformCode==='EBAY'?'https://www.ebay.com/signin/':palletHomeUrls[platformCode as ProductWarehouseCode]||'')
  return <div className="credential-panel"><button type="button" className="credential-toggle" onClick={()=>setOpen(!open)}><span><b>登录凭据</b><small>{passwordSaved?'密码已安全保存':'未配置密码'}</small></span><em>{open?'⌃':'⌄'}</em></button>{open&&<div className="credential-body"><label>登录页地址<input value={loginUrl} onChange={event=>{setLoginUrlOverride(event.target.value);try{localStorage.setItem(`supply-login-url:${accountId}`,event.target.value)}catch{ /* 使用当前会话配置 */ }}} placeholder="平台登录页网址，可手填并记忆"/></label><label>登录账号<input value={username} onChange={event=>setUsername(event.target.value)} autoComplete="off" placeholder="邮箱、手机号或用户名"/></label><label>登录密码<input ref={passwordRef} type="password" value={password} onChange={event=>setPassword(event.target.value)} autoComplete="new-password" placeholder={passwordSaved?'已保存，留空表示不修改':'输入密码'}/></label><label className="credential-check"><input type="checkbox" checked={autoFill} onChange={event=>setAutoFill(event.target.checked)}/><span>会话失效时允许安全自动填写</span></label><div className="credential-actions"><button type="button" onClick={()=>void openLogin()}>打开登录页</button><button type="button" className="primary" disabled={!username.trim()||(!password&& !passwordSaved)} onClick={()=>void save()}>保存凭据</button><button type="button" disabled={!passwordSaved} onClick={()=>void fill(false)}>仅填写</button><button type="button" className="primary" disabled={!passwordSaved} onClick={()=>void fill(true)}>填写并登录</button><button type="button" className="danger" disabled={!passwordSaved} onClick={()=>void clear()}>清除</button></div>{message&&<p className={vaultBlocked?'credential-error':''}>{message}{vaultBlocked&&<button type="button" onClick={()=>{setVaultBlocked(false);setPassword('');setMessage('请重新输入密码后点击『保存凭据』，系统将用当前钥匙串重新加密保存');window.setTimeout(()=>passwordRef.current?.focus(),0)}}>重存密码</button>}</p>}<small className="credential-note">验证码、短信、扫码和风控验证需人工完成；系统不会自动绕过。</small></div>}</div>
}

function PublishingWorkspace({ products, onInventory, onCreateImage }: { products: SupplyWarehouseProduct[]; onInventory: () => void; onCreateImage:(product:SupplyWarehouseProduct,selection:MarketplaceSelectionProduct)=>void }) {
  const [platform,setPlatform] = useState<MarketplacePlatformCode>('OZON')
  const [section,setSection] = useState<PublishSection>('SELECTION')
  const [platformSelections,setPlatformSelections] = useState<MarketplaceSelectionProduct[]>([])
  const [query,setQuery] = useState('')
  const [status,setStatus] = useState<'ALL'|MarketplacePublishStatus>('ALL')
  const [stores,setStores] = useState<LocalPublishStore[]>(()=>{try{return JSON.parse(localStorage.getItem('ozon-publish-stores')||'[]')}catch{return[]}})
  const [items,setItems] = useState<MarketplacePublishDraft[]>([])
  const [audits,setAudits] = useState<MarketplacePublishAudit[]>([])
  const platformProfiles:{code:MarketplacePlatformCode;name:string;market:string;ready:boolean}[] = [
    {code:'OZON',name:'Ozon',market:'俄罗斯及独联体',ready:true},{code:'AMAZON',name:'Amazon',market:'全球站点',ready:false},{code:'EBAY',name:'eBay',market:'全球站点',ready:false},{code:'ALIEXPRESS',name:'AliExpress',market:'跨境零售',ready:false},{code:'TEMU',name:'Temu',market:'全托管与半托管',ready:false}
  ]
  const activePlatform = platformProfiles.find(item=>item.code===platform)!
  const saveStores = (next:LocalPublishStore[])=>{setStores(next);localStorage.setItem('ozon-publish-stores',JSON.stringify(next))}
  const addStore = ()=>{const name=window.prompt('请输入Ozon店铺名称')?.trim();if(!name)return;const sellerId=window.prompt('请输入Seller ID（可稍后补充）')?.trim()||'';saveStores([...stores,{id:crypto.randomUUID(),name,sellerId,enabled:true}])}
  const reloadPublishData = async(code:MarketplacePlatformCode)=>{const [drafts,nextAudits]=await Promise.all([window.desktop.marketplacePublish.list(code),window.desktop.marketplacePublish.audits(code)]);setItems(drafts);setAudits(nextAudits)}
  useEffect(()=>{void Promise.all([window.desktop.marketplaceSelections.list(platform).then(setPlatformSelections),reloadPublishData(platform)])},[platform])
  usePageRefresh(()=>{void window.desktop.marketplaceSelections.list(platform).then(setPlatformSelections);void reloadPublishData(platform)})
  const addPlatformSelection = async(product:SupplyWarehouseProduct)=>{const item=await window.desktop.marketplaceSelections.import(platform,product.id);setPlatformSelections(current=>[item,...current.filter(entry=>entry.id!==item.id)])}
  const importProducts = async()=>{if(!platformSelections.length){setSection('SELECTION');return}const storeId=stores[0]?.id||'';await Promise.all(platformSelections.map(product=>window.desktop.marketplacePublish.create(product.id,storeId)));await reloadPublishData(platform)}
  const updateItem = async(id:string,patch:Parameters<typeof window.desktop.marketplacePublish.update>[0],action:string)=>{const next=await window.desktop.marketplacePublish.update({...patch,id},action);setItems(current=>current.map(item=>item.id===id?next:item));setAudits(await window.desktop.marketplacePublish.audits(platform))}
  const validate = async(item:MarketplacePublishDraft)=>{const checks=[item.title?'标题已完成':'缺少标题',item.platformSku?'SKU已完成':'缺少SKU',item.imageUrl?'主图已完成':'缺少主图',item.priceText?'价格已完成':'缺少价格',item.storeId?'已分配店铺':'未分配店铺'];const passed=!checks.some(value=>value.startsWith('缺少')||value.startsWith('未分配'));await updateItem(item.id,{id:item.id,checks,status:passed?'VALIDATED':'FAILED',error:passed?'':'发布资料不完整'},passed?'模拟发布通过':'模拟发布失败')}
  const platformItems=items
  const visible=platformItems.filter(item=>(status==='ALL'||item.status===status)&&(!query.trim()||`${item.title} ${item.platformSku}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  const current=visible[0]
  const ozonPublishListRef=useRef<HTMLDivElement|null>(null)
  const ozonProductsListRef=useRef<HTMLDivElement|null>(null)
  const ozonIssuesListRef=useRef<HTMLDivElement|null>(null)
  const ozonPublishPg=useListPagination(listPageSizeStorageKey('publishing:ozon-publish'),[platform,section,query,status])
  const ozonProductsPg=useListPagination(listPageSizeStorageKey('publishing:ozon-products'),[platform,section])
  const ozonIssuesPg=useListPagination(listPageSizeStorageKey('publishing:ozon-issues'),[platform,section])
  const ozonPublishSlice=ozonPublishPg.paginate(visible)
  const ozonProductsSlice=ozonProductsPg.paginate(platformItems)
  const issueItems=platformItems.filter(item=>item.status==='FAILED'||item.error)
  const ozonIssuesSlice=ozonIssuesPg.paginate(issueItems)
  const statusLabel:Record<MarketplacePublishStatus,string>={DRAFT:'发布草稿',VALIDATED:'待上传草稿',SELLER_DRAFT:'Ozon草稿',REVIEW:'审核中',PUBLISHED:'已发布',FAILED:'失败'}
  const platformTabs=<div className="publishing-platform-tabs" role="tablist" aria-label="发布平台">{platformProfiles.map(item=><button key={item.code} role="tab" aria-selected={platform===item.code} className={platform===item.code?'active':''} onClick={()=>{setPlatform(item.code);setSection('SELECTION')}}><b>{item.name}</b><small>{item.market}</small><em>{item.ready?(item.code==='OZON'&&stores.length?`${stores.length}店铺`:'已开通'):'待接入'}</em></button>)}</div>
  const operationNav=<div className="ozon-publish-subnav" role="tablist" aria-label="发布工作区">{([['SELECTION','平台选品库'],['IMAGES','AI做图'],['WASH','AI洗图'],['CENTER','发布中心'],['PRODUCTS','在线商品'],['STORES','店铺管理'],['ISSUES','审核与异常'],['AUDIT','发布记录']] as const).map(([value,label])=><button key={value} role="tab" aria-selected={section===value} className={section===value?'active':''} onClick={()=>setSection(value)}>{label}</button>)}</div>
  const openStudio=(selection:MarketplaceSelectionProduct)=>{const source=products.find(product=>product.id===selection.supplyProductId);if(source)onCreateImage(source,selection)}
  const selectionContent=<PlatformSelectionLibrary platform={activePlatform.name} warehouseProducts={products} selections={platformSelections} onAdd={product=>void addPlatformSelection(product)} onCreateImage={openStudio}/>
  if(platform!=='OZON')return <section className="publishing-page"><div className="publishing-top"><div><small>MARKETPLACE OPERATIONS</small><h2>{activePlatform.name}运营工作台</h2><p>选品、素材和发布资料按平台独立保存</p></div><span><i/>{activePlatform.ready?'已开通':'发布器待接入'}</span></div>{platformTabs}{operationNav}{section==='SELECTION'?selectionContent:section==='IMAGES'?<PlatformMediaQueue title={`${activePlatform.name} AI做图`} items={platformSelections} action="进入AI做图" onAction={openStudio}/>:section==='WASH'?<PlatformMediaQueue title={`${activePlatform.name} AI洗图`} items={platformSelections} action="进入AI洗图" onAction={openStudio}/>:<EmptyState title={`${activePlatform.name}${section==='CENTER'?'发布器':'运营功能'}待接入`} description="当前已建立独立选品库和素材入口，正式发布需接入该平台官方API。" action="查看平台选品库" onAction={()=>setSection('SELECTION')}/>}</section>
  return <section className="publishing-page"><div className="publishing-top"><div><small>MARKETPLACE OPERATIONS</small><h2>Ozon运营工作台</h2><p>Ozon选品、素材、店铺和发布记录独立管理</p></div><span><i/>安全测试模式</span></div>{platformTabs}{operationNav}
    {section==='SELECTION'&&selectionContent}
    {section==='IMAGES'&&<PlatformMediaQueue title="Ozon AI做图" items={platformSelections} action="进入AI做图" onAction={openStudio}/>}
    {section==='WASH'&&<PlatformMediaQueue title="Ozon AI洗图" items={platformSelections} action="进入AI洗图" onAction={openStudio}/>} 
    {section==='CENTER'&&<div className="publishing-layout"><aside className="publishing-control"><div className="publish-card"><b>Ozon发布账号</b><label>发布站点<select><option>Ozon 俄罗斯站</option></select></label><label>卖家账号<select value={stores[0]?.id||''} disabled={!stores.length}><option value="">{stores.length?'选择店铺':'尚未配置账号'}</option>{stores.map(store=><option key={store.id} value={store.id}>{store.name}</option>)}</select></label><div className="publish-connect"><i/><span><b>{stores.length?'店铺已配置 · API待授权':'平台API未连接'}</b><small>未配置官方授权时仅保存本地草稿。</small></span></div><button onClick={addStore}>＋ 新增Ozon店铺</button></div><div className="publish-card"><b>安全发布规则</b><span>✓ 发布前必须人工确认</span><span>✓ 默认库存0，不直接在线销售</span><span>✓ 模拟校验与草稿上传分开</span><span>✓ 保存操作记录与失败原因</span></div></aside><main className="publishing-workspace"><div className="publishing-heading"><div><b>Ozon商品发布</b><small>从Ozon平台选品库生成发布草稿</small></div><button className="primary" onClick={()=>void importProducts()}>＋ 从Ozon选品库导入</button></div><div className="publishing-stats">{(['DRAFT','VALIDATED','SELLER_DRAFT','REVIEW','PUBLISHED','FAILED'] as MarketplacePublishStatus[]).map(value=><button key={value} onClick={()=>setStatus(value)}><b>{platformItems.filter(item=>item.status===value).length}</b><small>{statusLabel[value]}</small></button>)}</div><div className="publishing-filters"><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索商品标题、SKU或平台商品ID"/><select value={status} onChange={event=>setStatus(event.target.value as typeof status)}><option value="ALL">全部状态</option>{Object.entries(statusLabel).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div>{visible.length?<div className="ozon-publish-list" ref={ozonPublishListRef}>{ozonPublishSlice.items.map(item=><article key={item.id}><img src={item.imageUrl} alt=""/><div><small>{statusLabel[item.status]} · SKU {item.platformSku}</small><b>{item.title}</b><span>{item.priceText||'价格待配置'} · {stores.find(store=>store.id===item.storeId)?.name||'未分配店铺'}</span>{item.error&&<em>{item.error}</em>}</div><div><button onClick={()=>void validate(item)}>{item.status==='FAILED'?'重新校验':'模拟发布'}</button><button disabled={item.status!=='VALIDATED'} onClick={()=>void updateItem(item.id,{id:item.id,status:'SELLER_DRAFT'},'生成Ozon本地草稿')}>生成草稿</button><button disabled>提交审核</button></div></article>)}</div>:<div className="publishing-empty"><span>◎</span><h3>暂无Ozon发布商品</h3><p>请先将供应仓商品加入Ozon平台选品库。</p><button className="primary" onClick={()=>setSection('SELECTION')}>进入Ozon选品库</button></div>}{visible.length>0&&<ListPaginationBar slice={ozonPublishSlice} onPageChange={ozonPublishPg.setPage} onPageSizeChange={ozonPublishPg.setPageSize} ariaLabel="Ozon发布中心分页" scrollTargetRef={ozonPublishListRef}/>}</main><aside className="publishing-checklist"><div><b>发布资料检查</b><small>{current?current.title:'Ozon平台要求'}</small></div><ul>{['商品基础资料','平台属性映射','价格与库存','图片与详情','物流与退货','合规与风险'].map((label,index)=><li key={label}><span>{index+1}</span><p><b>{label}</b><small>{current?.checks[index]||'待校验'}</small></p><em>{current?.checks[index]?.startsWith('缺少')?'阻断':'待校验'}</em></li>)}</ul><div className="publishing-note"><b>当前为安全测试模式</b><p>未配置Ozon官方授权，不会向平台发送商品数据。</p></div></aside></div>}
    {section==='PRODUCTS'&&<PublishSimplePanel title="Ozon商品管理" note="本系统发布商品、草稿、审核与已上线商品"><div className="publish-table" ref={ozonProductsListRef}>{ozonProductsSlice.items.map(item=><article key={item.id}><img src={item.imageUrl} alt=""/><b>{item.title}</b><span>{item.platformSku}</span><span>{statusLabel[item.status]}</span><span>{item.updatedAt.slice(0,10)}</span></article>)}</div>{platformItems.length>0&&<ListPaginationBar slice={ozonProductsSlice} onPageChange={ozonProductsPg.setPage} onPageSizeChange={ozonProductsPg.setPageSize} ariaLabel="Ozon在线商品分页" scrollTargetRef={ozonProductsListRef}/>}</PublishSimplePanel>}
    {section==='STORES'&&<PublishSimplePanel title="Ozon店铺管理" note="店铺配置本地保存，API凭据接入后应改用系统安全存储"><button className="primary" onClick={addStore}>＋ 新增店铺</button><div className="store-grid">{stores.map(store=><article key={store.id}><b>{store.name}</b><span>Seller ID：{store.sellerId||'待配置'}</span><span>Ozon 俄罗斯站</span><em>API待授权 · 本地配置</em><button onClick={()=>saveStores(stores.map(item=>item.id===store.id?{...item,enabled:!item.enabled}:item))}>{store.enabled?'停用':'启用'}</button></article>)}</div></PublishSimplePanel>}
    {section==='ISSUES'&&<PublishSimplePanel title="审核与异常" note="集中处理资料阻断、草稿失败和平台审核问题"><div className="issue-list" ref={ozonIssuesListRef}>{ozonIssuesSlice.items.map(item=><article key={item.id}><b>{item.title}</b><span>{item.error||'未知异常'}</span><button onClick={()=>validate(item)}>修复后重试</button></article>)}</div>{issueItems.length>0&&<ListPaginationBar slice={ozonIssuesSlice} onPageChange={ozonIssuesPg.setPage} onPageSizeChange={ozonIssuesPg.setPageSize} ariaLabel="Ozon审核异常分页" scrollTargetRef={ozonIssuesListRef}/>}</PublishSimplePanel>}
    {section==='AUDIT'&&<PublishSimplePanel title="发布记录与审计" note="保存店铺分配、校验、草稿和失败重试记录"><div className="audit-list">{audits.map(entry=><article key={entry.id}><time>{new Date(entry.createdAt).toLocaleString('zh-CN')}</time><b>{entry.action}</b><span>{entry.detail}</span></article>)}</div></PublishSimplePanel>}
  </section>
}

function PlatformSelectionLibrary({ platform, warehouseProducts, selections, onAdd, onCreateImage }: { platform:string; warehouseProducts:SupplyWarehouseProduct[]; selections:MarketplaceSelectionProduct[]; onAdd:(product:SupplyWarehouseProduct)=>void; onCreateImage:(selection:MarketplaceSelectionProduct)=>void }) {
  const selectedIds=new Set(selections.map(item=>item.supplyProductId))
  const warehouseColRef=useRef<HTMLDivElement|null>(null)
  const selectionColRef=useRef<HTMLDivElement|null>(null)
  const warehousePg=useListPagination(listPageSizeStorageKey('publishing:warehouse-products'),[platform])
  const selectionPg=useListPagination(listPageSizeStorageKey('publishing:platform-selections'),[platform])
  const warehouseSlice=warehousePg.paginate(warehouseProducts)
  const selectionSlice=selectionPg.paginate(selections)
  return <section className="platform-selection-library"><div className="platform-library-heading"><div><small>PLATFORM SELECTION LIBRARY</small><h3>{platform}平台选品库</h3><p>只保存当前平台的选品、素材和发布状态，不会影响其他平台。</p></div><span>已选 <b>{selections.length}</b> 个</span></div><div className="platform-library-columns"><div ref={warehouseColRef}><header><b>产品供应仓库</b><small>1688仓 + 大健云仓</small></header>{warehouseProducts.length?<div className="platform-library-grid">{warehouseSlice.items.map(item=><article key={item.id}><img src={item.imageUrl} alt=""/><div><small>{item.warehouseCode==='1688'?'1688仓':'大健云仓'} · {item.productId}</small><b>{item.title}</b><span>{item.priceText||'价格待核验'}</span></div><button disabled={selectedIds.has(item.id)} onClick={()=>onAdd(item)}>{selectedIds.has(item.id)?'已加入':`加入${platform}`}</button></article>)}</div>:<EmptyState title="供应仓暂无商品" description="请先完成供应库的采集、候选、选品、比价和入库。"/>}{warehouseProducts.length>0&&<ListPaginationBar slice={warehouseSlice} onPageChange={warehousePg.setPage} onPageSizeChange={warehousePg.setPageSize} ariaLabel="平台选品供应仓分页" scrollTargetRef={warehouseColRef}/>}</div><div ref={selectionColRef}><header><b>{platform}已选商品</b><small>图文与发布资料独立</small></header>{selections.length?<div className="platform-selected-grid">{selectionSlice.items.map(item=><article key={item.id}><img src={item.imageUrl} alt=""/><div><small>{item.warehouseCode==='1688'?'1688仓':'大健云仓'} · {item.mediaStatus==='READY'?'素材已完成':'素材待处理'}</small><b>{item.title}</b><span>{item.category} · {item.priceText}</span></div><div><button onClick={()=>onCreateImage(item)}>AI做图</button><button onClick={()=>onCreateImage(item)}>AI洗图</button></div></article>)}</div>:<EmptyState title={`${platform}选品库为空`} description="从左侧供应仓库选择适合当前平台的商品。"/>}{selections.length>0&&<ListPaginationBar slice={selectionSlice} onPageChange={selectionPg.setPage} onPageSizeChange={selectionPg.setPageSize} ariaLabel="平台已选商品分页" scrollTargetRef={selectionColRef}/>}</div></div></section>
}

function PlatformMediaQueue({ title, items, action, onAction }: { title:string; items:MarketplaceSelectionProduct[]; action:string; onAction:(item:MarketplaceSelectionProduct)=>void }) {
  const listRef=useRef<HTMLDivElement|null>(null)
  const pg=useListPagination(listPageSizeStorageKey('publishing:media-queue'),[title])
  const slice=pg.paginate(items)
  return <section className="platform-media-queue"><div><small>PLATFORM MEDIA WORKFLOW</small><h3>{title}</h3><p>素材处理结果仅归属当前平台选品库。</p></div>{items.length?<div ref={listRef}>{slice.items.map(item=><article key={item.id}><img src={item.imageUrl} alt=""/><span><small>{item.warehouseCode==='1688'?'1688仓':'大健云仓'} · {item.mediaStatus}</small><b>{item.title}</b><em>{item.priceText}</em></span><button className="primary" onClick={()=>onAction(item)}>{action}</button></article>)}</div>:<EmptyState title="暂无待处理商品" description="请先将供应仓商品加入当前平台选品库。"/>}{items.length>0&&<ListPaginationBar slice={slice} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} ariaLabel="平台素材队列分页" scrollTargetRef={listRef}/>}</section>
}

function PublishSimplePanel({title,note,children}:{title:string;note:string;children:ReactNode}) { return <section className="publish-simple-panel"><div><b>{title}</b><small>{note}</small></div>{children}</section> }

function ComparisonWorkspace({ warehouseName, warehouseRules, records, onRecordsChange, onUpdate, onCandidates, onSearch, onSelection, onPromote, onOpenMarket, onOpenSupply }: { warehouseName:string; warehouseRules:string[]; records: ComparisonRecordView[]; onRecordsChange: (items: ComparisonRecordView[]) => void; onUpdate: (request: ComparisonUpdateRequest) => Promise<ComparisonRecordView>; onCandidates: () => void; onSearch: (item: CollectedOzonProduct) => Promise<void>; onSelection: (item: ComparisonRecordView) => Promise<void>; onPromote:(item:ComparisonRecordView)=>Promise<void>; onOpenMarket: (item: CollectedOzonProduct) => void; onOpenSupply: (url: string) => void }) {
  const [filter,setFilter] = useState<'ALL'|ComparisonDecision>('ALL')
  const [query,setQuery] = useState('')
  const [expanded,setExpanded] = useState<string[]>([])
  const [promoting,setPromoting] = useState('')
  const [message,setMessage] = useState('')
  const visible = records.filter(item=>(filter==='ALL'||item.decision===filter)&&(!query.trim()||item.marketProduct.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  const listRef = useRef<HTMLDivElement|null>(null)
  const pg = useListPagination(listPageSizeStorageKey('collect-comparison:crossborder'), [warehouseName, filter, query])
  const slice = pg.paginate(visible)
  const replace = (next: ComparisonRecordView) => onRecordsChange(records.map(item=>item.id===next.id?next:item))
  const update = async (request: ComparisonUpdateRequest) => replace(await onUpdate(request))
  const decisionLabel: Record<ComparisonDecision,string> = {PENDING:'待复核',REVIEW:'人工复核',RECOMMENDED:'强推荐',REJECTED:'不建议',FAILED:'比价失败'}
  const changeSetting = (record: ComparisonRecordView, key: keyof ComparisonCostSettings, value: number) => void update({id:record.id,settings:{...record.settings,[key]:Math.max(0,value)}})
  const promote = async(record:ComparisonRecordView)=>{if(record.warehouseProductId)return;setPromoting(record.id);setMessage('');try{await onPromote(record);setMessage(`“${record.marketProduct.title}”已送入「正式入库」。`)}catch(reason){setMessage(readableError(reason,'进入供应仓失败'))}finally{setPromoting('')}}
  return <section className="compare-workbench">
    <aside className="compare-control"><div className="compare-control-heading"><small>REVERSE MARKET COMPARISON</small><h2>{warehouseName} · 跨境对比</h2><p>跨境商品 → 1688同款 → 供应仓</p></div><div className="compare-control-card reverse-flow-card"><b>反向对比流程</b><span>1　跨境市场机会</span><span>2　绑定1688主货源</span><span>3　测算成本与利润</span><span>4　优选进入供应仓</span></div><div className="compare-control-card"><b>任务概况</b><div className="compare-mini-stats"><span><strong>{records.length}</strong><small>全部</small></span><span><strong>{records.filter(item=>item.decision==='PENDING'||item.decision==='REVIEW').length}</strong><small>待复核</small></span><span><strong>{records.filter(item=>item.decision==='RECOMMENDED').length}</strong><small>已推荐</small></span><span><strong>{records.filter(item=>item.warehouseProductId).length}</strong><small>已入供应仓</small></span></div></div><div className="compare-control-card"><b>1688货源环境</b><label>货源账号<select><option>1688 当前浏览器会话</option></select></label><label>线路/IP策略<select><option>本机直连 / VPN分流</option><option>系统代理</option></select></label><p>账号Cookie与跨境平台隔离；登录或验证码需人工处理。</p></div><div className="compare-control-card reverse-flow-card"><b>{warehouseName}专属规则</b>{warehouseRules.map((rule,index)=><span key={rule}>{index+1}　{rule}</span>)}</div><button className="primary compare-start" onClick={onCandidates}>＋ 从跨境候选发起对比</button>
    </aside>
    <div className="compare-main"><div className="compare-toolbar"><div><b>跨境机会与比价数据库</b><small>市场商品、主货源、落地成本、利润与供应仓结果全程关联</small></div><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索跨境市场商品"/></div>{message&&<div className="comparison-result-message">{message}</div>}<div className="compare-filter-tabs">{([['ALL','全部'],['RECOMMENDED','强推荐'],['PENDING','待复核'],['REVIEW','人工复核'],['REJECTED','不建议'],['FAILED','比价失败']] as const).map(([value,label])=><button className={filter===value?'active':''} key={value} onClick={()=>setFilter(value)}>{label}<em>{value==='ALL'?records.length:records.filter(item=>item.decision===value).length}</em></button>)}</div>
      {visible.length===0?<EmptyState title={records.length?'当前筛选下暂无商品':'暂无跨境对比任务'} description="请从AI候选的跨境方商品发起对比。" action="查看AI候选" onAction={onCandidates}/>:<div className="compare-list" ref={listRef}>{slice.items.map(record=>{const open=expanded.includes(record.id);const primary=record.suppliers.find(item=>item.binding==='PRIMARY');return <article className="compare-record" key={record.id}><div className="compare-summary"><button className="compare-market-image" onClick={()=>onOpenMarket(record.marketProduct)}>{record.marketProduct.imageUrl?<img src={record.marketProduct.imageUrl} alt=""/>:'无图片'}</button><div className="compare-product"><small>Ozon · {record.marketProduct.productId||'待识别'}</small><b>{record.marketProduct.title}</b><div><span>{record.warehouseProductId?'已进入供应仓':decisionLabel[record.decision]}</span><span>货源 {record.suppliers.length}</span><span>主货源匹配 {primary?.matchScore||0}</span></div></div><div className="compare-money"><span><b>¥{record.purchasePriceCny.toFixed(2)}</b><small>采购价</small></span><span><b>¥{record.landedCostCny.toFixed(2)}</b><small>落地成本</small></span><span className={record.estimatedProfitCny>=0?'profit':'loss'}><b>¥{record.estimatedProfitCny.toFixed(2)}</b><small>净利 / {record.estimatedMargin}%</small></span></div><button className="compare-expand" onClick={()=>setExpanded(current=>open?current.filter(id=>id!==record.id):[...current,record.id])}>{open?'收起':'展开货源'}</button></div>{open&&<div className="compare-details"><div className="compare-cost-panel"><b>跨境成本计算</b><div className="compare-cost-grid"><label>采购价<input type="number" value={record.purchasePriceCny} onChange={event=>void update({id:record.id,purchasePriceCny:Number(event.target.value)})}/></label>{([['exchangeRate','RUB汇率'],['commissionRate','平台佣金%'],['internationalLogistics','头程物流'],['fulfillmentCost','履约费'],['advertisingRate','广告%'],['returnLossRate','退货损耗%']] as Array<[keyof ComparisonCostSettings,string]>).map(([key,label])=><label key={key}>{label}<input type="number" step="0.01" value={record.settings[key]} onChange={event=>changeSetting(record,key,Number(event.target.value))}/></label>)}</div><p>销售额 ¥{record.sellingPriceCny.toFixed(2)} · 佣金、广告、退货和物流已计入。</p></div><div className="supplier-list"><div className="supplier-list-title"><b>1688货源匹配</b><small>匹配分低于85建议人工核对规格、材质和套装数量</small></div>{record.suppliers.map(supplier=><div className={`supplier-row ${supplier.binding.toLocaleLowerCase()}`} key={supplier.url}><button onClick={()=>onOpenSupply(supplier.url)}>{supplier.imageUrl?<img src={supplier.imageUrl} alt=""/>:'无图'}</button><div><b>{supplier.title}</b><small>{supplier.supplierName||'供应商待识别'} · {supplier.priceText} · 匹配 {supplier.matchScore} · 货源 {supplier.supplyScore}</small><span>{supplier.matchScore>=85?'高可信同款':supplier.matchScore>=70?'疑似同款·待复核':'弱相关货源'}</span></div><div><button className={supplier.binding==='PRIMARY'?'active':''} onClick={()=>void update({id:record.id,supplierUrl:supplier.url,binding:'PRIMARY'})}>{supplier.binding==='PRIMARY'?'已绑定':'主货源'}</button><button className={supplier.binding==='BACKUP'?'active':''} onClick={()=>void update({id:record.id,supplierUrl:supplier.url,binding:supplier.binding==='BACKUP'?'NONE':'BACKUP'})}>备选</button></div></div>)}</div><div className="compare-actions"><button onClick={()=>void update({id:record.id,decision:'REJECTED'})}>淘汰</button><button onClick={()=>void update({id:record.id,decision:'REVIEW'})}>待人工复核</button><button className="primary" onClick={()=>void update({id:record.id,decision:'RECOMMENDED'})}>确认比价</button><button disabled={!primary} onClick={()=>void onSelection(record)}>加入AI选品</button><button className="primary" disabled={!primary||Boolean(record.warehouseProductId)||promoting===record.id} onClick={()=>void promote(record)}>{record.warehouseProductId?'已进入供应仓':promoting===record.id?'正在入库…':'优选进入供应仓'}</button></div></div>}</article>})}</div>}
      {visible.length>0&&<ListPaginationBar slice={slice} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} ariaLabel="AI比价分页" scrollTargetRef={listRef}/>}
    </div>
  </section>
}

type CatalogPath = { id:string; category:string; subcategory:string; tertiaryCategory:string }

function CatalogManager({usagePaths,onChanged}:{usagePaths:CatalogPath[];onChanged:()=>void}) {
  // 订阅目录快照：编辑后本组件与其余消费者（ThreeLevelCatalog / SelectionWorkspace）一起重渲染
  const catalog=useCatalog()
  const productCatalog=catalog.groups,tertiaryCatalog=catalog.tertiary
  const [revision,setRevision]=useState(0)
  const [level1,setLevel1]=useState(productCatalog[0]?.name||'')
  const group=productCatalog.find(item=>item.name===level1)||productCatalog[0]
  const [level2,setLevel2]=useState(group?.children[0]||'')
  const level2Key=tertiaryKey(group?.name||'',level2)
  const third=tertiaryOptions(catalog,level2,group?.name)
  const commit=(groups=productCatalog,tertiary=tertiaryCatalog)=>{catalogStore.commit(groups,tertiary);setRevision(value=>value+1);onChanged()}
  usePageRefresh(()=>{try{const raw=localStorage.getItem(catalogDefinitionKey);if(!raw)return;const parsed=JSON.parse(raw) as {version:string;groups:CatalogGroup[];tertiary:Record<string,TertiaryItem[]>};if(parsed.version===catalogVersion)catalogStore.commit(parsed.groups,parsed.tertiary)}catch{/* 本地存储不可用时保留当前快照 */}})
  const promptName=(label:string,initial='')=>window.prompt(label,initial)?.trim()||''
  const addLevel1=()=>{const name=promptName('请输入一级目录名称');if(!name||productCatalog.some(item=>item.name===name))return;commit([...productCatalog,{name,children:[]}]);setLevel1(name);setLevel2('')}
  const addLevel2=()=>{if(!group)return;const name=promptName(`在“${group.name}”下新增二级目录`);if(!name||group.children.includes(name))return;commit(productCatalog.map(item=>item.name===group.name?{...item,children:[...item.children,name]}:item),{...tertiaryCatalog,[tertiaryKey(group.name,name)]:[]});setLevel2(name)}
  const addLevel3=()=>{if(!level2)return;const name=promptName(`在“${level2}”下新增三级目录`);if(!name)return;const icon=promptName('请输入图标（可使用Emoji或图片网址）','📦')||'📦';const values=tertiaryCatalog[level2Key]||[];if(values.some(item=>item.name===name))return;commit(productCatalog,{...tertiaryCatalog,[level2Key]:[...values,{name,icon}]})}
  const renameLevel1=(name:string)=>{const next=promptName('修改一级目录名称',name);if(!next||next===name)return;commit(productCatalog.map(item=>item.name===name?{...item,name:next}:item));setLevel1(next)}
  const renameLevel2=(name:string)=>{const next=promptName('修改二级目录名称',name);if(!next||next===name||!group)return;const oldKey=tertiaryKey(group.name,name),newKey=tertiaryKey(group.name,next);const tertiary={...tertiaryCatalog,[newKey]:tertiaryCatalog[oldKey]||[]};delete tertiary[oldKey];commit(productCatalog.map(item=>item.name===group.name?{...item,children:item.children.map(child=>child===name?next:child)}:item),tertiary);setLevel2(next)}
  const renameLevel3=(name:string)=>{const next=promptName('修改三级目录名称',name);if(!next||next===name)return;commit(productCatalog,{...tertiaryCatalog,[level2Key]:(tertiaryCatalog[level2Key]||[]).map(item=>item.name===name?{...item,name:next}:item)})}
  const move=(level:1|2|3,name:string,direction:-1|1)=>{if(level===1){const list=[...productCatalog],index=list.findIndex(item=>item.name===name),target=index+direction;if(target<0||target>=list.length)return;[list[index],list[target]]=[list[target],list[index]];commit(list);return}if(level===2&&group){const list=[...group.children],index=list.indexOf(name),target=index+direction;if(target<0||target>=list.length)return;[list[index],list[target]]=[list[target],list[index]];commit(productCatalog.map(item=>item.name===group.name?{...item,children:list}:item));return}const list=[...(tertiaryCatalog[level2Key]||[])],index=list.findIndex(item=>item.name===name),target=index+direction;if(target<0||target>=list.length)return;[list[index],list[target]]=[list[target],list[index]];commit(productCatalog,{...tertiaryCatalog,[level2Key]:list})}
  const moveParent=(level:2|3,name:string)=>{if(level===2){const target=promptName(`移动“${name}”到哪个一级目录？`,productCatalog.find(item=>item.name!==level1)?.name||'');if(!target||!group||!productCatalog.some(item=>item.name===target))return;const oldKey=tertiaryKey(group.name,name),newKey=tertiaryKey(target,name),tertiary={...tertiaryCatalog,[newKey]:tertiaryCatalog[oldKey]||[]};delete tertiary[oldKey];commit(productCatalog.map(item=>item.name===level1?{...item,children:item.children.filter(child=>child!==name)}:item.name===target?{...item,children:[...item.children,name]}:item),tertiary);setLevel1(target);setLevel2(name);return}const targets=productCatalog.flatMap(item=>item.children.map(child=>({category:item.name,subcategory:child})));const targetName=promptName(`移动“${name}”到哪个二级目录？`,targets.find(item=>item.subcategory!==level2)?.subcategory||'');const target=targets.find(item=>item.subcategory===targetName);if(!target)return;const targetKey=tertiaryKey(target.category,target.subcategory),source=tertiaryCatalog[level2Key]||[],node=source.find(item=>item.name===name);if(!node)return;commit(productCatalog,{...tertiaryCatalog,[level2Key]:source.filter(item=>item.name!==name),[targetKey]:[...(tertiaryCatalog[targetKey]||[]),node]});setLevel1(target.category);setLevel2(target.subcategory)}
  const remove=(level:1|2|3,name:string)=>{const used=usagePaths.filter(path=>level===1?path.category===name:level===2?(path.category===level1&&path.subcategory===name):path.tertiaryCategory===name).length;if(used){window.alert(`该目录关联 ${used} 个商品，请先迁移商品后再删除。`);return}if(level===1){const target=productCatalog.find(item=>item.name===name);if(target?.children.length){window.alert('该一级目录仍有子目录，无法删除。');return}commit(productCatalog.filter(item=>item.name!==name));setLevel1(productCatalog.find(item=>item.name!==name)?.name||'');return}if(level===2){const key=tertiaryKey(level1,name);if((tertiaryCatalog[key]||[]).length){window.alert('该二级目录仍有三级目录，无法删除。');return}const tertiary={...tertiaryCatalog};delete tertiary[key];commit(productCatalog.map(item=>item.name===level1?{...item,children:item.children.filter(child=>child!==name)}:item),tertiary);setLevel2('');return}commit(productCatalog,{...tertiaryCatalog,[level2Key]:(tertiaryCatalog[level2Key]||[]).filter(item=>item.name!==name)})}
  return <section className="catalog-manager"><div className="catalog-manager-heading"><div><small>PRODUCT CATALOG MANAGEMENT</small><h2>产品目录</h2><p>统一管理AI选品、AI入库和后续业务使用的三级目录</p></div><span>大健云仓目录 · 本地修改自动保存</span></div><div className="catalog-manager-columns" key={revision}><CatalogManageColumn title="一级目录" onAdd={addLevel1}>{productCatalog.map(item=><CatalogManageRow key={item.name} name={item.name} active={level1===item.name} count={usagePaths.filter(path=>path.category===item.name).length} onSelect={()=>{setLevel1(item.name);setLevel2(item.children[0]||'')}} onRename={()=>renameLevel1(item.name)} onUp={()=>move(1,item.name,-1)} onDown={()=>move(1,item.name,1)} onDelete={()=>remove(1,item.name)}/>)}</CatalogManageColumn><CatalogManageColumn title="二级目录" onAdd={addLevel2}>{(group?.children||[]).map(name=><CatalogManageRow key={name} name={name} active={level2===name} count={usagePaths.filter(path=>path.category===level1&&path.subcategory===name).length} onSelect={()=>setLevel2(name)} onRename={()=>renameLevel2(name)} onMove={()=>moveParent(2,name)} onUp={()=>move(2,name,-1)} onDown={()=>move(2,name,1)} onDelete={()=>remove(2,name)}/>)}</CatalogManageColumn><CatalogManageColumn title="三级目录与图标" onAdd={addLevel3} wide><div className="catalog-manage-icons">{third.map(item=><article key={item.name}><button className="catalog-icon-edit" onClick={()=>{const icon=promptName('修改图标',item.icon);if(icon)commit(productCatalog,{...tertiaryCatalog,[level2Key]:(tertiaryCatalog[level2Key]||[]).map(node=>node.name===item.name?{...node,icon}:node)})}}><i><CatalogIcon icon={item.icon}/></i></button><b>{item.name}</b><small>{usagePaths.filter(path=>path.category===level1&&path.subcategory===level2&&path.tertiaryCategory===item.name).length} 个商品</small><div><button onClick={()=>renameLevel3(item.name)}>改名</button><button onClick={()=>moveParent(3,item.name)}>移动</button><button onClick={()=>move(3,item.name,-1)}>↑</button><button onClick={()=>move(3,item.name,1)}>↓</button><button className="danger" onClick={()=>remove(3,item.name)}>删除</button></div></article>)}</div></CatalogManageColumn></div></section>
}

function CatalogManageColumn({title,onAdd,wide,children}:{title:string;onAdd:()=>void;wide?:boolean;children:ReactNode}) { return <section className={wide?'catalog-manage-column wide':'catalog-manage-column'}><header><b>{title}</b><button onClick={onAdd}>＋ 新增</button></header><div>{children}</div></section> }
function CatalogManageRow({name,count,active,onSelect,onRename,onMove,onUp,onDown,onDelete}:{name:string;count:number;active:boolean;onSelect:()=>void;onRename:()=>void;onMove?:()=>void;onUp:()=>void;onDown:()=>void;onDelete:()=>void}) { return <article className={active?'active':''}><button className="catalog-row-main" aria-pressed={active} onClick={onSelect}><b>{name}</b><em>{count}</em></button><div><button onClick={onRename}>改名</button>{onMove&&<button onClick={onMove}>移动</button>}<button onClick={onUp}>↑</button><button onClick={onDown}>↓</button><button className="danger" onClick={onDelete}>删</button></div></article> }

function ThreeLevelCatalog({ paths, selected, onSelect, panel, railLabel, alignHeading = false }: { paths:CatalogPath[]; selected:string; onSelect:(value:string)=>void; panel?:PanelCollapseControl; railLabel?:string; alignHeading?:boolean }) {
  const catalog=useCatalog()
  const productCatalog=catalog.groups
  const [expanded,setExpanded] = useState('')
  const [selectedSubcategory,setSelectedSubcategory] = useState('')
  const count = (level:'category'|'subcategory'|'tertiaryCategory',value:string)=>paths.filter(path=>path[level]===value).length
  const tertiaryList=selectedSubcategory?tertiaryOptions(catalog,selectedSubcategory,expanded):[]
  if (panel?.collapsed) return <PanelExpandRail panel={panel} label={railLabel||'目录'}/>
  return <aside className="catalog-panel collapsible-aside">{!alignHeading&&panel?<PanelCollapseButton panel={panel}/>:null}<div className={alignHeading?'catalog-heading catalog-heading-row':'catalog-heading'}><h2>产品目录库</h2>{alignHeading&&panel?<PanelCollapseButton panel={panel}/>:null}</div><button className={`catalog-all ${selected==='ALL'||selected==='全部产品'?'active':''}`} onClick={()=>{onSelect('ALL');setSelectedSubcategory('')}}><span>全部产品</span><em>{paths.length}</em></button><div className="catalog-tree">{productCatalog.map(group=>{const open=expanded===group.name;return <div className="catalog-group" key={group.name}><button className={selected===group.name?'active':''} onClick={()=>{onSelect(group.name);setExpanded(open?'':group.name);setSelectedSubcategory('')}}><i>{open?'⌄':'›'}</i><span>{group.name}</span><em>{count('category',group.name)}</em></button>{open&&<div>{group.children.map(child=><button key={child} className={selected===child?'active':''} aria-expanded={selectedSubcategory===child} onClick={()=>{onSelect(child);setSelectedSubcategory(child)}}><span>{child}</span><em>{paths.filter(path=>path.category===group.name&&path.subcategory===child).length}</em><i className="catalog-sub-chevron" aria-hidden="true">›</i></button>)}</div>}</div>})}</div>{selectedSubcategory&&tertiaryList.length>0&&<div className="tertiary-flyout"><div><small>LEVEL 3 CATEGORY</small><b>{selectedSubcategory}</b><button onClick={()=>setSelectedSubcategory('')}>×</button></div><div className="tertiary-icon-grid">{tertiaryList.map(option=><button key={option.name} className={selected===option.name?'active':''} onClick={()=>{onSelect(option.name);setSelectedSubcategory('')}}><i><CatalogIcon icon={option.icon}/></i><span>{option.name}</span><em>{count('tertiaryCategory',option.name)}</em></button>)}</div></div>}</aside>
}

const catalogSelectionMatches = (item:{category:string;subcategory:string;tertiaryCategory?:string},selected:string) => selected==='ALL'||item.category===selected||item.subcategory===selected||item.tertiaryCategory===selected

function CatalogWorkspace({paths,children,panel}:{paths:CatalogPath[];children:(selected:string)=>ReactNode;panel?:PanelCollapseControl}) {
  const [selected,setSelected]=useState('ALL')
  return <section className={`warehouse-catalog-layout${panel?.collapsed?' side-collapsed':''}`}><ThreeLevelCatalog paths={paths} selected={selected} onSelect={setSelected} panel={panel} railLabel="产品目录" alignHeading/><div className="warehouse-catalog-main">{children(selected)}</div></section>
}

function SelectionWorkspace({ warehouseName, items, onItemsChange, onDecision, onCandidates, onReturnCandidate, onOpen, operator, joinSupply, sourceTextFor, panel, onBatchRereadMissing, batchRereadBusy }: { warehouseName:string; items: SelectionCatalogItem[]; onItemsChange: (items: SelectionCatalogItem[]) => void; onDecision: () => void; onCandidates: () => void; onReturnCandidate: (item: SelectionCatalogItem) => Promise<void>; onOpen: (item: SelectionCatalogItem) => void; operator: string; joinSupply: (url: string, productId?: string) => CollectedSupplyProduct | undefined; sourceTextFor: (url: string) => string; panel?:PanelCollapseControl; onBatchRereadMissing?: () => void; batchRereadBusy?: boolean }) {
  const { profile } = useSession()
  const orgId = profile?.org?.id ?? ''
  const catalog=useCatalog()
  const productCatalog=catalog.groups
  const [category, setCategory] = useState('ALL')
  const [query, setQuery] = useState('')
  const [eliminateTarget, setEliminateTarget] = useState<SelectionCatalogItem | null>(null)
  const [eliminateError, setEliminateError] = useState('')
  const confirmEliminate = async (reason: string) => {
    if (!eliminateTarget) return
    const target = eliminateTarget
    setEliminateTarget(null)
    setEliminateError('')
    try {
      await runWithSessionRetry(token => window.desktop.eliminations.eliminate(orgId, { origin: 'SELECTION', recordId: target.id, reason, operator }, token))
      onItemsChange(await runWithSessionRetry(token => window.desktop.selections.list(orgId, token)))
      onDecision()
    } catch (error) { setEliminateError(error instanceof Error ? error.message : '淘汰失败') }
  }
  const normalized = query.trim().toLocaleLowerCase()
  const activeItems = items.filter(item => item.decision !== 'APPROVED' && item.decision !== 'REJECTED')
  const visible = activeItems.filter(item => (category === 'ALL' || item.category === category || item.subcategory === category || item.tertiaryCategory === category) && (!normalized || `${item.title} ${item.productId} ${item.platformCode}`.toLocaleLowerCase().includes(normalized)))
  const listRef = useRef<HTMLDivElement|null>(null)
  const pg = useListPagination(listPageSizeStorageKey('collect-selection'), [warehouseName, category, query])
  const slice = pg.paginate(visible)
  const count = (value: SelectionDecision) => items.filter(item => item.decision === value).length
  const replaceItem = (next: SelectionCatalogItem) => onItemsChange(items.map(item => item.id === next.id ? next : item))
  const decide = async (item: SelectionCatalogItem, value: SelectionDecision) => { replaceItem(await runWithSessionRetry(token => window.desktop.selections.decide(orgId, item.id, value, token))); onDecision() }
  const categorize = async (item: SelectionCatalogItem, nextCategory: string, nextSubcategory: string, nextTertiary: string) => replaceItem(await runWithSessionRetry(token => window.desktop.selections.categorize(orgId, item.id,nextCategory,nextSubcategory,nextTertiary, token)))
  return <section className={`selection-workbench${panel?.collapsed?' side-collapsed':''}`}>
    <ThreeLevelCatalog paths={activeItems.map(item=>({id:item.id,category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory||'待细分'}))} selected={category} onSelect={setCategory} panel={panel} railLabel="选品目录"/>
    <div className="selection-main"><div className="selection-heading selection-heading-compact"><b>{warehouseName} · 优选产品</b><div className="selection-stats"><span className="pending"><b>{count('PENDING')}</b><small>待复核</small></span></div><div className="selection-heading-actions"><input value={query} onChange={event=>setQuery(event.target.value)} aria-label="搜索优选产品" placeholder="搜索商品标题、ID或平台"/>{onBatchRereadMissing&&<button type="button" className="selection-reread-btn" disabled={batchRereadBusy} title="对优选与正式入库缺物流费或 GIGA Index 的商品去重后小批限速重读，遇登录/安全验证即停" onClick={()=>onBatchRereadMissing()}>{batchRereadBusy?'补齐中…':'小批补齐物流费/GIGA Index 缺值'}</button>}</div></div>
      {visible.length===0?<EmptyState title={activeItems.length?'当前筛选下暂无商品':'暂无选品商品'} description={activeItems.length?'请切换目录或清除搜索条件。':'请从AI候选中将商品加入AI选品。'} action="进入AI候选" onAction={onCandidates}/>:<div className="selection-grid" ref={listRef}>{slice.items.map(item=>{const group=productCatalog.find(entry=>entry.name===item.category)||productCatalog[0];const subcategory=group.children.includes(item.subcategory)?item.subcategory:group.children[0];const joined=mergeSupplyDisplayFacts(item.sourceFacts, joinSupply(item.sourceUrl, item.productId));return <article className={`selection-card decision-${item.decision.toLocaleLowerCase()}`} key={item.id}><button className="selection-image" onClick={()=>onOpen(item)}>{item.imageUrl?<img src={item.imageUrl} alt={item.title}/>:<span>无图片</span>}<SupplyImageBadges joined={joined} fallbackScore={item.score}/></button><div className="selection-card-body"><small>{item.platformCode} · ID {item.productId||'待识别'}</small><b title={item.title}>{item.title}</b><strong>{item.priceText||'价格待核验'}</strong><SupplyFactsDl joined={joined} fallbackCatalog={{category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory}} collectedAt={item.collectedAt || item.sourceFacts?.collectedAt || undefined} collectedBy={item.collectedBy || item.sourceFacts?.collectedBy || undefined}/><div className="original-price">{sourceTextFor(item.sourceUrl)}</div><div className="selection-category-selects"><select value={item.category} onChange={event=>{const next=productCatalog.find(entry=>entry.name===event.target.value)!;void categorize(item,next.name,next.children[0],'待细分')}}>{productCatalog.map(entry=><option key={entry.name}>{entry.name}</option>)}</select><select value={subcategory} onChange={event=>void categorize(item,item.category,event.target.value,'待细分')}>{group.children.map(child=><option key={child}>{child}</option>)}</select><select value={item.tertiaryCategory||'待细分'} onChange={event=>void categorize(item,item.category,subcategory,event.target.value)}>{tertiaryOptions(catalog,subcategory,item.category).map(option=><option key={option.name}>{option.name}</option>)}</select></div><div className="selection-decisions"><button className="candidate" onClick={()=>void onReturnCandidate(item)}>候选</button><button className={`approve-action${item.decision==='APPROVED'?' approved':''}`} onClick={()=>void decide(item,'APPROVED')}>通过</button><button className={`reject-action${item.decision==='REJECTED'?' rejected':''}`} onClick={()=>{setEliminateTarget(item);setEliminateError('')}}>淘汰</button></div></div></article>})}</div>}
      {visible.length>0&&<ListPaginationBar slice={slice} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} ariaLabel="优选产品分页" scrollTargetRef={listRef}/>}
    {eliminateTarget&&<EliminateReasonDialog kind="product" title={eliminateTarget.title} meta={`${eliminateTarget.platformCode} · ID ${eliminateTarget.productId||'待识别'} · ${eliminateTarget.sourceUrl}`} error={eliminateError} onCancel={()=>setEliminateTarget(null)} onConfirm={reason=>void confirmEliminate(reason)} />}
    </div>
  </section>
}

type GenerationPlan = 'full' | 'main' | 'detail'

function stockCategory(title: string) {
  if (/家具|桌|椅|柜|床|沙发|收纳/.test(title)) return '家具'
  if (/花园|户外|露营|庭院/.test(title)) return '花园与户外'
  if (/健身|运动|瑜伽|训练/.test(title)) return '健身与运动'
  if (/卫浴|水龙头|浴室|淋浴/.test(title)) return '卫浴与水龙头'
  if (/厨房|餐具|锅|杯|刀具/.test(title)) return '厨房用品'
  if (/宠物|猫|狗|鸟/.test(title)) return '宠物用品'
  if (/玩具|积木|儿童/.test(title)) return '玩具'
  if (/汽车|车载|运输/.test(title)) return '汽车配件与运输'
  if (/灯|照明|台灯/.test(title)) return '照明'
  return '未分类'
}

function stockCatalogPath(product: CollectedSupplyProduct): CatalogPath {
  return { id:product.url,...supplyCatalog(product) }
}

function candidateCatalogPath(product: CollectedSupplyProduct | CollectedOzonProduct): CatalogPath {
  if ('platformCode' in product) return { id:product.url,...supplyCatalog(product) }
  const inferred = inferCatalog(product.title)
  const matched = tertiaryOptions(catalogStore.getSnapshot(),inferred.subcategory,inferred.category).find(option=>option.name!=='待细分'&&product.title.includes(option.name.replace(/[与用品工具]/g,'')))
  return { id:product.url,category:inferred.category,subcategory:inferred.subcategory,tertiaryCategory:matched?.name||'待细分' }
}

function StockCatalog({ products, onOpenCandidates, onCreateImage }: { products: CollectedSupplyProduct[]; onOpenCandidates: () => void; onCreateImage: (product: CollectedSupplyProduct) => void }) {
  const [category, setCategory] = useState('ALL')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')
  const paths=products.map(stockCatalogPath)
  const visible = products.filter(product => {const path=stockCatalogPath(product);return status!=='COMPLETED' && (category==='ALL'||path.category===category||path.subcategory===category||path.tertiaryCategory===category) && (!query.trim()||`${product.title} ${product.productId} ${product.supplierName}`.toLowerCase().includes(query.trim().toLowerCase()))})
  return <section className="stock-catalog-page">
    <ThreeLevelCatalog paths={paths} selected={category} onSelect={setCategory}/>
    <div className="stock-workspace"><div className="stock-workspace-heading"><div><h2>AI入库工作区</h2></div><button className="primary" onClick={onOpenCandidates}>＋ 从AI候选导入</button></div>
      <div className="stock-stats"><span><b>{products.length}</b><small>入库商品</small></span><span><b>{products.length}</b><small>待做图</small></span><span><b>0</b><small>做图中</small></span><span><b>0</b><small>素材已完成</small></span></div>
      <div className="stock-filters"><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索商品标题、ID或供应商"/><select value={status} onChange={event=>setStatus(event.target.value)}><option value="ALL">全部状态</option><option value="PENDING">待做图</option><option value="COMPLETED">素材已完成</option></select><small>当前显示 {visible.length} 个商品</small></div>
      <div className="stock-results">{visible.length ? <div className="stock-library-grid">{visible.map(product=>{const path=stockCatalogPath(product);return <article key={product.url}><div className="stock-library-image"><img src={product.imageUrl} alt={product.title}/><span>待做图</span></div><div className="stock-library-info"><small>{product.platformCode} · SKU {product.productId}</small><b title={product.title}>{product.title}</b><strong>{product.priceText || '价格待核验'}</strong><p>{path.category} / {path.subcategory} / {path.tertiaryCategory}</p><p>{product.supplierName} · 完整度 {product.dataCompleteness}%</p><div><button>查看资料</button><button className="primary" onClick={()=>onCreateImage(product)}>AI做图 →</button></div></div></article>})}</div> : <div className="stock-empty"><span>◎</span><h3>{products.length?'当前筛选下暂无商品':'暂无入库商品'}</h3><p>{products.length?'请调整类目或搜索条件。':'请先从AI候选中确认需要入库的商品。'}</p>{!products.length&&<button className="primary" onClick={onOpenCandidates}>进入AI候选</button>}</div>}</div>
    </div>
  </section>
}

function SupplyPlatformComparisonWorkspace({warehouse,products,onCandidates,onSelection,onOpen}:{warehouse:ProductWarehouseCode;products:CollectedSupplyProduct[];onCandidates:()=>void;onSelection:(product:CollectedSupplyProduct)=>void;onOpen:(product:CollectedSupplyProduct)=>void}){
  const [query,setQuery]=useState('')
  const visible=products.filter(item=>!query.trim()||`${item.title} ${item.supplierName} ${item.productId}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).sort((a,b)=>b.score-a.score)
  const listRef=useRef<HTMLDivElement|null>(null)
  const pg=useListPagination(listPageSizeStorageKey('collect-comparison:supply'),[warehouse,query])
  const slice=pg.paginate(visible)
  const name=warehouse==='GIGACLOUD'?'大健云仓':'1688'
  const rules=warehouseRuleProfiles[warehouse]
  return <section className="warehouse-comparison-page"><aside><small>WAREHOUSE PRICE RULES</small><h2>{name} · AI比价</h2><p>当前规则只作用于{name}产品库。</p><div>{rules.map((rule,index)=><span key={rule}><i>{index+1}</i>{rule}</span>)}</div><button className="primary" onClick={onCandidates}>返回AI候选</button></aside><main><div className="warehouse-page-heading"><div><small>SUPPLY SOURCE COMPARISON</small><b>{name}货源横向对比</b><span>按平台特有指标排序，人工确认后进入AI选品</span></div><em>{visible.length}</em></div><input className="warehouse-comparison-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="搜索商品、供应商或SKU"/>{visible.length?<div className="warehouse-comparison-list" ref={listRef}>{slice.items.map(item=><article key={item.url}><button onClick={()=>onOpen(item)}>{item.imageUrl?<img src={item.imageUrl} alt=""/>:'无图'}</button><div><small>{item.productId} · {item.supplierName||'供应商待补采'}</small><b>{item.title}</b><span>{item.priceText||'价格待核验'} · 销量 {item.salesText||'--'}</span></div><dl><div><dt>AI评分</dt><dd>{item.score}</dd></div><div><dt>完整度</dt><dd>{item.dataCompleteness}%</dd></div><div><dt>评级</dt><dd>{item.grade}</dd></div></dl><button className="primary" onClick={()=>onSelection(item)}>进入AI选品</button></article>)}</div>:<EmptyState title={`${name}暂无可比商品`} description="请先在当前仓库完成采集和候选。" action="进入AI候选" onAction={onCandidates}/>}{visible.length>0&&<ListPaginationBar slice={slice} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} ariaLabel="供应链比价分页" scrollTargetRef={listRef}/>}</main></section>
}

function MarketOpportunityWarehouse({warehouse,items,onOpenSelection,onOpen}:{warehouse:'ALIEXPRESS'|'OZON';items:SelectionCatalogItem[];onOpenSelection:()=>void;onOpen:(item:SelectionCatalogItem)=>void}){
  const [query,setQuery]=useState('')
  const name=warehouse==='OZON'?'Ozon':'AliExpress'
  const visible=items.filter(item=>!query.trim()||`${item.title} ${item.productId}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const listRef=useRef<HTMLDivElement|null>(null)
  const pg=useListPagination(listPageSizeStorageKey('collect-review:market-opportunity'),[warehouse,query])
  const slice=pg.paginate(visible)
  return <section className="market-warehouse-page"><div className="warehouse-heading"><div><h2>{name}机会产品库</h2></div><div className="warehouse-heading-actions"><button className="primary" onClick={onOpenSelection}>进入AI选品</button></div></div><div className="warehouse-toolbar"><input value={query} onChange={event=>setQuery(event.target.value)} placeholder={`搜索${name}商品或平台ID`}/><span>有效机会 <b>{visible.length}</b> 个</span></div>{visible.length?<div className="market-warehouse-grid" ref={listRef}>{slice.items.map(item=><article key={item.id}><button onClick={()=>onOpen(item)}>{item.imageUrl?<img src={item.imageUrl} alt=""/>:'无图'}</button><div><small>{name} · ID {item.productId||'待识别'}</small><b>{item.title}</b><strong>{item.priceText||'价格待采集'}</strong><p>{item.estimatedMargin!==undefined?`预计利润率 ${item.estimatedMargin}%`:'待完成货源比价'}</p><span>{item.supplierUrl?'已绑定供应货源':'货源待匹配'}</span></div></article>)}</div>:<EmptyState title={`${name}机会产品库为空`} description={`请在${name}仓完成采集、候选、选品和比价后入库。`} action="进入AI选品" onAction={onOpenSelection}/>}{visible.length>0&&<ListPaginationBar slice={slice} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} ariaLabel="机会产品库分页" scrollTargetRef={listRef}/>}</section>
}

const DELIST_REASONS = ['库存不足', '成本上升', '供应商停售', '评分数下降', '竞争力不足', '其它原因']

function SupplyWarehouseWorkspace({ products, warehouse, onOpenSelection, onOpenInboundPending, onOpenCatalog, downloads, downloadingIds, delistedProducts, canEdit, notices, onDownload, onOpenDownload, onSetRegion, onCopyPallet, copiedIds, onOpenSource, onReturnPreferred, onDelist, onRestoreProduct, onDeleteProduct, joinSupply, sourceTextFor, selectionScores, onRereadSource, rereadingKeys, onGoLogin, onBatchRereadMissing, batchRereadBusy }: { products: SupplyReviewProduct[]; warehouse:SupplyWarehouseProduct['warehouseCode']; onOpenInboundPending?: (item: SupplyReviewProduct) => void; onOpenSelection: () => void; onOpenCatalog:()=>void; downloads: Record<string, SupplyProductDownload>; downloadingIds: Set<string>; delistedProducts: SupplyReviewProduct[]; canEdit: boolean; notices: Record<string, string>; onDownload: (product: SupplyWarehouseProduct) => void; onOpenDownload: (warehouseProductId: string) => void; onSetRegion: (product: SupplyWarehouseProduct, region: string) => void; onCopyPallet: (product: SupplyWarehouseProduct) => void; copiedIds: readonly string[]; onOpenSource: (product: SupplyWarehouseProduct) => void; onReturnPreferred: (product: SupplyWarehouseProduct) => void; onDelist: (product: SupplyWarehouseProduct, reason: string) => Promise<void>; onRestoreProduct: (product: SupplyWarehouseProduct) => void; onDeleteProduct: (product: SupplyWarehouseProduct) => void; joinSupply: (url: string, productId?: string) => CollectedSupplyProduct | undefined; sourceTextFor: (url: string) => string; selectionScores: ReadonlyMap<string, number>; onRereadSource: (item: SupplyWarehouseProduct) => void; rereadingKeys: Set<string>; onGoLogin: (warehouseCode: '1688' | 'GIGACLOUD') => void; onBatchRereadMissing?: () => void; batchRereadBusy?: boolean }) {
  const [query,setQuery] = useState('')
  const [view,setView] = useState<'ALL'|'FORMAL'|'DELISTED'|'NOT_COPIED'|'NOT_DOWNLOADED'>('FORMAL')
  const [delistItems,setDelistItems] = useState<SupplyWarehouseProduct[]>([])
  const [delistReason,setDelistReason] = useState('')
  const [delistError,setDelistError] = useState('')
  const names:Record<SupplyWarehouseProduct['warehouseCode'],string> = { '1688':'1688仓', GIGACLOUD:'大健云仓' }
  const quickStatusOf = (item: SupplyWarehouseProduct) => downloads[item.id]?.status
  const quickCounts = warehouseQuickCounts(products.filter(item=>!item.pendingInboundItem), copiedIds, quickStatusOf)
  const visible = applyWarehouseQuickFilter(view==='NOT_DOWNLOADED'||view==='NOT_COPIED'?products.filter(item=>!item.pendingInboundItem):products, copiedIds, quickStatusOf, { notCopied: view==='NOT_COPIED', notDownloaded: view==='NOT_DOWNLOADED' }).filter(item=>!query.trim()||`${item.title} ${item.productId} ${item.supplierName}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const listRef=useRef<HTMLDivElement|null>(null)
  const reviewPg=useListPagination(listPageSizeStorageKey(`collect-review:${view}`),[view,warehouse,query])
  const reviewSlice=reviewPg.paginate(view==='DELISTED'?delistedProducts:visible)
  const downloadLabel=(item:SupplyWarehouseProduct)=>downloadingIds.has(item.id)?'下载中…':downloads[item.id]?.status==='DOWNLOADED'?'重下图文':downloads[item.id]?.status==='FAILED'?'下载失败·重试':'下载图文'
  const openDelist=(items:SupplyWarehouseProduct[])=>{setDelistItems(items);setDelistReason('');setDelistError('')}
  const confirmDelist=async()=>{
    const reason=delistReason.trim()
    if(!reason){setDelistError('请选择下架原因');return}
    if(!delistItems.length)return
    try{for(const target of delistItems){await onDelist(target,reason)}setDelistItems([])}catch(cause){setDelistError(cause instanceof Error?cause.message:'下架失败')}
  }
  return <section className="supply-warehouse-page">
    <div className="warehouse-heading warehouse-heading-compact"><div><h2>{names[warehouse]}产品库</h2></div><input value={query} onChange={event=>setQuery(event.target.value)} aria-label="搜索入库产品" placeholder="搜索商品、SKU或供应商"/><div className="warehouse-heading-actions">{onBatchRereadMissing&&<button disabled={!canEdit||batchRereadBusy} title="对优选与正式入库缺物流费或 GIGA Index 的商品去重后小批限速重读，遇登录/安全验证即停" onClick={()=>onBatchRereadMissing()}>{batchRereadBusy?'补齐中…':'补齐缺值（物流费/GIGA）'}</button>}<button onClick={onOpenCatalog}>目录管理</button><div className="candidate-view-switch"><button className={view==='FORMAL'?'active':''} onClick={()=>setView('FORMAL')}>正式入库 <em>{products.length}</em></button><button className={view==='NOT_COPIED'?'active':''} title="仅显示尚未抄送货盘队列的商品" onClick={()=>setView('NOT_COPIED')}>未抄货盘 <em>{quickCounts.notCopied}</em></button><button className={view==='NOT_DOWNLOADED'?'active':''} title="仅显示尚未成功下载图文的商品" onClick={()=>setView('NOT_DOWNLOADED')}>未下图文 <em>{quickCounts.notDownloaded}</em></button><button className={view==='DELISTED'?'active':''} onClick={()=>setView('DELISTED')}>下架产品 <em>{delistedProducts.length}</em></button><button className={view==='ALL'?'active':''} onClick={()=>setView('ALL')}>全部产品 <em>{products.length}</em></button></div></div></div>
    {(view!=='DELISTED')&&(visible.length?<div className="warehouse-product-grid" ref={listRef}>{reviewSlice.items.map(item=>{const joined=mergeSupplyDisplayFacts({shippingFeeText:item.shippingFeeText,gigaIndex:item.gigaIndex,gigaIndexText:item.gigaIndexText,sellableInventory:item.sellableInventory,salesText:item.salesText},item.sourceFacts,joinSupply(item.sourceUrl, item.productId));if(item.pendingInboundItem){return (
      <article className="product-card candidate-product-card supply-source-card pending-inbound-card" key={`pending-${item.id}`}>
        <button type="button" className="product-image" title="打开原商品页面（只读）" onClick={()=>onOpenSource(item)}>{item.imageUrl?<img src={item.imageUrl} alt={item.title}/>:<span>无图片</span>}</button>
        <div className="product-info supply-source-info">
          <small>{names[item.warehouseCode]} · SKU {item.productId||'待生成'}</small>
          <b title={item.title}>{item.title}</b>
          <strong>{item.priceText||'价格待核验'}</strong>
          <SupplyFactsDl joined={joined} fallbackCatalog={{category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory}} collectedAt={item.collectedAt} collectedBy={item.collectedBy}/>
          <div className="pending-inbound-badge"><span>待入库确认</span></div>
          <div className="pending-inbound-actions"><button type="button" className="search-1688" onClick={()=>onOpenInboundPending?.(item)}>去入库处理确认</button><button type="button" onClick={()=>onOpenSource(item)}>原址 <i>↗</i></button></div>
        </div>
      </article>
    )};return <article className="product-card candidate-product-card supply-source-card" key={item.id}><button type="button" className="product-image" disabled={!canEdit||downloads[item.id]?.status!=='DOWNLOADED'} onClick={()=>onOpenDownload(item.id)}>{item.imageUrl?<img src={item.imageUrl} alt={item.title}/>:<span>无图片</span>}<SupplyImageBadges joined={joined} fallbackScore={badgeFallbackScore(selectionScores.get(item.selectionId), joined?.score)}/></button><div className="product-info supply-source-info"><small>{names[item.warehouseCode]} · SKU {item.productId||'待生成'}</small><b title={item.title}>{item.title}</b><strong>{item.priceText||'价格待核验'}</strong><SupplyFactsDl joined={joined} fallbackCatalog={{category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory}} collectedAt={item.collectedAt} collectedBy={item.collectedBy}/><div className="original-price">{sourceTextFor(item.sourceUrl)}</div><div className="warehouse-region-row">{canEdit&&<label className="warehouse-region-select">地区货盘<select value={item.region} onChange={event=>onSetRegion(item,event.target.value)}><option value="">未选择</option>{supplyRegionOptions(item.region).map(option=><option key={option} value={option}>{option}</option>)}</select></label>}{canEdit&&<button disabled={rereadingKeys.has(`${item.warehouseCode}:${item.sourceUrl}`)} onClick={()=>onRereadSource(item)}>{rereadingKeys.has(`${item.warehouseCode}:${item.sourceUrl}`)?'重读中…':'重读数据'}</button>}</div><div className="warehouse-card-actions"><button disabled={!canEdit||!item.region||downloads[item.id]?.status!=='DOWNLOADED'} className={`copy-action${copiedIds.includes(item.id)?' copied':''}`} title={!item.region?'请先选择地区货盘':downloads[item.id]?.status!=='DOWNLOADED'?'请先完成「下载图文」再抄送货盘':copiedIds.includes(item.id)?'已抄送货盘队列，再次点击将更新队列快照':undefined} onClick={()=>onCopyPallet(item)}>{copiedIds.includes(item.id)?'已抄送':'抄送货盘'}</button><button className="candidate-delete" disabled={!canEdit} onClick={()=>openDelist([item])}>下架产品</button><button disabled={!canEdit} onClick={()=>onReturnPreferred(item)}>打回优选</button>{canEdit&&<button disabled={downloadingIds.has(item.id)} onClick={()=>onDownload(item)}>{downloadLabel(item)}</button>}<button disabled={!canEdit||downloads[item.id]?.status!=='DOWNLOADED'} onClick={()=>onOpenDownload(item.id)}>查看页面</button><button onClick={()=>onOpenSource(item)}>原址 <i>↗</i></button></div>{downloads[item.id]?.status==='DOWNLOADED'&&<small className="warehouse-download-note">已生成服务器详情页（{downloads[item.id].imageCount} 张图片）{downloads[item.id].failedCount?`（${downloads[item.id].failedCount} 张失败）`:''}</small>}{downloads[item.id]?.status==='FAILED'&&<small className="warehouse-download-note error">{downloads[item.id].error||'下载失败，请重试'}</small>}{notices[item.id]?<small className={/登录|失效|过期|网络|验证/.test(notices[item.id]||'')?'warehouse-download-note error':'warehouse-download-note'}>{notices[item.id]}{(notices[item.id]||'').includes('需要登录才能完整下载')?<button type="button" onClick={()=>onGoLogin(warehouse)}>去登录</button>:null}</small>:null}</div></article>})}</div>:<EmptyState title={`${names[warehouse]}暂无入库商品`} description="优选审核通过后先进入货盘仓库「入库处理」，人工确认后归入本仓库。" action="进入AI选品" onAction={onOpenSelection}/>)}
    {view==='DELISTED'&&(delistedProducts.length?<div className="warehouse-product-grid" ref={listRef}>{reviewSlice.items.map(item=>{const joined=mergeSupplyDisplayFacts({shippingFeeText:item.shippingFeeText,gigaIndex:item.gigaIndex,gigaIndexText:item.gigaIndexText,sellableInventory:item.sellableInventory,salesText:item.salesText},item.sourceFacts,joinSupply(item.sourceUrl, item.productId));return <article key={`dlst-${item.id}`} className="product-card candidate-product-card supply-source-card delisted-product-card"><button type="button" className="product-image">{item.imageUrl?<img src={item.imageUrl} alt={item.title}/>:<span>无图片</span>}<SupplyImageBadges joined={joined} fallbackScore={badgeFallbackScore(selectionScores.get(item.selectionId), joined?.score)}/></button><div className="product-info supply-source-info"><small>{names[item.warehouseCode]} · SKU {item.productId||'待生成'}</small><b title={item.title}>{item.title}</b><strong>{item.priceText||'价格待核验'}</strong><SupplyFactsDl joined={joined} fallbackCatalog={{category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory}} collectedAt={item.collectedAt} collectedBy={item.collectedBy}/><div className="original-price">{sourceTextFor(item.sourceUrl)}</div><div className="product-tags"><span>已下架</span><span title={`${item.category} / ${item.subcategory} / ${item.tertiaryCategory}`}>{item.category} / {item.subcategory} / {item.tertiaryCategory}</span><span title={`下架原因：${item.delistedReason||'—'}`}>下架：{item.delistedReason||'—'} · {item.delistedAt?new Date(item.delistedAt).toLocaleString('zh-CN'):'—'}</span></div><div className="product-actions candidate-next-actions">{canEdit&&<button disabled={downloadingIds.has(item.id)} onClick={()=>onDownload(item)}>更新产品</button>}<button className="search-1688" disabled={!canEdit} onClick={()=>onRestoreProduct(item)}>重新上架</button><button className="candidate-delete" disabled={!canEdit} onClick={()=>onDeleteProduct(item)}>删除产品</button></div>{notices[item.id]?<small className={/登录|失效|过期|网络|验证/.test(notices[item.id]||'')?'warehouse-download-note error':'warehouse-download-note'}>{notices[item.id]}{(notices[item.id]||'').includes('需要登录才能完整下载')?<button type="button" onClick={()=>onGoLogin(warehouse)}>去登录</button>:null}</small>:null}</div></article>})}</div>:<EmptyState title="暂无下架产品" description="正式入库中下架的商品会集中在此，可更新产品、重新上架或永久删除。" action="返回全部产品" onAction={()=>setView('ALL')}/>)}
    {(view==='DELISTED'?delistedProducts.length:visible.length)>0&&<ListPaginationBar slice={reviewSlice} onPageChange={reviewPg.setPage} onPageSizeChange={reviewPg.setPageSize} ariaLabel="正式入库分页" scrollTargetRef={listRef}/>}
    {delistItems.length?<div className="eliminate-dialog-backdrop" onClick={()=>setDelistItems([])}><div className="eliminate-dialog" role="dialog" aria-label="下架产品" onClick={event=>event.stopPropagation()}><header><div><small>DELIST PRODUCT</small><h3>下架产品{delistItems.length>1?`（${delistItems.length} 个）`:''}</h3><p title={delistItems[0].title}>{delistItems[0].title}</p><p>SKU {delistItems[0].productId||'待生成'} · {names[delistItems[0].warehouseCode]}</p></div><button type="button" onClick={()=>setDelistItems([])}>×</button></header><div className="eliminate-reason-group"><span className="eliminate-reason-label">下架原因（必选）</span><div className="eliminate-reason-options">{DELIST_REASONS.map(reason=><button key={reason} type="button" className={`eliminate-reason-chip${delistReason===reason?' active':''}`} onClick={()=>{setDelistReason(reason);setDelistError('')}}>{reason}</button>)}</div></div>{delistError?<p className="eliminate-dialog-error">{delistError}</p>:null}<footer><button type="button" onClick={()=>setDelistItems([])}>取消</button><button type="button" className="danger" onClick={()=>void confirmDelist()}>确认下架</button></footer></div></div>:null}
  </section>
}

const imageProductionStorageKey='image-production-projects:v1'

const layoutFonts:Record<ImageLayoutDraft['fontFamily'],string>={SYSTEM_SANS:'Arial, "PingFang SC", sans-serif',SERIF:'Georgia, "Songti SC", serif',ROUNDED:'"Arial Rounded MT Bold", "PingFang SC", sans-serif'}

function loadLayoutImage(url:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{const image=new Image();image.crossOrigin='anonymous';image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('底图加载失败，无法进行正式排版'));image.src=url})
}

function drawLayoutLines(context:CanvasRenderingContext2D,text:string,x:number,y:number,maxWidth:number,lineHeight:number,maxLines:number):boolean {
  const characters=Array.from(text.trim());const lines:string[]=[];let line=''
  for(const character of characters){const candidate=line+character;if(context.measureText(candidate).width>maxWidth&&line){lines.push(line);line=character}else line=candidate}
  if(line)lines.push(line)
  if(lines.length>maxLines)return false
  lines.forEach((value,index)=>context.fillText(value,x,y+index*lineHeight,maxWidth));return true
}

async function composeFormalLayout(baseUrl:string,draft:ImageLayoutDraft):Promise<string> {
  const issues=validateImageLayoutDraft(draft);if(issues.length)throw new Error(issues.join('；'))
  const image=await loadLayoutImage(baseUrl);const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
  const context=canvas.getContext('2d');if(!context)throw new Error('当前环境不支持图片排版')
  context.drawImage(image,0,0,canvas.width,canvas.height)
  const width=canvas.width,height=canvas.height,pad=Math.round(width*.055),font=layoutFonts[draft.fontFamily]
  let x=pad,y=Math.round(height*.12),maxWidth=Math.round(width*.62),headlineSize=Math.max(28,Math.round(width*.052)),subSize=Math.max(18,Math.round(width*.025))
  if(draft.template==='BOTTOM_BAND'){const bandHeight=Math.round(height*.31);context.fillStyle=`${draft.accentColor}E8`;context.fillRect(0,height-bandHeight,width,bandHeight);x=pad;y=height-bandHeight+Math.round(bandHeight*.28);maxWidth=width-pad*2}
  if(draft.template==='TOP_LEFT'){const gradient=context.createLinearGradient(0,0,width*.72,0);gradient.addColorStop(0,`${draft.accentColor}EB`);gradient.addColorStop(1,`${draft.accentColor}00`);context.fillStyle=gradient;context.fillRect(0,0,width,Math.round(height*.42))}
  if(draft.template==='SIDE_PANEL'){const panelWidth=Math.round(width*.39);context.fillStyle=`${draft.accentColor}EC`;context.fillRect(0,0,panelWidth,height);x=pad;y=Math.round(height*.2);maxWidth=panelWidth-pad*2;headlineSize=Math.max(25,Math.round(width*.043))}
  context.textBaseline='top';context.fillStyle=draft.textColor;context.font=`700 ${headlineSize}px ${font}`
  const headlineOk=drawLayoutLines(context,draft.headline,x,y,maxWidth,Math.round(headlineSize*1.18),2)
  context.font=`400 ${subSize}px ${font}`;const subY=y+Math.round(headlineSize*2.55);const subOk=drawLayoutLines(context,draft.subheadline,x,subY,maxWidth,Math.round(subSize*1.42),3)
  if(!headlineOk||!subOk)throw new Error('文案在当前模板中发生溢出，请缩短文字或更换模板')
  return canvas.toDataURL('image/png')
}

const imageSizePresets=[{id:'SQUARE',label:'平台方图 1:1',width:1200,height:1200},{id:'PORTRAIT',label:'详情竖图 3:4',width:1200,height:1600},{id:'SOCIAL',label:'社媒竖图 4:5',width:1200,height:1500},{id:'WIDE',label:'横幅图 16:9',width:1600,height:900}] as const

async function cropImageRegion(sourceUrl:string,region:ImageLocalEditRecord['region']):Promise<string> {
  const image=await loadLayoutImage(sourceUrl),sx=Math.round(image.naturalWidth*region.x),sy=Math.round(image.naturalHeight*region.y),sw=Math.max(1,Math.round(image.naturalWidth*region.width)),sh=Math.max(1,Math.round(image.naturalHeight*region.height));const canvas=document.createElement('canvas');canvas.width=sw;canvas.height=sh;canvas.getContext('2d')?.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);return canvas.toDataURL('image/png')
}

async function applyLocalImageEdit(sourceUrl:string,region:ImageLocalEditRecord['region'],operation:ImageLocalEditOperation,replacementUrl?:string):Promise<string> {
  const image=await loadLayoutImage(sourceUrl),canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const context=canvas.getContext('2d');if(!context)throw new Error('当前环境不支持局部修改');context.drawImage(image,0,0)
  const sx=Math.round(canvas.width*region.x),sy=Math.round(canvas.height*region.y),sw=Math.max(1,Math.round(canvas.width*region.width)),sh=Math.max(1,Math.round(canvas.height*region.height))
  context.save();context.beginPath();context.rect(sx,sy,sw,sh);context.clip()
  if(operation==='AI_REPAINT'){if(!replacementUrl)throw new Error('AI局部重绘没有返回图片');const replacement=await loadLayoutImage(replacementUrl);context.drawImage(replacement,sx,sy,sw,sh)}else{context.filter=operation==='BRIGHTEN'?'brightness(1.18)':operation==='DARKEN'?'brightness(.82)':'blur(8px)';context.drawImage(image,0,0)}
  context.restore();return canvas.toDataURL('image/png')
}

async function createSizeVariant(sourceUrl:string,preset:typeof imageSizePresets[number],backgroundColor:string):Promise<ImageSizeVariant> {
  const image=await loadLayoutImage(sourceUrl),canvas=document.createElement('canvas');canvas.width=preset.width;canvas.height=preset.height
  const context=canvas.getContext('2d');if(!context)throw new Error('当前环境不支持多尺寸输出')
  context.fillStyle=backgroundColor;context.fillRect(0,0,canvas.width,canvas.height)
  const placement=calculateContainPlacement(image.naturalWidth,image.naturalHeight,canvas.width,canvas.height);context.drawImage(image,placement.x,placement.y,placement.width,placement.height)
  const outputUrl=canvas.toDataURL('image/png'),byteSize=Math.floor((outputUrl.split(',')[1]?.length||0)*3/4),compliance=validateImageSizeOutput({width:canvas.width,height:canvas.height,expectedWidth:preset.width,expectedHeight:preset.height,format:'image/png',byteSize,placement})
  return{id:preset.id,label:preset.label,width:preset.width,height:preset.height,fit:'CONTAIN',outputUrl,compliance,createdAt:new Date().toISOString()}
}

function withDefaultStyleLock(project:ImageProductionProject):ImageProductionProject {
  const styleLock=project.styleLock||cloneImageStylePreset('CLEAN_COMMERCE')
  return {...project,styleLock,facts:normalizeImageProductFacts(project.facts),tasks:project.tasks.map(task=>task.prompt.includes('STYLE CONTRACT')||task.prompt.includes('STYLE LOCK v')?task:{...task,prompt:`${imageStyleTaskPrompt(styleLock,task)}\n${task.prompt}`})}
}

function readImageProductionProjects():ImageProductionProject[] {
  try { const value=JSON.parse(localStorage.getItem(imageProductionStorageKey)||'[]');return Array.isArray(value)?value.map(item=>healLegacyProviderTasks(withDefaultStyleLock(item))):[] }
  catch { return [] }
}

// 厂商签名临时链数小时即过期：存量记录（rehost 接线前生成）愈合为「请重新生成」，不再渲染破图
const PROVIDER_TEMP_HOST=/^https?:\/\/[^/]*(dashscope|aliyuncs|bfl|blackforest|volces|ark)/i
function healLegacyProviderTasks(project:ImageProductionProject):ImageProductionProject {
  const stale=(t:ImageProductionTask)=>PROVIDER_TEMP_HOST.test(t.outputUrl||'')||PROVIDER_TEMP_HOST.test(t.finalOutputUrl||'')
  if(!project.tasks?.some(stale))return project
  return {...project,tasks:project.tasks.map(t=>stale(t)?{...t,status:'FAILED' as const,error:'生成图临时链已过期或未转存自有服务器，请重新生成',outputUrl:'',finalOutputUrl:''}:t)}
}
function ensureServerHostedUrl(url:string,notice?:string):string {
  if(PROVIDER_TEMP_HOST.test(url))throw new Error(`生成图未能转存自有服务器（${notice||'转存失败或未登录'}），厂商临时链会过期成破图，请重试`)
  return url
}

function saveImageProductionProject(project:ImageProductionProject) {
  const projects=readImageProductionProjects().filter(item=>item.id!==project.id)
  localStorage.setItem(imageProductionStorageKey,JSON.stringify([project,...projects].slice(0,30)))
}

function ImageStudio({ product:inventoryProduct, marketplaceSelection, onOpenInventory }: { product: ImageSourceProduct | null; marketplaceSelection:MarketplaceSelectionProduct|null; onOpenInventory: () => void }) {
  const toolPanel = usePanelCollapse('image-tool-panel')
  const settingsPanel = usePanelCollapse('image-settings', { primary: false, side: 'right' })
  const usageStorageKey = `image-model-usage-${new Date().toISOString().slice(0,7)}`
  const [plan, setPlan] = useState<GenerationPlan>('full')
  const [targetPlatform, setTargetPlatform] = useState('Ozon')
  const [language, setLanguage] = useState('俄语')
  const [mainImageCount,setMainImageCount]=useState(()=>Math.max(1,Number(localStorage.getItem('image-count-Ozon-main')||getPlatformImageRule('Ozon').recommendedMainCount)))
  const [detailImageCount,setDetailImageCount]=useState(()=>Math.max(1,Number(localStorage.getItem('image-count-Ozon-detail')||getPlatformImageRule('Ozon').recommendedDetailCount)))
  const [models, setModels] = useState<ImageModelProfile[]>([])
  const [model, setModel] = useState('wan2.7-image-pro')
  const [modelStatus, setModelStatus] = useState('正在连接百炼…')
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const [modelUsage, setModelUsage] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(usageStorageKey) || '{}') as Record<string, number> } catch { return {} }
  })
  const [monthlyLimit, setMonthlyLimit] = useState(() => Number(localStorage.getItem('image-monthly-limit') || 0))
  const [generating, setGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState('')
  const [generationError, setGenerationError] = useState('')
  const [generatedImages, setGeneratedImages] = useState<string[]>([])
  const [realShiftEnabled, setRealShiftEnabled] = useState(true)
  const [realShiftProfile, setRealShiftProfile] = useState<RealShiftProfile>('light')
  const [realShiftResults, setRealShiftResults] = useState<Record<number, RealShiftResult>>({})
  const [realShiftProcessing, setRealShiftProcessing] = useState<number | null>(null)
  const [compareIndex, setCompareIndex] = useState<number | null>(null)
  const [savedChoices, setSavedChoices] = useState<Record<number, 'original' | 'processed'>>({})
  const [marketplaceAssets,setMarketplaceAssets] = useState<MarketplaceMediaAsset[]>([])
  const [extraPrompt, setExtraPrompt] = useState('')
  const [styleLock,setStyleLock]=useState<ImageStyleLock>(()=>cloneImageStylePreset('CLEAN_COMMERCE'))
  const [facts,setFacts]=useState<ImageProductFacts|null>(null)
  const [project,setProject]=useState<ImageProductionProject|null>(null)
  const [confirmationOpen,setConfirmationOpen]=useState(false)
  const [historyOpen,setHistoryOpen]=useState(false)
  const [history,setHistory]=useState<ImageProductionProject[]>(()=>readImageProductionProjects())
  const [manualProduct,setManualProduct]=useState<ImportedProductSource|null>(null)
  const [sourceMenuOpen,setSourceMenuOpen]=useState(false)
  const [urlDialogOpen,setUrlDialogOpen]=useState(false)
  const [productUrl,setProductUrl]=useState('')
  const [sourceLoading,setSourceLoading]=useState(false)
  const [referenceManagerOpen,setReferenceManagerOpen]=useState(false)
  const [referenceImages,setReferenceImages]=useState<ImportedProductImage[]>([])
  const [referenceAdding,setReferenceAdding]=useState(false)
  const [packageOcrBusy,setPackageOcrBusy]=useState(false)
  const [taskGroupFilter,setTaskGroupFilter]=useState<'ALL'|'MAIN'|'DETAIL'>('ALL')
  const [layoutTaskId,setLayoutTaskId]=useState<string|null>(null)
  const [layoutDraft,setLayoutDraft]=useState<ImageLayoutDraft|null>(null)
  const [layoutBusy,setLayoutBusy]=useState(false)
  const [layoutError,setLayoutError]=useState('')
  const [localEditTaskId,setLocalEditTaskId]=useState<string|null>(null)
  const [localEditRegion,setLocalEditRegion]=useState({x:.2,y:.2,width:.35,height:.35})
  const [localEditOperation,setLocalEditOperation]=useState<ImageLocalEditOperation>('BRIGHTEN')
  const [localEditInstruction,setLocalEditInstruction]=useState('')
  const [localEditBusy,setLocalEditBusy]=useState(false)
  const [localEditError,setLocalEditError]=useState('')
  const [localEditCandidate,setLocalEditCandidate]=useState<ImageLocalEditRecord|null>(null)
  const localEditDrag=useRef<{x:number;y:number}|null>(null)
  const [sizeTaskId,setSizeTaskId]=useState<string|null>(null)
  const [selectedSizeIds,setSelectedSizeIds]=useState<string[]>(['SQUARE','PORTRAIT'])
  const [sizeBackground,setSizeBackground]=useState('#FFFFFF')
  const [sizeBusy,setSizeBusy]=useState(false)
  const [sizeError,setSizeError]=useState('')
  const [batchOpen,setBatchOpen]=useState(false)
  const [batchSelectedIds,setBatchSelectedIds]=useState<string[]>([])
  const [batchRunning,setBatchRunning]=useState(false)
  const [batchProgress,setBatchProgress]=useState('')
  const [batchExportNotice,setBatchExportNotice]=useState('')
  const batchPauseRequested=useRef(false)
  const product=manualProduct||inventoryProduct
  const primaryReference=referenceImages.find(image=>image.role==='PRIMARY')||referenceImages[0]
  const referenceImageUrl=primaryReference?.dataUrl||product?.imageUrl||''
  const productSourceUrl=product&&'sourceKind' in product?product.sourceUrl:undefined
  const plans: { id: GenerationPlan; icon: string; name: string; note: string; count: number; recommended?: boolean }[] = [
    { id:'full', icon:'▤', name:'全套生成', note:`${mainImageCount}张主图 + ${detailImageCount}张详情页`, count:mainImageCount+detailImageCount, recommended:true },
    { id:'main', icon:'▦', name:'仅主图', note:'平台首图与商品图库', count:mainImageCount },
    { id:'detail', icon:'▧', name:'仅详情页', note:'详情内容模块', count:detailImageCount }
  ]
  const activePlan = plans.find(item=>item.id===plan)!
  const platformRule=getPlatformImageRule(targetPlatform)
  const platformWarnings=platformImagePlanningWarnings(targetPlatform,plan==='detail'?0:mainImageCount,plan==='main'?0:detailImageCount)
  const styleContract=IMAGE_STYLE_CONTRACTS[styleLock.presetId]
  const selectedModel = models.find(item => item.id === model)
  const totalUsage = Object.values(modelUsage).reduce((sum, count) => sum + count, 0)
  const mainTasks=project?.tasks.filter(task=>task.group==='MAIN')||[]
  const detailTasks=project?.tasks.filter(task=>task.group==='DETAIL')||[]
  const visibleTasks=project?.tasks.filter(task=>taskGroupFilter==='ALL'||task.group===taskGroupFilter)||[]
  const taskPosition=(task:ImageProductionTask)=>{const groupTasks=task.group==='MAIN'?mainTasks:detailTasks;return{label:task.group==='MAIN'?'主图':'详情页',short:task.group==='MAIN'?'主':'详',index:groupTasks.findIndex(item=>item.id===task.id)+1,total:groupTasks.length}}

  useEffect(() => {
    const rule=getPlatformImageRule(targetPlatform)
    setMainImageCount(Math.max(1,Number(localStorage.getItem(`image-count-${targetPlatform}-main`)||rule.recommendedMainCount)))
    setDetailImageCount(Math.max(1,Number(localStorage.getItem(`image-count-${targetPlatform}-detail`)||rule.recommendedDetailCount)))
  },[targetPlatform])

  useEffect(()=>{localStorage.setItem(`image-count-${targetPlatform}-main`,String(mainImageCount))},[targetPlatform,mainImageCount])
  useEffect(()=>{localStorage.setItem(`image-count-${targetPlatform}-detail`,String(detailImageCount))},[targetPlatform,detailImageCount])

  const refreshImageModels=()=>{void window.desktop.image.models().then(connection => {
      setModels(connection.models)
      setModelStatus(connection.message)
      if (connection.models.length && !connection.models.some(item => item.id === model)) setModel(connection.models[0].id)
    }).catch(reason => setModelStatus(reason instanceof Error ? reason.message : '百炼连接失败'))}
  useEffect(() => { refreshImageModels() }, [])
  usePageRefresh(()=>{refreshImageModels();if(marketplaceSelection)void window.desktop.marketplaceMedia.list(marketplaceSelection.id).then(setMarketplaceAssets)})

  useEffect(()=>{if(!marketplaceSelection){setMarketplaceAssets([]);return}setTargetPlatform(marketplaceSelection.marketplaceCode==='OZON'?'Ozon':marketplaceSelection.marketplaceCode);void window.desktop.marketplaceMedia.list(marketplaceSelection.id).then(setMarketplaceAssets)},[marketplaceSelection?.id])

  useEffect(()=>{if(inventoryProduct)setManualProduct(null)},[inventoryProduct?.productId])

  useEffect(()=>{
    if(!product){setFacts(null);setProject(null);setReferenceImages([]);return}
    const nextReferences='sourceKind' in product?product.images.map((image,index)=>({...image,id:image.id||crypto.randomUUID(),role:image.role||(index===0?'PRIMARY':'DETAIL')})):[{id:crypto.randomUUID(),name:product.title,dataUrl:product.imageUrl,source:'AI入库',mimeType:'image/jpeg' as const,role:'PRIMARY' as const}]
    setReferenceImages(nextReferences)
    const source='sourceKind' in product?product.sourceLabel:'supplierName' in product?`${'platformCode' in product?product.platformCode:product.warehouseCode} · ${product.supplierName||'供应商待核验'}`:`Ozon · ${product.brand||'品牌待核验'}`
    const factSource:'WEBPAGE'|'INVENTORY'|'IMAGE'='sourceKind' in product?(product.sourceKind==='URL'?'WEBPAGE':'IMAGE'):'INVENTORY'
    const normalizedFacts=normalizeImageProductFacts({productName:product.title,sku:product.productId||'待补充',source,price:product.priceText||'价格待核验',referenceImageUrl:nextReferences[0]?.dataUrl||product.imageUrl,confirmed:false},factSource)
    const pageFacts='sourceKind' in product?product.pageFacts||[]:[],pageValues=new Map<string,string[]>()
    for(const item of pageFacts){const values=pageValues.get(item.key)||[];if(item.value&&!values.includes(item.value))values.push(item.value);pageValues.set(item.key,values)}
    setFacts({...normalizedFacts,entries:(normalizedFacts.entries||[]).map(entry=>{const values=pageValues.get(entry.key);return values?.length?{...entry,value:values.join('；'),source:'WEBPAGE' as const,sourceLabel:'商品网页结构化内容',status:'PENDING' as const}:entry})})
    const restored=readImageProductionProjects().find(item=>item.productKey===product.productId&&item.plan===plan&&item.platform===targetPlatform&&item.language===language)
    setProject(restored||null)
    if(restored){setFacts(restored.facts);setStyleLock(restored.styleLock||cloneImageStylePreset('CLEAN_COMMERCE'));setMainImageCount(restored.mainImageCount??(restored.tasks.filter(task=>task.group==='MAIN').length||5));setDetailImageCount(restored.detailImageCount??(restored.tasks.filter(task=>task.group==='DETAIL').length||7));if(restored.referenceImages?.length)setReferenceImages(restored.referenceImages);setGeneratedImages(restored.tasks.map(task=>task.outputUrl||'').filter(Boolean))}
    else setGeneratedImages([])
  },[product?.productId])

  const applyReferenceImages=(next:ImportedProductImage[])=>{
    if(!next.length)return
    const hasPrimary=next.some(image=>image.role==='PRIMARY')
    const normalized=next.map((image,index)=>({...image,role:hasPrimary?image.role:index===0?'PRIMARY':'DETAIL'}))
    setReferenceImages(normalized)
    const primary=normalized.find(image=>image.role==='PRIMARY')||normalized[0]
    if(manualProduct)setManualProduct(current=>current?{...current,imageUrl:primary.dataUrl,images:normalized}:current)
    setFacts(current=>current?{...current,referenceImageUrl:primary.dataUrl}:current)
    if(project)updateProject(current=>({...current,productImageUrl:primary.dataUrl,referenceImages:normalized,updatedAt:new Date().toISOString()}))
  }

  const addReferenceImages=async()=>{if(referenceAdding)return;setReferenceAdding(true);setGenerationError('');try{const imported=await window.desktop.image.pickProductImages();if(!imported)return;const knownKeys=new Set(referenceImages.flatMap(image=>[image.source,image.dataUrl]));const additions=imported.images.filter(image=>{if(knownKeys.has(image.source)||knownKeys.has(image.dataUrl))return false;knownKeys.add(image.source);knownKeys.add(image.dataUrl);return true}).map(image=>({...image,id:image.id||crypto.randomUUID(),role:'DETAIL' as const}));if(!additions.length){setGenerationError('所选图片已在参考图列表中');return}applyReferenceImages([...referenceImages,...additions])}catch(reason){setGenerationError(reason instanceof Error?reason.message:'添加参考图失败')}finally{setReferenceAdding(false)}}

  const setPrimaryReference=(id:string)=>applyReferenceImages(referenceImages.map(image=>({...image,role:image.id===id?'PRIMARY':image.role==='PRIMARY'?'DETAIL':image.role})))
  const setReferenceRole=(id:string,role:ImageReferenceRole)=>role==='PRIMARY'?setPrimaryReference(id):applyReferenceImages(referenceImages.map(image=>image.id===id?{...image,role}:image))
  const moveReference=(id:string,direction:-1|1)=>{const index=referenceImages.findIndex(image=>image.id===id);const target=index+direction;if(index<0||target<0||target>=referenceImages.length)return;const next=[...referenceImages];[next[index],next[target]]=[next[target],next[index]];applyReferenceImages(next)}
  const removeReference=(id:string)=>{if(referenceImages.length<=1){setGenerationError('至少保留一张参考图');return}const removed=referenceImages.find(image=>image.id===id);const next=referenceImages.filter(image=>image.id!==id);if(removed?.role==='PRIMARY')next[0]={...next[0],role:'PRIMARY'};applyReferenceImages(next)}
  const editFactEntry=(key:string,value:string,source:ImageFactSource='USER',status:ImageFactStatus='CONFIRMED')=>{setFacts(current=>{if(!current)return current;const entries=(current.entries||[]).map(entry=>entry.key===key?{...entry,value,source,sourceLabel:source==='USER'?'用户填写':entry.sourceLabel,status:value.trim()?status:'UNREADABLE' as const}:entry);const legacy=key==='productName'?{productName:value}:key==='sku'?{sku:value}:key==='price'?{price:value}:{};return{...current,...legacy,entries,confirmed:false,confirmedAt:undefined}});setProject(null);setGeneratedImages([])}
  const setFactStatus=(key:string,status:ImageFactStatus)=>setFacts(current=>current?{...current,entries:(current.entries||[]).map(entry=>entry.key===key?{...entry,status}:entry),confirmed:false,confirmedAt:undefined}:current)
  const extractPackageText=async()=>{if(!facts||packageOcrBusy)return;setPackageOcrBusy(true);setGenerationError('');try{const result=await window.desktop.image.extractPackageText({sourceImages:referenceImages.map(image=>image.dataUrl),sourceLabels:referenceImages.map(image=>image.role||'DETAIL')});setFacts(current=>current?applyPackageTextExtraction(current,result):current);setProject(null);setGeneratedImages([]);if(result.warnings.length)setGenerationError(result.warnings.join('；'))}catch(reason){setGenerationError(reason instanceof Error?reason.message:'包装OCR失败')}finally{setPackageOcrBusy(false)}}

  const chooseLocalProduct=async()=>{
    setSourceLoading(true);setGenerationError('')
    try{const imported=await window.desktop.image.pickProductImages();if(imported){setManualProduct(imported);setSourceMenuOpen(false)}}
    catch(reason){setGenerationError(reason instanceof Error?reason.message:'本地图片读取失败')}
    finally{setSourceLoading(false)}
  }

  const readUrlProduct=async()=>{
    if(!productUrl.trim())return
    setSourceLoading(true);setGenerationError('')
    try{const imported=await window.desktop.image.readProductUrl(productUrl.trim());setManualProduct(imported);setUrlDialogOpen(false);setSourceMenuOpen(false);setProductUrl('')}
    catch(reason){const message=reason instanceof Error?reason.message:'产品网址读取失败';setGenerationError(message.replace(/^Error invoking remote method '[^']+': Error:\s*/,'').replace(/^Error:\s*/,''))}
    finally{setSourceLoading(false)}
  }

  useEffect(()=>{
    if(!project||project.plan===plan&&project.platform===targetPlatform&&project.language===language)return
    setProject(null);setGeneratedImages([]);setFacts(current=>current?{...current,confirmed:false,confirmedAt:undefined}:current)
  },[plan,targetPlatform,language,mainImageCount,detailImageCount])

  const updateProject=(producer:(current:ImageProductionProject)=>ImageProductionProject)=>{
    setProject(current=>{
      if(!current)return current
      const next=producer(current)
      saveImageProductionProject(next)
      setHistory(readImageProductionProjects())
      setGeneratedImages(next.tasks.map(task=>task.outputUrl||'').filter(Boolean))
      return next
    })
  }

  const confirmFacts=()=>{
    if(!facts||!product)return
    const promoted={...facts,entries:(facts.entries||[]).map(entry=>entry.value.trim()&&entry.status==='PENDING'?{...entry,status:'CONFIRMED' as const}:entry)}
    const factIssues=validateImageProductFacts(promoted)
    if(factIssues.length){setGenerationError(factIssues.join('；'));return}
    const confirmedFacts={...promoted,confirmed:true,confirmedAt:new Date().toISOString()}
    setFacts(confirmedFacts)
    const now=new Date().toISOString()
    const productContext=confirmedImageFactContext(confirmedFacts)
    const tasks=buildImageProductionTasks({plan,productName:confirmedFacts.productName,sku:confirmedFacts.sku,platform:targetPlatform,language,sourceContext:productContext,extraPrompt,styleLock,mainCount:mainImageCount,detailCount:detailImageCount})
    const next:ImageProductionProject={id:crypto.randomUUID(),productKey:product.productId,productTitle:confirmedFacts.productName,productImageUrl:referenceImageUrl,referenceImages,mainImageCount,detailImageCount,plan,platform:targetPlatform,platformRuleVersion:platformRule.version,language,model,styleLock,facts:confirmedFacts,approved:false,status:'DRAFT',tasks,createdAt:now,updatedAt:now}
    setProject(next);saveImageProductionProject(next);setHistory(readImageProductionProjects());setGeneratedImages([])
  }

  const saveMarketplaceAsset = async(assetType:'ORIGINAL'|'AI_GENERATED'|'REALSHIFT',imageUrl:string,localPath='',selected=false)=>{
    if(!marketplaceSelection)return
    await window.desktop.marketplaceMedia.save(marketplaceSelection.id,assetType,imageUrl,localPath,selected)
    setMarketplaceAssets(await window.desktop.marketplaceMedia.list(marketplaceSelection.id))
  }

  const runRealShift = async (imageUrl: string, index: number, profile = realShiftProfile) => {
    if (!product) return
    setRealShiftProcessing(index)
    try {
      const result = await window.desktop.image.realshift({ imageUrl, productId:product.productId, profile })
      setRealShiftResults(current=>({...current,[index]:result}))
      setCompareIndex(index)
    } catch (reason) {
      setGenerationError(reason instanceof Error ? reason.message : '真实感优化失败')
    } finally { setRealShiftProcessing(null) }
  }

  const saveRealShiftChoice = async (index: number, choice: 'original' | 'processed') => {
    const result = realShiftResults[index]
    if (!result) return
    await window.desktop.image.selectRealshift(result.reportPath, choice)
    const originalUrl=project?.tasks[index]?.outputUrl||generatedImages[index]
    if(marketplaceSelection&&originalUrl) await saveMarketplaceAsset(choice==='processed'?'REALSHIFT':'AI_GENERATED',choice==='processed'?result.processedDataUrl:originalUrl,choice==='processed'?result.processedPath:'',true)
    setSavedChoices(current=>({...current,[index]:choice}))
  }

  const selectGeneratedAsset = async(index:number)=>{
    if(!marketplaceSelection)return
    const task=project?.tasks[index]
    const imageUrl=task?(task.localEdits?.at(-1)?.outputUrl||task.finalOutputUrl||task.outputUrl):generatedImages[index]
    if(!imageUrl)return
    await saveMarketplaceAsset('AI_GENERATED',imageUrl,'',true)
    setSavedChoices(current=>({...current,[index]:'original'}))
  }

  const runTasks = async (taskIds?:string[],projectOverride?:ImageProductionProject) => {
    const activeProject=projectOverride||project
    if (!product || !model || generating || !activeProject?.approved) return
    const selected=activeProject.tasks.filter(task=>(!taskIds||taskIds.includes(task.id))&&task.status!=='SUCCESS')
    if(!selected.length)return
    setGenerating(true)
    setGenerationError('')
    let successCount=0
    for(let index=0;index<selected.length;index+=1){
      const task=selected[index]
      const taskStartedAt=new Date().toISOString(),taskStartedMs=Date.now()
      setGenerationProgress(`${task.code} ${task.title} · ${index+1}/${selected.length}`)
      updateProject(current=>({...current,status:'RUNNING',updatedAt:taskStartedAt,tasks:current.tasks.map(item=>item.id===task.id?{...item,status:'RUNNING',error:undefined,startedAt:taskStartedAt,attempts:item.attempts+1,updatedAt:taskStartedAt}:item)}))
      try{
        const referenceLimit=selectedModel?.maxReferenceImages??1
        const taskReferences=selectTaskReferenceImages(task,referenceImages,referenceLimit)
        const referenceUrls=taskReferences.map(image=>image.dataUrl)
        const result=await window.desktop.image.generate({model,prompt:task.prompt,referenceImageUrl:referenceUrls[0],referenceImageUrls:referenceUrls,size:'1K',count:1},getTokens()?.accessToken ?? '')
        const outputUrl=ensureServerHostedUrl(result.imageUrls[0]||'',result.notice)
        if(!outputUrl)throw new Error('模型没有返回图片')
        const review=await window.desktop.image.reviewCandidate({title:facts?.productName||product.title,description:task.objective,itemSpecifics:[{name:'SKU',value:facts?.sku||product.productId}],purpose:taskReviewPurpose(task),candidateUrl:outputUrl,sourceImages:referenceUrls,sourceLabels:taskReferences.map(image=>image.role||'DETAIL'),referenceIndices:taskReferences.map((_,index)=>index),protectedAttributes:['商品结构','主颜色','配件数量'],verifiedFacts:[facts?.productName||product.title,facts?.sku||product.productId],shotInstruction:`${task.code} ${task.title}：${task.objective}`,styleInstruction:imageStyleTaskPrompt(activeProject.styleLock||styleLock,task),targetLanguage:activeProject.language,baseImageNoMarketingText:true,verifiedPackageTexts:(activeProject.facts.entries||[]).filter(entry=>entry.key==='packageText'&&entry.status==='CONFIRMED').map(entry=>entry.value).filter(Boolean),comparisonCandidateUrls:activeProject.tasks.map(item=>item.outputUrl||'').filter(Boolean)})
        const qualityLayers=buildImageTaskQualityLayers(review),overallQuality=overallImageTaskQuality(qualityLayers),nextStatus:ImageProductionTask['status']=overallQuality==='PASSED'?'SUCCESS':overallQuality==='REJECTED'?'FAILED':'REVIEW'
        if(nextStatus==='SUCCESS')successCount+=1
        updateProject(current=>{const tasks=current.tasks.map(item=>item.id===task.id?{...item,status:nextStatus,outputUrl,providerTaskId:result.taskId,error:nextStatus==='FAILED'?summarizeImageTaskQuality(qualityLayers):undefined,referenceImageIds:taskReferences.map(image=>image.id||image.source),qualityStatus:overallQuality,qualityReason:summarizeImageTaskQuality(qualityLayers),qualityLayers,qualityScores:{identity:review.identityScore,structure:review.structuralScore,facts:review.factScore,purpose:review.purposeScore,style:review.styleScore,language:qualityLayers.language.score},durationMs:Date.now()-taskStartedMs,costLabel:selectedModel?.costLabel,updatedAt:new Date().toISOString()}:item);return {...current,model,status:deriveImageProjectStatus(tasks),tasks,updatedAt:new Date().toISOString()}})
        if(marketplaceSelection)await saveMarketplaceAsset('AI_GENERATED',outputUrl)
      }catch(reason){
        const error=reason instanceof Error?reason.message:'图片生成失败'
        updateProject(current=>{const tasks=current.tasks.map(item=>item.id===task.id?{...item,status:'FAILED' as const,error,durationMs:Date.now()-taskStartedMs,updatedAt:new Date().toISOString()}:item);return {...current,status:deriveImageProjectStatus(tasks),tasks,updatedAt:new Date().toISOString()}})
      }
    }
    setModelUsage(current=>{const next={...current,[model]:(current[model]||0)+successCount};localStorage.setItem(usageStorageKey,JSON.stringify(next));return next})
    setGenerating(false);setGenerationProgress('')
  }

  const generateImage=()=>{
    if(!facts?.confirmed){setGenerationError('请先确认商品事实');return}
    if(!project){setGenerationError('请先生成图片清单');return}
    setConfirmationOpen(true)
  }

  const approveAndGenerate=()=>{
    if(!project)return
    const now=new Date().toISOString()
    const approved={...project,approved:true,approvedAt:now,status:'APPROVED' as const,model,updatedAt:now}
    const issues=validateImageProductionProject(approved)
    if(issues.length){setGenerationError(issues.join('；'));return}
    setProject(approved);saveImageProductionProject(approved);setHistory(readImageProductionProjects());setConfirmationOpen(false)
    setTimeout(()=>void runTasks(undefined,approved),0)
  }

  const retryFailed=()=>{
    if(!project)return
    void runTasks(project.tasks.filter(task=>task.status==='FAILED'||task.status==='REVIEW').map(task=>task.id))
  }

  const acceptReviewTask=(taskId:string)=>updateProject(current=>{const tasks=current.tasks.map(task=>task.id===taskId?{...task,status:'SUCCESS' as const,qualityStatus:'PASSED' as const,qualityReason:`人工复核通过：${task.qualityReason||'视觉一致性已确认'}`,error:undefined,updatedAt:new Date().toISOString()}:task);return{...current,status:deriveImageProjectStatus(tasks),tasks,updatedAt:new Date().toISOString()}})

  const restoreProject=(saved:ImageProductionProject)=>{
    setPlan(saved.plan);setTargetPlatform(saved.platform);setLanguage(saved.language);setMainImageCount(saved.mainImageCount??(saved.tasks.filter(task=>task.group==='MAIN').length||5));setDetailImageCount(saved.detailImageCount??(saved.tasks.filter(task=>task.group==='DETAIL').length||7));setModel(saved.model);setStyleLock(saved.styleLock||cloneImageStylePreset('CLEAN_COMMERCE'));setFacts(saved.facts);if(saved.referenceImages?.length)setReferenceImages(saved.referenceImages);setProject(saved);setGeneratedImages(saved.tasks.map(task=>task.outputUrl||'').filter(Boolean));setHistoryOpen(false)
  }

  const invalidateProjectForStyleChange=()=>{
    if(!project)return
    setProject(null);setGeneratedImages([])
    setFacts(current=>current?{...current,confirmed:false,confirmedAt:undefined}:current)
    setGenerationError('Style Lock 已更新，请重新确认商品事实生成清单')
  }

  const changeStylePreset=(presetId:ImageStylePresetId)=>{setStyleLock(cloneImageStylePreset(presetId));invalidateProjectForStyleChange()}
  const editStyleLock=(field:keyof Pick<ImageStyleLock,'primaryColor'|'backgroundColor'|'lighting'|'composition'|'mood'|'typography'>,value:string)=>{setStyleLock(current=>({...current,[field]:value}));invalidateProjectForStyleChange()}

  const openFormalLayout=async(task:ImageProductionTask)=>{
    if(!facts||!task.outputUrl||!imageTaskAllowsTypography(task))return
    const existing=task.layoutDraft,draft=existing||createDefaultImageLayout(task,facts,project?.styleLock||styleLock,language)
    setLayoutTaskId(task.id);setLayoutDraft(draft);setLayoutError('')
    if(existing||language==='中文')return
    setLayoutBusy(true)
    try{const protectedTerms=(facts.entries||[]).filter(entry=>['brand','sku','specification'].includes(entry.key)&&entry.status==='CONFIRMED').map(entry=>entry.value).filter(Boolean),result=await window.desktop.image.translateMarketing({texts:[draft.sourceHeadline||draft.headline,draft.sourceSubheadline||draft.subheadline],targetLanguage:language,protectedTerms:[...protectedTerms,...protectedCommerceTokens([draft.headline,draft.subheadline])]});setLayoutDraft(current=>current?{...current,headline:result.translations[0]||current.headline,subheadline:result.translations[1]||current.subheadline,translationStatus:result.status,translationIssues:result.issues}:current);if(result.issues.length)setLayoutError(result.issues.join('；'))}
    catch(reason){const message=reason instanceof Error?reason.message:'营销文案翻译失败';setLayoutDraft(current=>current?{...current,translationStatus:'FAILED',translationIssues:[message]}:current);setLayoutError(`${message}；可以人工填写目标语言后标记复核。`)}
    finally{setLayoutBusy(false)}
  }

  const markLayoutTranslationReviewed=()=>{if(!layoutDraft)return;const languageIssue=layoutDraft.language==='俄语'&&/[\u4e00-\u9fff]/.test(`${layoutDraft.headline}${layoutDraft.subheadline}`)?'俄语排版中仍包含中文营销文案':'';if(languageIssue){setLayoutError(languageIssue);return}setLayoutDraft({...layoutDraft,translationStatus:'TRANSLATED',translationIssues:[]});setLayoutError('')}

  const applyFormalLayout=async()=>{
    const task=project?.tasks.find(item=>item.id===layoutTaskId);if(!task?.outputUrl||!layoutDraft||layoutBusy)return
    setLayoutBusy(true);setLayoutError('')
    try{const finalOutputUrl=await composeFormalLayout(task.outputUrl,layoutDraft);updateProject(current=>({...current,updatedAt:new Date().toISOString(),tasks:current.tasks.map(item=>{if(item.id!==task.id)return item;const qualityLayers=item.qualityLayers?{...item.qualityLayers,language:{status:'PASSED' as const,score:100,reason:`${layoutDraft.language}营销文案与排版检查通过`}}:undefined;return{...item,layoutDraft,finalOutputUrl,localEdits:[],sizeVariants:[],qualityLayers,qualityReason:qualityLayers?summarizeImageTaskQuality(qualityLayers):item.qualityReason,updatedAt:new Date().toISOString()}})}));setLayoutTaskId(null);setLayoutDraft(null)}
    catch(reason){setLayoutError(reason instanceof Error?reason.message:'正式排版失败')}
    finally{setLayoutBusy(false)}
  }

  const restoreBaseImage=(taskId:string)=>updateProject(current=>({...current,updatedAt:new Date().toISOString(),tasks:current.tasks.map(item=>item.id===taskId?{...item,finalOutputUrl:undefined,localEdits:[],sizeVariants:[],updatedAt:new Date().toISOString()}:item)}))

  const activeTaskImage=(task:ImageProductionTask)=>task.localEdits?.at(-1)?.outputUrl||task.finalOutputUrl||task.outputUrl||''
  const openLocalEdit=(task:ImageProductionTask)=>{if(!activeTaskImage(task))return;setLocalEditTaskId(task.id);setLocalEditRegion({x:.2,y:.2,width:.35,height:.35});setLocalEditOperation('BRIGHTEN');setLocalEditInstruction('');setLocalEditCandidate(null);setLocalEditError('')}
  const startLocalSelection=(event:ReactPointerEvent<HTMLDivElement>)=>{const rect=event.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));localEditDrag.current={x,y};setLocalEditRegion({x,y,width:.01,height:.01});event.currentTarget.setPointerCapture(event.pointerId)}
  const moveLocalSelection=(event:ReactPointerEvent<HTMLDivElement>)=>{if(!localEditDrag.current)return;const rect=event.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height)),start=localEditDrag.current;setLocalEditRegion({x:Math.min(start.x,x),y:Math.min(start.y,y),width:Math.max(.01,Math.abs(x-start.x)),height:Math.max(.01,Math.abs(y-start.y))})}
  const finishLocalSelection=()=>{localEditDrag.current=null}
  const applyLocalEdit=async()=>{const activeProject=project,task=activeProject?.tasks.find(item=>item.id===localEditTaskId);if(!activeProject||!task||localEditBusy)return;const sourceUrl=activeTaskImage(task);if(!sourceUrl)return;if(localEditRegion.width<.03||localEditRegion.height<.03){setLocalEditError('框选区域过小，请重新框选');return}if(localEditOperation==='AI_REPAINT'&&!localEditInstruction.trim()){setLocalEditError('请输入局部重绘要求');return}setLocalEditBusy(true);setLocalEditCandidate(null);setLocalEditError('');try{let replacementUrl:string|undefined;if(localEditOperation==='AI_REPAINT'){const cropUrl=await cropImageRegion(sourceUrl,localEditRegion);const result=await window.desktop.image.generate({model,prompt:`Edit only the referenced crop according to this instruction: ${localEditInstruction.trim()}. Preserve the original product identity, structure, material, color and surrounding visual style. Return a seamless replacement crop without text or border.`,referenceImageUrl:cropUrl,referenceImageUrls:[cropUrl],size:'1K',count:1},getTokens()?.accessToken ?? '');replacementUrl=result.imageUrls[0];if(!replacementUrl)throw new Error('模型没有返回局部重绘图片');setModelUsage(current=>{const next={...current,[model]:(current[model]||0)+1};localStorage.setItem(usageStorageKey,JSON.stringify(next));return next})}const outputUrl=await applyLocalImageEdit(sourceUrl,localEditRegion,localEditOperation,replacementUrl),taskReferences=selectTaskReferenceImages(task,referenceImages,selectedModel?.maxReferenceImages??1),referenceUrls=(taskReferences.length?taskReferences.map(image=>image.dataUrl):[activeProject.productImageUrl]).filter(Boolean),review=await window.desktop.image.reviewCandidate({title:activeProject.facts.productName,description:task.objective,itemSpecifics:[{name:'SKU',value:activeProject.facts.sku}],purpose:taskReviewPurpose(task),candidateUrl:outputUrl,sourceImages:referenceUrls,sourceLabels:taskReferences.length?taskReferences.map(image=>image.role||'DETAIL'):['PRIMARY'],referenceIndices:referenceUrls.map((_,index)=>index),protectedAttributes:['商品结构','主颜色','配件数量'],verifiedFacts:[activeProject.facts.productName,activeProject.facts.sku],shotInstruction:`${task.code} 局部修改后复检：${task.objective}`,styleInstruction:imageStyleTaskPrompt(activeProject.styleLock||styleLock,task),targetLanguage:activeProject.language,baseImageNoMarketingText:!task.finalOutputUrl,verifiedPackageTexts:(activeProject.facts.entries||[]).filter(entry=>entry.key==='packageText'&&entry.status==='CONFIRMED').map(entry=>entry.value).filter(Boolean),comparisonCandidateUrls:activeProject.tasks.filter(item=>item.id!==task.id).map(item=>activeTaskImage(item)).filter(Boolean)}),qualityLayers=buildImageTaskQualityLayers(review),qualityStatus=overallImageTaskQuality(qualityLayers),record:ImageLocalEditRecord={id:crypto.randomUUID(),operation:localEditOperation,instruction:localEditInstruction.trim()||undefined,region:localEditRegion,beforeUrl:sourceUrl,outputUrl,qualityStatus,qualityReason:summarizeImageTaskQuality(qualityLayers),qualityLayers,createdAt:new Date().toISOString()};setLocalEditCandidate(record);if(qualityStatus==='REJECTED')setLocalEditError('修改后四层质检未通过，原图保持不变。可调整区域或要求后重试。')}catch(reason){setLocalEditError(reason instanceof Error?reason.message:'局部修改失败')}finally{setLocalEditBusy(false)}}
  const confirmLocalEdit=()=>{if(!localEditCandidate||localEditCandidate.qualityStatus==='REJECTED')return;const record=localEditCandidate;updateProject(current=>{const tasks=current.tasks.map(item=>item.id===localEditTaskId?{...item,status:record.qualityStatus==='PASSED'?'SUCCESS' as const:'REVIEW' as const,qualityStatus:record.qualityStatus,qualityReason:`局部修改复检：${record.qualityReason}`,qualityLayers:record.qualityLayers,localEdits:[...(item.localEdits||[]),record],sizeVariants:[],updatedAt:record.createdAt}:item);return{...current,status:deriveImageProjectStatus(tasks),updatedAt:record.createdAt,tasks}});setLocalEditCandidate(null);setLocalEditTaskId(null)}
  const undoLocalEdit=(taskId:string)=>updateProject(current=>({...current,updatedAt:new Date().toISOString(),tasks:current.tasks.map(item=>item.id===taskId?{...item,localEdits:item.localEdits?.slice(0,-1),sizeVariants:[],updatedAt:new Date().toISOString()}:item)}))
  const openMultiSize=(task:ImageProductionTask)=>{if(!activeTaskImage(task))return;setSizeTaskId(task.id);setSelectedSizeIds(['SQUARE','PORTRAIT']);setSizeBackground(project?.styleLock?.backgroundColor||'#FFFFFF');setSizeError('')}
  const generateSizeVariants=async()=>{const task=project?.tasks.find(item=>item.id===sizeTaskId);if(!task||sizeBusy)return;if(!selectedSizeIds.length){setSizeError('请至少选择一个输出尺寸');return}setSizeBusy(true);setSizeError('');try{const sourceUrl=activeTaskImage(task),presets=imageSizePresets.filter(item=>selectedSizeIds.includes(item.id)),variants=await Promise.all(presets.map(item=>createSizeVariant(sourceUrl,item,sizeBackground))),rejected=variants.filter(item=>item.compliance?.status==='REJECTED');if(rejected.length){setSizeError(rejected.map(item=>`${item.label}：${item.compliance?.issues.join('、')}`).join('；'));return}updateProject(current=>({...current,updatedAt:new Date().toISOString(),tasks:current.tasks.map(item=>item.id===task.id?{...item,sizeVariants:variants,updatedAt:new Date().toISOString()}:item)}));setSizeTaskId(null)}catch(reason){setSizeError(reason instanceof Error?reason.message:'多尺寸生成失败')}finally{setSizeBusy(false)}}

  const openBatchWorkspace=()=>{const projects=readImageProductionProjects();setHistory(projects);setBatchSelectedIds(projects.filter(item=>item.approved&&item.tasks.some(task=>task.status!=='SUCCESS')).map(item=>item.id));setBatchExportNotice('');setBatchOpen(true)}
  const saveBatchProject=(next:ImageProductionProject)=>{saveImageProductionProject(next);setHistory(readImageProductionProjects());if(project?.id===next.id){setProject(next);setGeneratedImages(next.tasks.map(task=>task.outputUrl||'').filter(Boolean))}}
  const completeBatchFormalLayout=async(active:ImageProductionProject,task:ImageProductionTask,outputUrl:string,qualityLayers:NonNullable<ImageProductionTask['qualityLayers']>)=>{
    if(overallImageTaskQuality(qualityLayers)!=='PASSED'||!imageTaskAllowsTypography(task))return{qualityLayers,finalOutputUrl:undefined,layoutDraft:undefined}
    let layoutDraft=createDefaultImageLayout(task,active.facts,active.styleLock||cloneImageStylePreset('CLEAN_COMMERCE'),active.language)
    if(active.language!=='中文'){
      const protectedTerms=(active.facts.entries||[]).filter(entry=>['brand','sku','specification'].includes(entry.key)&&entry.status==='CONFIRMED').map(entry=>entry.value).filter(Boolean)
      try{const translated=await window.desktop.image.translateMarketing({texts:[layoutDraft.sourceHeadline||layoutDraft.headline,layoutDraft.sourceSubheadline||layoutDraft.subheadline],targetLanguage:active.language,protectedTerms:[...protectedTerms,...protectedCommerceTokens([layoutDraft.headline,layoutDraft.subheadline])]});layoutDraft={...layoutDraft,headline:translated.translations[0]||layoutDraft.headline,subheadline:translated.translations[1]||layoutDraft.subheadline,translationStatus:translated.status,translationIssues:translated.issues}}
      catch(reason){const message=reason instanceof Error?reason.message:'营销文案翻译失败';return{qualityLayers:{...qualityLayers,language:{status:'REVIEW' as const,score:60,reason:message}},finalOutputUrl:undefined,layoutDraft:{...layoutDraft,translationStatus:'FAILED' as const,translationIssues:[message]}}}
    }
    const issues=validateImageLayoutDraft(layoutDraft)
    if(issues.length)return{qualityLayers:{...qualityLayers,language:{status:'REVIEW' as const,score:60,reason:issues.join('；')}},finalOutputUrl:undefined,layoutDraft}
    try{const finalOutputUrl=await composeFormalLayout(outputUrl,layoutDraft);return{qualityLayers:{...qualityLayers,language:{status:'PASSED' as const,score:100,reason:`${active.language}营销文案与排版检查通过`}},finalOutputUrl,layoutDraft}}
    catch(reason){const message=reason instanceof Error?reason.message:'正式排版失败';return{qualityLayers:{...qualityLayers,language:{status:'REVIEW' as const,score:60,reason:message}},finalOutputUrl:undefined,layoutDraft}}
  }
  const runBatchQueue=async()=>{if(batchRunning||!batchSelectedIds.length)return;batchPauseRequested.current=false;setBatchRunning(true);setGenerationError('');const successfulByModel:Record<string,number>={}
    try{for(const projectId of batchSelectedIds){if(batchPauseRequested.current)break;let active=readImageProductionProjects().find(item=>item.id===projectId);if(!active?.approved)continue;const pending=active.tasks.filter(task=>task.status!=='SUCCESS');for(let index=0;index<pending.length;index+=1){if(batchPauseRequested.current)break;const task=pending[index],taskStartedAt=new Date().toISOString(),taskStartedMs=Date.now();const batchModel:string=models.some(item=>item.id===active!.model)?active.model:model,profile=models.find(item=>item.id===batchModel);setBatchProgress(`${active.facts.sku} · ${task.code} · ${index+1}/${pending.length}`);active={...active,status:'RUNNING',updatedAt:taskStartedAt,tasks:active.tasks.map(item=>item.id===task.id?{...item,status:'RUNNING',error:undefined,startedAt:taskStartedAt,attempts:item.attempts+1,updatedAt:taskStartedAt}:item)};saveBatchProject(active)
        try{const batchReferences=selectTaskReferenceImages(task,active.referenceImages||[],profile?.maxReferenceImages??1),references=(batchReferences.length?batchReferences.map(image=>image.dataUrl):[active.productImageUrl]).filter(Boolean),result=await window.desktop.image.generate({model:batchModel,prompt:task.prompt,referenceImageUrl:references[0],referenceImageUrls:references,size:'1K',count:1},getTokens()?.accessToken ?? ''),outputUrl=ensureServerHostedUrl(result.imageUrls[0]||'',result.notice);if(!outputUrl)throw new Error('模型没有返回图片');const review=await window.desktop.image.reviewCandidate({title:active.facts.productName,description:task.objective,itemSpecifics:[{name:'SKU',value:active.facts.sku}],purpose:taskReviewPurpose(task),candidateUrl:outputUrl,sourceImages:references,sourceLabels:batchReferences.length?batchReferences.map(image=>image.role||'DETAIL'):['PRIMARY'],referenceIndices:references.map((_,index)=>index),protectedAttributes:['商品结构','主颜色','配件数量'],verifiedFacts:[active.facts.productName,active.facts.sku],shotInstruction:`${task.code} ${task.title}：${task.objective}`,styleInstruction:imageStyleTaskPrompt(active.styleLock||cloneImageStylePreset('CLEAN_COMMERCE'),task),targetLanguage:active.language,baseImageNoMarketingText:true,verifiedPackageTexts:(active.facts.entries||[]).filter(entry=>entry.key==='packageText'&&entry.status==='CONFIRMED').map(entry=>entry.value).filter(Boolean),comparisonCandidateUrls:active.tasks.map(item=>item.outputUrl||'').filter(Boolean)}),baseQualityLayers=buildImageTaskQualityLayers(review),batchLayout=await completeBatchFormalLayout(active,task,outputUrl,baseQualityLayers),qualityLayers=batchLayout.qualityLayers,overallQuality=overallImageTaskQuality(qualityLayers),status:ImageProductionTask['status']=overallQuality==='PASSED'?'SUCCESS':overallQuality==='REJECTED'?'FAILED':'REVIEW';if(status==='SUCCESS'){successfulByModel[batchModel]=(successfulByModel[batchModel]||0)+1}const tasks:ImageProductionTask[]=active.tasks.map(item=>item.id===task.id?{...item,status,outputUrl,finalOutputUrl:batchLayout.finalOutputUrl,layoutDraft:batchLayout.layoutDraft,providerTaskId:result.taskId,error:status==='FAILED'?summarizeImageTaskQuality(qualityLayers):undefined,referenceImageIds:batchReferences.length?batchReferences.map(image=>image.id||image.source):['BATCH_PRIMARY'],qualityStatus:overallQuality,qualityReason:summarizeImageTaskQuality(qualityLayers),qualityLayers,qualityScores:{identity:review.identityScore,structure:review.structuralScore,facts:review.factScore,purpose:review.purposeScore,style:review.styleScore,language:qualityLayers.language.score},durationMs:Date.now()-taskStartedMs,costLabel:profile?.costLabel,updatedAt:new Date().toISOString()}:item);active={...active,model:batchModel,status:deriveImageProjectStatus(tasks),tasks,updatedAt:new Date().toISOString()};saveBatchProject(active)}catch(reason){const tasks:ImageProductionTask[]=active.tasks.map(item=>item.id===task.id?{...item,status:'FAILED' as const,error:reason instanceof Error?reason.message:'批量生成失败',durationMs:Date.now()-taskStartedMs,updatedAt:new Date().toISOString()}:item);active={...active,status:deriveImageProjectStatus(tasks),tasks,updatedAt:new Date().toISOString()};saveBatchProject(active)}}}
    }finally{if(Object.keys(successfulByModel).length)setModelUsage(current=>{const next={...current};for(const [modelId,count] of Object.entries(successfulByModel))next[modelId]=(next[modelId]||0)+count;localStorage.setItem(usageStorageKey,JSON.stringify(next));return next});setBatchRunning(false);setBatchProgress(batchPauseRequested.current?'已暂停':'批量任务完成')}}
  const exportOperationsCsv=()=>{const projects=readImageProductionProjects(),rows=[['SKU','商品','平台','方案','项目状态','任务','成功','待复核','失败','人工复核率','拒绝率','可安全导出','正式排版','重试','平均耗时ms','预估成本CNY','局部修改','尺寸产出']];for(const item of projects){const summary=buildImageOperationsSummary([item]);rows.push([item.facts.sku,item.productTitle,item.platform,item.plan,item.status,String(summary.taskCount),String(summary.successCount),String(summary.reviewCount),String(summary.failedCount),`${summary.manualReviewRate}%`,`${summary.rejectionRate}%`,String(summary.exportReadyCount),String(summary.formalLayoutCount),String(summary.retryCount),String(summary.averageDurationMs),String(summary.estimatedCostCny),String(summary.localEditCount),String(summary.sizeVariantCount)])}const csv='\uFEFF'+rows.map(row=>row.map(value=>`"${String(value).replaceAll('"','""')}"`).join(',')).join('\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=`image-operations-${new Date().toISOString().slice(0,10)}.csv`;link.click();URL.revokeObjectURL(url);setBatchExportNotice(`运营CSV已导出，共${projects.length}个SKU项目`)}
  const exportBatchImages=()=>{const selected=new Set(batchSelectedIds);let exported=0,blocked=0;readImageProductionProjects().filter(item=>selected.has(item.id)).forEach(item=>item.tasks.forEach(task=>{if(!isImageTaskExportReady(task)){blocked+=1;return}const url=task.localEdits?.at(-1)?.outputUrl||task.finalOutputUrl||task.outputUrl;if(!url){blocked+=1;return}const link=document.createElement('a');link.href=url;link.download=`${item.facts.sku}-${task.code}.png`;link.click();exported+=1;task.sizeVariants?.filter(variant=>variant.compliance?.status==='PASSED').forEach(variant=>{const child=document.createElement('a');child.href=variant.outputUrl;child.download=`${item.facts.sku}-${task.code}-${variant.id}.png`;child.click()})}));setBatchExportNotice(`已安全导出${exported}张，拦截${blocked}张未通过质检或未完成正式排版的图片`)}

  const configureMonthlyLimit = () => {
    const value = window.prompt('请输入本项目每月图片额度（张）', monthlyLimit ? String(monthlyLimit) : '100')
    if (value === null) return
    const parsed = Math.max(0, Math.floor(Number(value)))
    if (!Number.isFinite(parsed)) return
    setMonthlyLimit(parsed)
    localStorage.setItem('image-monthly-limit', String(parsed))
  }

  return <section className={`image-studio${toolPanel.collapsed?' side-collapsed':''}`}>
    {toolPanel.collapsed?<PanelExpandRail panel={toolPanel} label="商品视觉生成面板"/>:<aside className="image-tool-panel collapsible-aside">
      <PanelCollapseButton panel={toolPanel}/>
      <div className="image-panel-heading"><small>IMAGE WORKBENCH</small><h2>{marketplaceSelection?'Ozon平台素材':'商品视觉生成'}</h2><p>{marketplaceSelection?`平台SKU链路 · ${marketplaceSelection.productId||marketplaceSelection.id.slice(0,8)}`:'基于入库商品和目标平台要求生成'}</p></div>
      <div className="image-source-card">
        <div><b>商品来源</b><span>{product?('sourceKind' in product?product.sourceLabel:'AI入库'):'未选择'}</span></div>
        {product ? <><button className="selected-product" onClick={()=>setSourceMenuOpen(true)}><img src={referenceImageUrl} alt=""/><span><b>{facts?.productName||product.title}</b><small>{'sourceKind' in product?`${product.sourceLabel} · 点击更换来源`:'AI入库 · 点击更换来源'}</small></span></button><button className="reference-manager-trigger" onClick={()=>setReferenceManagerOpen(true)}>管理参考图 <span>{referenceImages.length}张</span></button></> : <button className="empty-product" onClick={()=>setSourceMenuOpen(true)}>＋ 添加商品<small>本地图片 · 产品网址 · AI入库</small></button>}
      </div>
      {facts&&<div className={`image-fact-card ${facts.confirmed?'confirmed':''}`}>
        <div><b>商品事实确认</b><span>{facts.confirmed?'✓ 已锁定':'生成前必需'}</span></div>
        <p className="fact-source-summary" title={productSourceUrl||facts.source}>来源：{facts.source} · 每项事实均保留来源与确认状态</p>
        <details className="fact-ledger" open={!facts.confirmed}>
          <summary>商品事实卡 <em>{(facts.entries||[]).filter(entry=>entry.status==='CONFIRMED').length}/{facts.entries?.length||0}项已确认</em></summary>
          {!facts.confirmed&&<div className="package-ocr-toolbar"><button disabled={packageOcrBusy||!referenceImages.length} onClick={()=>void extractPackageText()}>{packageOcrBusy?'正在识别包装…':'识别包装文字'}</button><span>逐图提取品牌、型号、规格、数量和条码；结果必须人工确认</span></div>}
          {facts.packageTextExtraction&&<div className={`package-ocr-result ${facts.packageTextExtraction.conflicts.length?'conflict':''}`}><b>包装OCR：{facts.packageTextExtraction.observations.length}张识别到文字</b>{facts.packageTextExtraction.conflicts.length?<em>存在冲突：{facts.packageTextExtraction.conflicts.join('、')}</em>:<em>未发现跨图字段冲突</em>}{facts.packageTextExtraction.observations.map(item=><small key={item.sourceIndex}>图{item.sourceIndex+1} · 置信度{item.confidence}%：{item.rawText||Object.values(item.fields).join('；')}</small>)}</div>}
          <div className="fact-ledger-grid">{(facts.entries||[]).map(entry=><label key={entry.key} className={entry.status.toLocaleLowerCase()}><span><b>{entry.label}{entry.highRisk&&<i>高风险</i>}</b><small>{entry.sourceLabel}</small></span><input aria-label={`事实-${entry.label}`} disabled={facts.confirmed} value={entry.value} placeholder="未知则留空" onChange={event=>editFactEntry(entry.key,event.target.value)}/><select aria-label={`${entry.label}状态`} disabled={facts.confirmed} value={entry.status} onChange={event=>setFactStatus(entry.key,event.target.value as ImageFactStatus)}><option value="CONFIRMED">已确认</option><option value="PENDING">待确认</option><option value="CONFLICT">冲突</option><option value="UNREADABLE">不可识别</option></select></label>)}</div>
        </details>
        {product&&'sourceKind' in product&&product.evidence?.length?<details className="source-evidence"><summary>查看来源证据 · {product.images.length}张图片 / {product.pageFacts?.length||0}项网页事实</summary>{product.evidence.slice(0,20).map((item,index)=><span key={`${item.field}-${index}`}><b>{item.field==='title'?'标题':item.field==='productId'?'商品ID':item.field==='priceText'?'价格':item.field==='attribute'?'属性':item.field==='sku'?'SKU图':item.field==='description'?'详情图':'主图'}</b><em title={item.source}>{item.value}</em></span>)}</details>:null}
        <p>空白或不可识别字段不会进入生成；尺寸、数量、材质、结构、配件、功能和包装文字必须确认后才能使用。</p>
        {generationError&&validateImageProductFacts(facts).length>0&&<div className="fact-validation-error">{validateImageProductFacts(facts).join('；')}</div>}
        {facts.confirmed?<button onClick={()=>{setFacts(current=>current?{...current,confirmed:false,confirmedAt:undefined}:current);setProject(null);setGeneratedImages([])}}>重新编辑事实</button>:<button className="primary" disabled={!facts.productName.trim()||!facts.sku.trim()} onClick={confirmFacts}>确认并锁定商品事实</button>}
      </div>}
      <div className="generation-flow-fields"><label>目标跨境平台<select value={targetPlatform} onChange={event=>setTargetPlatform(event.target.value)}><option>Ozon</option><option disabled>Amazon（即将支持）</option><option disabled>Wildberries（即将支持）</option></select></label><label>目标语言<select value={language} onChange={event=>setLanguage(event.target.value)}><option>俄语</option><option>英语</option><option>西班牙语</option></select></label></div>
      <div className="generation-plan-list"><small>选择生成方案</small>{plans.map(item=><button key={item.id} className={plan===item.id?'active':''} onClick={()=>setPlan(item.id)}><i>{item.icon}</i><span><b>{item.name}{item.recommended&&<em>推荐</em>}</b><small>{item.note}</small></span><strong>{item.count}张</strong></button>)}
      </div>
      <div className="plan-count-settings"><b>自定义生成数量</b><div>{(plan==='full'||plan==='main')&&<label>主图<input aria-label="主图生成数量" type="number" min="1" max="99" value={mainImageCount} onChange={event=>setMainImageCount(Math.min(99,Math.max(1,Math.floor(Number(event.target.value)||1))))}/><span>张</span></label>}{(plan==='full'||plan==='detail')&&<label>详情页<input aria-label="详情页生成数量" type="number" min="1" max="99" value={detailImageCount} onChange={event=>setDetailImageCount(Math.min(99,Math.max(1,Math.floor(Number(event.target.value)||1))))}/><span>张</span></label>}</div><small>数量按平台分别保存，生成前可随时调整。</small></div>
    </aside>}

    <div className="image-workspace">
      <div className="image-workspace-toolbar"><div><small>当前方案</small><b>{activePlan.name} · {targetPlatform}</b></div><div className="image-toolbar-actions"><button onClick={openBatchWorkspace}>批量SKU与运营</button><button onClick={()=>{setHistory(readImageProductionProjects());setHistoryOpen(true)}}>生成历史</button>{project?.tasks.some(task=>task.status==='FAILED'||task.status==='REVIEW')&&<button onClick={retryFailed} disabled={generating}>重做待复核/失败项</button>}<button className="primary" disabled={!product || !facts?.confirmed || generating || !models.length} onClick={generateImage}>{generating?generationProgress:project?.approved&&project.tasks.some(task=>task.status==='FAILED'||task.status==='REVIEW')?'继生成待处理项':'确认并开始生成'}</button></div></div>
      {batchOpen&&<div className="image-production-backdrop"><div className="image-batch-dialog"><header><div><small>BATCH SKU & OPERATIONS</small><h3>批量SKU与运营数据</h3><p>串行执行已批准项目，按SKU保存进度；暂停不会中断当前正在生成的单张图片。</p></div><button disabled={batchRunning} onClick={()=>setBatchOpen(false)}>×</button></header><div className="image-operations-metrics">{(()=>{const summary=buildImageOperationsSummary(history);return <><span><b>{summary.skuCount}</b><small>SKU项目</small></span><span><b>{summary.completedSkuCount}</b><small>已完成SKU</small></span><span><b>{summary.qualityPassRate}%</b><small>图片通过率</small></span><span><b>{summary.retryCount}</b><small>重试次数</small></span><span><b>{summary.manualReviewRate}%</b><small>人工复核率</small></span><span><b>{summary.averageDurationMs?`${(summary.averageDurationMs/1000).toFixed(1)}s`:'--'}</b><small>平均耗时</small></span><span><b>{summary.sizeVariantCount}</b><small>尺寸产出</small></span><span><b>{summary.exportReadyCount}</b><small>可安全导出</small></span></>})()}</div><div className="image-batch-toolbar"><label><input type="checkbox" checked={history.length>0&&batchSelectedIds.length===history.length} onChange={event=>setBatchSelectedIds(event.target.checked?history.map(item=>item.id):[])}/> 全选项目</label><span>已选 {batchSelectedIds.length} 个 · 安全串行并发 1</span><div><button onClick={exportOperationsCsv}>导出运营CSV</button><button disabled={!batchSelectedIds.length} onClick={exportBatchImages}>导出所选图片</button></div></div>{batchExportNotice&&<div className="image-batch-progress">{batchExportNotice}</div>}<div className="image-batch-list">{history.length?history.map(item=>{const summary=buildImageOperationsSummary([item]);return <label key={item.id}><input type="checkbox" disabled={batchRunning} checked={batchSelectedIds.includes(item.id)} onChange={event=>setBatchSelectedIds(current=>event.target.checked?[...current,item.id]:current.filter(id=>id!==item.id))}/><img src={item.productImageUrl} alt=""/><span><b>{item.facts.sku} · {item.productTitle}</b><small>{item.platform} · {item.styleLock?.presetName||'默认风格'} · {summary.successCount}/{summary.taskCount} 已通过</small><small>待复核 {summary.reviewCount} · 失败 {summary.failedCount} · 重试 {summary.retryCount}</small></span><em className={item.status.toLocaleLowerCase()}>{item.status==='COMPLETED'?'已完成':item.status==='RUNNING'?'生成中':item.status==='PARTIAL'?'部分完成':item.status==='FAILED'?'失败':'待执行'}</em></label>}):<div className="image-history-empty">暂无SKU项目，请先完成商品事实确认并生成清单。</div>}</div>{batchProgress&&<div className="image-batch-progress">{batchProgress}</div>}<footer><button disabled={batchRunning} onClick={()=>setBatchOpen(false)}>关闭</button>{batchRunning?<button className="danger" onClick={()=>{batchPauseRequested.current=true;setBatchProgress('正在完成当前单图，随后暂停…')}}>暂停队列</button>:<button className="primary" disabled={!batchSelectedIds.length||!models.length} onClick={()=>void runBatchQueue()}>开始/继续批量生成</button>}</footer></div></div>}
      <div className="image-product-strip">
        <span>生成进度</span>{project?.tasks.length ? project.tasks.map(task=>{const position=taskPosition(task);return <button key={task.id} className={task.status.toLocaleLowerCase()} title={`${position.label} ${position.index}/${position.total} · ${task.title} · ${task.code}`}><i>{position.short}{position.index}</i></button>}) : <span className="generation-waiting">确认商品事实后生成逐图清单</span>}
      </div>
      <div className={`image-editor${settingsPanel.collapsed?' side-right-collapsed':''}`}>
        <div className="image-canvas">
          {project?.tasks.length ? <div className="generation-results"><div className="task-group-filters"><button className={taskGroupFilter==='ALL'?'active':''} onClick={()=>setTaskGroupFilter('ALL')}>全部 <span>{project.tasks.length}</span></button><button className={taskGroupFilter==='MAIN'?'active main':''} onClick={()=>setTaskGroupFilter('MAIN')}>主图 <span>{mainTasks.length}</span></button><button className={taskGroupFilter==='DETAIL'?'active detail':''} onClick={()=>setTaskGroupFilter('DETAIL')}>详情页 <span>{detailTasks.length}</span></button></div><div className="generated-gallery production-task-gallery">{visibleTasks.map(task=>{const index=project.tasks.findIndex(item=>item.id===task.id),position=taskPosition(task);return <figure key={task.id} className={`production-task ${task.status.toLocaleLowerCase()} ${task.group.toLocaleLowerCase()}`}><div>{task.outputUrl?<img src={activeTaskImage(task)} alt={`${position.label} ${position.index}/${position.total} ${task.title}`}/>:<div className="production-task-placeholder"><b>{position.short}{position.index}</b><span>{task.status==='RUNNING'?'生成中':task.status==='FAILED'?'生成失败':'等待生成'}</span></div>}<span className={`production-status ${task.status.toLocaleLowerCase()}`}>{task.localEdits?.length?`局部修改 ${task.localEdits.length}版`:task.finalOutputUrl?'正式排版':task.status==='SUCCESS'?'已通过':task.status==='REVIEW'?'待人工复核':task.status==='FAILED'?'质检未通过':task.status==='RUNNING'?'生成/质检中':'等待中'}</span></div><figcaption><span><div className="task-readable-heading"><em className={task.group.toLocaleLowerCase()}>{position.label} {position.index}/{position.total}</em><b>{task.title}</b><small>{task.code}</small></div><small>{task.objective}</small>{task.finalOutputUrl&&<small>底图已保留 · {task.layoutDraft?.language}</small>}{task.sizeVariants?.length?<small>多尺寸 {task.sizeVariants.length}个 · 完整主体留白适配</small>:null}{task.referenceImageIds?.length?<small>参考图 {task.referenceImageIds.length}张 · {task.referenceRoles?.join('/')}</small>:null}{task.qualityReason&&<em className={`quality-${task.qualityStatus?.toLocaleLowerCase()}`}>{task.qualityReason}</em>}{task.error&&!task.qualityReason&&<em>{task.error}</em>}</span><div>{(task.status==='FAILED'||task.status==='REVIEW')&&<button disabled={generating} onClick={()=>void runTasks([task.id])}>单张重做</button>}{task.status==='REVIEW'&&<button onClick={()=>acceptReviewTask(task.id)}>人工通过</button>}{task.outputUrl&&imageTaskAllowsTypography(task)&&<button onClick={()=>openFormalLayout(task)}>{task.finalOutputUrl?'编辑排版':'正式排版'}</button>}{task.finalOutputUrl&&<button onClick={()=>restoreBaseImage(task.id)}>恢复底图</button>}{task.outputUrl&&<button onClick={()=>openLocalEdit(task)}>局部修改</button>}{task.localEdits?.length?<button onClick={()=>undoLocalEdit(task.id)}>撤销局改</button>:null}{task.outputUrl&&<button onClick={()=>openMultiSize(task)}>多尺寸</button>}{task.outputUrl&&marketplaceSelection&&<button className={savedChoices[index]==='original'?'selected':''} onClick={()=>void selectGeneratedAsset(index)}>设为平台图</button>}{task.outputUrl&&<button disabled={realShiftProcessing===index} onClick={()=>runRealShift(task.outputUrl!,index)}>{realShiftProcessing===index?'处理中':'真实感优化'}</button>}</div></figcaption></figure>})}</div></div> : referenceImageUrl ? <div className="image-preview"><span>{facts?.confirmed?'商品事实已确认，图片清单待生成':'商品参考原图'}</span><img src={referenceImageUrl} alt={product?.title||''}/></div> : <div className="image-canvas-empty"><i>▧</i><h3>请先添加商品</h3><p>支持本地图片、产品网址和AI入库商品</p><button className="primary" onClick={()=>setSourceMenuOpen(true)}>添加商品</button></div>}
        </div>
        {settingsPanel.collapsed?<PanelExpandRail panel={settingsPanel} label="生成设置"/>:<aside className="image-settings collapsible-aside-right">
          <PanelCollapseButton panel={settingsPanel}/>
          <div className="settings-title"><b>{activePlan.name}</b><small>{activePlan.note}</small></div>
          <label className="model-picker-label">AI生图模型
            <button type="button" className={`model-picker-trigger ${modelMenuOpen?'open':''}`} onClick={()=>setModelMenuOpen(open=>!open)} disabled={!models.length}><span className="model-logo">AI</span><span><b>{selectedModel?.name || '暂无可用模型'}</b><small>{selectedModel?.description || modelStatus}</small></span><em>{modelMenuOpen?'⌃':'⌄'}</em></button>
            {modelMenuOpen && <div className="model-picker-menu">{models.map(item=><button type="button" key={item.id} className={item.id===model?'active':''} onClick={()=>{setModel(item.id);setModelMenuOpen(false)}}><span className="model-logo">AI</span><span><b>{item.name}</b><small>{item.description}</small><i>{item.id}</i></span><em><strong>{modelUsage[item.id] || 0} 张</strong><small>项目已用</small></em></button>)}</div>}
            <span className={`model-connection ${models.length?'connected':''}`}>{models.length?'●':'○'} {modelStatus}</span>
          </label>
          <div className="image-quota-card"><div className="quota-heading"><span><b>图片使用额度</b><small>本地项目统计</small></span><button type="button" onClick={configureMonthlyLimit}>{monthlyLimit?'调整':'设置额度'}</button></div><div className="quota-metrics"><span><b>{totalUsage}</b><small>本月已用</small></span><span><b>{monthlyLimit ? Math.max(0,monthlyLimit-totalUsage) : '--'}</b><small>项目剩余</small></span><span><b>{monthlyLimit || '--'}</b><small>月额度</small></span></div>{monthlyLimit>0 && <div className="quota-progress"><i style={{width:`${Math.min(100,totalUsage/monthlyLimit*100)}%`}}/></div>}<p>百炼云端剩余额度暂不支持通过推理API读取，请以百炼控制台为准。</p></div>
          <div className="platform-rule-card"><div><span><b>{platformRule.platformName}图片规则</b><small>规则版本 {platformRule.version}</small></span><em>已应用</em></div><dl><div><dt>首图</dt><dd>{platformRule.heroRules[0]}</dd></div><div><dt>图库上限</dt><dd>最多{platformRule.maxGalleryImages}张</dd></div><div><dt>生产建议</dt><dd>{platformRule.recommendedMainCount}张主图 + {platformRule.recommendedDetailCount}张详情页</dd></div></dl><p>官方规则参与任务Prompt；生产数量仍可自定义。</p>{platformWarnings.map(warning=><div className="platform-rule-warning" key={warning}>{warning}</div>)}<a href={platformRule.sourceUrl} target="_blank" rel="noreferrer">查看官方依据 ↗</a></div>
          <div className="style-lock-card"><div className="style-lock-heading"><span><b>Style Lock</b><small>生成与质检使用同一视觉合同</small></span><em>LOCKED</em></div><label>视觉模板<select aria-label="Style Lock视觉模板" value={styleLock.presetId} onChange={event=>changeStylePreset(event.target.value as ImageStylePresetId)}>{Object.values(IMAGE_STYLE_PRESETS).map(item=><option key={item.presetId} value={item.presetId}>{item.presetName}</option>)}</select></label><div className="style-lock-colors"><label>强调色<input aria-label="Style Lock强调色" type="color" value={styleLock.primaryColor} onChange={event=>editStyleLock('primaryColor',event.target.value)}/><span>{styleLock.primaryColor}</span></label><label>背景色<input aria-label="Style Lock背景色" type="color" value={styleLock.backgroundColor} onChange={event=>editStyleLock('backgroundColor',event.target.value)}/><span>{styleLock.backgroundColor}</span></label></div><div className={`style-contract-requirements ${styleLock.presetId.toLocaleLowerCase()}`}><b>{styleLock.presetName}硬性标准</b><p>{styleContract.shortDescription}</p><span><strong>必须出现</strong>{styleContract.requiredCues.join(' · ')}</span><span><strong>禁止出现</strong>{styleContract.forbiddenCues.join(' · ')}</span><small>适用：{styleContract.bestFor.join('、')}。平台首图会自动使用合规收敛版。</small></div><details><summary>编辑视觉规则</summary><label>灯光<input aria-label="Style Lock灯光" value={styleLock.lighting} onChange={event=>editStyleLock('lighting',event.target.value)}/></label><label>构图<input aria-label="Style Lock构图" value={styleLock.composition} onChange={event=>editStyleLock('composition',event.target.value)}/></label><label>氛围<input aria-label="Style Lock氛围" value={styleLock.mood} onChange={event=>editStyleLock('mood',event.target.value)}/></label><label>排版倾向<input aria-label="Style Lock排版倾向" value={styleLock.typography} onChange={event=>editStyleLock('typography',event.target.value)}/></label></details><p>只影响环境、道具、背景、灯光与构图，不改变商品真实颜色和结构。</p></div>
          <div className="realshift-settings"><label className="realshift-toggle"><input type="checkbox" checked={realShiftEnabled} onChange={event=>setRealShiftEnabled(event.target.checked)}/><span><b>真实感优化</b><small>默认只自动处理场景图，原图永久保留</small></span></label>{realShiftEnabled&&<div className="realshift-profiles"><button className={realShiftProfile==='light'?'active':''} onClick={()=>setRealShiftProfile('light')}>轻度<small>推荐</small></button><button className={realShiftProfile==='balanced'?'active':''} onClick={()=>setRealShiftProfile('balanced')}>均衡<small>更明显</small></button></div>}</div>
          <label>补充要求<textarea value={extraPrompt} onChange={event=>setExtraPrompt(event.target.value)} placeholder="例如：保持商品颜色和结构，不改变配件数量…" /></label>
          {generationError && <div className="generation-error">{generationError}</div>}
          <div className="safety-note"><b>商品一致性保护</b><span>默认检查商品结构、颜色、配件数量和文字合规。</span></div>
          <button className="primary image-generate" disabled={!product || !facts?.confirmed || generating || !models.length} onClick={generateImage}>{generating?generationProgress:`确认${activePlan.name} · ${activePlan.count}张`}</button>
        </aside>}
      </div>
    </div>
    {localEditTaskId&&project&&<div className="image-production-backdrop"><div className="image-local-edit-dialog"><header><div><small>LOCAL EDIT</small><h3>局部修改 · {project.tasks.find(item=>item.id===localEditTaskId)?.code}</h3><p>先生成候选并执行四层复检，确认采用前原图不会被替换。</p></div><button onClick={()=>{setLocalEditCandidate(null);setLocalEditTaskId(null)}}>×</button></header><div className="image-local-edit-body"><div className={localEditCandidate?'local-edit-comparison':''}><div><b>修改前</b><div className="local-selection-canvas" onPointerDown={localEditCandidate?undefined:startLocalSelection} onPointerMove={localEditCandidate?undefined:moveLocalSelection} onPointerUp={localEditCandidate?undefined:finishLocalSelection} onPointerCancel={localEditCandidate?undefined:finishLocalSelection}>{project.tasks.find(item=>item.id===localEditTaskId)&&<img draggable={false} src={localEditCandidate?.beforeUrl||activeTaskImage(project.tasks.find(item=>item.id===localEditTaskId)!)} alt="修改前"/>}{!localEditCandidate&&<i style={{left:`${localEditRegion.x*100}%`,top:`${localEditRegion.y*100}%`,width:`${localEditRegion.width*100}%`,height:`${localEditRegion.height*100}%`}}/>}</div></div>{localEditCandidate&&<div><b>修改后候选</b><div className="local-selection-canvas"><img draggable={false} src={localEditCandidate.outputUrl} alt="修改后候选"/></div></div>}</div><div className="local-edit-controls"><b>修改方式</b><div>{([['BRIGHTEN','提亮'],['DARKEN','压暗'],['BLUR','模糊'],['AI_REPAINT','AI局部重绘']] as const).map(([value,label])=><button key={value} className={localEditOperation===value?'active':''} disabled={Boolean(localEditCandidate)||(value==='AI_REPAINT'&&(selectedModel?.maxReferenceImages??0)<1)} onClick={()=>setLocalEditOperation(value)}>{label}</button>)}</div>{localEditOperation==='AI_REPAINT'&&<label>重绘要求<textarea aria-label="局部重绘要求" disabled={Boolean(localEditCandidate)} value={localEditInstruction} onChange={event=>setLocalEditInstruction(event.target.value)} placeholder="例如：修复表面划痕，保持原有材质和颜色"/></label>}<dl><div><dt>X / Y</dt><dd>{Math.round(localEditRegion.x*100)}% / {Math.round(localEditRegion.y*100)}%</dd></div><div><dt>宽 / 高</dt><dd>{Math.round(localEditRegion.width*100)}% / {Math.round(localEditRegion.height*100)}%</dd></div></dl>{localEditCandidate&&<div className={`local-edit-review ${localEditCandidate.qualityStatus?.toLocaleLowerCase()}`}><b>{localEditCandidate.qualityStatus==='PASSED'?'四层复检通过':localEditCandidate.qualityStatus==='REVIEW'?'需要人工确认':'四层复检未通过'}</b><p>{localEditCandidate.qualityReason}</p></div>}{localEditOperation==='AI_REPAINT'&&!localEditCandidate&&<p>AI局部重绘会调用当前支持参考图的模型并产生1次模型用量；其他修正均在本地完成。</p>}{localEditError&&<div className="generation-error">{localEditError}</div>}</div></div><footer><button onClick={()=>{setLocalEditCandidate(null);setLocalEditTaskId(null)}}>取消并保留原图</button>{localEditCandidate?<><button onClick={()=>{setLocalEditCandidate(null);setLocalEditError('')}}>重新修改</button><button className="primary" disabled={localEditCandidate.qualityStatus==='REJECTED'} onClick={confirmLocalEdit}>{localEditCandidate.qualityStatus==='REVIEW'?'人工确认采用':'确认采用'}</button></>:<button className="primary" disabled={localEditBusy} onClick={()=>void applyLocalEdit()}>{localEditBusy?'生成并复检中…':'生成候选并复检'}</button>}</footer></div></div>}
    {sizeTaskId&&project&&<div className="image-production-backdrop"><div className="image-size-dialog"><header><div><small>MULTI SIZE</small><h3>多尺寸输出 · {project.tasks.find(item=>item.id===sizeTaskId)?.code}</h3><p>按完整主体留白适配，并检查尺寸、格式、文件大小和裁切风险。</p></div><button onClick={()=>setSizeTaskId(null)}>×</button></header><div className="image-size-body"><div className="size-source-preview">{project.tasks.find(item=>item.id===sizeTaskId)&&<img src={activeTaskImage(project.tasks.find(item=>item.id===sizeTaskId)!)} alt="多尺寸源图"/>}</div><div className="size-preset-list">{imageSizePresets.map(item=><label key={item.id}><input type="checkbox" checked={selectedSizeIds.includes(item.id)} onChange={event=>setSelectedSizeIds(current=>event.target.checked?[...current,item.id]:current.filter(id=>id!==item.id))}/><span><b>{item.label}</b><small>{item.width} × {item.height}px · PNG · ≤10MB · 完整主体</small></span></label>)}<label className="size-background">留白背景色<input aria-label="尺寸留白背景色" type="color" value={sizeBackground} onChange={event=>setSizeBackground(event.target.value)}/><em>{sizeBackground}</em></label>{sizeError&&<div className="generation-error">{sizeError}</div>}</div></div><footer><button onClick={()=>setSizeTaskId(null)}>取消</button><button className="primary" disabled={sizeBusy||!selectedSizeIds.length} onClick={()=>void generateSizeVariants()}>{sizeBusy?'生成并检查中…':`生成并检查 ${selectedSizeIds.length} 个尺寸`}</button></footer></div></div>}
    {layoutTaskId&&layoutDraft&&project&&<div className="image-production-backdrop"><div className="image-layout-dialog"><header><div><small>FORMAL TYPOGRAPHY</small><h3>正式排版 · {project.tasks.find(item=>item.id===layoutTaskId)?.code}</h3><p>底图与排版分层保存；请确认文案与目标语言后生成成品。</p></div><button onClick={()=>{setLayoutTaskId(null);setLayoutDraft(null)}}>×</button></header><div className="image-layout-body"><div className={`image-layout-preview ${layoutDraft.template.toLocaleLowerCase()}`}>{project.tasks.find(item=>item.id===layoutTaskId)?.outputUrl&&<img src={project.tasks.find(item=>item.id===layoutTaskId)?.outputUrl} alt="无字底图"/>}<div style={{backgroundColor:`${layoutDraft.accentColor}e8`,color:layoutDraft.textColor,fontFamily:layoutFonts[layoutDraft.fontFamily]}}><b>{layoutDraft.headline||'主标题预览'}</b><span>{layoutDraft.subheadline||'副标题预览'}</span></div></div><div className="image-layout-fields"><label>排版模板<select aria-label="排版模板" value={layoutDraft.template} onChange={event=>setLayoutDraft(current=>current?{...current,template:event.target.value as ImageLayoutDraft['template']}:current)}><option value="BOTTOM_BAND">底部信息带</option><option value="TOP_LEFT">左上渐变标题</option><option value="SIDE_PANEL">左侧信息栏</option></select></label><label>目标语言<input value={layoutDraft.language} readOnly/></label><label>主标题 <em>{layoutDraft.headline.length}/42</em><input aria-label="排版主标题" value={layoutDraft.headline} onChange={event=>setLayoutDraft(current=>current?{...current,headline:event.target.value}:current)}/></label><label>副标题 <em>{layoutDraft.subheadline.length}/96</em><textarea aria-label="排版副标题" value={layoutDraft.subheadline} onChange={event=>setLayoutDraft(current=>current?{...current,subheadline:event.target.value}:current)}/></label><div><label>强调色<input aria-label="排版强调色" type="color" value={layoutDraft.accentColor} onChange={event=>setLayoutDraft(current=>current?{...current,accentColor:event.target.value}:current)}/></label><label>文字色<input aria-label="排版文字色" type="color" value={layoutDraft.textColor} onChange={event=>setLayoutDraft(current=>current?{...current,textColor:event.target.value}:current)}/></label></div><label>字体<select aria-label="排版字体" value={layoutDraft.fontFamily} onChange={event=>setLayoutDraft(current=>current?{...current,fontFamily:event.target.value as ImageLayoutDraft['fontFamily']}:current)}><option value="SYSTEM_SANS">现代无衬线</option><option value="SERIF">品牌衬线</option><option value="ROUNDED">亲和圆体</option></select></label>{layoutError&&<div className="generation-error">{layoutError}</div>}<p>系统检查文字长度和实际画布行数；溢出时不会生成成品。</p></div></div><footer><button onClick={()=>{setLayoutTaskId(null);setLayoutDraft(null)}}>取消</button><button className="primary" disabled={layoutBusy||validateImageLayoutDraft(layoutDraft).length>0} onClick={()=>void applyFormalLayout()}>{layoutBusy?'正在排版…':'生成正式排版'}</button></footer></div></div>}
    {referenceManagerOpen&&<div className="image-production-backdrop"><div className="image-reference-dialog">
      <header><div><small>REFERENCE IMAGES</small><h3>管理参考图</h3><p>设置主参考图、图片角色和生成时的优先顺序。</p></div><div className="image-reference-header-actions"><button className="add" disabled={referenceAdding} onClick={()=>void addReferenceImages()}>{referenceAdding?'正在添加…':'＋ 添加图片'}</button><button aria-label="关闭参考图管理" onClick={()=>setReferenceManagerOpen(false)}>×</button></div></header>
      {generationError&&<div className="image-reference-error">{generationError}</div>}
      <div className="image-reference-list">{referenceImages.map((image,index)=><article key={image.id} className={image.role==='PRIMARY'?'primary':''}><img src={image.dataUrl} alt={image.name}/><div><b>{image.name}</b><small title={image.source}>{image.source}</small><select aria-label={`${image.name}图片角色`} value={image.role||'DETAIL'} onChange={event=>setReferenceRole(image.id!,event.target.value as ImageReferenceRole)}><option value="PRIMARY">主参考图</option><option value="DETAIL">细节</option><option value="PACKAGING">包装</option><option value="ACCESSORY">配件</option></select></div><aside><button aria-label={`${image.name}上移`} disabled={index===0} onClick={()=>moveReference(image.id!,-1)}>↑</button><button aria-label={`${image.name}下移`} disabled={index===referenceImages.length-1} onClick={()=>moveReference(image.id!,1)}>↓</button><button aria-label={`${image.name}删除`} disabled={referenceImages.length===1} onClick={()=>removeReference(image.id!)}>删除</button></aside>{image.role==='PRIMARY'&&<em>主图</em>}</article>)}</div>
      <footer><span>当前 {referenceImages.length} 张，上传数量不限；生成时按模型能力自动选择参考图。</span><button className="primary" onClick={()=>setReferenceManagerOpen(false)}>完成</button></footer>
    </div></div>}
    {sourceMenuOpen&&<div className="image-production-backdrop"><div className="image-source-dialog"><header><div><small>PRODUCT SOURCE</small><h3>选择商品来源</h3><p>三种方式都会进入同一商品事实确认流程。</p></div><button onClick={()=>setSourceMenuOpen(false)}>×</button></header><div className="image-source-options"><button disabled={sourceLoading} onClick={()=>void chooseLocalProduct()}><i>⇧</i><span><b>本地图片</b><small>JPG、PNG、WebP · 可多选，数量不限</small></span></button><button disabled={sourceLoading} onClick={()=>setUrlDialogOpen(true)}><i>⌘</i><span><b>产品网址</b><small>读取公开商品页或直接图片网址</small></span></button><button disabled={sourceLoading} onClick={()=>{setSourceMenuOpen(false);onOpenInventory()}}><i>▦</i><span><b>AI入库商品</b><small>从现有产品库选择</small></span></button></div>{generationError&&<div className="generation-error">{generationError}</div>}</div></div>}
    {urlDialogOpen&&<div className="image-production-backdrop source-url-backdrop"><form className="image-source-dialog url" onSubmit={event=>{event.preventDefault();void readUrlProduct()}}><header><div><small>PRODUCT URL</small><h3>读取产品网址</h3><p>支持公开商品页和 JPG、PNG、WebP 直接网址。</p></div><button type="button" onClick={()=>setUrlDialogOpen(false)}>×</button></header><label>产品网址<input autoFocus type="url" required value={productUrl} onChange={event=>setProductUrl(event.target.value)} placeholder="https://example.com/product"/></label>{generationError&&<div className="generation-error">{generationError}</div>}<footer><button type="button" onClick={()=>setUrlDialogOpen(false)}>取消</button><button className="primary" type="submit" disabled={sourceLoading||!productUrl.trim()}>{sourceLoading?'正在读取…':'读取商品'}</button></footer></form></div>}
    {confirmationOpen&&project&&<div className="image-production-backdrop"><div className="image-production-dialog"><header><div><small>GENERATION PLAN</small><h3>确认本次生成清单</h3><p>确认后才会按单张任务调用模型；失败项可以独立重做。</p></div><button onClick={()=>setConfirmationOpen(false)}>×</button></header><div className="image-production-summary"><span><b>{project.productTitle}</b><small>SKU {project.facts.sku}</small></span><span><b>{project.platform} · {project.language}</b><small>{activePlan.name}</small></span><span><b>{project.tasks.length} 张</b><small>按实际成功图片计费</small></span></div>{platformWarnings.map(warning=><div className="image-production-safety warning" key={warning}><b>平台数量提醒</b><span>{warning}</span></div>)}<div className="image-production-plan-list">{project.tasks.map(task=><article key={task.id}><b>{task.code}</b><span><strong>{task.group==='MAIN'?'主图':'详情页'} · {task.title}</strong><small>{task.objective}</small></span><em>{task.group==='MAIN'?'主图':'详情页'}</em></article>)}</div><div className="image-production-safety"><b>{platformRule.platformName}规则 · v{project.platformRuleVersion}</b><span>首图、支持图库与详情页任务已分别写入独立平台规则，分类不会根据生成内容事后猜测。</span></div><div className="image-production-safety"><b>Style Lock · {project.styleLock?.presetName||'平台标准商品图'}</b><span>必须项、禁止项和任务收敛规则已写入全部单图任务，并使用同一合同执行风格质检。</span></div><div className="image-production-safety"><b>真实性保护已启用</b><span>只使用已确认商品事实与参考图；禁止虚构参数、认证、功效、销量和评价。</span></div><footer><button onClick={()=>setConfirmationOpen(false)}>返回调整</button><button className="primary" onClick={approveAndGenerate}>确认并开始生成</button></footer></div></div>}
    {historyOpen&&<div className="image-production-backdrop"><div className="image-production-dialog history"><header><div><small>GENERATION HISTORY</small><h3>生成历史</h3><p>恢复项目后可继续未完成或失败的单图任务。</p></div><button onClick={()=>setHistoryOpen(false)}>×</button></header><div className="image-production-history">{history.length?history.map(item=><button key={item.id} onClick={()=>restoreProject(item)}><img src={item.productImageUrl} alt=""/><span><b>{item.productTitle}</b><small>{item.platform} · {item.language} · {item.tasks.length}张</small><small>{new Date(item.updatedAt).toLocaleString()}</small></span><em className={item.status.toLocaleLowerCase()}>{item.status==='COMPLETED'?'已完成':item.status==='PARTIAL'?'部分完成':item.status==='FAILED'?'失败':item.status==='RUNNING'?'生成中':'待生成'}</em></button>):<div className="image-history-empty">暂无生成历史</div>}</div><footer><button onClick={()=>setHistoryOpen(false)}>关闭</button></footer></div></div>}
  </section>
}

function RealShiftWorkbench() {
  const [sourcePath, setSourcePath] = useState('')
  const [profile, setProfile] = useState<RealShiftProfile>('light')
  const [result, setResult] = useState<RealShiftResult | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [choice, setChoice] = useState<'original' | 'processed' | null>(null)

  const pickImage = async () => {
    const selected = await window.desktop.image.pickRealshiftImage()
    if (!selected) return
    setSourcePath(selected); setResult(null); setChoice(null); setError('')
  }
  const processImage = async () => {
    if (!sourcePath || processing) return
    setProcessing(true); setError(''); setChoice(null)
    try { setResult(await window.desktop.image.realshift({ localPath:sourcePath, productId:'standalone', profile })) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'AI洗图处理失败') }
    finally { setProcessing(false) }
  }
  const saveChoice = async (next: 'original' | 'processed') => {
    if (!result) return
    await window.desktop.image.selectRealshift(result.reportPath,next)
    setChoice(next)
  }

  return <section className="realshift-page">
    <aside className="realshift-control-panel"><div className="realshift-page-heading"><small>REALSHIFT WORKBENCH</small><h2>AI洗图工作台</h2><p>本地处理，不覆盖原始图片</p></div>
      <div className="realshift-source"><b>处理图片</b><button onClick={pickImage}>{sourcePath?'更换图片':'＋ 选择本地图片'}</button>{sourcePath&&<small title={sourcePath}>{sourcePath.split('/').pop()}</small>}</div>
      <div className="realshift-level"><b>优化强度</b><button className={profile==='light'?'active':''} onClick={()=>setProfile('light')}><span>轻度</span><small>轻微噪点、色彩与镜头质感，推荐商品场景图</small></button><button className={profile==='balanced'?'active':''} onClick={()=>setProfile('balanced')}><span>均衡</span><small>更明显的自然摄影质感，需要人工审核</small></button></div>
      <div className="realshift-protection"><b>处理规则</b><span>✓ 保留原图</span><span>✓ 保持原始尺寸</span><span>✓ EXIF保持关闭</span><span>✓ 输出独立处理报告</span></div>
      <button className="primary realshift-run" disabled={!sourcePath||processing} onClick={processImage}>{processing?'正在本地处理…':result?'重新处理':'开始AI洗图'}</button>{error&&<div className="generation-error">{error}</div>}
    </aside>
    <div className="realshift-main"><div className="realshift-main-toolbar"><div><small>对比工作区</small><b>{result?'处理完成，可选择最终版本':'选择图片后开始处理'}</b></div>{result&&<span className="realshift-ready">✓ 报告已生成</span>}</div>
      {!result ? <div className="realshift-page-empty"><span>✦</span><h3>选择一张图片开始AI洗图</h3><p>支持PNG、JPG、WEBP、BMP和TIFF，处理全部在本机完成。</p><button className="primary" onClick={pickImage}>选择图片</button></div> : <><div className="realshift-side-by-side"><figure><div><img src={result.originalDataUrl} alt="原图"/></div><figcaption><b>原始图片</b><small>始终保留，可随时恢复</small></figcaption></figure><figure><div><img src={result.processedDataUrl} alt="优化图"/></div><figcaption><b>RealShift优化图</b><small>{result.profile==='light'?'轻度':'均衡'}配置 · 迭代 {result.chosenIteration+1}</small></figcaption></figure></div><div className="realshift-result-actions"><button onClick={processImage}>单张重新处理</button><button className={choice==='original'?'selected':''} onClick={()=>saveChoice('original')}>使用原图</button><button className={choice==='processed'?'primary selected':'primary'} onClick={()=>saveChoice('processed')}>使用优化图</button></div></>}
    </div>
    <aside className="realshift-report-panel"><div className="report-title"><b>处理报告</b><small>RealShift自然度参考</small></div>{result ? <><div className="report-score"><span><small>原始自然度</small><b>{Math.round((1-result.originalScore.risk)*100)}</b></span><i>→</i><span><small>优化后自然度</small><b>{Math.round((1-result.processedScore.risk)*100)}</b></span></div><dl><div><dt>处理档位</dt><dd>{result.profile==='light'?'轻度':'均衡'}</dd></div><div><dt>选中迭代</dt><dd>{result.chosenIteration+1}</dd></div><div><dt>原始熵值</dt><dd>{result.originalScore.entropy.toFixed(3)}</dd></div><div><dt>优化后熵值</dt><dd>{result.processedScore.entropy.toFixed(3)}</dd></div><div><dt>高频信息</dt><dd>{result.processedScore.high_frequency.toFixed(3)}</dd></div><div><dt>EXIF</dt><dd>关闭</dd></div><div><dt>原图</dt><dd>已保留</dd></div><div><dt>最终选择</dt><dd>{choice==='original'?'原图':choice==='processed'?'优化图':'待选择'}</dd></div></dl><div className="report-path"><b>报告文件</b><span title={result.reportPath}>{result.reportPath}</span></div></> : <div className="report-empty">处理完成后显示评分、参数和报告路径。</div>}</aside>
  </section>
}

function EbayStoreCategoryTree({categories,listings,selected,onSelect}:{categories:EbayCategoryWorkspace['categories'];listings:EbayListing[];selected:string;onSelect:(categoryId:string)=>void}) {
  const descendants=(categoryId:string):string[]=>[categoryId,...categories.filter(item=>item.parentCategoryId===categoryId).flatMap(item=>descendants(item.categoryId))]
  const count=(categoryId:string)=>{const ids=new Set(descendants(categoryId));return listings.filter(item=>ids.has(item.categoryId)).length}
  const render=(parentCategoryId:string,depth=0):ReactNode=>categories.filter(item=>item.parentCategoryId===parentCategoryId).sort((a,b)=>a.sortOrder-b.sortOrder).map(item=><div className="ebay-store-category-node" key={item.categoryId}><button type="button" className={selected===item.categoryId?'active':''} style={{paddingLeft:`${12+depth*16}px`}} onClick={()=>onSelect(item.categoryId)}><i>{item.childCount?'⌄':''}</i><span>{item.name}</span><em>{count(item.categoryId)}</em></button>{render(item.categoryId,depth+1)}</div>)
  return <div className="ebay-store-category-tree">{render('')}</div>
}

const EBAY_WORKSPACE_TABS:Array<{id:EbayWorkspaceTab;name:string}>=[
  {id:'browser',name:'店铺浏览'},
  {id:'local',name:'本地产品'},
  {id:'optimize',name:'AI优化'},
  {id:'premium',name:'优品仓库'},
  {id:'publish',name:'线上发布'},
  {id:'library',name:'线上产品'}
]
type EbayInfoToast={kind:'progress'|'success'|'warning'|'error';message:string}
const ebayWorkspaceTabKey=(workspace:string)=>`ebay-workspace-tab:v1:${workspace}`

function EbayPlatformWorkspace({active,browserFullscreen,onBrowserSurface,initialTab,lockTitleMode,browserOnly,workspace='ebay',onOpenMyPallet,onOpenAmazonDataSource,onOpenLlmKeys,onDevRuleContextChange}:{active:boolean;browserFullscreen:boolean;onBrowserSurface:(next:BrowserSurface|null)=>void;initialTab?:EbayWorkspaceTab;lockTitleMode?:boolean;browserOnly?:boolean;workspace?:string;onOpenMyPallet?:()=>void;onOpenAmazonDataSource?:()=>void;onOpenLlmKeys?:()=>void;onDevRuleContextChange?:(ctx:{activeTab:string;optimizeMode:string})=>void}) {
  const { profile: sessionProfile } = useSession()
  const sessionOrgId = sessionProfile?.org?.id ?? ''
  // 子页签读会话存储恢复（整窗 reload 场景），停在原页签重拉内容，不回落店铺采集；显式 initialTab（入口跳转）优先；顶栏刷新不重置页签
  const [activeTabState,setActiveTab]=useState<EbayWorkspaceTab>(()=>{
    if(initialTab)return initialTab
    try{const saved=sessionStorage.getItem(ebayWorkspaceTabKey(workspace));if(saved&&EBAY_WORKSPACE_TABS.some(tab=>tab.id===saved))return saved as EbayWorkspaceTab}catch{/* ignore */}
    return 'browser'
  })
  // browserOnly：搜索采集入口复用本工作台但只保留「店铺采集」，锁定 browser 页签并隐藏页签栏
  const activeTab=browserOnly?'browser':activeTabState
  // 搜索采集独立 7 页签：浏览器=现有工作台+内嵌浏览器，其余仅名称占位（暂不实现功能）
  const [searchTab,setSearchTab]=useState('浏览器')
  const showBrowser=!browserOnly||searchTab==='浏览器'
  useEffect(()=>{if(initialTab)setActiveTab(initialTab)},[initialTab])
  useEffect(()=>{try{sessionStorage.setItem(ebayWorkspaceTabKey(workspace),activeTabState)}catch{/* ignore quota */}},[activeTabState,workspace])
  const ebayWorkbenchPanel=usePanelCollapse(workspace==='ebay'?'ebay-login-workbench':`ebay-login-workbench:${workspace}`,{active:activeTab==='browser'})
  const ebayCatalogPanel=usePanelCollapse(workspace==='ebay'?'ebay-product-catalog':`ebay-product-catalog:${workspace}`,{active:activeTab==='library'||activeTab==='local'||activeTab==='premium'})
  const [storeScope,setStoreScope]=useState('')
  const [titleUrlInput,setTitleUrlInput]=useState('')
  const [titleUrlError,setTitleUrlError]=useState('')
  const [titleBrowserUrl,setTitleBrowserUrl]=useState('')
  const [titleCustomUrl,setTitleCustomUrl]=useState('')
  const [titleCustomUrlOpen,setTitleCustomUrlOpen]=useState(false)
  const [stores,setStores]=useState<EbayStore[]>([])
  const [listings,setListings]=useState<EbayListing[]>([])
  const [localProducts,setLocalProducts]=useState<EbayLocalProduct[]>([])
  // 本地行就绪标志：优品列表须等本地行＋发布核验双就绪才渲染，避免已进线上发布的产品首帧闪现
  const [localProductsReady,setLocalProductsReady]=useState(false)
  const localProductsRef=useRef<EbayLocalProduct[]>([]);localProductsRef.current=localProducts
  const ebayPrevWebUrlRef=useRef('')
  const [categoryWorkspace,setCategoryWorkspace]=useState<EbayCategoryWorkspace>({categories:[]})
  const [categorySyncing,setCategorySyncing]=useState(false)
  const [directoryProductSyncOpen,setDirectoryProductSyncOpen]=useState(false)
  const [directoryProductSyncDirection,setDirectoryProductSyncDirection]=useState<'DOWNLOAD'|'UPLOAD'>('DOWNLOAD')
  const [directoryLedgerCount,setDirectoryLedgerCount]=useState(0)
  const [librarySourceFilter,setLibrarySourceFilter]=useState<EbayLibrarySourceFilter>('ALL')
  const [libraryAppScope,setLibraryAppScope]=useState<EbayAppScope>({itemIds:[],skus:[]})
  const librarySectionRef=useRef<HTMLElement|null>(null)
  const [directoryProductSyncing,setDirectoryProductSyncing]=useState(false)
  const [directoryProductCategoryIds,setDirectoryProductCategoryIds]=useState<string[]>([])
  const [directoryProductSyncResult,setDirectoryProductSyncResult]=useState<EbayDirectoryProductSyncResult|null>(null)
  const [directoryProductSyncRuns,setDirectoryProductSyncRuns]=useState<EbayProductSyncRun[]>([])
  const [directoryProductStoreUrl,setDirectoryProductStoreUrl]=useState('')
  const [directoryProductSyncPhase,setDirectoryProductSyncPhase]=useState('')
  const [directoryProductSyncError,setDirectoryProductSyncError]=useState('')
  const [directoryProductSyncProgress,setDirectoryProductSyncProgress]=useState<EbayDirectoryProductSyncProgress|null>(null)
  const [directoryProductSyncCheckpoint,setDirectoryProductSyncCheckpoint]=useState<EbayDirectoryProductSyncCheckpoint|undefined>()
  const [directoryProductSyncPaused,setDirectoryProductSyncPaused]=useState(false)
  const [configuration,setConfiguration]=useState<EbayConfigurationStatus|null>(null)
  const [busy,setBusy]=useState('')
  const [noticeByTab,setNoticeByTab]=useState<Partial<Record<EbayWorkspaceTab,string>>>({})
  const [ebayErrorByTab,setEbayErrorByTab]=useState<Partial<Record<EbayWorkspaceTab,string>>>({})
  const activeTabRef=useRef(activeTab);activeTabRef.current=activeTab
  // 信息按栏目归属：写入时记录来源页签，仅同页签渲染（跨页签流程显式传目标页签）
  const setNotice=(next:string|((cur:string)=>string),tab?:EbayWorkspaceTab)=>{const key=tab??activeTabRef.current;setNoticeByTab(cur=>{const prev=cur[key]||'';const val=typeof next==='function'?next(prev):next;return {...cur,[key]:val}})}
  const ebayErrorScopeRef=useRef<Partial<Record<EbayWorkspaceTab,string>>>({})
  const setEbayError=(text:string,tab?:EbayWorkspaceTab,scope?:string)=>{
    const key=tab??activeTabRef.current
    ebayErrorScopeRef.current={...ebayErrorScopeRef.current,[key]:text?(scope||''):''}
    setEbayErrorByTab(cur=>({...cur,[key]:text}))
  }
  const notice=noticeByTab[activeTab]||''
  const ebayError=ebayErrorByTab[activeTab]||''
  // 原始英文技术串（ERR_CONNECTION_CLOSED…）不外显，只在 text 与当前横幅一致时挂到 title 供排查
  const [ebayErrorDetail,setEbayErrorDetail]=useState<{text:string;detail:string}|null>(null)
  const [ebayBrowserRelaunchNonce,setEbayBrowserRelaunchNonce]=useState(0)
  const [ebayErrorAction,setEbayErrorAction]=useState<{label:string;run:()=>void}|null>(null)
  const [ebayErrorActionFor,setEbayErrorActionFor]=useState('')
  const [noticeAction,setNoticeAction]=useState<{label:string;run:()=>void}|null>(null)
  const [noticeActionFor,setNoticeActionFor]=useState('')
  const ebayErrorRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const el=ebayErrorRef.current
    if(!ebayError||!el)return
    const host=el.closest('.ebay-workspace')
    const r=el.getBoundingClientRect()
    const hr=host?.getBoundingClientRect()
    const hidden=hr?r.bottom<=hr.top||r.top>=hr.bottom:r.bottom<0||r.top>window.innerHeight
    if(hidden)el.scrollIntoView({behavior:'smooth',block:'center'})
  },[ebayError])
  const [downloadToastByTab,setDownloadToastByTab]=useState<Partial<Record<EbayWorkspaceTab,EbayInfoToast>>>({})
  const setDownloadToast=(next:EbayInfoToast|null|((cur:EbayInfoToast|null)=>EbayInfoToast|null),tab?:EbayWorkspaceTab)=>{const key=tab??activeTabRef.current;setDownloadToastByTab(cur=>{const prev=cur[key]??null;const val=typeof next==='function'?next(prev):next;return {...cur,[key]:val}})}
  const downloadToast=downloadToastByTab[activeTab]??null
  const infoCountFor=(tab:EbayWorkspaceTab)=>(noticeByTab[tab]?1:0)+(ebayErrorByTab[tab]?1:0)+(downloadToastByTab[tab]?1:0)
  const [search,setSearch]=useState('')
  const [selectedCategoryId,setSelectedCategoryId]=useState('ALL')
  const [localManualPick,setLocalManualPick]=useState<{id:string;categoryId:string}|null>(null)
  const [localAutoSuggestions,setLocalAutoSuggestions]=useState<Record<string,{categoryId:string;categoryName:string}>>({})
  const [localPalletByWp,setLocalPalletByWp]=useState<Record<string,PalletWarehouseItem>>({})
  const [localDownloadsByWp,setLocalDownloadsByWp]=useState<Record<string,SupplyProductDownload>>({})
  const [,setCardFxTick]=useState(0)
  useEffect(()=>{
    if(activeTab!=='local'&&activeTab!=='library')return
    let alive=true
    window.desktop.aiEmployee.cnyUsdRate().then(rate=>{
      if(!alive)return
      const usdPerCny=Number(rate?.usdPerCny)
      if(!Number.isFinite(usdPerCny)||usdPerCny<=0)return
      liveDefaultCnyPerUsd=Math.round(10000/usdPerCny)/10000
      setCardFxTick(t=>t+1)
    }).catch(()=>undefined)
    return ()=>{alive=false}
  },[activeTab])
  // 本地产品卡与入库卡同口径：货盘事实与下载档案按 PALLET-<warehouseProductId> 反查
  useEffect(()=>{
    if(activeTab!=='local'&&activeTab!=='optimize'&&activeTab!=='premium'&&activeTab!=='publish')return
    let alive=true
    runWithSessionRetry(token=>window.desktop.pallet.list(sessionOrgId,token)).then(list=>{if(alive)setLocalPalletByWp(Object.fromEntries(list.map(item=>[item.warehouseProductId,item])))}).catch(()=>undefined)
    runWithSessionRetry(token=>window.desktop.warehouses.downloads(token)).then(list=>{if(alive)setLocalDownloadsByWp(Object.fromEntries(list.map(item=>[item.warehouseProductId,item])))}).catch(()=>undefined)
    return ()=>{alive=false}
  },[activeTab,sessionOrgId])
  const [premiumCategoryId,setPremiumCategoryId]=useState('ALL')
  const [premiumSearch,setPremiumSearch]=useState('')
  const [premiumStatus,setPremiumStatus]=useState<'ALL'|'READY'|'REVIEW'|'INCOMPLETE'>('ALL')
  const [selectedListingId,setSelectedListingId]=useState('')
  const [premiumRestoreCarrier,setPremiumRestoreCarrier]=useState<EbayLocalProduct|null>(null)
  const [publishNoMatchDraft,setPublishNoMatchDraft]=useState<EbayOptimizationDraft|null>(null)
  const [selectedLocalProductId,setSelectedLocalProductId]=useState('')
  // 进入优化环节的计数：进入动作会清空标题状态，同一商品退出后重进也必须重跑恢复流程
  const [optimizeEntryTick,setOptimizeEntryTick]=useState(0)
  // 千问核心商品词建议每个商品每次会话只发一次，避免重进时重复付费
  const researchQuerySuggestedRef=useRef<Set<string>>(new Set())
  const [localEditorProductId,setLocalEditorProductId]=useState('')
  const [localEditorDraft,setLocalEditorDraft]=useState<EbayLocalProductUpdateInput|null>(null)
  // 极简重构：本地产品编辑正常打开=core（仅核心段）；浏览器「刊登资料」抽屉=details（仅eBay资料六段）。共用同一 draft/保存链路。
  const [localEditorMode,setLocalEditorMode]=useState<'core'|'details'>('core')
  const [publishEditorDraftId,setPublishEditorDraftId]=useState('')
  const [publishEditorDraft,setPublishEditorDraft]=useState<EbayLocalProductUpdateInput|null>(null)
  const [publishEditorProduct,setPublishEditorProduct]=useState<EbayLocalProduct|null>(null)
  useEffect(()=>{
    if(!publishEditorProduct||!publishEditorDraft)return
    writeScopedItem(localStorage,scopedStorageKey('ebay-publish-editor-draft:v1',publishEditorProduct.id),JSON.stringify({snapshotId:publishEditorProduct.latestSnapshotId,draft:publishEditorDraft}))
  },[publishEditorProduct,publishEditorDraft])
  // 07 政策下拉的店铺级数据源：政策按店铺入库、不按商品，所以两个编辑器（发布内嵌 + 本地浮层）共用这一份状态。
  const [publishEditorPolicies,setPublishEditorPolicies]=useState<EbayStoreBusinessPolicy[]>([])
  // 05 段的现网槽位清单与建议卡按产品 id 只存在本次会话：它们来自 eBay 修改页 DOM 的一次读取，没有落库（类目属性随类目变，
  // 与店铺级政策不是一类资产），所以重启或换店后必须再点一次读取才有；at 就是那一次读取的时刻。
  const [attributeSlotsByProduct,setAttributeSlots]=useState<Record<string,{section:EbayItemSpecificsSection;card:EbaySuggestedSpecificsCard|null;at:string}>>({})
  // D 批：进编辑器先拿库态兜底种子；完全没有记录才静默自读一次（不切浏览器表面、每产品每会话至多一次）。
  const specificsAutoReadDone=useRef<Record<string,boolean>>({})
  const seedSpecificsFromStore=async(product:EbayLocalProduct)=>{
    if(attributeSlotsByProduct[product.id])return true
    const persisted=await window.desktop.ebay.localProductSpecificsSection(product.id)
    if(persisted){
      setAttributeSlots(current=>current[product.id]?current:{...current,[product.id]:{section:persisted.section,card:null,at:persisted.readAt}})
      return true
    }
    // H1：槽位清单是「类目」的资产——同类目第二个产品进发布直接命中类目缓存，不再开页重读；
    // 没有平台类目 id 的产品（走载体在架编号读修改页）没有类目键，照旧落到下面的静默自读。
    const categoryKey=product.platformCategoryId||''
    if(categoryKey&&activeStore){
      const cached=await window.desktop.ebay.categorySpecificsSection(activeStore.id,categoryKey)
      if(cached){
        setAttributeSlots(current=>current[product.id]?current:{...current,[product.id]:{section:cached.section,card:null,at:cached.readAt}})
        return true
      }
    }
    return false
  }
  // R1：政策抓取的「载体商品编号」。本地产品 listingId 是 PALLET-<货盘编号>，不是 eBay itemId，拿它开 ReviseItem
  // 会被 eBay 拒成 createOrGetDraft 错误页；政策按店铺入库复用，所以载体交给操作员手填一个真实在架编号，并按店铺记住。
  const [policyCarrierItemId,setPolicyCarrierItemId]=useState('')
  // 评审 Important-3：这份状态只有一个写入点、原样留着就会跨店生效——切到 B 店后 A 店的政策行仍当选项渲染，
  // 操作员一点就选中，异店的 policyId 落进 B 店的 details.*Policy，Task 8 再把它推给 eBay。
  // 在飞的读取要跨 await 判断「店还是不是点按钮那一家」，而闭包里的 activeStore 恒为渲染时的旧值，故用 ref 存最新店铺 id。
  const activeStoreIdRef=useRef('')
  // 内嵌发布编辑器的会话标识（优品草稿 id + 本地产品 id）：点「进入发布」时写入，点「×」或保存关闭时清空。
  // 「保存并准备到 eBay」的保存加灌字段要跑十几秒，异步回来时只有会话没变才写回编辑器，避免幽灵重开或覆盖新打开的那一个。
  const publishEditorSession=useRef('')
  const [optimizeMode,setOptimizeMode]=useState<'title'|'image'|'content'|'video'|'pricing'>('title')
  const visibleEbayError=activeTab==='optimize'?resolveOptimizeVisibleError(ebayError,ebayErrorScopeRef.current[activeTab],optimizeMode):ebayError
  useEffect(()=>{onDevRuleContextChange?.({activeTab: activeTabState,optimizeMode})},[activeTabState,optimizeMode,onDevRuleContextChange])
  const [profitAssumptions,setProfitAssumptions]=useState<EbayProfitAssumptions>(defaultEbayProfitAssumptions)
  // 定时发布行黄位：美元价。USD 直显；CNY 按核算汇率折算；其余币种保留原币标识不假造美元
  const scheduledUsdPrice=(p:EbayLocalProduct):string=>{
    const listing=p.snapshot.sourceListing
    const numeric=Number(String(listing.price||'').replace(/,/g,''))
    const code=(listing.currency||'USD').trim().toUpperCase()
    if(!Number.isFinite(numeric)||numeric<=0)return '$ --'
    if(code==='USD')return `$${numeric.toFixed(2)}`
    if(code==='CNY'&&profitAssumptions.exchangeRate>0)return `$${(numeric/profitAssumptions.exchangeRate).toFixed(2)}`
    return ebayDisplayPrice(code,String(listing.price||''))
  }
  const scheduledMetaBusy=useRef<Set<string>>(new Set())
  // 红位全译：缺 titleZh 的本地产品走 qwen-mt 逐条翻译并落库缓存
  useEffect(()=>{
    if(activeTab!=='publish')return
    let cancelled=false
    const run=async()=>{
      for(const p of localProducts){
        if(cancelled)return
        if(p.titleZh||!p.title||scheduledMetaBusy.current.has(p.id))continue
        scheduledMetaBusy.current.add(p.id)
        try{
          const res=await window.desktop.ebay.translateContent({segments:[{id:p.id,english:p.title}]})
          const zh=res.segments.find(seg=>seg.id===p.id)?.chinese?.trim()
          if(!cancelled&&zh){
            const updated=await window.desktop.ebay.setLocalProductMeta(p.id,{titleZh:zh,titleZhAt:res.translatedAt})
            setLocalProducts(cur=>cur.map(it=>it.id===p.id?updated:it))
          }
        }catch{/* 翻译失败保留占位，下轮进入再试 */}
        finally{scheduledMetaBusy.current.delete(p.id)}
      }
    }
    void run()
    return ()=>{cancelled=true}
  },[activeTab,localProducts])
  // 蓝位库存：线上发布可见期间每 15s 读真值刷新；相关页直读，否则 draft ref 行 60s 节流走隐藏视图后台读回（不扰用户页签）
  const qtyBackgroundAt=useRef<Map<string,number>>(new Map())
  useEffect(()=>{
    if(activeTab!=='publish')return
    let cancelled=false
    const run=async()=>{
      for(const p of localProducts){
        if(cancelled)return
        if(scheduledMetaBusy.current.has(`qty:${p.id}`))continue
        scheduledMetaBusy.current.add(`qty:${p.id}`)
        try{
          const res=await window.desktop.ebay.readDraftQuantity(p.storeId,p.publishRef?.id||p.listingId,p.title)
          const relevant=/ebay\.com\/(sh\/lst\/drafts|lstng|sl\/list)/.test(res.url)
          if(!cancelled&&relevant&&(res.quantity!==p.draftQuantity||!p.draftQuantityAt)){
            const updated=await window.desktop.ebay.setLocalProductMeta(p.id,{draftQuantity:res.quantity,draftQuantityAt:res.at})
            setLocalProducts(cur=>cur.map(it=>it.id===p.id?updated:it))
          }else if(!cancelled&&p.publishRef?.kind==='draft'&&(res.quantity===null||!relevant)){
            const last=qtyBackgroundAt.current.get(p.id)||0
            if(Date.now()-last>=60000){
              qtyBackgroundAt.current.set(p.id,Date.now())
              const bg=await window.desktop.ebay.draftQuantityBackground(p.storeId,p.publishRef.id,p.title)
              if(!cancelled&&bg.quantity!==null){
                const updated=await window.desktop.ebay.setLocalProductMeta(p.id,{draftQuantity:bg.quantity,draftQuantityAt:bg.at})
                setLocalProducts(cur=>cur.map(it=>it.id===p.id?updated:it))
              }
            }
          }
        }catch{/* 读回失败保留原值，不造假 */}
        finally{scheduledMetaBusy.current.delete(`qty:${p.id}`)}
      }
    }
    void run()
    const timer=window.setInterval(()=>{void run()},15000)
    return ()=>{cancelled=true;window.clearInterval(timer)}
  },[activeTab,localProducts])
  const [selectedPricingStrategy,setSelectedPricingStrategy]=useState<EbayPricingStrategy>('BALANCED')
  const [savedPricingDecision,setSavedPricingDecision]=useState<EbayCompetitivePricingDecision|null>(null)
  const [complianceReviewed,setComplianceReviewed]=useState(false)
  const [complianceCheck,setComplianceCheck]=useState<ComplianceCheckResult|null>(null)
  const [complianceAutoRunning,setComplianceAutoRunning]=useState(false)
  const [complianceAutoError,setComplianceAutoError]=useState('')
  const [imageVisualReport,setImageVisualReport]=useState<EbayImageVisualInspectionReport|null>(null)
  const [titleResult,setTitleResult]=useState<EbayTitleOptimizationResult|null>(null)
  const [selectedTitle,setSelectedTitle]=useState('')
  const [titleDecision,setTitleDecision]=useState<EbayTitleDecision|null>(null)
  // 未核实词人工核认：按标题文本记住用户已核认的词，切商品时整份读回
  const [titleManualVerified,setTitleManualVerified]=useState<Record<string,string[]>>({})
  // 标题优化双选项卡：原标优化（原标题＋下载页事实）／数据优化（市场检索区原样）；切换保留双方草稿
  const [titleSourceTab,setTitleSourceTab]=useState<'ORIGINAL_FACTS'|'MARKET'>('ORIGINAL_FACTS')
  const [titleFactsPreview,setTitleFactsPreview]=useState<EbayTitleFactsPreview|null>(null)
  const [titleFactsPreviewBusy,setTitleFactsPreviewBusy]=useState(false)
  const [titleFactsPreviewError,setTitleFactsPreviewError]=useState('')
  const titleDraftStore=useRef<Record<'ORIGINAL_FACTS'|'MARKET',{result:EbayTitleOptimizationResult|null;selectedTitle:string;decision?:EbayTitleDecision|null}>>({ORIGINAL_FACTS:{result:null,selectedTitle:''},MARKET:{result:null,selectedTitle:''}})
  const switchTitleSourceTab=(next:'ORIGINAL_FACTS'|'MARKET')=>{
    if(next===titleSourceTab)return
    titleDraftStore.current[titleSourceTab]={result:titleResult,selectedTitle,decision:titleDecision}
    const incoming=titleDraftStore.current[next]
    setTitleResult(incoming?.result??null)
    setSelectedTitle(incoming?.selectedTitle??'')
    setTitleDecision(incoming?.decision??null)
    setTitleSourceTab(next)
  }
  // 原标优化默认选「原标精简型」：进入环节即选中，用户无需手动点选即可进入确认
  const pickDefaultFactsTitleVariant=(result:EbayTitleOptimizationResult|null)=>result?.variants.find(item=>item.id==='ORIGINAL_TRIM')?.title||result?.optimizedTitle||''
  const [marketResearch,setMarketResearch]=useState<EbayMarketResearchSnapshot|null>(null)
  const [marketResearchHistory,setMarketResearchHistory]=useState<EbayMarketResearchSnapshot[]>([])
  const [marketResearchNotice,setMarketResearchNotice]=useState('')
  const [omkarFallbackAllowed,setOmkarFallbackAllowed]=useState(false)
  const [researchQuery,setResearchQuery]=useState('')
  const [researchPeriod,setResearchPeriod]=useState<30|90|365>(90)
  const [optimizationDrafts,setOptimizationDrafts]=useState<EbayOptimizationDraft[]>([])
  const [publishTasks,setPublishTasks]=useState<EbayPublishTask[]>([])
  const [imageModels,setImageModels]=useState<ImageModelProfile[]>([])
  const [imageModel,setImageModel]=useState('')
  const [imageCandidateReviews,setImageCandidateReviews]=useState<Partial<Record<EbayImagePurpose,EbayImageCandidateReview[]>>>({})
  const [imageSourceCuration,setImageSourceCuration]=useState<EbayImageSourceCuration>({})
  // 「02 选择原图」：sourceDraftSelection 为当前“选用”勾选（默认全选，未提交）；confirmedSourceSelection 为点击“确定”后提交的结果（null=从未确定，严格闸门）
  const [sourceDraftSelection,setSourceDraftSelection]=useState<string[]>([])
  const [confirmedSourceSelection,setConfirmedSourceSelection]=useState<string[]|null>(null)
  // 破图恢复计数：1=自动重试（缓存穿透＋重挂载），>=2=中文原因＋重试按钮；同步成功清零使重读真正重试
  const [sourceImageRetry,setSourceImageRetry]=useState<Record<string,number>>({})
  // 「02 选择原图」网格折叠状态：点“确定”后自动折叠为摘要条；已确定过的商品默认折叠，未确定的默认展开
  const [sourceGridExpanded,setSourceGridExpanded]=useState(true)
  const [acceptedGeneratedImages,setAcceptedGeneratedImages]=useState<Partial<Record<EbayImagePurpose,string[]>>>({})
  // 手动采纳：key 为分镜编号（如 DETAIL-02），value 为被采纳的草稿地址；这些分镜不再参与自动补位
  const [manuallyAcceptedShots,setManuallyAcceptedShots]=useState<Record<string,string>>({})
  const [finalImageInspection,setFinalImageInspection]=useState<EbayImageInspectionReport|null>(null)
  const [finalImageChecking,setFinalImageChecking]=useState(false)
  const [finalImageCheckError,setFinalImageCheckError]=useState('')
  // 最终图集检查确认「地址已失效且本机无字节」的原图：整单保存不再被它卡死，但必须从最终图集里剔除并点名
  const [deadSourceUrls,setDeadSourceUrls]=useState<string[]>([])
  const probedSourceUrls=useRef(new Set<string>())
  const [imageDefaultModel,setImageDefaultModel]=useState(()=>readEbayImageDefaultModel())
  const [contentResult,setContentResult]=useState<EbayContentOptimizationResult|null>(null)
  const [contentResultTitle,setContentResultTitle]=useState('')
  const [contentTranslationView,setContentTranslationView]=useState<'BILINGUAL'|'ENGLISH'|'CHINESE'>('ENGLISH')
  const [originalInfoTranslationView,setOriginalInfoTranslationView]=useState<'BILINGUAL'|'ENGLISH'|'CHINESE'>('ENGLISH')
  const [originalInfoTranslations,setOriginalInfoTranslations]=useState<Record<string,EbayContentTranslationResult>>({})
  const [originalInfoTranslationBusy,setOriginalInfoTranslationBusy]=useState(false)
  const [originalInfoTranslationError,setOriginalInfoTranslationError]=useState('')
  const [literalTitleTranslation,setLiteralTitleTranslation]=useState('')
  const [titleVariantTranslations,setTitleVariantTranslations]=useState<Record<string,string>>({})
  const [titleVariantTranslationLoading,setTitleVariantTranslationLoading]=useState(false)
  const [selectedReferenceUrls,setSelectedReferenceUrls]=useState<string[]>([])
  const [storeFormOpen,setStoreFormOpen]=useState(false)
  const [storeDraft,setStoreDraft]=useState({name:'',username:'',password:''})
  const [ebayBrowserState,setEbayBrowserState]=useState<BrowserState|null>(null)
  const [ebayBrowserTabs,setEbayBrowserTabs]=useState<BrowserTab[]>([])
  const [ebayPlatformLogo,setEbayPlatformLogo]=useState(logoEbay)
  const [ebayAddress,setEbayAddress]=useState('https://www.ebay.com/')
  // 地址栏跟随基准：用户敲了还没回车的网址是草稿，状态推送不得覆盖（见 addressDraft）
  const ebayAddressPushedUrl=useRef<string|null>(null)
  const [ebayLogin,setEbayLogin]=useState<EbayLoginResult|null>(null)
  const [ebayTranslationActive,setEbayTranslationActive]=useState(false)
  const [ebayTranslationMode,setEbayTranslationMode]=useState<BrowserTranslationMode>('BILINGUAL')
  const [ebayTranslationCount,setEbayTranslationCount]=useState(0)
  const [ebayTranslationMenuOpen,setEbayTranslationMenuOpen]=useState(false)
  const [ebayTranslating,setEbayTranslating]=useState(false)
  const [ebayDeliverySwitching,setEbayDeliverySwitching]=useState(false)
  const [ebayDeliveryMenuOpen,setEbayDeliveryMenuOpen]=useState(false)
  const [ebayDeliveryCountry,setEbayDeliveryCountry]=useState<EbayDeliveryCountry|null>(null)
  const [ebayDeliveryLabel,setEbayDeliveryLabel]=useState('收货地')
  const ebayDeliveryAutoApplyRef=useRef<EbayDeliveryAutoApplyAttempt|null>(null)
  const syncEbayDeliveryLanguageRef=useRef<()=>void>(()=>{})
  const ebayBrowserSlot=useRef<HTMLDivElement>(null)
  // 下载/同步等长任务完成时本界面可能已被切走，此时不能再动视图（会摘掉可见栏目的浏览器）。
  const ebayVisibleRef=useRef(active)
  ebayVisibleRef.current=active
  // 保活后 AI跨境 与 搜索采集 可能同时挂着两份 .ebay-workspace，全局 querySelector 会选到隐藏那一份，故一律从本界面根节点往下找。
  const ebayWorkspaceRoot=useRef<HTMLDivElement>(null)
  const titleBrowserSlot=useRef<HTMLDivElement>(null)
  const ebayBrowserLaunchVersion=useRef(0)
  // 已发起过「进入店铺」的去重键：同一店铺同一入口再次可见时只重新附着视图，不重新导航。
  const ebayBrowserLaunchedKey=useRef('')
  // 本界面自己那枚 eBay 页签：'web' 罐与 货盘采集/搜索采集 共用，切回来只按平台名附着会拿到别人的页面。
  const ebayOwnTabId=useRef<string|null>(null)
  const pendingOriginalProduct=useRef<EbayListing|null>(null)
  const ebayTranslationRunning=useRef(false)
  const ebayCategoryAutoChecked=useRef(new Set<string>())
  const ebayImageSyncAttempted=useRef(new Set<string>())
  const ebayImageInspectionAttempted=useRef(new Set<string>())
  const imageInspectionRunRef=useRef(0)
  const [imageInspectionRetryTick,setImageInspectionRetryTick]=useState(0)
  // 已自动执行过原图分类预选的商品图集，避免同一图集重复调用 suggestRoles
  const ebayImageAutoRoleAttempted=useRef(new Set<string>())
  const activeStore=stores.find(store=>store.id===storeScope)
  const scopeName=activeStore?.name||'尚未选择店铺'
  const ensureEbayLogin=async(store=activeStore,silent=false)=>{if(!store)return null;if(!silent)setEbayLogin({status:'AUTO_LOGIN_RUNNING',message:'正在检查会话并安全登录eBay…',url:ebayAddress,autoLoginAttempted:false});try{const result=await window.desktop.ebay.ensureLogin(store.id);setEbayLogin(result);return result}catch(reason){const result:EbayLoginResult={status:'ERROR',message:friendlyEbayError(readableError(reason,'eBay自动登录失败')).text,url:ebayAddress,autoLoginAttempted:false};setEbayLogin(result);return result}}
  const refreshStores=async()=>{const next=await window.desktop.ebay.stores(workspace);setStores(next);setStoreScope(current=>next.some(store=>store.id===current)?current:(next[0]?.id||''));return next}
  useEffect(()=>{void Promise.all([window.desktop.ebay.status().then(setConfiguration),refreshStores()]).catch(reason=>setEbayError(readableError(reason,'eBay工作区加载失败')))},[])
  // 顶栏刷新：只重拉店铺与当前店铺五类产品数据，不重置页签/类目/搜索/选中行
  usePageRefresh(()=>{void window.desktop.ebay.status().then(setConfiguration).catch(()=>undefined);void refreshStores().then(()=>refreshEbayStoreData()).catch(()=>undefined)})
  useEffect(()=>{
    if(downloadToast?.kind!=='success')return
    const timeout=window.setTimeout(()=>setDownloadToast(current=>current===downloadToast?null:current),10_000)
    return()=>window.clearTimeout(timeout)
  },[downloadToast])
  useEffect(()=>{const refresh=(event:Event)=>{const accountId=(event as CustomEvent<{accountId:string}>).detail?.accountId;if(accountId?.startsWith('ebay:'))void refreshStores()};window.addEventListener('credential-status-change',refresh);return()=>window.removeEventListener('credential-status-change',refresh)},[])
  const refreshEbayStoreData=()=>{if(!storeScope)return;void Promise.all([window.desktop.ebay.listings(storeScope).then(setListings),window.desktop.ebay.localProducts(storeScope).then(list=>{setLocalProducts(list);setLocalProductsReady(true)}),window.desktop.ebay.categoryWorkspace(storeScope).then(setCategoryWorkspace),window.desktop.ebay.optimizationDrafts(storeScope).then(setOptimizationDrafts),window.desktop.ebay.publishTasks(storeScope).then(setPublishTasks)]).catch(reason=>setEbayError(readableError(reason,'eBay产品库读取失败')))}
  useEffect(()=>{setSelectedCategoryId('ALL');setPremiumCategoryId('ALL');setPremiumSearch('');setPremiumStatus('ALL');setSelectedLocalProductId('');if(!storeScope){setListings([]);setLocalProducts([]);setLocalProductsReady(false);setOptimizationDrafts([]);setPublishTasks([]);setCategoryWorkspace({categories:[]});return}setLocalProductsReady(false);refreshEbayStoreData()},[storeScope])
  // 保活后本界面切走不卸载：浏览器事件订阅必须随可见性停歇，否则隐藏界面会被别的界面的地址变化改写页签与地址栏。
  useEffect(()=>{if(!active)return;return window.desktop.browser.onState(next=>{if(next.platform==='web'){setEbayBrowserState(next);const basis=ebayAddressPushedUrl.current;ebayAddressPushedUrl.current=next.url;setEbayAddress(prev=>addressAfterPush(prev,basis,next.url));void syncEbayDeliveryLanguageRef.current();const prevRef=ebayPublishRefFromUrl(ebayPrevWebUrlRef.current);ebayPrevWebUrlRef.current=next.url;const landing=readEbayPublishedLanding(next.url);if(prevRef?.kind==='draft'&&landing.published&&/^\d{6,}$/.test(landing.itemId)){const row=localProductsRef.current.find(item=>item.publishRef?.kind==='draft'&&item.publishRef.id===prevRef.id);if(row)void migratePublishedRowRef.current(row,landing.itemId)}}})},[active])
  useEffect(()=>{if(!active)return;return window.desktop.browser.onTabs(next=>{const mine=next.filter(tab=>tab.scopeId===`ebay:${activeStore?.id||''}`);setEbayBrowserTabs(mine);const tabId=activeTabIdOf(mine);if(tabId)ebayOwnTabId.current=tabId;void syncEbayDeliveryLanguageRef.current()})},[active,activeStore?.id])
  useEffect(()=>window.desktop.ebay.onDirectorySyncProgress(progress=>{if(progress.storeId!==activeStore?.id)return;setDirectoryProductSyncProgress(progress);setDirectoryProductSyncPhase(progress.message);setDirectoryProductSyncPaused(progress.status==='PAUSED')}),[activeStore?.id])
  // 评审 Important-3（其一）：政策是店铺级资产，切换店铺立刻清空下拉数据源，别家店的历史行绝不能再被选中；
  // 同时把最新店铺 id 交给 ref，供读取政策链路跨 await 自检（其二在 readBusinessPoliciesFor 里）。
  useEffect(()=>{activeStoreIdRef.current=activeStore?.id||'';setPublishEditorPolicies([]);setAttributeSlots({});setPolicyCarrierItemId(readPolicyCarrierItemId(activeStore?.id||''))},[activeStore?.id])
  useEffect(()=>{
    // 栏目保活后切走不再卸载：隐藏期间内嵌视图归当前可见栏目，本界面既不挂载也不摘除，切回只做「重新附着」。
    if(!active)return
    const launchVersion=++ebayBrowserLaunchVersion.current
    if(lockTitleMode){if(!titleBrowserUrl){void window.desktop.browser.hide();return}return()=>void window.desktop.browser.hide()}
    if(activeTab!=='browser'||!activeStore||storeFormOpen||!showBrowser){void window.desktop.browser.hide();const reclaim=()=>{void window.desktop.browser.hide()};const offState=window.desktop.browser.onState(reclaim);const offTabs=window.desktop.browser.onTabs(reclaim);return()=>{offState();offTabs()}}
    let cancelled=false
    const isCurrent=()=>!cancelled&&ebayBrowserLaunchVersion.current===launchVersion
    const openPendingOriginalProduct=async()=>{
      const item=pendingOriginalProduct.current
      if(!item||!isCurrent())return
      pendingOriginalProduct.current=null
      try {
        await window.desktop.ebay.openProduct(activeStore.id,item.viewUrl,item.title)
        if(isCurrent())setNotice('原商品已在当前店铺的 eBay 浏览器新标签中打开。')
      } catch(reason) {
        if(isCurrent()){const message=readableError(reason,'原商品打开失败');setEbayError(message);setEbayErrorActionFor(message);setEbayErrorAction({label:'重试',run:()=>{pendingOriginalProduct.current=item;void openPendingOriginalProduct()}})}
      } finally {
        if(isCurrent())setBusy('')
      }
    }
    const launchKey=ebayBrowserLaunchKey(`${activeStore.id}:${workspace}`,lockTitleMode?'title':workspace==='search-collect'?'search-collect':'workspace',ebayBrowserRelaunchNonce)
    // 同店铺同入口已进过店铺首页：切页签、开合表单、切栏目再切回，都只把视图挂回来并读回当前地址。
    if(launchKey===ebayBrowserLaunchedKey.current){
      const reattach=async()=>{
        try {
          await window.desktop.browser.show('web', ebayOwnTabId.current)
          if(!isCurrent())return
          const next=await window.desktop.browser.getState('web')
          if(!isCurrent())return
          if(next){setEbayBrowserState(next);const basis=ebayAddressPushedUrl.current;ebayAddressPushedUrl.current=next.url;setEbayAddress(prev=>addressAfterPush(prev,basis,next.url))}
          await openPendingOriginalProduct()
        } catch(reason) {
          if(isCurrent())setEbayError(readableError(reason,'eBay 浏览视图重新挂载失败'))
        }
      }
      void reattach()
      return()=>{cancelled=true;ebayBrowserLaunchVersion.current+=1}
    }
    setEbayError('')
    setEbayLogin({status:'CHECKING',message:'正在检查eBay店铺会话…',url:'',autoLoginAttempted:false})
    const launch=async()=>{
      try {
        const tabId=await window.desktop.ebay.openSellerHub(activeStore.id)
        if(!isCurrent())return
        ebayOwnTabId.current=tabId
        ebayBrowserLaunchedKey.current=launchKey
        await window.desktop.browser.show('web', tabId)
        if(!isCurrent())return
        const next=await window.desktop.browser.getState('web')
        if(!isCurrent())return
        if(next){setEbayBrowserState(next);setEbayAddress(next.url);ebayAddressPushedUrl.current=next.url}
        const login=await window.desktop.ebay.ensureLogin(activeStore.id)
        if(!isCurrent())return
        setEbayLogin(login)
        if(login.status!=='ONLINE'){if(pendingOriginalProduct.current){pendingOriginalProduct.current=null;setBusy('');setEbayError(login.message||'请先完成 eBay 登录后重新打开原商品')}return}
        await openPendingOriginalProduct()
      } catch(reason) {
        if(!isCurrent())return
        try {
          const recovered=await window.desktop.ebay.ensureLogin(activeStore.id)
          if(!isCurrent())return
          if(recovered.status==='ONLINE') {
            setEbayError('')
            setEbayLogin(recovered)
            await openPendingOriginalProduct()
            return
          }
        } catch {
          // 浏览器尚未初始化或确实不可用时，继续展示原始导航错误。
        }
        ebayBrowserLaunchedKey.current=''
        const failure=friendlyEbayError(readableError(reason,'eBay浏览器打开失败'))
        setEbayError(failure.text)
        setEbayErrorDetail({text:failure.text,detail:failure.detail})
        setEbayErrorActionFor(failure.text)
        setEbayErrorAction({label:'重试',run:()=>{void window.desktop.browser.reload('web').catch(()=>undefined);setEbayBrowserRelaunchNonce(n=>n+1)}})
        setEbayLogin({status:'ERROR',message:failure.text,url:'',autoLoginAttempted:false})
      }
    }
    void launch()
    return()=>{cancelled=true;ebayBrowserLaunchVersion.current+=1;void window.desktop.browser.hide()}
  },[active,activeStore?.id,activeTab,storeFormOpen,lockTitleMode,titleBrowserUrl,ebayBrowserRelaunchNonce,showBrowser])
  useEffect(()=>{if(!active||activeTab!=='browser'||!activeStore||ebayLogin?.status!=='VERIFICATION_REQUIRED')return;const timer=window.setInterval(()=>void ensureEbayLogin(activeStore,true),2500);return()=>window.clearInterval(timer)},[active,activeStore?.id,activeTab,ebayLogin?.status])
  useEffect(()=>{
    if(!active||!ebayTranslationActive||activeTab!=='browser'||!activeStore)return
    const timer=window.setInterval(()=>void translateEbayPage(ebayTranslationMode,true),5000)
    return()=>window.clearInterval(timer)
  },[active,activeStore?.id,activeTab,ebayTranslationActive,ebayTranslationMode])
  useEffect(()=>{
    if(!active||activeTab!=='browser'||!activeStore)return
    // 隐藏时插槽宽度为 0，必须跳过上报，否则会把可见栏目的视图缩成主进程允许的最小尺寸。
    const update=()=>{const rect=ebayBrowserSlot.current?.getBoundingClientRect();if(rect&&rect.width>0)void window.desktop.browser.setBounds({x:rect.x,y:rect.y,width:rect.width,height:rect.height})}
    update();const observer=new ResizeObserver(update);if(ebayBrowserSlot.current)observer.observe(ebayBrowserSlot.current);window.addEventListener('resize',update)
    return()=>{observer.disconnect();window.removeEventListener('resize',update)}
  },[active,activeStore?.id,activeTab])
  // 顶栏「全屏」只在本界面（eBay 浏览器页签）可见时接管；切走页签即注销登记，App 随之退出全屏
  useBrowserSurfaceRegistration(active&&activeTab==='browser'&&activeStore&&showBrowser?'ebay':null, onBrowserSurface)
  useBrowserFullscreenBounds(ebayBrowserSlot, active&&activeTab==='browser'&&Boolean(activeStore)&&showBrowser, browserFullscreen)
  useEffect(()=>{
    if(!active||!lockTitleMode||!titleBrowserUrl)return
    const update=()=>{const rect=titleBrowserSlot.current?.getBoundingClientRect();if(rect&&rect.width>0)void window.desktop.browser.setBounds({x:rect.x,y:rect.y,width:rect.width,height:rect.height})}
    update();const observer=new ResizeObserver(update);if(titleBrowserSlot.current)observer.observe(titleBrowserSlot.current);window.addEventListener('resize',update)
    return()=>{observer.disconnect();window.removeEventListener('resize',update)}
  },[active,lockTitleMode,titleBrowserUrl])
  const addStore=()=>{void window.desktop.browser.hide();setEbayError('');setStoreDraft({name:'',username:'',password:''});setStoreFormOpen(true)}
  const submitStore=async(event:FormEvent)=>{
    event.preventDefault()
    const name=storeDraft.name.trim()
    const username=storeDraft.username.trim()
    if(!name||!username||!storeDraft.password){setEbayError('请完整填写店名、eBay 登录账号和密码');return}
    setBusy('create');setEbayError('')
    try{const store=await window.desktop.ebay.createStore(name,username,storeDraft.password,'EBAY_US',workspace);await refreshStores();setStoreScope(store.id);setActiveTab('browser');setStoreFormOpen(false);setStoreDraft({name:'',username:'',password:''});setNotice(`${name} 已添加，账号和密码已使用系统安全存储加密保存。`)}
    catch(reason){setEbayError(readableError(reason,'添加 eBay 店铺失败'))}finally{setBusy('')}
  }
  const removeActiveStore=async()=>{if(!activeStore)return;const confirmed=window.confirm(`确定删除店铺「${activeStore.name}」及其登录凭据与本地采集数据吗？\n此操作不可恢复，不影响其它工作区的店铺。`);if(!confirmed)return;setBusy(`remove-store:${activeStore.id}`);setEbayError('');try{await window.desktop.ebay.removeStore(activeStore.id);await refreshStores();setNotice(`店铺「${activeStore.name}」已删除。`)}catch(reason){setEbayError(readableError(reason,'删除店铺失败'))}finally{setBusy('')}}
  const [researchPluginOn,setResearchPluginOn]=useState(false)
  const [researchSelCount,setResearchSelCount]=useState(0)
  useEffect(()=>{if(!active||!browserOnly||!researchPluginOn)return;const t=setInterval(()=>{void window.desktop.browser.ebayPluginState().then(s=>setResearchSelCount(s.selectedCount)).catch(()=>undefined)},1000);return()=>clearInterval(t)},[active,browserOnly,researchPluginOn])
  const toggleResearchPlugin=async()=>{try{if(researchPluginOn){await window.desktop.browser.stopEbayPlugin();setResearchPluginOn(false);setResearchSelCount(0)}else{await window.desktop.browser.startEbayPlugin();setResearchPluginOn(true)}}catch(e){setEbayError(readableError(e,'采集插件启动失败'))}}
  const collectResearch=async()=>{if(!activeStore)return;try{const s=await window.desktop.browser.ebayPluginState();if(!s.products.length){setEbayError('请先在研究页勾选要采集的商品');return}const kw=(()=>{try{return new URL(ebayAddress).searchParams.get('keywords')||''}catch{return ''}})();const items=s.products.map(p=>({storeId:activeStore.id,keyword:kw,itemId:p.listingId||'',url:p.url,title:p.title,imageUrl:p.imageUrl,avgSoldPrice:Number((p as any).avgSoldPrice)||0,itemSoldCount:Number((p as any).itemSoldCount)||0,totalSales:Number((p as any).totalSales)||0}));await window.desktop.ebay.research.collect(items);setNotice(`已采集 ${items.length} 个研究商品入库`);void window.desktop.browser.startEbayPlugin().catch(()=>undefined)}catch(e){setEbayError(readableError(e,'研究采集失败'))}}
  const openResearchPage=()=>{void window.desktop.browser.navigate('web','https://www.ebay.com/sh/research?marketplace=EBAY-US&tabName=SOLD').catch(e=>setEbayError(readableError(e,'打开商品研究页失败')))}
  const authorizeStore=async(store:EbayStore)=>{setBusy(`authorize:${store.id}`);setEbayError('');try{await window.desktop.ebay.authorize(store.id);await refreshStores();setNotice(`${store.name} 已完成正式环境只读授权，可以同步商品。`)}catch(reason){setEbayError(readableError(reason,'eBay店铺授权失败'))}finally{setBusy('')}}
  const syncStore=async(store:EbayStore)=>{if(!store||store.status!=='CONNECTED'||busy)return;const ledgerCount=await window.desktop.ebay.uploadLedger(store.id).then(rows=>rows.length).catch(()=>0);if(!window.confirm(buildEbayLibraryApiSyncConfirmMessage({storeName:store.name,ledgerCount})))return;setBusy(`sync:${store.id}`);setEbayError('');try{const result=await window.desktop.ebay.sync(store.id);await refreshStores();setListings(await window.desktop.ebay.listings(store.id));setNotice(`同步完成：API 读取 ${result.fetchedTotal??result.imported} 个在线商品，本次收录写入 ${result.imported} 个${result.skippedNonApp?`，跳过 ${result.skippedNonApp} 个`:''}。`)}catch(reason){setEbayError(readableError(reason,'eBay商品同步失败'));await refreshStores()}finally{setBusy('')}}
  const syncStoreCategories=async(store=activeStore,automatic=false)=>{if(!store||categorySyncing)return;if(!automatic&&!window.confirm(buildEbayLibraryCategorySyncConfirmMessage({storeName:store.name})))return;setCategorySyncing(true);if(!automatic){setEbayError('');setEbayErrorDetail(null);setEbayErrorAction(null);setEbayErrorActionFor('')}try{const previous=categoryWorkspace.lastSync;const result=await window.desktop.ebay.syncCategories(store.id);setCategoryWorkspace(result);const summary=result.lastSync;const changed=summary?(summary.added+summary.renamed+summary.moved+summary.removed):0;if(summary){if(!previous)setNotice(`店铺目录首次同步完成：已保存 ${summary.total} 个类别。`);else if(changed)setNotice(`检测到线上目录变化并已更新：新增 ${summary.added}、改名 ${summary.renamed}、移动 ${summary.moved}、删除 ${summary.removed}。`);else if(!automatic)setNotice(`店铺目录已是最新，共 ${summary.total} 个类别。`)}}catch(reason){if(!automatic){const failure=friendlyEbayError(readableError(reason,'eBay店铺目录同步失败'));setEbayError(failure.text);setEbayErrorDetail({text:failure.text,detail:failure.detail});setEbayErrorActionFor(failure.text);setEbayErrorAction({label:'重试',run:()=>void syncStoreCategories(store)})}}finally{setCategorySyncing(false)}}
  const directoryProductCategories=categoryWorkspace.categories.filter(item=>item.status==='ACTIVE'&&item.listingCount>0)
  const openDirectoryProductSync=async()=>{
    if(!activeStore||!directoryProductCategories.length)return
    setDirectoryProductCategoryIds(directoryProductCategories.map(item=>item.categoryId))
    setDirectoryProductSyncResult(null)
    setDirectoryProductStoreUrl(activeStore.publicStoreUrl||'')
    setDirectoryProductSyncPhase('')
    setDirectoryProductSyncError('')
    setDirectoryProductSyncProgress(null)
    setDirectoryProductSyncPaused(false)
    setEbayError('')
    const [,runs,pending]=await Promise.all([window.desktop.browser.hide(),window.desktop.ebay.productSyncRuns(activeStore.id),window.desktop.ebay.pendingDirectorySync(activeStore.id)])
    setDirectoryProductSyncRuns(runs)
    setDirectoryProductSyncCheckpoint(pending)
    setDirectoryProductSyncOpen(true)
    setDirectoryProductSyncDirection('DOWNLOAD')
    void window.desktop.ebay.uploadLedger(activeStore.id).then(rows=>setDirectoryLedgerCount(rows.length)).catch(()=>setDirectoryLedgerCount(0))
  }
  const closeDirectoryProductSync=async()=>{
    if(directoryProductSyncing)return
    setDirectoryProductSyncOpen(false)
    if(activeTab==='browser'&&activeStore)await window.desktop.browser.show('web',ebayOwnTabId.current)
  }
  const confirmDirectoryProductUpload=async()=>{
    if(!activeStore)return
    const ledgerCount=await window.desktop.ebay.uploadLedger(activeStore.id).then(rows=>rows.length).catch(()=>directoryLedgerCount)
    if(!window.confirm(buildEbayLibraryProductSyncConfirmMessage({storeName:activeStore.name,direction:'UPLOAD',categoryCount:0,ledgerCount})))return
    setDirectoryProductSyncOpen(false)
    setActiveTab('publish')
  }
  const syncDirectoryProducts=async(mode:'NEW'|'RESUME'='NEW',categoryIds=directoryProductCategoryIds)=>{
    if(!activeStore||directoryProductSyncing||!categoryIds.length)return
    const ledgerCount=await window.desktop.ebay.uploadLedger(activeStore.id).then(rows=>rows.length).catch(()=>directoryLedgerCount)
    if(!window.confirm(buildEbayLibraryProductSyncConfirmMessage({storeName:activeStore.name,direction:'DOWNLOAD',categoryCount:categoryIds.length,ledgerCount})))return
    setDirectoryProductSyncing(true);setDirectoryProductSyncError('');setDirectoryProductSyncPhase('正在检查登录会话并自动定位店铺主页…');setEbayError('')
    try {
      const result=await window.desktop.ebay.syncDirectoryProducts({storeId:activeStore.id,categoryIds,publicStoreUrl:directoryProductStoreUrl.trim()||undefined,resumeTaskId:mode==='RESUME'?directoryProductSyncCheckpoint?.taskId:undefined,restart:mode==='NEW'})
      setDirectoryProductSyncResult(result)
      setDirectoryProductStoreUrl(result.publicStoreUrl)
      setDirectoryProductSyncPhase('同步完成')
      setDirectoryProductSyncCheckpoint(result.failedCategoryIds.length?await window.desktop.ebay.pendingDirectorySync(activeStore.id):undefined)
      const [nextListings,runs]=await Promise.all([window.desktop.ebay.listings(activeStore.id),window.desktop.ebay.productSyncRuns(activeStore.id)])
      setListings(nextListings)
      setDirectoryProductSyncRuns(runs)
      await refreshStores()
      setNotice(`目录增量同步完成：新增 ${result.imported}、更新 ${result.updated}、重新上架 ${result.reactivated}、下架 ${result.ended}、未变化 ${result.unchanged}${result.protectedOptimizations?`，已保护 ${result.protectedOptimizations} 个 AI 优化版本`:''}${result.failed?`，${result.failed} 个目录需重试`:''}。`)
    } catch(reason) {
      const message=readableError(reason,'按目录同步 eBay 商品失败')
      setDirectoryProductSyncError(message)
      setDirectoryProductSyncPhase('')
      setDirectoryProductSyncCheckpoint(await window.desktop.ebay.pendingDirectorySync(activeStore.id))
    } finally { setDirectoryProductSyncing(false) }
  }
  const controlDirectoryProductSync=async(action:'PAUSE'|'RESUME'|'CANCEL')=>{
    if(!activeStore)return
    try{await window.desktop.ebay.controlDirectorySync(activeStore.id,action);setDirectoryProductSyncPaused(action==='PAUSE');if(action==='CANCEL')setDirectoryProductSyncPhase('正在安全取消任务…')}
    catch(reason){setDirectoryProductSyncError(readableError(reason,'同步任务控制失败'))}
  }
  useEffect(()=>{if(activeTab!=='browser'||!activeStore||ebayLogin?.status!=='ONLINE'||ebayCategoryAutoChecked.current.has(activeStore.id))return;const last=categoryWorkspace.lastSync?.syncedAt;const stale=!last||Date.now()-Date.parse(last)>24*60*60_000;if(!stale)return;ebayCategoryAutoChecked.current.add(activeStore.id);void syncStoreCategories(activeStore,true)},[activeStore?.id,activeTab,ebayLogin?.status,categoryWorkspace.lastSync?.syncedAt])
  const activeCategoryIds=new Set(categoryWorkspace.categories.map(item=>item.categoryId))
  const selectedCategoryIds=(()=>{if(!activeCategoryIds.has(selectedCategoryId))return new Set<string>();const ids=new Set([selectedCategoryId]);let changed=true;while(changed){changed=false;for(const item of categoryWorkspace.categories)if(ids.has(item.parentCategoryId)&&!ids.has(item.categoryId)){ids.add(item.categoryId);changed=true}}return ids})()
  const categoryMatches=(item:EbayListing)=>{
    if(selectedCategoryId==='ALL')return true
    if(selectedCategoryId==='UNCLASSIFIED')return !activeCategoryIds.has(item.categoryId)
    if(selectedCategoryId==='MISSING_IMAGE')return !item.imageUrl
    return selectedCategoryIds.has(item.categoryId)
  }
  useEffect(()=>{
    if(!storeScope||activeTab!=='library'){setLibraryAppScope({itemIds:[],skus:[]});return}
    let cancelled=false
    void window.desktop.ebay.uploadLedger(storeScope).then(rows=>{if(!cancelled)setLibraryAppScope(buildEbayAppScope(rows))}).catch(()=>{if(!cancelled)setLibraryAppScope({itemIds:[],skus:[]})})
    return()=>{cancelled=true}
  },[storeScope,activeTab])
  useEffect(()=>{setLibrarySourceFilter('ALL')},[storeScope])
  const isLibraryAppUpload=(item:EbayListing)=>isEbayListingInAppScope(item,libraryAppScope)
  const appUploadListingCount=listings.filter(isLibraryAppUpload).length
  const platformDownloadListingCount=listings.length-appUploadListingCount
  const librarySourceMatches=(item:EbayListing)=>librarySourceFilter==='ALL'||(librarySourceFilter==='APP_UPLOAD'?isLibraryAppUpload(item):!isLibraryAppUpload(item))
  const visibleListings=listings.filter(item=>categoryMatches(item)&&librarySourceMatches(item)&&(!search.trim()||[item.title,item.sku,item.listingId].some(value=>value.toLowerCase().includes(search.trim().toLowerCase()))))
  const { page: libraryPage, pageSize: libraryPageSize, setPage: setLibraryPage, setPageSize: setLibraryPageSize, paginate: paginateLibraryItems } = useListPagination(EBAY_LIBRARY_PAGE_SIZE_STORAGE_KEY, [storeScope, activeTab, selectedCategoryId, librarySourceFilter, search])
  const libraryPageSlice=paginateLibraryItems(visibleListings)
  const pagedLibraryListings=libraryPageSlice.items
  const libraryPaginationBar=<ListPaginationBar slice={libraryPageSlice} onPageChange={setLibraryPage} onPageSizeChange={setLibraryPageSize} ariaLabel="线上产品分页" scrollTargetRef={librarySectionRef}/>
  const localSectionRef=useRef<HTMLElement|null>(null)
  const premiumSectionRef=useRef<HTMLElement|null>(null)
  const scheduleSectionRef=useRef<HTMLElement|null>(null)
  // 已进优品仓库（存在同 listingId 优品草稿）的产品不再列本地产品环节；与优品仓库的反向排除同口径，仅过滤展示、不动 localProducts state
  const localStageProducts=localProducts.filter(product=>!optimizationDrafts.some(draft=>!draft.returnedAt&&draft.listing.listingId===product.listingId))
  const localListings=localStageProducts.map(product=>product.snapshot.sourceListing)
  const localCategoryMatches=(product:EbayLocalProduct)=>{
    if(selectedCategoryId==='MISSING_IMAGE')return !product.snapshot.media.some(media=>media.downloadStatus==='DOWNLOADED')
    return categoryMatches(product.snapshot.sourceListing)
  }
  const visibleLocalProducts=localStageProducts.filter(product=>localCategoryMatches(product)&&(!search.trim()||[product.title,product.listingId,product.snapshot.sourceListing.sku].some(value=>value.toLowerCase().includes(search.trim().toLowerCase()))))
  const unclassifiedCount=listings.filter(item=>!activeCategoryIds.has(item.categoryId)).length
  const imageIssues=listings.filter(item=>!item.imageUrl).length
  const selectedLocalProduct=localProducts.find(item=>item.id===selectedLocalProductId)||(premiumRestoreCarrier&&selectedLocalProductId===premiumRestoreCarrier.id?premiumRestoreCarrier:undefined)
  const localEditorProduct=localProducts.find(item=>item.id===localEditorProductId)
  const selectedListing=selectedLocalProduct?.snapshot.sourceListing
  useEffect(()=>{if(activeTab!=='optimize')setPremiumRestoreCarrier(null)},[activeTab])
  const selectedTitleVerifiedFacts=[
    ...(selectedListing?.itemSpecifics||[]).flatMap(item=>[item.name,item.value]),
    selectedLocalProduct?.snapshot.details.descriptionText||''
  ].filter(value=>Boolean(value.trim()))
  // 原标优化的审计词表必须与生成所用事实同源（服务器下载页），本地快照为空时不得误判未核实
  const titleAuditVerifiedFacts=titleSourceTab==='ORIGINAL_FACTS'&&titleResult?.facts
    ?[titleResult.facts.description,...titleResult.facts.specifics.flatMap(item=>[item.name,item.value])].filter(value=>Boolean(value.trim()))
    :selectedTitleVerifiedFacts
  useEffect(()=>{setProfitAssumptions(readEbayProfitAssumptions(selectedLocalProduct?.id||''))},[selectedLocalProduct?.id])
  useEffect(()=>{
    const decision=readEbayCompetitivePricingDecision(selectedLocalProduct?.id||'')
    setSavedPricingDecision(decision)
    setSelectedPricingStrategy(decision?.strategy||'BALANCED')
  },[selectedLocalProduct?.id])
  const selectedSaleCurrency=(selectedLocalProduct?.snapshot.details.currency||selectedListing?.currency||'USD').toUpperCase()
  const selectedSalePrice=ebayMoneyNumber(selectedLocalProduct?.snapshot.details.price||selectedListing?.price)
  // 「02 选择原图」的「查看页面」与本地产品卡同口径：PALLET- 前缀反查货盘下载图文档案，无 DOWNLOADED 档案时不渲染按钮
  const selectedPalletWpId=palletWarehouseIdFromListingId(selectedLocalProduct?.listingId||'')
  const selectedPalletItem=selectedPalletWpId?localPalletByWp[selectedPalletWpId]:undefined
  const selectedPalletDownload=selectedPalletWpId?localDownloadsByWp[selectedPalletWpId]:undefined
  const selectedPalletDownloadable=isSupplyDownloadOpenable(selectedPalletDownload)
  const selectedPalletCategoryText=selectedPalletItem?buildEbayCategorySearchText([
    selectedPalletItem.category?`${selectedPalletItem.category} / ${selectedPalletItem.subcategory||'—'} / ${selectedPalletItem.tertiaryCategory||'—'}`:'',
    selectedPalletItem.sourceCategory?`${selectedPalletItem.sourceCategory} / ${selectedPalletItem.sourceSubcategory||''}`:''
  ]):''
  const selectedCategorySearchTexts=[selectedListing?.categoryName||'',selectedLocalProduct?.categoryName||'',selectedPalletCategoryText]
  // 采用「建议销售价」后按覆盖价核算，未采用时按本地快照售价
  const effectiveSalePrice=profitAssumptions.salePriceOverride??selectedSalePrice
  const saleRevenueCny=selectedSaleCurrency==='CNY'?effectiveSalePrice:effectiveSalePrice*profitAssumptions.exchangeRate
  const categoryFeeRule=ebayCategoryFeeRule(selectedCategorySearchTexts,effectiveSalePrice)
  const effectivePlatformFeeRate=profitAssumptions.platformFeeMode==='CATEGORY_RULE'?categoryFeeRule.rate:Math.max(0,profitAssumptions.platformFeeRate)
  const automaticFixedFeeCny=(effectiveSalePrice>0&&effectiveSalePrice<=10?0.3:0.4)*profitAssumptions.exchangeRate
  const effectivePlatformFixedFeeCny=profitAssumptions.platformFeeMode==='CATEGORY_RULE'?automaticFixedFeeCny:Math.max(0,profitAssumptions.platformFixedFeeCny)
  // 与后台结算页同口径：计费基数 = 销售额 + 代收销售税，成交费与国际运费都按基数逐行计提
  const feeBaseMultiplier=1+Math.max(0,profitAssumptions.salesTaxRate)/100
  const platformFeeBreakdownCny=ebayPlatformFeeBreakdown({salePrice:saleRevenueCny,salesTaxRate:profitAssumptions.salesTaxRate,finalValueFeeRate:effectivePlatformFeeRate,internationalShippingRate:profitAssumptions.internationalShippingRate,fixedFee:effectivePlatformFixedFeeCny})
  const internationalShippingFeeCny=platformFeeBreakdownCny.internationalShippingFee
  const promotionFeeCny=saleRevenueCny*Math.max(0,profitAssumptions.promotionFeeRate)/100
  const returnLossCny=saleRevenueCny*Math.max(0,profitAssumptions.returnLossRate)/100
  // 采购与物流按美元录入，进公式前按核算汇率折算为人民币（同样四舍五入到分，与旧人民币口径数值等价）
  const purchaseCostCny=Math.round(profitAssumptions.purchaseCostUsd*Math.max(0,profitAssumptions.exchangeRate)*100)/100
  const logisticsCostCny=Math.round(profitAssumptions.logisticsCostUsd*Math.max(0,profitAssumptions.exchangeRate)*100)/100
  const fixedOperatingCostCny=[
    purchaseCostCny,
    logisticsCostCny,
    profitAssumptions.packagingCostCny,
    profitAssumptions.fulfillmentCostCny,
    profitAssumptions.otherCostCny,
    effectivePlatformFixedFeeCny
  ].reduce((total,value)=>total+Math.max(0,value),0)
  const variableCostRate=[
    effectivePlatformFeeRate*feeBaseMultiplier,
    profitAssumptions.internationalShippingRate*feeBaseMultiplier,
    profitAssumptions.promotionFeeRate,
    profitAssumptions.returnLossRate
  ].reduce((total,value)=>total+Math.max(0,value),0)/100
  const totalCostCny=fixedOperatingCostCny+saleRevenueCny*variableCostRate
  const estimatedProfitCny=saleRevenueCny-totalCostCny
  const estimatedProfitMargin=saleRevenueCny>0?estimatedProfitCny/saleRevenueCny*100:0
  const breakEvenDenominator=1-variableCostRate
  const targetMarginDenominator=breakEvenDenominator-Math.max(0,profitAssumptions.targetMarginRate)/100
  const breakEvenRevenueCny=breakEvenDenominator>0?fixedOperatingCostCny/breakEvenDenominator:0
  const targetRevenueCny=targetMarginDenominator>0?fixedOperatingCostCny/targetMarginDenominator:0
  const priceCurrencyFactor=selectedSaleCurrency==='CNY'?1:Math.max(0,profitAssumptions.exchangeRate)
  const breakEvenSalePrice=priceCurrencyFactor>0?breakEvenRevenueCny/priceCurrencyFactor:0
  const targetSalePrice=priceCurrencyFactor>0?targetRevenueCny/priceCurrencyFactor:0
  // eBay 后台对账（美元）：与结算页逐格核对用，不参与利润公式
  const salePriceUsd=selectedSaleCurrency==='CNY'?effectiveSalePrice/Math.max(0.0001,profitAssumptions.exchangeRate):effectiveSalePrice
  const ebaySettlement=ebayPlatformFeeBreakdown({salePrice:salePriceUsd,salesTaxRate:profitAssumptions.salesTaxRate,finalValueFeeRate:effectivePlatformFeeRate,internationalShippingRate:profitAssumptions.internationalShippingRate,fixedFee:effectiveSalePrice>0&&effectiveSalePrice<=10?0.3:0.4})
  const profitReady=effectiveSalePrice>0&&priceCurrencyFactor>0&&profitAssumptions.purchaseCostUsd>0
  const pricingReady=priceCurrencyFactor>0&&profitAssumptions.purchaseCostUsd>0&&breakEvenDenominator>0&&targetMarginDenominator>0
  const [ebayOfflineBanner,setEbayOfflineBanner]=useState('')
  const [ebayStoreKeyWarning,setEbayStoreKeyWarning]=useState('')
  const reloadStoreDataRef=useRef<()=>Promise<void>>(async()=>{})
  const selectedLocalProductRef=useRef(selectedLocalProduct);selectedLocalProductRef.current=selectedLocalProduct
  const listingSyncAppliedRef=useRef<{image:Record<string,string>;profit:Record<string,string>}>({image:{},profit:{}})
  const profitPushTimersRef=useRef<Record<string,number>>({})
  const scheduleProfitCloudSync=(product:EbayLocalProduct|undefined,next:EbayProfitAssumptions)=>{
    if(!product?.listingId)return
    const listingId=product.listingId
    window.clearTimeout(profitPushTimersRef.current[listingId])
    profitPushTimersRef.current[listingId]=window.setTimeout(()=>{
      window.desktop.ebay.saveListingSyncState({storeId:product.storeId,listingId,profitAssumptions:next}).then(saved=>{
        if(saved?.updatedAt)listingSyncAppliedRef.current.profit[listingId]=saved.updatedAt
      }).catch(()=>undefined)
    },800)
  }
  const pullListingSyncStates=async(targetStoreId:string)=>{
    if(!targetStoreId)return
    const rows=await window.desktop.ebay.listingSyncStates(targetStoreId).catch(()=>[])
    for(const row of rows||[]){
      const lp=localProductsRef.current.find(item=>item.listingId===row.listingId&&item.storeId===row.storeId)||localProductsRef.current.find(item=>item.listingId===row.listingId)
      const merged=mergeEbayListingSyncStateToLocal({
        remote:row,
        localImageRaw:localStorage.getItem(`ebay-image-simplified:v1:${row.listingId}`),
        localProfitRaw:lp?JSON.stringify(readEbayProfitAssumptions(lp.id)):null,
        lastImageAt:listingSyncAppliedRef.current.image[row.listingId],
        lastProfitAt:listingSyncAppliedRef.current.profit[row.listingId]
      })
      if(merged.applyImage&&merged.imageNext){
        try{localStorage.setItem(`ebay-image-simplified:v1:${row.listingId}`,JSON.stringify(merged.imageNext))}catch{}
        listingSyncAppliedRef.current.image[row.listingId]=row.updatedAt
      }
      if(merged.applyProfit&&merged.profitNext){
        if(lp){
          saveEbayProfitAssumptions(lp.id,merged.profitNext as unknown as EbayProfitAssumptions)
          if(selectedLocalProductRef.current?.id===lp.id)setProfitAssumptions(readEbayProfitAssumptions(lp.id))
        }
        listingSyncAppliedRef.current.profit[row.listingId]=row.updatedAt
      }
    }
  }
  useEffect(()=>{
    reloadStoreDataRef.current=async()=>{
      if(!storeScope)return
      const [nextListings,nextProducts,nextCategory,nextDrafts]=await Promise.all([
        window.desktop.ebay.listings(storeScope),
        window.desktop.ebay.localProducts(storeScope),
        window.desktop.ebay.categoryWorkspace(storeScope),
        window.desktop.ebay.optimizationDrafts(storeScope)
      ])
      setListings(nextListings);setLocalProducts(nextProducts);setCategoryWorkspace(nextCategory);setOptimizationDrafts(nextDrafts)
    }
  },[storeScope])
  useEffect(()=>{
    if(!storeScope){setEbayOfflineBanner('');setEbayStoreKeyWarning('');return}
    let alive=true
    let wasOffline=false
    const refreshStatus=async()=>{
      try{
        const status=await window.desktop.ebay.cloudSyncStatus()
        if(!alive)return
        setEbayOfflineBanner(status.online?'':(status.message||formatEbayOfflineBanner(status.lastSyncAt)))
        setEbayStoreKeyWarning(status.warnings.includes(EBAY_STORE_KEY_MISSING_MESSAGE)?EBAY_STORE_KEY_MISSING_MESSAGE:'')
        if(wasOffline&&status.online)await reloadStoreDataRef.current()
        wasOffline=!status.online
      }catch{}
    }
    void refreshStatus()
    void pullListingSyncStates(storeScope)
    const timer=window.setInterval(()=>{void refreshStatus();void pullListingSyncStates(storeScope)},15000)
    const onOnline=()=>{void refreshStatus();void reloadStoreDataRef.current().catch(()=>undefined);void pullListingSyncStates(storeScope)}
    window.addEventListener('online',onOnline)
    return ()=>{alive=false;window.clearInterval(timer);window.removeEventListener('online',onOnline)}
  },[storeScope])
  const updateProfitAssumption=(field:EbayNumericProfitField,value:string)=>{
    const numeric=Math.max(0,Number(value)||0)
    setProfitAssumptions(current=>{const next={...current,[field]:numeric,...(field==='salesTaxRate'?{salesTaxRateTouched:true}:{})};saveEbayProfitAssumptions(selectedLocalProduct?.id||'',next);scheduleProfitCloudSync(selectedLocalProduct,next);return next})
  }
  const updateSalesTaxJurisdiction=(code:string)=>{
    setProfitAssumptions(current=>{
      const tableRate=usSalesTaxCombinedRate(code)
      const next:EbayProfitAssumptions={...current,salesTaxJurisdiction:code,salesTaxRateTouched:false,...(tableRate!==null?{salesTaxRate:tableRate}:{})}
      saveEbayProfitAssumptions(selectedLocalProduct?.id||'',next)
      scheduleProfitCloudSync(selectedLocalProduct,next)
      return next
    })
  }
  const updateProfitFeeMode=(platformFeeMode:EbayProfitFeeMode)=>{
    setProfitAssumptions(current=>{const next={...current,platformFeeMode};saveEbayProfitAssumptions(selectedLocalProduct?.id||'',next);scheduleProfitCloudSync(selectedLocalProduct,next);return next})
  }
  const setSalePriceOverride=(override:number|null)=>{
    setProfitAssumptions(current=>{const next={...current,salePriceOverride:override,salePriceConfirmed:true};saveEbayProfitAssumptions(selectedLocalProduct?.id||'',next);scheduleProfitCloudSync(selectedLocalProduct,next);return next})
  }
  const researchQuerySuggestion=selectedListing?ebayResearchQuerySuggestion(selectedListing):{query:'',source:'CATEGORY' as const}
  const [videoBackfilling,setVideoBackfilling]=useState(false)
  // 成本要素自动填充：汇率复用主进程 ai-employee:cny-usd-rate（1 小时缓存），采购/物流取自本产品货盘与下载档案，填充一次后不再覆盖手改
  const [palletFxRate,setPalletFxRate]=useState<{cnyPerUsd:number;fetchedAt:string;source:string}|null>(null)
  const [palletFxError,setPalletFxError]=useState('')
  const [palletFxLoading,setPalletFxLoading]=useState(false)
  const [costAutoFillNotice,setCostAutoFillNotice]=useState('')
  const [costRefilling,setCostRefilling]=useState(false)
  const refreshPalletFxRate=useCallback(async():Promise<{cnyPerUsd:number;fetchedAt:string}|null>=>{
    setPalletFxLoading(true)
    const failure='最新汇率暂时取不到（汇率服务或网络未响应），核算汇率保持原值，可点「重试取最新汇率」再来一次。'
    try{
      const rate=await window.desktop.aiEmployee.cnyUsdRate()
      const usdPerCny=Number(rate?.usdPerCny)
      if(!Number.isFinite(usdPerCny)||usdPerCny<=0){setPalletFxError(failure);return null}
      const snapshot={cnyPerUsd:Math.round(10000/usdPerCny)/10000,fetchedAt:String(rate?.fetchedAt||'')}
      setPalletFxRate({...snapshot,source:String(rate?.source||'')})
      setPalletFxError('')
      return snapshot
    }catch{
      setPalletFxError(failure)
      return null
    }finally{
      setPalletFxLoading(false)
    }
  },[])
  const autoFillPricingCosts=useCallback(async(force:boolean,rateSnapshot?:{cnyPerUsd:number;fetchedAt:string}|null)=>{
    const product=selectedLocalProduct
    if(!product)return
    const stored=readEbayProfitAssumptions(product.id)
    if(!force&&stored.autoFill)return
    const snapshot=rateSnapshot!==undefined?rateSnapshot:(palletFxRate||await refreshPalletFxRate())
    const rate=snapshot?.cnyPerUsd||0
    const derived=deriveEbayCostAutoFill({
      priceText:selectedPalletItem?.priceText,
      estimatedTotal:selectedPalletDownload?.estimatedTotal,
      shippingFeeText:selectedPalletItem?.shippingFeeText,
      cnyPerUsd:rate
    })
    if(!derived.purchaseUsd&&!derived.logisticsUsd){
      setCostAutoFillNotice(derived.warnings.join(''))
      return
    }
    const feeRule=ebayCategoryFeeRule(selectedCategorySearchTexts,effectiveSalePrice)
    const next:EbayProfitAssumptions={
      ...stored,
      exchangeRate:rate<=0?stored.exchangeRate:rate,
      purchaseCostUsd:derived.purchaseUsd||stored.purchaseCostUsd,
      logisticsCostUsd:derived.logisticsUsd||stored.logisticsCostUsd,
      promotionFeeRate:stored.promotionFeeRate===legacyEbayProfitPromotionFeeRate?defaultEbayProfitAssumptions.promotionFeeRate:stored.promotionFeeRate,
      targetMarginRate:stored.targetMarginRate===legacyEbayProfitTargetMarginRate?defaultEbayProfitAssumptions.targetMarginRate:stored.targetMarginRate,
      autoFill:{
        at:new Date().toISOString(),
        cnyPerUsd:rate,
        rateFetchedAt:snapshot?.fetchedAt||'',
        purchaseUsd:derived.purchaseUsd,
        purchaseSource:derived.purchaseSource,
        logisticsUsd:derived.logisticsUsd,
        logisticsSource:derived.logisticsSource,
        feeLabel:feeRule.label
      }
    }
    saveEbayProfitAssumptions(product.id,next)
    scheduleProfitCloudSync(product,next)
    setProfitAssumptions(next)
    setCostAutoFillNotice([
      `已按本产品数据自动填充：采购成本 $${next.purchaseCostUsd.toFixed(2)}、物流成本 $${next.logisticsCostUsd.toFixed(2)}、核算汇率 ${next.exchangeRate.toFixed(4)}、eBay 成交费率 ${stored.platformFeeMode==='MANUAL'?`${next.platformFeeRate}%（手动档）`:`${feeRule.rate}%`}、推广成交佣金 ${next.promotionFeeRate}%、目标毛利率 ${next.targetMarginRate}%。`,
      ...derived.warnings
    ].join(''))
  },[selectedLocalProduct?.id,selectedPalletItem?.priceText,selectedPalletItem?.shippingFeeText,selectedPalletDownload?.estimatedTotal,selectedCategorySearchTexts.join('|'),effectiveSalePrice,selectedSaleCurrency,palletFxRate,refreshPalletFxRate])
  useEffect(()=>{
    if(optimizeMode!=='pricing'||!selectedLocalProduct)return
    void autoFillPricingCosts(false)
  },[optimizeMode,selectedLocalProduct?.id,palletFxRate,autoFillPricingCosts])
  useEffect(()=>{setCostAutoFillNotice('')},[selectedLocalProduct?.id])
  const refillPricingCosts=async()=>{
    setCostRefilling(true)
    try{
      await autoFillPricingCosts(true,await refreshPalletFxRate())
    } finally{ setCostRefilling(false) }
  }
  const autoFilledCny=(usd:number)=>Math.round(usd*(profitAssumptions.autoFill?.cnyPerUsd||profitAssumptions.exchangeRate)*100)/100
  const rateTakenAtText=profitAssumptions.autoFill?.rateFetchedAt?new Date(profitAssumptions.autoFill.rateFetchedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):''
  const salesTaxTableRate=usSalesTaxCombinedRate(profitAssumptions.salesTaxJurisdiction)
  const salesTaxJurisdictionLabel=usSalesTaxLabel(profitAssumptions.salesTaxJurisdiction)
  const costAutoFillSummary=profitAssumptions.autoFill?`成本要素已按本产品数据取值${rateTakenAtText?`（汇率取自 ${rateTakenAtText}）`:''}，手改不会被自动覆盖；需要重新取值可点「按产品数据重新填充」。`:''
  const backfillPalletVideos=useCallback(async()=>{
    const wpId=selectedPalletWpId
    if(!wpId||videoBackfilling)return
    setVideoBackfilling(true)
    try{
      const record=await runWithSessionRetry(token=>window.desktop.warehouses.download(sessionOrgId,wpId,token))
      const list=await window.desktop.warehouses.downloads()
      setLocalDownloadsByWp(Object.fromEntries(list.map(item=>[item.warehouseProductId,item])))
      setDownloadToast(record.videoAssets&&record.videoAssets.length?{kind:'success',message:`视频资产已补齐：${record.videoAssets.length} 个产品视频`}:{kind:'warning',message:'重新下载完成，但源站与产品页均未检测到视频'})
    }catch(reason){
      setDownloadToast({kind:'error',message:reason instanceof Error?reason.message:'补视频失败'})
    }finally{
      setVideoBackfilling(false)
    }
  },[selectedPalletWpId,videoBackfilling])
  const selectedDownloadedMedia=selectedLocalProduct?.snapshot.media.filter(media=>media.downloadStatus==='DOWNLOADED'&&Boolean(media.localPath))||[]
  // 建立远程URL到本地尺寸的映射（用于过滤小图）
  const remoteUrlToSizeMap=new Map<string,{width:number;height:number}>(
    (selectedLocalProduct?.snapshot.media||[]).map(media=>[media.remoteUrl,{width:media.width,height:media.height}])
  )
  // 原图转存地址映射按商品即时重读：换商品时在提交前就换成该商品的映射，避免上一商品的映射串到当前商品
  const [storedSourceUrls,setStoredSourceUrls]=useState<Record<string,string>>({})
  const [storedSourceUrlsListingId,setStoredSourceUrlsListingId]=useState('')
  if(storedSourceUrlsListingId!==(selectedListing?.listingId||'')){
    setStoredSourceUrlsListingId(selectedListing?.listingId||'')
    setStoredSourceUrls(selectedListing?readEbayStoredSourceUrls(selectedListing.listingId):{})
  }
  const remapStoredSourceUrl=(url:string)=>storedSourceUrls[url]||url
  const selectedSourceImagesRaw=selectedListing?[...(selectedListing.imageUrls||[]).map(remapStoredSourceUrl),remapStoredSourceUrl(selectedListing.imageUrl)].filter((value,index,array)=>value&&array.indexOf(value)===index):[]
  const deadSourceUrlSet=new Set(deadSourceUrls)
  // 过滤掉尺寸过小的图片（最长边<500px）：URL 声明尺寸优先（尺寸表记的是原图尺寸），保持与「查看页面」口径一致
  const selectedSourceImages=selectedSourceImagesRaw.filter(url=>{
    if(deadSourceUrlSet.has(url))return false // 地址已失效且本机无字节的原图不进最终图集
    const size=declaredRemoteImageSize(url)||remoteUrlToSizeMap.get(url)
    if(!size||Math.max(size.width,size.height)<=0)return true // 无尺寸信息或 FAILED 媒体的 0 值尺寸视为未知，保留（0×0 不是「已知过小」）
    return Math.max(size.width,size.height)>=500
  })
  const selectedSourceImagesKey=selectedSourceImages.join('|')
  const selectedSourceImagesRawKey=selectedSourceImagesRaw.join('|')
  const ebayImageTouchedUrls=selectedListing?readEbayImageSourceTouched(selectedListing.listingId):new Set<string>()
  const curatedImageSourceEntries=selectedSourceImages.map((url,index)=>{
    const defaultEnabled=true
    const entry=imageSourceCuration[url]
    const role=entry&&ebayImageSourceRoles.includes(entry.role)?entry.role:(index===0?'HERO':defaultEnabled?'DETAIL':'UNUSED')
    return {url,originalIndex:index,enabled:role==='UNUSED'?false:(entry?.enabled??defaultEnabled),role,roleSource:(ebayImageTouchedUrls.has(url)?'manual':'auto') as 'manual'|'auto'}
  })
  // 严格闸门：只有点击“确定”提交过的原图才进入生成选择区（confirmedSourceSelection 为 null 表示从未确定，返回空）
  const activeImageSourceEntries=curatedImageSourceEntries.filter(entry=>confirmedSourceSelection!==null&&confirmedSourceSelection.includes(entry.url))
  const activeImageSourceImages=activeImageSourceEntries.map(entry=>entry.url)
  const selectedSourceImage=selectedReferenceUrls.find(url=>activeImageSourceImages.includes(url))||activeImageSourceImages[0]||''
  const selectedLocalMedia=selectedLocalProduct?.snapshot.media.find(media=>media.downloadStatus==='DOWNLOADED')
  const selectedLocalPreview=selectedLocalProduct?ebayLocalMediaUrl(selectedLocalMedia?.localPath||'',selectedLocalMedia?.remoteUrl||selectedLocalProduct.snapshot.sourceListing.imageUrl||selectedSourceImages[0]||''):''
  const selectedOriginalTitleVerified=Boolean(selectedListing&&(selectedListing.originalTitleVerified||selectedLocalProduct)&&(selectedListing.originalTitle?.trim()||selectedListing.title.trim()))
  const selectedOriginalTitle=selectedOriginalTitleVerified?(selectedListing?.originalTitle?.trim()||selectedListing?.title.trim()||''):''
  const selectedTranslatedTitle=selectedListing?.translatedTitle?.trim()||''
  const selectedTitleEnglish=selectedOriginalTitle||selectedListing?.title.trim()||''
  const selectedTitleChinese=selectedTranslatedTitle||literalTitleTranslation
  useEffect(()=>{
    if(!selectedListing){setImageSourceCuration({});setSelectedReferenceUrls([]);return}
    setImageSourceCuration(normalizeEbayImageSourceCuration(selectedSourceImages,readEbayImageSourceCuration(selectedListing.listingId)))
    // 商品切换时恢复该商品已保存的参考图勾选，剔除已不在原图列表中的 URL
    setSelectedReferenceUrls(readEbayImageReferenceSelection(selectedListing.listingId).filter(url=>selectedSourceImages.includes(url)))
  },[selectedListing?.listingId,selectedSourceImagesKey])
  useEffect(()=>{
    if(!selectedListing||!selectedTitleEnglish){setLiteralTitleTranslation('');return}
    const storageKey=ebayTitleZhKey(selectedListing.storeId,selectedListing.listingId)
    const stored=readScopedItem(localStorage,storageKey)?.trim()||''
    const existing=selectedTranslatedTitle||stored
    setLiteralTitleTranslation(existing)
    if(existing)return
    let cancelled=false
    void window.desktop.ebay.translateContent({segments:[{id:'TITLE',english:selectedTitleEnglish}]}).then(result=>{
      if(cancelled)return
      const chinese=result.segments[0]?.chinese.trim()||''
      if(!chinese||chinese===selectedTitleEnglish)return
      writeScopedItem(localStorage,storageKey,chinese)
      setLiteralTitleTranslation(chinese)
    }).catch(()=>undefined)
    return()=>{cancelled=true}
  },[selectedListing?.id,selectedTitleEnglish,selectedTranslatedTitle])
  useEffect(()=>{
    const variants=titleResult?.variants||[]
    const pendingTitles=pendingEbayTitleVariantTranslations(variants,titleVariantTranslations)
    if(!pendingTitles.length){setTitleVariantTranslationLoading(false);return}
    let cancelled=false
    const titleById=new Map(pendingTitles.map((variant,index)=>[`TITLE_VARIANT_${index}`,variant.title]))
    setTitleVariantTranslationLoading(true)
    void window.desktop.ebay.translateContent({segments:pendingTitles.map((variant,index)=>({id:`TITLE_VARIANT_${index}`,english:variant.title}))}).then(result=>{
      if(cancelled)return
      const translations:Record<string,string>={}
      result.segments.forEach(segment=>{
        const title=titleById.get(segment.id)
        const chinese=segment.chinese.trim()
        if(title&&chinese&&chinese!==title)translations[title]=chinese
      })
      if(Object.keys(translations).length)setTitleVariantTranslations(current=>({...current,...translations}))
    }).catch(()=>undefined).finally(()=>{if(!cancelled)setTitleVariantTranslationLoading(false)})
    return()=>{cancelled=true}
  },[titleResult,titleVariantTranslations])
  // 生成结果与中文直译按商品＋来源落库：中途退出流程后重进可直接恢复，不再重新付费生成
  const persistTitleStageDraft=(result:EbayTitleOptimizationResult,selected:string,translations:Record<string,string>)=>{
    if(!activeStore||!selectedListing)return
    // 方案与来源不符的结果一律不落库，避免把另一来源的方案固化成当前来源的草稿
    if(!ebayTitleVariantsMatchSource(titleSourceTab,result.variants))return
    const input:EbayTitleStageDraftInput={storeId:activeStore.id,listingId:selectedListing.listingId,source:titleSourceTab,fingerprint:buildEbayTitleStageDraftFingerprint({originalTitle:selectedOriginalTitle||selectedListing.title||'',source:titleSourceTab,researchSnapshotId:marketResearch?.id||''}),selectedTitle:selected,result,translations}
    void window.desktop.ebay.saveTitleStageDraft(input).catch(reason=>setEbayError(readableError(reason,'标题方案草稿保存失败：本次生成结果在退出后可能需要重新生成（会调用模型）；请稍后重试，或重新进入该商品再试一次。')))
  }
  useEffect(()=>{
    if(!activeStore||!selectedListing||!titleResult)return
    persistTitleStageDraft(titleResult,selectedTitle,titleVariantTranslations)
  },[activeStore?.id,selectedListing?.listingId,titleResult,selectedTitle,titleVariantTranslations,titleSourceTab,marketResearch?.id])
  const currentEnglishDescription=titleResult?.description||contentResult?.englishDescription||''
  const currentContentTranslation=contentResult?reconcileEbayContentTranslation(currentEnglishDescription,contentResult.translation):null
  const staleContentTranslationCount=currentContentTranslation?.segments.filter(segment=>segment.status!=='SYNCED').length||0
  const originalInfo=titleFactsPreview?.originalInfo
  const currentOriginalInfoTranslation=originalInfo?reconcileProductPageOriginalInfoTranslation(originalInfo,originalInfoTranslations[selectedListing?.listingId||'']||{model:'qwen-mt-flash',translatedAt:'',segments:[]}):null
  const staleOriginalInfoTranslationCount=currentOriginalInfoTranslation?.segments.filter(segment=>segment.status!=='SYNCED').length||0
  const originalInfoReadFailure=titleFactsPreview?.source==='NONE'?(titleFactsPreview.failure?describeEbayTitleFactsFailure(titleFactsPreview.failure):'最新本地详情暂时不可用，请重试读取。'):''
  const normalizedResearchQuery=normalizeEbayMarketQuery(researchQuery).toLowerCase()
  const marketResearchCurrent=Boolean(marketResearch&&selectedListing&&marketResearch.listingId===selectedListing.listingId&&normalizeEbayMarketQuery(marketResearch.query).toLowerCase()===normalizedResearchQuery&&marketResearch.periodDays===researchPeriod&&marketResearch.categoryId===selectedListing.categoryId&&(marketResearch.condition||'')===(selectedListing.condition||''))
  const selectedPricingFactTokens=ebayPricingTokens([
    selectedTitleEnglish,
    researchQuery,
    ...(selectedListing?.itemSpecifics||[]).filter(item=>/type|material|size|dimension|style|feature|color|shape/i.test(item.name)).flatMap(item=>[item.name,item.value])
  ].join(' '))
  const selectedPricingFactTokenSet=new Set(selectedPricingFactTokens)
  const marketComparableSamples=marketResearchCurrent&&marketResearch?marketResearch.samples.map(sample=>{
    const price=ebayMarketPriceNumber(sample.price)
    const currency=String(sample.currency||selectedSaleCurrency).toUpperCase()
    const sampleTokens=ebayPricingTokens(sample.title)
    const overlap=sampleTokens.filter(token=>selectedPricingFactTokenSet.has(token)).length
    return {...sample,price,currency,overlap}
  }).filter(sample=>sample.price>0&&sample.currency===selectedSaleCurrency&&sample.itemId!==selectedListing?.listingId&&(selectedPricingFactTokens.length===0||sample.overlap>0)):[]
  const marketComparablePrices=marketComparableSamples.map(sample=>sample.price).sort((a,b)=>a-b)
  const marketLow=ebayPercentile(marketComparablePrices,.25)
  const marketMedian=ebayPercentile(marketComparablePrices,.5)
  const marketHigh=ebayPercentile(marketComparablePrices,.75)
  const comparableReady=marketComparablePrices.length>=5
  const calculatePricingOutcome=(price:number)=>{
    const revenueCny=Math.max(0,price)*priceCurrencyFactor
    const totalCny=fixedOperatingCostCny+revenueCny*variableCostRate
    const profitCny=revenueCny-totalCny
    return {profitCny,marginRate:revenueCny>0?profitCny/revenueCny*100:0}
  }
  const pricingStrategies=[
    {id:'SELL_THROUGH' as const,label:'动销优先',price:Math.max(breakEvenSalePrice,ebayPercentile(marketComparablePrices,.35)),basis:'参考同款中低位价格，且不低于保本售价。'},
    {id:'BALANCED' as const,label:'平衡推荐',price:Math.max(breakEvenSalePrice,marketMedian),basis:'参考同款价格中位数，兼顾动销与利润。'},
    {id:'PROFIT' as const,label:'利润优先',price:Math.max(targetSalePrice,ebayPercentile(marketComparablePrices,.65)),basis:'参考同款中高位价格，且不低于目标毛利售价。'}
  ].map(item=>({...item,...calculatePricingOutcome(item.price)}))
  const selectedPricingOption=pricingStrategies.find(item=>item.id===selectedPricingStrategy)??pricingStrategies[1]
  const pricingMarketCeilingConflict=comparableReady&&breakEvenSalePrice>marketHigh
  const savedPricingDecisionCurrent=Boolean(savedPricingDecision&&marketResearch&&savedPricingDecision.researchSnapshotId===marketResearch.id&&savedPricingDecision.strategy===selectedPricingStrategy&&savedPricingDecision.currency===selectedSaleCurrency&&Math.abs(savedPricingDecision.recommendedPrice-selectedPricingOption.price)<.01)
  const saveCompetitivePricingDecision=()=>{
    if(!selectedLocalProduct||!marketResearch||!selectedPricingOption||!comparableReady||!pricingReady)return
    const decision:EbayCompetitivePricingDecision={researchSnapshotId:marketResearch.id,strategy:selectedPricingOption.id,recommendedPrice:Number(selectedPricingOption.price.toFixed(2)),currency:selectedSaleCurrency,comparableSampleCount:marketComparablePrices.length,marketLow:Number(marketLow.toFixed(2)),marketMedian:Number(marketMedian.toFixed(2)),marketHigh:Number(marketHigh.toFixed(2)),expectedProfitCny:Number(selectedPricingOption.profitCny.toFixed(2)),expectedMarginRate:Number(selectedPricingOption.marginRate.toFixed(2)),savedAt:new Date().toISOString()}
    saveEbayCompetitivePricingDecision(selectedLocalProduct.id,decision)
    setSavedPricingDecision(decision)
    setNotice(`已将${selectedPricingOption.label}售价保存到本地产品，不会修改 eBay。`)
  }
  const confirmedMarketTermStats=marketResearch?confirmedEbayMarketTerms(marketResearch):[]
  const confirmedMarketTerms=confirmedMarketTermStats.length
  const confirmedTermsForAudit=titleSourceTab==='ORIGINAL_FACTS'?[]:confirmedMarketTermStats
  const selectedTitleAudit=selectedTitle&&selectedOriginalTitle?auditEbayTitle(selectedTitle,selectedOriginalTitle,confirmedTermsForAudit,titleAuditVerifiedFacts,titleManualVerified[selectedTitle]||[]):null
  const titleDecisionSource=ebayTitleDecisionSource(titleDecision)
  const titleDecisionCurrent=Boolean(titleDecision&&titleDecisionSource===titleSourceTab&&titleDecision.selectedTitle===selectedTitle&&(titleDecisionSource==='ORIGINAL_FACTS'?Boolean(titleResult?.factsKey)&&titleDecision.factsKey===titleResult?.factsKey:Boolean(marketResearch)&&titleDecision.researchSnapshotId===marketResearch!.id))
  const visibleTitleVariants=(titleResult?.variants||[]).filter(variant=>EBAY_TITLE_SOURCE_VARIANT_IDS[titleSourceTab].includes(variant.id))
  const reviewMarketTermItems=marketResearch?[
    ...(marketResearch.coreVariants||[]).filter(item=>item.factStatus==='REVIEW').map(item=>({...item,kind:'VARIANT' as const}))
  ]:[]
  const reviewMarketTerms=reviewMarketTermItems.length
  const marketDecision=marketResearch?buildEbayMarketDecisionReport(marketResearch,marketResearchHistory):null
  // 市场词中文释义：优先用已落库的翻译，缺失才回落本地词典；词典也没有映射时不显示中文行，改由失败提示与重试入口承接
  const GLOSS_MAX_ATTEMPTS=3
  const GLOSS_RETRY_DELAY_MS=1500
  const glossDelay=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms))
  const researchQueryZh=marketResearch&&normalizeEbayMarketQuery(marketResearch.query).toLowerCase()===normalizedResearchQuery?marketResearch.queryZh||'':''
  const marketUnavailable=new Set((marketResearch?.zhUnavailable||[]).map(term=>term.toLowerCase()))
  const [researchQueryGlosses,setResearchQueryGlosses]=useState<Record<string,string>>({})
  const [researchQueryGlossTried,setResearchQueryGlossTried]=useState<ReadonlySet<string>>(new Set())
  const [queryGlossFailure,setQueryGlossFailure]=useState('')
  const [termsGlossFailure,setTermsGlossFailure]=useState('')
  const [glossRetryNonce,setGlossRetryNonce]=useState(0)
  const researchQueryGlossTriedRef=useRef(new Set<string>())
  const marketTermTranslationTried=useRef(new Set<string>())
  const researchQueryKey=normalizedResearchQuery
  const researchQueryGloss=researchQueryZh||researchQueryGlosses[researchQueryKey]||''
  const researchQueryGlossPending=Boolean(researchQueryKey)&&!researchQueryGloss&&!isEbayMarketTermNumericSpec(researchQuery)&&!marketUnavailable.has(researchQueryKey)&&!researchQueryGlossTried.has(`${activeStore?.id}:${selectedListing?.listingId}:${researchQueryKey}`)
  // 中文释义并入「核心商品词」标签行右侧，不再单独占一行：数据优化卡等模型释义回来再显示，原标优化卡不发起付费请求、有落库/缓存/词典释义就直接显示
  const queryGlossText=researchQuery.trim()?ebayMarketTermDisplayGloss(researchQuery,researchQueryGloss||undefined,marketUnavailable):null
  const marketQueryGlossChip=researchQueryGlossPending?null:queryGlossText?<small className="ebay-market-term-translation ebay-market-query-translation">中文：{queryGlossText}</small>:null
  const factsQueryGlossChip=queryGlossText?<small className="ebay-market-term-translation ebay-market-query-translation">中文：{queryGlossText}</small>:null
  useEffect(()=>{
    if(!activeStore||!selectedListing)return
    setResearchQueryGlosses(readEbayResearchQueryZhCache(activeStore.id,selectedListing.listingId))
  },[activeStore?.id,selectedListing?.listingId])
  useEffect(()=>{
    if(!activeStore||!selectedListing)return
    setTitleManualVerified(readEbayTitleManualVerify(activeStore.id,selectedListing.listingId))
  },[activeStore?.id,selectedListing?.listingId])
  // 输入词与已检索快照不一致时停稳 0.7s 自动补翻译：只读 IPC 不写快照，释义跨重启缓存；失败自动重试，仍失败给全文中文提示与重试入口
  useEffect(()=>{
    if(!activeStore||!selectedListing||!researchQueryKey)return
    if(titleSourceTab!=='MARKET')return
    // 当前输入词已有释义（落库/缓存/规格词/模型拒译）：清掉上一轮失败提示，避免释义已出还挂着失败横幅
    if(researchQueryGloss||isEbayMarketTermNumericSpec(researchQuery)||marketUnavailable.has(researchQueryKey)){setQueryGlossFailure('');return}
    const triedKey=`${activeStore.id}:${selectedListing.listingId}:${researchQueryKey}`
    if(researchQueryGlossTriedRef.current.has(triedKey))return
    const storeId=activeStore.id,listingId=selectedListing.listingId,term=normalizeEbayMarketQuery(researchQuery)
    let cancelled=false
    const requestQueryGloss=async()=>{
      for(let attempt=1;attempt<=GLOSS_MAX_ATTEMPTS;attempt+=1){
        if(cancelled)return
        let message=''
        try{
          const result=await window.desktop.ebay.translateMarketResearchGloss(storeId,listingId,[term])
          if(cancelled)return
          const zh=(result.translations[term]||'').trim()
          if(zh){
            setResearchQueryGlosses(current=>{const next={...current,[researchQueryKey]:zh};saveEbayResearchQueryZhCache(storeId,listingId,next);return next})
            setQueryGlossFailure('')
            return
          }
          // 模型判定该词无需翻译（品牌/型号等）：保留原文，不显示中文行，也不重复付费重译
          if(!result.failed){setQueryGlossFailure('');return}
          message=result.error||EBAY_GLOSS_FAILURE_UNKNOWN
        }catch(reason){
          if(cancelled)return
          message=describeEbayGlossFailure(reason)
        }
        if(attempt<GLOSS_MAX_ATTEMPTS){await glossDelay(GLOSS_RETRY_DELAY_MS*attempt);continue}
        setQueryGlossFailure(`核心商品词「${term}」的中文释义获取失败：${message}已自动重试 ${GLOSS_MAX_ATTEMPTS} 次仍未成功，可点击「重新获取释义」再试。`)
      }
    }
    const timer=setTimeout(()=>{
      researchQueryGlossTriedRef.current.add(triedKey)
      setResearchQueryGlossTried(current=>new Set(current).add(triedKey))
      void requestQueryGloss()
    },700)
    return()=>{cancelled=true;clearTimeout(timer)}
  },[researchQueryKey,researchQuery,activeStore?.id,selectedListing?.listingId,marketResearch,researchQueryGlosses,glossRetryNonce,titleSourceTab])
  // 快照词缺释义时自动补翻译并落库：失败自动重试，仍失败给全文中文提示与重试入口，绝不回落成占位词
  useEffect(()=>{
    if(!activeStore||!selectedListing||!marketResearch)return
    const stats=[...marketResearch.keywords,...marketResearch.combinations,...(marketResearch.coreVariants||[])]
    const unavailable=new Set((marketResearch.zhUnavailable||[]).map(term=>term.toLowerCase()))
    const missing=[...new Set([...(marketResearch.queryZh?[]:[marketResearch.query]),...stats.filter(item=>!item.zh).map(item=>item.term)].map(term=>term.trim()).filter(Boolean))].filter(term=>!unavailable.has(term.toLowerCase()))
    const pending=missing.filter(term=>!isEbayMarketTermNumericSpec(term)&&!marketTermTranslationTried.current.has(`${marketResearch.id}:${term}`))
    if(!pending.length){setTermsGlossFailure('');return}
    pending.forEach(term=>marketTermTranslationTried.current.add(`${marketResearch.id}:${term}`))
    const storeId=activeStore.id,listingId=selectedListing.listingId
    let cancelled=false
    const requestTermsGloss=async()=>{
      for(let attempt=1;attempt<=GLOSS_MAX_ATTEMPTS;attempt+=1){
        if(cancelled)return
        let message=''
        try{
          const result=await window.desktop.ebay.translateMarketResearchTerms(storeId,listingId,pending)
          if(cancelled)return
          if(!result.failed){
            if(result.snapshot)setMarketResearch(result.snapshot)
            setTermsGlossFailure('')
            return
          }
          message=result.error||EBAY_GLOSS_FAILURE_UNKNOWN
        }catch(reason){
          if(cancelled)return
          message=describeEbayGlossFailure(reason)
        }
        if(attempt<GLOSS_MAX_ATTEMPTS){await glossDelay(GLOSS_RETRY_DELAY_MS*attempt);continue}
        setTermsGlossFailure(`市场词中文释义获取失败：${message}已自动重试 ${GLOSS_MAX_ATTEMPTS} 次仍未成功，可点击「重新获取释义」再试。`)
      }
    }
    void requestTermsGloss()
    return()=>{cancelled=true}
  },[activeStore?.id,selectedListing?.listingId,marketResearch,glossRetryNonce])
  const retryQueryGloss=()=>{
    if(!activeStore||!selectedListing||!researchQueryKey)return
    const triedKey=`${activeStore.id}:${selectedListing.listingId}:${researchQueryKey}`
    researchQueryGlossTriedRef.current.delete(triedKey)
    setResearchQueryGlossTried(current=>{const next=new Set(current);next.delete(triedKey);return next})
    setQueryGlossFailure('')
    setGlossRetryNonce(current=>current+1)
  }
  const retryMarketTermGloss=()=>{
    marketTermTranslationTried.current.clear()
    setTermsGlossFailure('')
    setGlossRetryNonce(current=>current+1)
  }
  // 启动批量补齐市场快照的结果：失败要全文中文可见，登录/风控类给「去店铺采集」动作入口
  useEffect(()=>{
    if(!storeScope)return
    let cancelled=false
    void window.desktop.ebay.marketResearchBackfillReport().then(report=>{
      if(cancelled||!report)return
      const failed=report.items.filter(item=>item.status==='FAILED')
      if(!failed.length)return
      const text=`启动自动补齐市场快照未完成：${failed.map(item=>`${item.title}（${item.message||'未知原因'}）`).join('；')}`
      setEbayError(text)
      if(failed.some(item=>/登录会话已失效|请先在「店铺采集」|安全验证|验证码/.test(item.message||''))){
        setEbayErrorActionFor(text)
        setEbayErrorAction({label:'去店铺采集重新登录 eBay',run:()=>setActiveTab('browser')})
      }
    }).catch(()=>undefined)
    return()=>{cancelled=true}
  },[storeScope])
  useEffect(()=>{
    setMarketResearch(null)
    setMarketResearchHistory([])
    setTitleDecision(null)
    let cancelled=false
    const preference=activeStore&&selectedListing?readEbayResearchQueryPreference(activeStore.id,selectedListing.listingId):undefined
    const suggestion=selectedListing?ebayResearchQuerySuggestion(selectedListing):{query:'',source:'CATEGORY' as const}
    setResearchQuery(preference?.query||localProductsRef.current.find(p=>p.listingId===selectedListing?.listingId)?.coreTermEn||suggestion.query)
    if(!preference&&selectedListing&&activeStore){
      const listingId=selectedListing.listingId
      const storeId=activeStore.id
      const suggestionKey=`${storeId}:${listingId}`
      if(!researchQuerySuggestedRef.current.has(suggestionKey)){
        researchQuerySuggestedRef.current.add(suggestionKey)
        void window.desktop.ebay.suggestResearchQuery(selectedListing.originalTitle||selectedListing.title,selectedListing.categoryName||'').then(result=>{
          if(cancelled)return
          if(readEbayResearchQueryPreference(storeId,listingId))return
          if(result.query){
            setResearchQuery(result.query)
            // 千问建议按「店铺＋商品」存成词偏好：重启后再进同一商品直接读回，不再重复付费请求
            saveEbayResearchQueryPreference(storeId,listingId,{query:normalizeEbayMarketQuery(result.query),source:'AI',locked:false})
          }else setNotice(`千问核心商品词提取不可用（${result.reason}），已回落规则建议词，可手工修改核心商品词后检索。`)
        }).catch(()=>{})
      }
    }
    if(!activeStore||!selectedListing)return ()=>{cancelled=true}
    if(ebayErrorScopeRef.current.optimize==='title'||ebayErrorScopeRef.current.optimize==='content')setEbayError('','optimize')
    const reportStageReadError=(scope:'title'|'content',reason:unknown,fallback:string)=>{
      const message=readableError(reason,fallback)
      const text=/重试|重新进入/.test(message)?message:`${message}；请点击「重试读取」重新加载，或重新进入该商品`
      setEbayErrorActionFor(text)
      setEbayErrorAction({label:'重试读取',run:()=>{setOptimizeEntryTick(current=>current+1)}})
      setEbayError(text,'optimize',scope)
    }
    void Promise.all([
      window.desktop.ebay.marketResearch(activeStore.id,selectedListing.listingId).catch(reason=>{if(!cancelled)reportStageReadError('title',reason,'市场数据读取失败');return null}),
      window.desktop.ebay.marketResearchHistory(activeStore.id,selectedListing.listingId).catch(reason=>{if(!cancelled)reportStageReadError('title',reason,'市场历史数据读取失败');return []}),
      window.desktop.ebay.titleDecision(activeStore.id,selectedListing.listingId).catch(reason=>{if(!cancelled)reportStageReadError('title',reason,'标题审核记录读取失败');return undefined}),
      window.desktop.ebay.contentOptimization(activeStore.id,selectedListing.listingId).catch(reason=>{if(!cancelled)reportStageReadError('content',reason,'描述优化记录读取失败');return undefined}),
      window.desktop.ebay.titleStageDrafts(activeStore.id,selectedListing.listingId).catch(reason=>{if(!cancelled)reportStageReadError('title',reason,'标题草稿读取失败');return []})
    ]).then(([snapshot,history,decision,contentRecord,stageDrafts])=>{
      if(cancelled)return
      setMarketResearchHistory(history)
      if(snapshot){setMarketResearch(snapshot);setResearchPeriod(snapshot.periodDays===30||snapshot.periodDays===365?snapshot.periodDays:90)}
      // 草稿按指纹判定新鲜：原标题或所依据的市场快照变了即过期，过期只提示、绝不自动重新生成
      const freshDrafts=(stageDrafts||[]).filter(draft=>isEbayTitleStageDraftFresh(draft.fingerprint,buildEbayTitleStageDraftFingerprint({originalTitle:selectedOriginalTitle||selectedListing.title||'',source:draft.source,researchSnapshotId:snapshot?.id||''})))
      // 方案与来源不符的历史草稿（另一来源串进来的方案）不恢复；其中文直译按标题文本仍复用，避免为同一句标题重复付费
      const usableDrafts=freshDrafts.filter(draft=>ebayTitleVariantsMatchSource(draft.source,draft.result?.variants))
      usableDrafts.forEach(draft=>{titleDraftStore.current[draft.source]={result:draft.result,selectedTitle:draft.selectedTitle}})
      if(freshDrafts.length)setTitleVariantTranslations(current=>({...current,...Object.assign({},...freshDrafts.map(draft=>draft.translations||{}))}))
      const sourceMismatchDrafts=freshDrafts.filter(draft=>draft.source===titleSourceTab&&!ebayTitleVariantsMatchSource(draft.source,draft.result?.variants))
      const decisionSource=ebayTitleDecisionSource(decision)
      const decisionUsable=Boolean(decision)&&ebayTitleVariantsMatchSource(decisionSource,decision?.variants)
      const currentDecision=decision&&decisionSource===titleSourceTab&&ebayTitleVariantsMatchSource(decisionSource,decision.variants)
      const activeDraft=usableDrafts.find(draft=>draft.source===titleSourceTab)
      const restoredTitle=currentDecision?decision.selectedTitle:(activeDraft?.selectedTitle||'')
      const currentContent=contentRecord&&restoredTitle&&contentRecord.selectedTitle===restoredTitle?contentRecord:undefined
      const decisionResult:EbayTitleOptimizationResult|null=decisionUsable&&decision?{originalTitle:decision.originalTitle,optimizedTitle:decision.selectedTitle,keywords:decision.variants.find(item=>item.id===decision.selectedVariantId)?.keywords||[],rationale:'已从第四阶段标题审核记录恢复',model:'saved-title-decision',variants:decision.variants,itemSpecifics:[],description:currentContent?.result.englishDescription||''}:null
      // 审核记录按它自己的来源存进草稿仓：切到该来源的选项卡即可查看，不会串进当前来源
      if(decisionResult&&decision)titleDraftStore.current[decisionSource]={result:decisionResult,selectedTitle:decision.selectedTitle,decision}
      if(currentDecision){
        setTitleDecision(decision)
        setTitleResult(decisionResult)
        setSelectedTitle(decision.selectedTitle||pickDefaultFactsTitleVariant(decisionResult))
        setContentResult(currentContent?.result||null)
        setContentResultTitle(currentContent?.selectedTitle||'')
      }else if(activeDraft){
        setTitleDecision(null)
        setTitleResult(activeDraft.result)
        setSelectedTitle(activeDraft.selectedTitle||pickDefaultFactsTitleVariant(activeDraft.result))
        setContentResult(currentContent?.result||null)
        setContentResultTitle(currentContent?.selectedTitle||'')
        setNotice('已恢复上次生成的标题方案与中文直译，无需重新生成，也不会再调用模型。')
      }else{
        setTitleDecision(null)
        setTitleResult(null)
        setSelectedTitle('')
        setContentResult(null)
        setContentResultTitle('')
        if(sourceMismatchDrafts.length)setNotice('检测到与来源不一致的历史标题方案（方案数量与当前选项卡不符），系统没有恢复；如需使用，请点击生成按钮重新生成（会调用模型）。')
        else if(decision&&!ebayTitleVariantsMatchSource('MARKET',decision.variants))setNotice('检测到旧版3套标题方案，请点击“依据市场决策重新生成”生成新版6套方案。')
        else if(decision)setNotice('当前选项卡没有可恢复的标题方案：已有的标题审核记录属于另一来源，请切到对应选项卡查看，或点击生成按钮重新生成（会调用模型）。')
        else if(stageDrafts?.length)setNotice('上次生成的标题方案已过期（原标题或市场检索数据已变化），系统没有自动恢复；如需使用，请点击生成按钮重新生成（会调用模型）。')
      }
    }).catch(reason=>setEbayError(readableError(reason,'市场数据读取失败')))
    return ()=>{cancelled=true}
  },[activeStore?.id,selectedListing?.id,optimizeEntryTick])
  useEffect(()=>{
    if(contentResult&&contentResultTitle&&contentResultTitle!==selectedTitle){
      setContentResult(null)
      setContentResultTitle('')
    }
  },[selectedTitle,contentResult,contentResultTitle])
  useEffect(()=>{if(activeTab!=='optimize'||imageModels.length)return;void window.desktop.image.models().then(connection=>{setImageModels(connection.models);const preferred=connection.models.find(model=>model.id===imageDefaultModel)||connection.models.find(model=>model.id===ebayDefaultImageModelId)||connection.models[0];setImageModel(preferred?.id||'');if(!connection.models.length)setEbayError('当前百炼连接未提供可用生图模型，无法生成 eBay 优化图。','optimize','image')}).catch(reason=>setEbayError(readableError(reason,'百炼生图模型读取失败'),'optimize','image'))},[activeTab,imageModels.length])
  const readTitleProductByUrl=async()=>{
    if(!activeStore)return
    setBusy('read-title-url');setTitleUrlError('')
    try{
      const product=await window.desktop.ebay.readProductByUrl(activeStore.id,titleUrlInput.trim())
      setTitleBrowserUrl('')
      setLocalProducts(current=>[product,...current.filter(entry=>entry.id!==product.id)])
      setTitleUrlInput('')
      await selectForOptimization(product)
    }catch(reason){setTitleUrlError(readableError(reason,'读取产品失败，请检查网址后重试'))}
    finally{setBusy('')}
  }
  const openTitleBrowser=async(url:string)=>{
    setTitleUrlError('');setTitleBrowserUrl(url)
    try{
      await window.desktop.browser.show('web', ebayOwnTabId.current)
      await window.desktop.browser.navigate('web',url)
    }catch(reason){setTitleBrowserUrl('');setTitleUrlError(friendlySupplyError(reason instanceof Error ? reason.message : String(reason), '目标站点').text)}
  }
  const closeTitleBrowser=()=>{setTitleBrowserUrl('');void window.desktop.browser.hide()}
  const openTitleCustomUrl=()=>{
    const raw=titleCustomUrl.trim()
    if(!raw)return
    void openTitleBrowser(/^https?:\/\//i.test(raw)?raw:`https://${raw}`)
  }
  const selectForOptimization=async(product:EbayLocalProduct)=>{const item=product.snapshot.sourceListing;const suggestion=ebayResearchQuerySuggestion(item);const preference=activeStore?readEbayResearchQueryPreference(activeStore.id,item.listingId):undefined;setSelectedLocalProductId(product.id);setSelectedListingId(item.id);setOptimizeEntryTick(current=>current+1);setNotice('');setTitleResult(null);setSelectedTitle('');setTitleDecision(null);titleDraftStore.current={ORIGINAL_FACTS:{result:null,selectedTitle:''},MARKET:{result:null,selectedTitle:''}};setMarketResearch(null);setMarketResearchHistory([]);setResearchQuery(preference?.query||product.coreTermEn||suggestion.query);setImageCandidateReviews({});setAcceptedGeneratedImages({});setManuallyAcceptedShots({});setFinalImageInspection(null);setContentResult(null);setContentResultTitle('');setComplianceReviewed(false);setOptimizeMode('title');setActiveTab('optimize')}
  const openOriginalProduct=(item:EbayListing)=>{if(!activeStore||!item.viewUrl)return;pendingOriginalProduct.current=item;setBusy(`open:${item.id}`);setEbayError('');setActiveTab('browser')}
  const downloadLocalProduct=async(item:EbayListing)=>{
    if(!activeStore)return
    setBusy(`download:${item.id}`)
    setNotice('')
    setEbayError('')
    setDownloadToast({kind:'progress',message:`正在下载“${item.title}”，系统会读取原商品资料并保存图片，请稍候…`})
    try {
      const product=await window.desktop.ebay.downloadLocalProduct(activeStore.id,item.listingId)
      setLocalProducts(current=>[product,...current.filter(entry=>entry.id!==product.id)])
      setListings(await window.desktop.ebay.listings(activeStore.id))
      const downloaded=product.snapshot.media.filter(media=>media.downloadStatus==='DOWNLOADED').length
      const failed=product.snapshot.media.filter(media=>media.downloadStatus==='FAILED').length
      const missing=product.snapshot.missingFields
      const fallbackNote=product.snapshot.details.semanticFallback?.note||''
      const partial=failed>0||missing.length>0||Boolean(fallbackNote)||product.status==='INCOMPLETE'
      const detail=`已保存本地快照 V${product.versionCount}，成功下载 ${downloaded} 张图片${failed?`，失败 ${failed} 张`:''}，完整度 ${product.snapshot.completeness}%${missing.length?`；仍缺少：${missing.join('、')}`:''}${fallbackNote?`；${fallbackNote}`:''}。`
      setDownloadToast({kind:partial?'warning':'success',message:partial?`下载部分完成：${detail} 可稍后重试更新本地版本。`:`下载成功：${detail}`})
    } catch(reason) {
      const message=readableError(reason,'下载本地产品失败')
      setEbayError(message)
      setDownloadToast({kind:'error',message:`下载失败：${message}`})
    } finally {
      if(ebayVisibleRef.current&&activeTab!=='browser')void window.desktop.browser.hide()
      setBusy('')
    }
  }
  const openLocalEditor=async(product:EbayLocalProduct)=>{
    setEbayError('')
    let current=product
    const expectedCurrency=ebayCurrencyForMarketplace(product.marketplaceId)
    const savedCurrency=(product.snapshot.details.currency||product.snapshot.sourceListing.currency).trim().toUpperCase()
    const savedDescription=product.snapshot.details.descriptionText||product.snapshot.details.descriptionHtml||''
    const invalidDescription=!savedDescription.trim()||/item specifics\s*condition|brand\s*unbranded[\s\S]*upc\s*does not apply|shipping, returns, and payments/i.test(savedDescription.replace(/<[^>]+>/g,' '))
    if((savedCurrency!==expectedCurrency||invalidDescription)&&!product.listingId.startsWith('PALLET-')) {
      const productStore=stores.find(store=>store.id===product.storeId)
      if(!productStore) {
        setEbayError('本地产品所属的 eBay 店铺不存在，无法恢复原刊登价格和真实描述')
        return
      }
      setBusy(`local-detail:${product.id}`)
      try {
        current=await window.desktop.ebay.downloadLocalProduct(productStore.id,product.listingId)
        setLocalProducts(items=>[current,...items.filter(item=>item.id!==current.id)])
        if(activeStore?.id===productStore.id)setListings(await window.desktop.ebay.listings(productStore.id))
        const restoredPrice=current.snapshot.details.price||current.snapshot.sourceListing.price
        setNotice(`已从 Seller Hub 修改页重新下载真实描述，并恢复原刊登价格：${expectedCurrency} ${restoredPrice}`)
      } catch(reason) {
        setEbayError(readableError(reason,`无法从 Seller Hub 读取 ${expectedCurrency} 原刊登价格和真实描述`))
        return
      } finally {
        setBusy('')
      }
    }
    setLocalEditorProductId(current.id)
    setLocalEditorDraft(ebayLocalProductDraft(current))
    setLocalEditorMode('core')
  }
  const setLocalCategory=async(categoryId:string,categoryName:string,productId=localEditorProductId)=>{if(!productId)return;setEbayError('');try{const product=await window.desktop.ebay.setLocalCategory(productId,categoryId,categoryName);setLocalProducts(current=>[product,...current.filter(item=>item.id!==product.id)]);setPublishEditorProduct(current=>current&&current.id===product.id?product:current);setNotice(`本地产品类目已更新为『${categoryName||'未分类'}』。`)}catch(reason){reportEbayFailure(reason,'更新本地产品类目失败')}}
  const autoClassifyLocal=async(productId=localEditorProductId)=>{if(!productId)return;setEbayError('');setBusy(`local-classify:${productId}`);try{const result=await window.desktop.ebay.autoClassifyLocal(productId);if(result.categoryId){const written=await window.desktop.ebay.setLocalCategory(productId,result.categoryId,result.categoryName);setLocalProducts(current=>[written,...current.filter(item=>item.id!==written.id)]);setPublishEditorProduct(current=>current&&current.id===written.id?written:current);setNotice(`已自动归入『${result.categoryName}』。`)}else{setEbayError(result.reason||'未匹配到合适类目，请在类目下拉中手工选择。')}}catch(reason){setEbayError(readableError(reason,'自动分类失败'))}finally{setBusy('')}}
  // 本地定时发布：每商品 {enabled,at} 调度记录，按店铺持久化；到点 prepare+auto+fixed+最终刊登（已授权），标题门/草稿已删中止。
  const [scheduledPublish,setScheduledPublish]=useState<EbayScheduledPublishMap>({})
  // 时间设置弹窗草稿（全店统一三行批次计划）：确认才写回，取消不动原值
  const [schedulePlanDraft,setSchedulePlanDraft]=useState<EbaySchedulePlan|null>(null)
  // 弹窗作用范围：plan=表头「时间设置」（全店计划）；select=表头「全选自动发布」（当前全部候选）；product=行内「自动发布」（只对该产品）
  const [scheduleScope,setScheduleScope]=useState<{kind:'plan'}|{kind:'select'}|{kind:'product';id:string}|null>(null)
  const scheduleScopeProductId=scheduleScope&&scheduleScope.kind==='product'?scheduleScope.id:''
  const [schedulePlanError,setSchedulePlanError]=useState('')
  const [schedulePlan,setSchedulePlan]=useState<EbaySchedulePlan>(DEFAULT_SCHEDULE_PLAN)
  const schedulePlanRef=useRef(schedulePlan)
  schedulePlanRef.current=schedulePlan
  const scheduledPublishRef=useRef(scheduledPublish)
  scheduledPublishRef.current=scheduledPublish
  const [publishDraftVerification,setPublishDraftVerification]=useState<EbayPublishDraftVerificationState<EbayVerifiedPublishDraft>>({storeId:'',inputKey:'',status:'checking',rows:[],error:''})
  const [publishDraftCheckVersion,setPublishDraftCheckVersion]=useState(0)
  // 孤儿草稿按店铺存：eBay 后台确有草稿、却因本地没有对应行而进不了「线上发布」的优品草稿
  const [orphanDraftsByStore,setOrphanDraftsByStore]=useState<Record<string,import('../shared/ebayOrphanDrafts').OrphanPublishDraft[]>>({})
  const publishDraftInputKey=JSON.stringify([localProducts.map(product=>[product.id,product.title,product.publishRef]),optimizationDrafts.map(draft=>[draft.id,draft.listing.listingId,draft.returnedAt])])
  useEffect(()=>{
    if(!active||!activeStore||(activeTab!=='publish'&&activeTab!=='premium'&&activeTab!=='local'))return
    const storeId=activeStore.id
    let cancelled=false
    let running=false
    const check=async()=>{
      if(running)return
      running=true
      setPublishDraftVerification(current=>beginEbayPublishDraftCheck(current,{storeId,inputKey:publishDraftInputKey}))
      try{
        const rows=await window.desktop.ebay.verifyPublishDrafts(storeId)
        if(!cancelled)setPublishDraftVerification({storeId,inputKey:publishDraftInputKey,status:'ready',rows,error:''})
        void window.desktop.ebay.localProducts(storeId).then(setLocalProducts).catch(()=>undefined)
        void window.desktop.ebay.optimizationDrafts(storeId).then(setOptimizationDrafts).catch(()=>undefined)
        void window.desktop.ebay.orphanPublishDrafts(storeId).then(list=>{if(!cancelled)setOrphanDraftsByStore(current=>({...current,[storeId]:list}))}).catch(()=>undefined)
      }catch(reason){
        if(!cancelled){
          const error=readableError(reason,'无法核实 eBay 后台草稿，本地内容已保留，未推进线上发布')
          setPublishDraftVerification(current=>failEbayPublishDraftCheck(current,{storeId,inputKey:publishDraftInputKey},error))
          setOrphanDraftsByStore(current=>({...current,[storeId]:[]}))
        }
      }finally{running=false}
    }
    void check()
    const timer=window.setInterval(()=>void check(),60000)
    return()=>{cancelled=true;window.clearInterval(timer)}
  },[active,activeTab,activeStore?.id,publishDraftInputKey,publishDraftCheckVersion])
  const publishDraftsReady=publishDraftVerification.storeId===activeStore?.id&&publishDraftVerification.inputKey===publishDraftInputKey&&(publishDraftVerification.status==='ready'||publishDraftVerification.status==='refreshing')
  // 核验落定＝结果对得上当前店铺与当前输入（读成功或读失败都算落定）：未落定期间优品仓库只能按本地行证据让位，落定后一律以 eBay 后台真相为准。
  const publishDraftSettled=publishDraftVerification.storeId===activeStore?.id&&publishDraftVerification.inputKey===publishDraftInputKey&&publishDraftVerification.status!=='checking'
  const scheduledCandidates=publishDraftsReady?localProducts.flatMap(product=>{
    const verified=publishDraftVerification.rows.find(row=>row.localProductId===product.id)
    return verified&&product.publishRef?.kind!=='listing'&&optimizationDrafts.some(draft=>!draft.returnedAt&&draft.listing.listingId===product.listingId)?[{...product,publishRef:verified.ref}]:[]
  }):[]
  const orphanDrafts=activeStore?orphanDraftsByStore[activeStore.id]||[]:[]
  useEffect(()=>{if(!activeStore){setScheduledPublish({});setSchedulePlan(DEFAULT_SCHEDULE_PLAN);return}try{const loaded=normalizeScheduledPublish(JSON.parse(readScopedItem(localStorage,scopedStorageKey('ebay-scheduled-publish:v1',activeStore.id))||'null'));const migKey=scopedStorageKey('ebay-sched-status-v2',activeStore.id);if(!readScopedItem(localStorage,migKey)){const cleaned=Object.fromEntries(Object.entries(loaded).map(([k,v])=>{const c={...v};delete c.lastFailedAt;delete c.lastError;return [k,c]}));writeScopedItem(localStorage,scopedStorageKey('ebay-scheduled-publish:v1',activeStore.id),JSON.stringify(cleaned));writeScopedItem(localStorage,migKey,'1');setScheduledPublish(cleaned)}else setScheduledPublish(loaded)}catch{setScheduledPublish({})}try{setSchedulePlan(normalizeSchedulePlan(JSON.parse(readScopedItem(localStorage,scopedStorageKey('ebay-schedule-plan:v1',activeStore.id))||'null')))}catch{setSchedulePlan(DEFAULT_SCHEDULE_PLAN)}},[activeStore?.id])
  const writeScheduledPublish=(next:EbayScheduledPublishMap)=>{setScheduledPublish(next);if(activeStore){writeScopedItem(localStorage,scopedStorageKey('ebay-scheduled-publish:v1',activeStore.id),JSON.stringify(next));void window.desktop.ebay.schedulerPutConfig(activeStore.id,next,schedulePlanRef.current,readEbayFixedPreset()).catch(()=>undefined)}}
  const writeSchedulePlan=(next:EbaySchedulePlan)=>{setSchedulePlan(next);if(activeStore){writeScopedItem(localStorage,scopedStorageKey('ebay-schedule-plan:v1',activeStore.id),JSON.stringify(next));void window.desktop.ebay.schedulerPutConfig(activeStore.id,scheduledPublishRef.current,next,readEbayFixedPreset()).catch(()=>undefined)}}
  // 取消/×/背景点击统一走这里：只关弹窗，不改任何原值
  const closeScheduleDialog=()=>{setSchedulePlanDraft(null);setScheduleScope(null)}
  // 表头「时间设置」：全店计划写回（原口径一字未改：自选分钟走 once，否则全店 daily）
  const confirmSchedulePlan=()=>{if(!schedulePlanDraft)return;const err=validateSchedulePlan(schedulePlanDraft);if(err){setSchedulePlanError(err);return}setSchedulePlanError('');writeSchedulePlan(schedulePlanDraft);if(schedulePlanDraft.custom?.selected){const nowIso=new Date().toISOString();writeScheduledPublish(clearScheduleRunTraces(applyScheduleConfigToAll(scheduledPublish,localProducts.map(p=>p.id),{mode:'once',at:customRunIso(schedulePlanDraft.custom.minutes,nowIso),enabled:true},nowIso),localProducts.map(p=>p.id)))}else{writeScheduledPublish(clearScheduleRunTraces(applyScheduleConfigToAll(scheduledPublish,localProducts.map(p=>p.id),{mode:'daily',enabled:true},new Date().toISOString()),localProducts.map(p=>p.id)))}closeScheduleDialog()}
  // 表头「全选自动发布」：写全店计划并套到当前全部候选（单产品单设随之作废）
  const confirmSelectSchedule=()=>{if(!schedulePlanDraft)return;const err=validateSchedulePlan(schedulePlanDraft);if(err){setSchedulePlanError(err);return}setSchedulePlanError('');writeSchedulePlan(schedulePlanDraft);const nowIso=new Date().toISOString();const ids=scheduledCandidates.map(p=>p.id);if(schedulePlanDraft.custom?.selected){writeScheduledPublish(clearScheduleRunTraces(applyScheduleConfigToAll(scheduledPublish,scheduledCandidates.map(p=>p.id),{mode:'once',at:customRunIso(schedulePlanDraft.custom.minutes,nowIso),enabled:true},nowIso),ids))}else{writeScheduledPublish(clearScheduleRunTraces(applyScheduleConfigToAll(scheduledPublish,scheduledCandidates.map(p=>p.id),{mode:'daily',enabled:true},nowIso),ids))}closeScheduleDialog()}
  // 行内「自动发布」：只写该产品自己的调度记录（ownPlan），不写全店计划、不碰其它产品
  const confirmProductSchedule=(id:string)=>{if(!schedulePlanDraft)return;const err=validateSchedulePlan(schedulePlanDraft);if(err){setSchedulePlanError(err);return}setSchedulePlanError('');const nowIso=new Date().toISOString();writeScheduledPublish(clearScheduleRunTraces(applyOwnScheduleToProduct(scheduledPublish,id,schedulePlanDraft,nowIso),[id]));closeScheduleDialog()}
  const turnOffProductSchedule=(id:string)=>{writeScheduledPublish(clearScheduleRunTraces(toggleScheduledPublish(scheduledPublish,id,false,scheduledPublish[id]?.at||'',new Date().toISOString()),[id]));closeScheduleDialog()}
  // 后台调度配置迁移＋主进程留痕/产品变更回刷：DB 为空时把渲染器存量配置推上去； thereafter 主进程为权威
  useEffect(()=>{if(!activeStore)return;const storeId=activeStore.id;void (async()=>{try{const dbCfg=await window.desktop.ebay.schedulerGetConfig(storeId);if(!dbCfg)await window.desktop.ebay.schedulerPutConfig(storeId,scheduledPublishRef.current,schedulePlanRef.current,readEbayFixedPreset())}catch{/* 迁移失败下轮再试 */}})();const offChanged=window.desktop.ebay.onSchedulerChanged((payload:{storeId:string;map:EbayScheduledPublishMap})=>{if(payload.storeId!==storeId)return;setScheduledPublish(payload.map);writeScopedItem(localStorage,scopedStorageKey('ebay-scheduled-publish:v1',storeId),JSON.stringify(payload.map))});const offProducts=window.desktop.ebay.onSchedulerProductsChanged((payload:{storeId:string})=>{if(payload.storeId!==storeId)return;void window.desktop.ebay.localProducts(storeId).then(setLocalProducts).catch(()=>undefined);void window.desktop.ebay.listings(storeId).then(setListings).catch(()=>undefined);void window.desktop.ebay.optimizationDrafts(storeId).then(setOptimizationDrafts).catch(()=>undefined)});return()=>{offChanged();offProducts()}},[activeStore?.id])

  // 环节互斥：离开线上发布环节（打回本地/打回优品/已上架）的产品清自动发布 enabled，
  // 防残留 enabled 参与批次分配或到点误触发（due 成员守卫为第二道）。
  useEffect(()=>{if(!publishDraftsReady)return;const ids=new Set(scheduledCandidates.map(p=>p.id));const cur=scheduledPublishRef.current;const stale=Object.keys(cur).filter(id=>cur[id]?.enabled&&!ids.has(id));if(!stale.length)return;const next={...cur};for(const id of stale)next[id]={...next[id],enabled:false};writeScheduledPublish(next)},[scheduledCandidates])
  const openPublishVersion=(product:EbayLocalProduct)=>{setPublishEditorDraftId(product.id);publishEditorSession.current=`local:${product.id}`;setPublishEditorProduct(product);setPublishEditorDraft(readPublishEditorDraft(product));setActiveTab('publish')}
  const manualPublishLocal=async(product:EbayLocalProduct)=>{product=await ensurePlatformCategoryBeforePublish(product);setEbayFillLastProduct(product.id);setBusy(`sched-manual:${product.id}`);setEbayError('');setActiveTab('browser');try{await new Promise(resolve=>window.setTimeout(resolve,900));const res=await window.desktop.ebay.prepareLocalProductRevision(product.id);setLocalProducts(await window.desktop.ebay.localProducts(product.storeId));const autoRes=await runCurrentTabFill('auto',product.id);if(autoRes){const fixedRes=await runCurrentTabFill('fixed',product.id);setNotice(`${res.reusedRef?'已复用该商品现有 eBay 草稿/刊登（未重复新建）。':`已打开 Seller Hub 并统一预填（${product.title.slice(0,40)}）。`}串联完成：自动填写 写${autoRes.filledFields.length}项；固定填写 写${fixedRes?fixedRes.filledFields.length:0}项${fixedRes?'':'（固定填写失败，见错误提示）'}。系统没有点击最终提交按钮。`);const saved=await window.desktop.ebay.saveCurrentDraft(product.id);if(saved.status==='SAVED'){setNotice(n=>`${n}已保存草稿：草稿号 ${saved.draftId||'—'}，产品已存入 eBay 草稿栏；到点自动发布会续作这条草稿并直接刊登。`);setLocalProducts(await window.desktop.ebay.localProducts(product.storeId))}else setEbayError(saved.message)}writeScheduledPublish(clearScheduleFailure(scheduledPublishRef.current,product.id))}catch(reason){setEbayError(readableError(reason,'手动发布准备失败'))}finally{setBusy('')}}
  // 失败提示统一走这里：会话失效给「重新登录」动作按钮（回登录页），其余按可读文案；技术码不外显
  const reportEbayFailure=(reason:unknown,fallback:string)=>{
    const text=readableError(reason,fallback)
    if(isEbayVersionConflictError(reason)||text.includes(EBAY_VERSION_CONFLICT_MESSAGE)){
      setEbayError(EBAY_VERSION_CONFLICT_MESSAGE)
      setEbayErrorActionFor(EBAY_VERSION_CONFLICT_MESSAGE)
      setEbayErrorAction({label:'载入最新',run:()=>{void reloadStoreDataRef.current().catch(()=>undefined)}})
      return
    }
    setEbayError(text)
    if(/会话已过期/.test(text)){setEbayErrorActionFor(text);setEbayErrorAction({label:'重新登录砚都跨境',run:()=>window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT))})}
    else{setEbayErrorAction(null);setEbayErrorActionFor('')}
  }
  // 打回优品=退出本地定时发布、回到优品仓库：优品仓库只移出「线上发布当前列出」的产品，而带后台证据的本地行在核验未落定期间会让位，
  // 所以先把当前本地内容写进优品草稿（保留合规快照、图用服务器原 URL），再移除本地产品行（其本地媒体目录随之清理，不可逆）。
  const sendBackToPremium=async(product:EbayLocalProduct)=>{
    const locate=(listingId:string)=>{setActiveTab('premium');window.requestAnimationFrame(()=>{const card=[...document.querySelectorAll('.ebay-premium-card')].find(node=>(node.textContent||'').includes(`Item ID ${listingId}`));card?.scrollIntoView({block:'center',behavior:'smooth'})})}
    setBusy(`sched-back-premium:${product.id}`);setEbayError('')
    try{
      const seed=ebayLocalProductFormSeed(product)
      const images=product.snapshot.media.filter(item=>item.mediaType==='IMAGE').sort((left,right)=>left.sortOrder-right.sortOrder).map(item=>item.remoteUrl||'').filter(Boolean)
      const existing=optimizationDrafts.find(item=>item.listing.listingId===product.listingId)
      const base=existing?{...existing}:{}
      const saved=await runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft({...base,storeId:product.storeId,listingId:product.listingId,listing:product.snapshot.sourceListing,selectedTitle:product.title,titleVariants:existing?.titleVariants||[],itemSpecifics:(seed.itemSpecifics||[]).map(item=>({name:item.name,value:item.value,priority:'RECOMMENDED' as const,confidence:'MEDIUM' as const,needsConfirmation:true,source:'LOCAL_SNAPSHOT'})),description:product.snapshot.details.descriptionText||'',imageUrl:images[0]||existing?.imageUrl||'',imageUrls:images.length?images:(existing?.imageUrls||[]),storyboard:existing?.storyboard||[],salePrice:product.snapshot.details.price||'0',saleCurrency:product.snapshot.details.currency||'USD',scoreBefore:0,scoreAfter:0},token))
      await window.desktop.ebay.removeLocalProduct(product.id)
      setLocalProducts(await window.desktop.ebay.localProducts(product.storeId))
      setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(product.storeId))
      locate(saved.listingId)
      setNotice(`已打回优品仓库（${product.title.slice(0,40)}）：当前本地内容已存入优品草稿，本地定时发布不再列该产品；本地媒体目录已清理，草稿图用服务器原图。`,'premium')
    }catch(reason){reportEbayFailure(reason,'打回优品失败')}finally{setBusy('')}
  }
  const viewPublishDraft=async(product:EbayLocalProduct)=>{setEbayFillLastProduct(product.id);const ref=product.publishRef;if(!ref){setEbayError('该商品尚无 eBay 草稿/刊登，请先点「手动发布」创建唯一草稿。');return}const url=ref.kind==='draft'?(/^\d{6,}$/.test(ref.id)?buildEbayDraftContinueUrl(ref.id):(ref.url||buildEbayDraftContinueUrl(ref.id))):`https://www.ebay.com/sl/list?mode=ReviseItem&itemId=${encodeURIComponent(ref.id)}`;setActiveTab('browser');try{await window.desktop.browser.show('web',ebayOwnTabId.current);await window.desktop.browser.navigate('web',url);setNotice(ref.kind==='draft'?`已打开 eBay 草稿 ${ref.id} 的「继续完成草稿」页（直链继续完成页，未重新填写）：核对无误后请在页面点「刊登」发布。`:`已打开 eBay 在架刊登 ${ref.id} 的修改页（未重新填写）：核对无误后请在页面点「刊登」发布。`)}catch(reason){const message=readableError(reason,'打开草稿/刊登失败');setEbayError(message);setEbayErrorActionFor(message);setEbayErrorAction({label:'重新建草稿',run:()=>{void manualPublishLocal(product)}});return}const tryRead=async(attempt:number):Promise<void>=>{const res=await window.desktop.ebay.readDraftQuantity(product.storeId,product.publishRef?.id||product.listingId,product.title);if(res.quantity!==null){const updated=await window.desktop.ebay.setLocalProductMeta(product.id,{draftQuantity:res.quantity,draftQuantityAt:res.at});setLocalProducts(cur=>cur.map(it=>it.id===product.id?updated:it));return}if(attempt<3)window.setTimeout(()=>{void tryRead(attempt+1).catch(()=>undefined)},5000)};window.setTimeout(()=>{void tryRead(1).catch(()=>undefined)},4000)}
  // 已存草稿的到点轻量开页：与「手动发布」打开既有草稿同路由并等标题就绪，绕开 prepare 的重填/媒体重灌；
  // 就绪后由执行链跳过 fillAuto/fillFixed 直接点「刊登」（用户 2026-11-18 拍板两步）
  const migratePublishedRow=async(row:EbayLocalProduct,itemId:string)=>{try{const res=await window.desktop.ebay.migratePublished(row.storeId,row.id,itemId);if(!res.migrated)return;setLocalProducts(await window.desktop.ebay.localProducts(row.storeId));setListings(await window.desktop.ebay.listings(row.storeId));const store=stores.find(item=>item.id===row.storeId);if(store){await syncStoreCategories(store,true).catch(()=>undefined)}setNotice(`检测到「${res.title.slice(0,40)}」已在 eBay 上架（Item ${itemId}），已移出线上发布并同步到线上产品·产品目录。`)}catch(reason){const message=readableError(reason,'已上架产品转出失败');setEbayError(message);setEbayErrorActionFor(message);setEbayErrorAction({label:'重试',run:()=>{if(activeStore)void runPublishedReconcileRef.current(activeStore)}})}}
  const migratePublishedRowRef=useRef(migratePublishedRow);migratePublishedRowRef.current=migratePublishedRow
  const runPublishedReconcile=async(store:EbayStore,excludeIds?:string[])=>{try{const migrated=await window.desktop.ebay.reconcilePublished(store.id,excludeIds);if(!migrated.length)return;setLocalProducts(await window.desktop.ebay.localProducts(store.id));setListings(await window.desktop.ebay.listings(store.id));setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(store.id));await syncStoreCategories(store,true).catch(()=>undefined);setNotice(`检测到 ${migrated.length} 个产品已在 eBay 上架（${migrated.map(m=>`「${m.title.slice(0,30)}」Item ${m.itemId}`).join('；')}），已移出线上发布并同步到线上产品·产品目录。`)}catch(reason){const message=readableError(reason,'已上架对账失败');setEbayError(message);setEbayErrorActionFor(message);setEbayErrorAction({label:'重试',run:()=>{if(activeStore)void runPublishedReconcileRef.current(activeStore)}})}}
  const runPublishedReconcileRef=useRef(runPublishedReconcile);runPublishedReconcileRef.current=runPublishedReconcile
  // 核心词存量补取：seed/历史路径留下的空 coreTerm 行在 publish/local 可见时按行补一次，失败保留原值不静默改数
  const coreTermHealAttempted=useRef<Set<string>>(new Set())
  useEffect(()=>{if(!active||(activeTab!=='publish'&&activeTab!=='local')||!activeStore)return;const missing=localProducts.filter(p=>!p.coreTermZh&&!p.coreTermEn&&!coreTermHealAttempted.current.has(p.id));if(!missing.length)return;missing.forEach(p=>coreTermHealAttempted.current.add(p.id));void (async()=>{let failed=0;for(const p of missing){try{const res=await window.desktop.ebay.localCoreTerms(p.id);if(res.product.coreTermZh||res.product.coreTermEn)setLocalProducts(cur=>cur.map(it=>it.id===p.id?res.product:it));else failed+=1}catch{failed+=1}}if(failed)setNotice(`核心商品词补取失败 ${failed} 个（千问未返回或网络异常），保留原值；可在本地产品卡点「自动分类」重试。`)})()},[active,activeTab,activeStore?.id,localProducts])
  useEffect(()=>{if(!active||(activeTab!=='publish'&&activeTab!=='local'&&activeTab!=='library'&&activeTab!=='premium')||!activeStore)return;void runPublishedReconcileRef.current(activeStore,[selectedLocalProductId].filter(Boolean));const timer=window.setInterval(()=>{void runPublishedReconcileRef.current(activeStore,[selectedLocalProductId].filter(Boolean))},60000);return()=>window.clearInterval(timer)},[active,activeTab,activeStore?.id,selectedLocalProductId])
  const refreshLocalProduct=(updated:EbayLocalProduct)=>setLocalProducts(current=>[updated,...current.filter(item=>item.id!==updated.id)])
  const [platformFallbackByProduct,setPlatformFallbackByProduct]=useState<Record<string,string>>({})
  const platformCategoryFallback=(product:EbayLocalProduct|null)=>{if(!product)return '';const item=product.snapshot.sourceListing;const preference=activeStore?readEbayResearchQueryPreference(activeStore.id,item.listingId):undefined;return (preference?.query||ebayResearchQuerySuggestion(item).query||'').trim()}
  const platformFallbackFor=(product:EbayLocalProduct|null)=>product?(platformFallbackByProduct[product.id]||platformCategoryFallback(product)):''
  useEffect(()=>{const targets=[publishEditorProduct,localEditorProduct].filter((p):p is EbayLocalProduct=>Boolean(p));if(!activeStore||!targets.length)return;let alive=true;for(const product of targets){if((product.coreTermEn||product.coreTermZh).trim())continue;void window.desktop.ebay.marketResearch(activeStore.id,product.snapshot.sourceListing.listingId).then(snapshot=>{if(alive&&snapshot?.query)setPlatformFallbackByProduct(cur=>({...cur,[product.id]:snapshot.query}))}).catch(()=>undefined)}return()=>{alive=false}},[publishEditorProduct?.id,localEditorProduct?.id,activeStore?.id])
  const overlayPlatformCategory=useEbayPlatformCategory({product:localEditorProduct?withPalletCoreTerms(localEditorProduct,localPalletByWp):null,onUpdated:refreshLocalProduct,notify:setNotice,fail:message=>setEbayError(message),fallbackCoreTerm:platformFallbackFor(localEditorProduct??null)})
  const inlinePlatformCategory=useEbayPlatformCategory({product:publishEditorProduct?withPalletCoreTerms(publishEditorProduct,localPalletByWp):null,onUpdated:refreshLocalProduct,notify:setNotice,fail:message=>setEbayError(message),fallbackCoreTerm:platformFallbackFor(publishEditorProduct)})
  // 发布尊重编辑器已选类目：下拉选值（pick）未点「确定」不落库，路由只认 platformCategoryId 会误报无类目；
  // 发布入口在开页前把合法 pick 经既有 IPC 落库再路由，不改「确定」语义、不下拉即自动写。
  const ensurePlatformCategoryBeforePublish=async(product:EbayLocalProduct)=>{if((product.platformCategoryId||'').trim())return product;const controller=product.id===publishEditorProduct?.id?inlinePlatformCategory:product.id===localEditorProduct?.id?overlayPlatformCategory:null;const chosen=controller?.options.find(option=>option.categoryId===controller.pick);if(controller&&controller.pick&&chosen){const updated=await window.desktop.ebay.setLocalPlatformCategory(product.id,controller.pick,chosen.name||controller.pick);refreshLocalProduct(updated);return updated}
    // 编辑器关闭（含并行 reconcile/seed 重建行）时自愈：同源核心词拉候选、取默认销量最大者落库，门禁不再误报缺类目
    const item=product.snapshot.sourceListing;const preference=activeStore?readEbayResearchQueryPreference(activeStore.id,item.listingId):undefined;const snap=await window.desktop.ebay.marketResearch(product.storeId,item.listingId).catch(()=>undefined);const coreTerm=(platformFallbackByProduct[product.id]||preference?.query||snap?.query||ebayResearchQuerySuggestion(item).query||'').trim();if(!coreTerm)return product;try{const list=await window.desktop.ebay.platformCategories(product.storeId,coreTerm);const first=list[0];if(!first)return product;const updated=await window.desktop.ebay.setLocalPlatformCategory(product.id,first.categoryId,first.name||first.categoryId);refreshLocalProduct(updated);return updated}catch{return product}}
  // 两个编辑器开的是哪一页由本地产品本身决定（有没有在架编号、平台类目可不可用），与主进程 prepare 用同一个纯函数判定，
  // 按钮文案、缺口集合和完成提示才不会跟引擎实际打开的页面各说各话。
  const localEditorRouteKind=resolveEbayListingTargetForProduct(localEditorProduct??{}).kind
  const publishEditorRouteKind=resolveEbayListingTargetForProduct(publishEditorProduct??{}).kind
  // D1：进入发布前把优品草稿的 AI 出图真下载到本地目录再打开编辑器。主进程 updateEbayLocalProduct 只认
  // 「downloadStatus==='DOWNLOADED' 且 localPath 非空」，种子行绝不许声称没落过盘的图已下载；单张失败如实标 FAILED
  // 并点名，编辑器照常打开——建议不得阻断操作，出口是 01 图片与视频的手工上传。
  const sendPremiumBackToLocal=async(draft:EbayOptimizationDraft)=>{if(!window.confirm(`确认将「${draft.selectedTitle.slice(0,40)}」打回本地产品？\n\n该优品草稿将标记为已打回、退出优品仓库，产品回到本地产品环节继续编辑与优化。`))return;setBusy(`premium-return:${draft.id}`);setEbayError('');try{const seeded=await window.desktop.ebay.seedLocalProductFromPremium(draft.storeId,draft,draft.publishRef?.kind==='draft'?draft.publishRef.id:'');await runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft({...draft,returnedAt:new Date().toISOString()},token));const baseMap=scheduledPublishRef.current;const entry0=baseMap[seeded.id];if(entry0?.enabled)writeScheduledPublish({...baseMap,[seeded.id]:{...entry0,enabled:false}});setLocalProducts(await window.desktop.ebay.localProducts(draft.storeId));setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(draft.storeId));setNotice(`已打回本地产品：${draft.selectedTitle.slice(0,40)}。`)}catch(reason){reportEbayFailure(reason,'打回本地产品失败')}finally{setBusy('')}}
  const openOptimizedVersion=(draft:EbayOptimizationDraft)=>{setSelectedListingId(draft.listing.id);const matchedLocal=localProducts.find(product=>product.listingId===draft.listing.listingId)
    if(matchedLocal){setPremiumRestoreCarrier(null);setSelectedLocalProductId(matchedLocal.id)}else{const carrierId=`restore-${draft.id}`;const nowIso=new Date().toISOString();const carrier:EbayLocalProduct={id:carrierId,storeId:draft.storeId,marketplaceId:'EBAY_US',listingId:draft.listing.listingId,categoryId:'',categoryName:'',coreTermZh:'',coreTermEn:'',title:draft.selectedTitle,status:'READY',versionCount:1,latestSnapshotId:carrierId,downloadedAt:nowIso,updatedAt:nowIso,snapshot:{id:carrierId,localProductId:carrierId,version:1,sourceListing:draft.listing,details:{url:draft.listing.viewUrl||'',itemSpecifics:(draft.itemSpecifics||[]).map(item=>({name:item.name,value:item.value})),condition:'',imageUrls:draft.imageUrls||[],title:draft.selectedTitle,descriptionText:draft.description||'',price:draft.salePrice||draft.listing.price||'0',currency:draft.saleCurrency||draft.listing.currency||'USD'},media:(draft.imageUrls||[]).map((url,i)=>({id:`${carrierId}-m${i}`,mediaType:'IMAGE' as const,sortOrder:i,remoteUrl:url,localPath:'',mimeType:'image/jpeg',width:0,height:0,fileSize:0,sha256:'',downloadStatus:'FAILED' as const})),completeness:0,missingFields:[],contentHash:'',capturedAt:nowIso}};setPremiumRestoreCarrier(carrier);setSelectedLocalProductId(carrierId)};setTitleResult({originalTitle:draft.listing.title,optimizedTitle:draft.selectedTitle,keywords:[],rationale:'已从优品仓库恢复',model:'saved',variants:draft.titleVariants,itemSpecifics:draft.itemSpecifics,description:draft.description,marketDecision:draft.marketDecision});setSelectedTitle(draft.selectedTitle);setImageCandidateReviews({});setAcceptedGeneratedImages({});setContentResult(null);setComplianceReviewed(Boolean(draft.complianceReviewedAt));setOptimizeMode('image');setActiveTab('optimize')}
  const openPublishEditorFromDraft=async(premium:EbayOptimizationDraft)=>{
    let lp=localProducts.find(product=>product.listingId===premium.listing.listingId)
    if(!lp){
      const normTitle=(v:string)=>String(v||'').replace(/\s+/g,' ').trim().toLowerCase()
      const online=listings.find(item=>item.listingId===premium.listing.listingId)||listings.find(item=>normTitle(item.title)===normTitle(premium.selectedTitle)||normTitle(item.title)===normTitle(premium.listing.title))
      const itemId=(premium.listing.viewUrl||'').match(/\/itm\/(?:[^/]+\/)?(\d{9,15})/)?.[1]||(/^\d{9,15}$/.test(premium.listing.listingId)?premium.listing.listingId:'')||(online?((online.viewUrl||'').match(/\/itm\/(?:[^/]+\/)?(\d{9,15})/)?.[1]||(/^\d{9,15}$/.test(online.listingId)?online.listingId:'')):'')
      if(online||itemId){
        const url=`https://www.ebay.com/sl/list?mode=ReviseItem&itemId=${encodeURIComponent(itemId||online!.listingId)}`
        setActiveTab('browser')
        await window.desktop.browser.show('web',ebayOwnTabId.current)
        await window.desktop.browser.navigate('web',url).catch(reason=>setEbayError(readableError(reason,'打开修改页失败')))
        setNotice('该优品已存在在线商品（全流程后本地行已移除属预期），进入发布改为打开 eBay 修改页（ReviseItem），不重复新建。')
        return
      }
    }
    if(!lp){
      // 先 seed 先开：本地 DB 毫秒级；eBay 找回刮页（两次整页加载＋最长 20×900ms 串行轮询）不得挡在编辑器前面
      try{
        const seeded=await window.desktop.ebay.seedLocalProductFromPremium(premium.storeId,premium,premium.publishRef?.kind==='draft'?premium.publishRef.id:'')
        lp=seeded
        setLocalProducts(current=>[seeded,...current.filter(item=>item.id!==seeded.id)])
        setNotice('本地行已随存优品移除，已按优品草稿重建本地版本并打开发布编辑器；不重复新建线上商品。')
      }catch(reason){setEbayError(readableError(reason,'按优品草稿重建本地版本失败'))}
    }
    if(!lp){setPublishNoMatchDraft(premium);return}
    const urls=lp.snapshot.media.filter(item=>item.downloadStatus!=='DOWNLOADED'||!item.localPath).map(item=>item.remoteUrl).filter(Boolean)
    setPublishEditorDraftId(premium.id)
    publishEditorSession.current=`${premium.id}:${lp.id}`
    const session=publishEditorSession.current
    setPublishEditorProduct(lp)
    setPublishEditorDraft(readPublishEditorDraft(lp))
    setActiveTab('publish')
    if(urls.length){
      setEbayError('')
      // 编辑器先开、图片转后台：await 整批下载曾把优品 grid 冻住数十秒；后台完成按会话守卫回写，失败全文提示且编辑器保持可用。
      void (async()=>{
        try{
          const result=await window.desktop.ebay.downloadLocalProductMedia(lp.id,urls)
          // 部分重试只回失败行：以快照全量为底按 remoteUrl 回填成功行，杜绝 merge 以 seed 为全量图源丢好图（12-08 1/25 根因）
          const updated=lp.snapshot.media.map(row=>{
            const hit=(result.media||[]).find(r=>r.remoteUrl===row.remoteUrl)
            return hit&&hit.downloadStatus==='DOWNLOADED'?{...row,localPath:hit.localPath,mimeType:hit.mimeType,width:hit.width,height:hit.height,fileSize:hit.fileSize,sha256:hit.sha256,downloadStatus:'DOWNLOADED' as const}:row
          })
          const merged=mergeEbayPublishMedia(updated,lp.snapshot.media)
          if(publishEditorSession.current===session)setPublishEditorDraft(current=>current?{...current,media:merged}:current)
          if(result.failures.length)setNotice(`${result.failures.length} 张图片未能保存到本地（${result.failures.slice(0,3).join('；')}），编辑器已按现状打开，可在 01 图片与视频手工上传后保存。`)
        }catch(reason){
          setEbayError(readableError(reason,'AI 图片未能保存到本地，可在 01 图片与视频手工上传'))
        }
      })()
    }
    // D 批：重启/离开平台页后再进发布，05 段直接画上次阅读的镜像形状；没读过才静默自读，失败只点名不阻断。
    void (async()=>{
      const seeded=await seedSpecificsFromStore(lp)
      if(!seeded&&!specificsAutoReadDone.current[lp.id]){
        specificsAutoReadDone.current[lp.id]=true
        void readBusinessPoliciesFor(lp,'publish-read-policies',{silent:true})
      }
    })()
    // 后台续作：编辑器已开后才刮 eBay 在售/草稿栏；命中草稿回写 publishRef 续作，命中在线商品记 ref 待下次进入发布开修改页；失败不阻断编辑器
    if(!premium.publishRef){
      void (async()=>{
        try{
          const hint=resolveEbayPublishRecoveryHint({publishRef:premium.publishRef,tasks:publishTasks,premiumId:premium.id})
          const found=hint||await window.desktop.ebay.findActiveListingIdByTitle(premium.selectedTitle||premium.listing.title||'')
          if(found.draftId){
            const seeded=await window.desktop.ebay.seedLocalProductFromPremium(premium.storeId,premium,found.draftId)
            setLocalProducts(current=>[seeded,...current.filter(item=>item.id!==seeded.id)])
            if(publishEditorSession.current===session)setPublishEditorProduct(seeded)
            setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(premium.storeId))
            setNotice('已后台续作既有 eBay 草稿，不重复新建。')
          }else if(found.itemId){
            await runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft({...premium,publishRef:{kind:'listing',id:found.itemId,at:new Date().toISOString()}},token))
            setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(premium.storeId))
            setNotice(`已后台找回在线商品 ${found.itemId}；下次进入发布将打开 eBay 修改页，不重复新建。`)
          }
        }catch(reason){reportEbayFailure(reason,'后台找回在线商品失败；编辑器已正常打开，可稍后重试。')}
      })()
    }
  }
  const uploadPublishEditorMedia=async(files:File[])=>{if(!publishEditorProduct||!publishEditorDraft||!files.length)return;const productId=publishEditorProduct.id;const remaining=Math.max(0,24-publishEditorDraft.media.length);const selected=files.slice(0,remaining);if(!selected.length){setEbayError('eBay 商品图片最多保留 24 张');return}setBusy(`publish-media:${productId}`);setEbayError('');try{const uploaded:EbayLocalProductUpdateInput['media']=[];for(const file of selected){const base64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');reader.onerror=()=>reject(reader.error||new Error('读取图片失败'));reader.readAsDataURL(file)});uploaded.push(await window.desktop.ebay.addLocalProductMedia(productId,{fileName:file.name,mimeType:file.type||'image/jpeg',base64}))}setPublishEditorDraft(current=>current?({...current,media:[...current.media,...uploaded].slice(0,24).map((media,sortOrder)=>({...media,sortOrder}))}):current);setNotice(`已添加 ${uploaded.length} 张图片，保存新版本后写入本地产品。`)}catch(reason){setEbayError(readableError(reason,'添加本地商品图片失败'))}finally{setBusy('')}}
  // 「保存并准备到 eBay」完成提示的第一句：路由不同，说「Seller Hub 修改页」/「首次刊登页」/「新建刊登首页」不能混用，
  // 两条流程（发布编辑器与本地详情编辑器）共用这一个口径，各自漂移即红。
  const ebayPreparedNoticeLead=(result:EbayLocalRevisionPreparationResult,filled:string[])=>result.routeKind==='revise'
    ?`已在 Seller Hub 修改页填写 ${filled.length} 项：${filled.join('、')||'无'}。`
    :`${result.routeNote}${result.routeKind==='prelist'?'本次没有自动写入任何字段。':`本页填写 ${filled.length} 项：${filled.join('、')||'无'}。`}`
  const preparePublishEditorInSellerHub=async()=>{
    if(!publishEditorProduct||!publishEditorDraft)return
    const product=publishEditorProduct
    let draft=publishEditorDraft
    // 会话守卫：本次流只对「点下按钮时那台开着的编辑器」负责；期间用户点「×」关掉或改点别的商品「进入发布」，会话标识就变了，异步回来后一律不再写回编辑器。
    const sessionKey=`${publishEditorDraftId}:${product.id}`
    const isEditorCurrent=()=>publishEditorSession.current===sessionKey
    setBusy(`publish-prepare:${product.id}`)
    setEbayError('')
    try {
      // 进入发布时的图片下载是后台跑的：保存前先把缺本机文件的图补齐，否则落库校验与刊登页上传都拿到 FAILED 行
      const pendingMedia=draft.media.filter(item=>item.mediaType==='IMAGE'&&(item.downloadStatus!=='DOWNLOADED'||!item.localPath)&&item.remoteUrl)
      if(pendingMedia.length){
        const downloaded=await window.desktop.ebay.downloadLocalProductMedia(product.id,pendingMedia.map(item=>item.remoteUrl))
        draft={...draft,media:mergeEbayPublishMedia(applyEbayDownloadedMedia(draft.media,downloaded.media),product.snapshot.media)}
      }
      const saved=await window.desktop.ebay.updateLocalProduct(product.id,draft)
      setLocalProducts(current=>[saved,...current.filter(item=>item.id!==saved.id)])
      if(isEditorCurrent()) {
        setPublishEditorProduct(saved)
        setPublishEditorDraft({...draft,...ebayLocalProductFormSeed(saved)})
      }
      // 开页即切浏览器页签（不依赖会话守卫与 prepare 结果）：prepare 会先开 eBay 页再可能抛错，
      // 留在编辑器页签会被内嵌原生视图盖覆成上下重叠乱态（用户 18:36 截图）；切走后失败报错也在浏览器页签左栏可见。
      setActiveTab('browser')
      const result=await window.desktop.ebay.prepareLocalProductRevision(saved.id)
      if(!isEditorCurrent())return
      // 缺口只做点名展示，绝不把「保存并准备到 eBay」变成硬阻断（修改页沿用 eBay 线上原值，APP 缺记录 ≠ eBay 缺值）；
      // 但点名集合按路由收缩：首次刊登/新建刊登页上政策与所在地由 eBay 自己给，不该算成操作手没补齐的债。
      const gaps=requiredFormGaps([],saved.snapshot.details,ebayHardRequiredFieldsForRoute(result.routeKind))
      const filled=[...new Set(result.filledFields)],skipped=[...new Set(result.skippedFields)]
      setNotice(`${ebayPreparedNoticeLead(result,filled)}${skipped.length?` ${skipped.length} 项未能自动写入（${skipped.join('、')}），请在页面人工补齐。`:''}${gaps.length?` APP 尚未记录：${formatFormGaps(gaps)}，${result.routeKind==='revise'?'页面沿用 eBay 线上原值':'请在 eBay 页面逐项补齐'}。`:''}最终提交按钮仍需由您点击。`)
      // 开页成功即关闭内联编辑器：发布操作面是 eBay 刊登页，编辑器残留会盖住/混淆操作面（用户 20:37 截图）
      publishEditorSession.current=''
      setPublishEditorDraftId('')
      setPublishEditorProduct(null)
      setPublishEditorDraft(null)
    } catch (reason) {
      if(isEditorCurrent())reportEbayFailure(reason,'本地版本已保留，但准备 eBay 修改页面失败')
    } finally {
      setBusy('')
    }
  }
  // 「07 政策与所在地」读取：开一次 ReviseItem 修改页即抓政策入库（Task 5 引擎），两个编辑器共用这一个读取函数与一份政策状态。
  // 裁决 5：与 preparePublishEditorInSellerHub 同款顺序，调用前先 setActiveTab('browser')——真开了 eBay 页签就必须让用户看见，静默后台开页会被当成「代码没生效」。
  const setPolicyCarrierForActiveStore=(value:string)=>{setPolicyCarrierItemId(value);writePolicyCarrierItemId(activeStore?.id||'',value)}
  const readBusinessPoliciesFor=async(product:EbayLocalProduct|null,busyKey:string,options:{silent?:boolean}={})=>{
    if(!product||!activeStore)return
    product=await ensurePlatformCategoryBeforePublish(product)
    // 评审 Important-3（其二，读取本身也要抗竞态）：店铺 id 与载体编号在入口钉死——抓取只针对点按钮那一刻的
    // 那家店、那个载体；每次 await 之后核对 activeStoreIdRef，店已切走就丢弃结果、不写任何政策状态。
    const storeId=activeStore.id
    const {title}=product
    const isCurrentStore=()=>activeStoreIdRef.current===storeId
    // R1：product.listingId 是 PALLET-<货盘编号>，拼进 ReviseItem 只会被 eBay 拒成 createOrGetDraft 错误页。
    // 载体编号只为打开一次修改页，政策本身按店铺入库复用，所以这里只认操作员手填的真实在架商品编号；
    // 不合法就不发 IPC——开一个必然报错的页签，比当场点名缺什么更糟。
    // C5：开页判定交给 shared 路由——产品自身编号合法走修改页，否则按平台类目直入首次刊登页；
    // 两者都缺才当场点名且不开页（开一个必然报错的页签比点名更糟）。载体输入框只在产品自身没编号时兜底。
    const readTarget=resolveEbayListingTarget({itemId:product.listingId||policyCarrierItemId,categoryId:product.platformCategoryId||''})
    if(readTarget.kind==='prelist'){setEbayError(`读取刊登规则前还缺开页载体：${readTarget.note}`);return}
    setBusy(busyKey);setEbayError('')
    try {
      if(!options.silent)setActiveTab('browser')
      // 评审 Important-1：这个 IPC 对「政策已读到但没写进本地库」是 return warnings（Task 5 的落库兜底），
      // 不抛错。返回值必须接下来，否则照样弹下面的成功提示就是在骗操作员——下拉用的还是上一次入库的旧政策。
      const requirements=await window.desktop.ebay.localProductRequirements(storeId,product.listingId||policyCarrierItemId,title,product.platformCategoryId||'',product.id)
      if(!isCurrentStore())return
      // 政策清单两种结果都重载：库里可能留着上一次成功抓取的行，警告只说明「这一次没写进去」。
      const policies=await window.desktop.ebay.businessPolicies(storeId)
      if(!isCurrentStore())return
      setPublishEditorPolicies(policies)
      // 类目属性槽位与政策在同一次开页里读回（requirements 一份返回值），但它不落库：按产品 id 存在本次会话里，
      // 编辑器 05 段据此决定走「现网清单态」还是「本地清单态」；空清单也照实记下 at，让段体能区分「没读过」与「读了没回」。
      setAttributeSlots(current=>({...current,[product.id]:{section:requirements.attributeSection,card:requirements.suggestedCard,at:requirements.inspectedAt}}))
      if(requirements.warnings.length) {
        // 警告本身已是完整中文句子，逐条全量上屏：不截断、不改写、不只挑第一条。
        const details=requirements.warnings.map((warning,index)=>`${index+1}. ${warning}`).join(' ')
        setEbayError(`本次读取有 ${requirements.warnings.length} 项未完整入库，下方政策下拉与抓取时间可能仍是上一次入库的旧政策。请逐条照下面提示处理后，重新点「从 Seller Hub 读取政策与类目属性」：${details}`)
      } else setNotice('店铺政策已抓取入库；付款/运输/退货政策可直接下拉选择，之后同类发布复用。类目属性槽位只留在本次会话，重启后需再读一次。')
    } catch (reason) {
      if(isCurrentStore())setEbayError(readableError(reason,'读取店铺政策失败；请确认 eBay 已登录且该商品仍在线'))
    } finally {
      setBusy('')
    }
  }
  // H4 功能键一「读取类目属性」：与政策同一次开页读回（C5 路由按产品已设类目直入首次刊登页），非静默、失败全量点名。
  const readSpecificsFor=(product:EbayLocalProduct|null,prefix:'publish'|'local')=>{void readBusinessPoliciesFor(product,`${prefix}-read-specifics:${product?.id||''}`)}
  const [specificsFilledAtByProduct,setSpecificsFilledAtByProduct]=useState<Record<string,string>>({})
  // R4：当前页签「自动填写/固定填写」两键＋按店铺持久化的固定预设。填写只作用于当前已打开的刊登页签，不新开草稿。
  const [ebayFillBusy,setEbayFillBusy]=useState<''|'auto'|'fixed'>('')
  const [ebayFixedPresetOpen,setEbayFixedPresetOpen]=useState(false)
  // B3：适用性确认清单——自动填写前先列出将写进 eBay 的品牌/车型/年份/车款，确认后才写；取消则本次一个字段都不写。
  const [fitmentConfirm,setFitmentConfirm]=useState<{productId:string;plan:EbayFitmentPlan}|null>(null)
  // W：预设弹窗/「刊登资料」抽屉为渲染层模态，内嵌 eBay 原生视图恒盖其上（含页内注入绿横幅），打开时隐藏、关闭恢复；复用既有 browser.hide/show，不新增 IPC。
  useEffect(()=>{if(!active||activeTab!=='browser'||!activeStore)return;const overlayOpen=ebayFixedPresetOpen||Boolean(fitmentConfirm)||(localEditorMode==='details'&&Boolean(localEditorProduct));if(overlayOpen){void window.desktop.browser.hide();return}void window.desktop.browser.show('web',ebayOwnTabId.current).catch(()=>undefined)},[active,ebayFixedPresetOpen,fitmentConfirm,localEditorMode,localEditorProduct,activeTab,activeStore?.id])
  const [ebayFixedPresetDraft,setEbayFixedPresetDraft]=useState<EbayFixedFillPreset>(()=>defaultEbayFixedFillPreset())
  const [presetPolicyOptions,setPresetPolicyOptions]=useState<{paymentPolicy:Array<{id:string;text:string}>;shippingPolicy:Array<{id:string;text:string}>;returnPolicy:Array<{id:string;text:string}>}>({paymentPolicy:[],shippingPolicy:[],returnPolicy:[]})
  const ebayFixedPresetKey=activeStore?scopedStorageKey('ebay-fixed-fill-preset:v2',activeStore.id):''
  // 关闭编辑器会清空 localEditorProduct/publishEditorProduct，但浏览器页签上的两键仍要知道填哪个商品：记住最近一次选定的商品。
  const [ebayFillLastProduct,setEbayFillLastProduct]=useState('')
  useEffect(()=>{const id=publishEditorProduct?.id||localEditorProduct?.id;if(id)setEbayFillLastProduct(id)},[publishEditorProduct,localEditorProduct])
  // 填写目标兜底：草稿页经手动发布/打开既有草稿时不置编辑器状态，改由当前刊登页 URL 反解 ref 匹配本地产品，
  // 否则「自动填写/固定填写」因 target 空而仅报错返回、看似点击无反应。
  const currentListingRef=ebayPublishRefFromUrl(ebayBrowserState?.url||'')
  const urlFillTarget=currentListingRef?(localProducts.find(p=>p.publishRef?.id===currentListingRef.id)?.id||''):''
  const ebayFillTargetId=publishEditorProduct?.id||localEditorProduct?.id||urlFillTarget||ebayFillLastProduct
  const ebayFillOnListing=/^https:\/\/([a-z0-9-]+\.)*ebay\.com\/lstng\?/.test(ebayBrowserState?.url||'')
  const readEbayFixedPreset=():EbayFixedFillPreset=>{
    if(!ebayFixedPresetKey||!activeStore)return defaultEbayFixedFillPreset()
    const v2=readScopedItem(localStorage,ebayFixedPresetKey)
    if(v2){try{return normalizeEbayFixedFillPreset(JSON.parse(v2))}catch{return defaultEbayFixedFillPreset()}}
    // AD：v1 legacy 迁移——旧默认「推广·常规」关提升为开（经授权），费率补5；回写 v2 后不再迁移。
    const v1Key=scopedStorageKey('ebay-fixed-fill-preset:v1',activeStore.id)
    let migrated=defaultEbayFixedFillPreset()
    try{const raw=readScopedItem(localStorage,v1Key);if(raw)migrated=migrateEbayFixedFillPresetV1(JSON.parse(raw))}catch{}
    writeScopedItem(localStorage,ebayFixedPresetKey,JSON.stringify(migrated))
    return migrated
  }
  const openEbayFixedPreset=()=>{
    if(!ebayFixedPresetKey){setEbayError('请先选择店铺再设置固定填写预设');return}
    setEbayFixedPresetDraft(readEbayFixedPreset())
    setEbayFixedPresetOpen(true)
    // AA：打开时读现网已有设置作默认（仅填空字段、不覆盖已保存选择），政策选项随现网刷新。
    if(activeStore){
      void window.desktop.ebay.readCurrentEbaySettings(activeStore.id).then(cur=>{
        setPresetPolicyOptions({paymentPolicy:cur.paymentPolicy.options,shippingPolicy:cur.shippingPolicy.options,returnPolicy:cur.returnPolicy.options})
        setEbayFixedPresetDraft(p=>({...p,
          paymentPolicyId:p.paymentPolicyId||cur.paymentPolicy.current,
          shippingPolicyId:p.shippingPolicyId||cur.shippingPolicy.current,
          returnPolicyId:p.returnPolicyId||cur.returnPolicy.current,
          itemLocation:p.itemLocation||cur.itemLocation,
          postalCode:p.postalCode||cur.postalCode}))
      }).catch(()=>undefined)
    }
  }
  const saveEbayFixedPreset=()=>{
    if(!ebayFixedPresetKey)return
    writeScopedItem(localStorage,ebayFixedPresetKey,JSON.stringify(ebayFixedPresetDraft))
    if(activeStore)void window.desktop.ebay.schedulerPutConfig(activeStore.id,scheduledPublishRef.current,schedulePlanRef.current,ebayFixedPresetDraft).catch(()=>undefined)
    setEbayFixedPresetOpen(false)
    setNotice('固定填写预设已保存（按店铺独立）；点「固定填写」即按此预设写入当前刊登页。')
  }
  const runCurrentTabFill=async(mode:'auto'|'fixed',targetId?:string)=>{
    const fillId=targetId||ebayFillTargetId
    if(!fillId){setEbayError('请先选定要填写的商品：本地产品「主图点击」或优品仓库「进入发布」');return null}
    // B3：自动填写先取适用性计划——解析得出来就弹确认清单并整次停住，用户确认前一个字段都不落笔。
    if(mode==='auto'){
      try{
        const plan=await window.desktop.ebay.fitmentPlan(fillId)
        if(plan){setEbayError('');setFitmentConfirm({productId:fillId,plan});return null}
      }catch{
        // 取计划失败不阻断原有自动填写：按原口径直接落笔，适用性缺口由主进程在未填清单里点名。
      }
    }
    return fillCurrentTabNow(fillId,mode)
  }
  const fillCurrentTabNow=async(fillId:string,mode:'auto'|'fixed')=>{
    setEbayFillBusy(mode);setEbayError('')
    try{
      const preset=mode==='fixed'?readEbayFixedPreset():undefined
      const result=await window.desktop.ebay.fillCurrentTab(fillId,mode,preset)
      setNotice(`${mode==='auto'?'自动填写':'固定填写'}完成：已写 ${result.filledFields.length} 项（${result.filledFields.join('、')||'无'}）；跳过 ${result.skippedFields.length} 项（${result.skippedFields.join('、')||'无'}）。${result.inferredFields?.length?`推断待确认 ${result.inferredFields.length} 项（${result.inferredFields.join('、')}），可在页面人工修改。`:''}${result.warnings.join(' ')}尚未提交，最终提交仍由您在 eBay 页面点击。`)
      return result
    }catch(reason){setEbayError(readableError(reason,'填写失败'));return null}
    finally{setEbayFillBusy('')}
  }
  // B3：确认后才按原口径填属性，再写适用性；任何一步失败都只上屏中文点名，绝不静默。
  const confirmFitmentFill=async()=>{
    const pending=fitmentConfirm
    if(!pending)return
    setFitmentConfirm(null)
    const filled=await fillCurrentTabNow(pending.productId,'auto')
    if(!filled)return
    try{
      const result=await window.desktop.ebay.applyFitment(pending.productId,pending.plan)
      if(result.status==='APPLIED'){
        const trims=result.selectedTrims.length?`共勾选 ${result.selectedTrims.length} 个车款（${result.selectedTrims.slice(0,8).join('、')}${result.selectedTrims.length>8?' 等':''}）`:'未勾选到车款，请在页面人工核对'
        setNotice(`适用性已写入：品牌 ${pending.plan.make}、车型 ${pending.plan.model}、年份 ${pending.plan.years.join('、')}，${trims}。${result.warnings?.join(' ')||''}尚未提交，最终提交仍由您在 eBay 页面点击。`)
      }else{
        setEbayError(`适用性没有写入：${result.reason}`)
      }
    }catch(reason){setEbayError(readableError(reason,'写入适用性失败；请在 eBay 页面人工填写适用性'))}
  }
  const cancelFitmentFill=()=>{
    setFitmentConfirm(null)
    setNotice('已取消适用性确认：本次没有写入任何字段，eBay 页面保持原样。')
  }
  // 极简重构：浏览器侧「刊登资料」抽屉——按当前填写目标商品开本地编辑器的 details 态（仅eBay资料六段），
  // 与本地产品编辑共用同一 draft/保存/准备/读取链路；数据流零改动。
  const openListingDetails=()=>{
    const id=ebayFillTargetId
    const product=localProducts.find(item=>item.id===id)
    if(!product){setEbayError('请先选定要填写的商品：本地产品「主图点击」或优品仓库「进入发布」');return}
    setEbayError('')
    setLocalEditorProductId(product.id)
    setLocalEditorDraft(ebayLocalProductDraft(product))
    setLocalEditorMode('details')
  }
  // H4 功能键二「类目属性填写」：规则档＝本地同名值过 shared 白名单/Yes-No/长度判据；LLM 档＝现有百炼/DeepSeek
  // 通道只对待填槽位复核，答案再过同一套判据。结果写进草稿 itemSpecifics 并标来源与时间；人工值不覆盖（shared 判据）。
  const fillSpecificsFor=async(product:EbayLocalProduct|null,draft:EbayLocalProductUpdateInput|null,apply:(updater:(current:EbayLocalProductUpdateInput|null)=>EbayLocalProductUpdateInput|null)=>void,busyKey:string)=>{
    if(!product||!draft)return
    const section=attributeSlotsByProduct[product.id]?.section
    if(!section||!section.slots.length){setEbayError('还没有读到现网类目属性清单；请先点「读取类目属性」。');return}
    setBusy(busyKey);setEbayError('')
    try {
      const existing=draft.itemSpecifics||[]
      const rulePlan=planEbaySpecificsFill(section.slots,{title:draft.title,descriptionText:draft.descriptionText,local:existing},existing)
      const filledNames=new Set(rulePlan.fills.map(row=>row.name))
      const pending=section.slots.filter(slot=>!filledNames.has(slot.name))
      let llmRows:ReturnType<typeof applyLlmSpecificAnswers>=[]
      if(pending.length){
        try {
          const answers=await window.desktop.ebay.specificsLlmSuggestions({title:draft.title,descriptionText:draft.descriptionText,slots:pending.map(slot=>({name:slot.name,control:slot.control,options:ebaySpecificsLlmOptions(slot),maxLength:slot.maxLength}))})
          llmRows=applyLlmSpecificAnswers(pending,answers||[])
        } catch (reason) {
          setNotice(`AI 复核通道不可用（${readableError(reason,'调用失败')}），本次只按本地已记内容填写。`)
        }
      }
      const fills=[...rulePlan.fills,...llmRows]
      // K1：未填清单按最终 fills 反推——规则档跳过但 AI 填上的行不能再被点名成「本地没有该属性的记录」。
      const unfilled=ebaySpecificsUnfilledRows(section.slots,fills,rulePlan.skipped)
      const unfilledText=unfilled.map(item=>`${item.name}（${item.reason}）`).join('；')
      if(!fills.length){setEbayError(`本次没有可自动填写的槽位：${unfilledText||'现网清单为空'}`);return}
      const at=new Date().toLocaleString('zh-CN',{hour12:false})
      apply(current=>{
        if(!current)return current
        const list=[...(current.itemSpecifics||[])]
        for(const fill of fills){
          const index=list.findIndex(item=>item.name===fill.name)
          if(index>=0)list[index]={...list[index],value:fill.value,source:fill.source,needsConfirmation:fill.source==='AI'}
          else list.push({name:fill.name,value:fill.value,source:fill.source,needsConfirmation:fill.source==='AI'})
        }
        return {...current,itemSpecifics:list}
      })
      setSpecificsFilledAtByProduct(current=>({...current,[product.id]:at}))
      // A4：规则档现在有三种来源——本地同名值、描述键值行原文、AI 复核；上屏按来源分开计数，免得把描述原文算进「本地匹配」。
      const localCount=rulePlan.fills.filter(row=>row.source==='ENUM_MATCH').length
      const descriptionCount=rulePlan.fills.filter(row=>row.source==='DESCRIPTION').length
      setNotice(`类目属性已自动填写 ${fills.length} 项（本地匹配 ${localCount}、描述原文 ${descriptionCount}、AI 复核 ${llmRows.length}），未填 ${unfilled.length} 项：${unfilledText||'无'}。值仍可手改，保存新版本后随「保存并准备」写入 eBay 页。`)
    } finally {
      setBusy('')
    }
  }
  const localCategoryBackfillAttempted=useRef<Set<string>>(new Set())
  const storePathText=(categoryId:string)=>{const chain:string[]=[];let current=categoryWorkspace.categories.find(item=>item.categoryId===categoryId);while(current){chain.unshift(current.name);current=categoryWorkspace.categories.find(item=>item.categoryId===current!.parentCategoryId)}return chain.join(' / ')}
  // 自动分类双 miss 的统一回落类目：按名查当前店铺类目树，不硬编码 ID；缺节点时点名保留未分类
  const otherToolsFallbackCategory=()=>categoryWorkspace.categories.find(item=>item.name.trim().toLowerCase()==='other tools')||null
  const assignLocalCategoryFromTree=(categoryId:string)=>{
    if(localManualPick){setLocalManualPick(prev=>(prev?{...prev,categoryId}:prev));return}
    setSelectedCategoryId(categoryId)
  }
  // 本地卡类目选择与入库卡同构：自动分类只出建议待采纳，手动分类为草稿、确定才写店铺类目
  const adoptLocalSuggestion=(product:EbayLocalProduct)=>{const suggestion=localAutoSuggestions[product.id];if(!suggestion)return;setEbayError('');const pathText=storePathText(suggestion.categoryId);void window.desktop.ebay.setLocalCategory(product.id,suggestion.categoryId,suggestion.categoryName).then(updated=>{setLocalProducts(current=>[updated,...current.filter(item=>item.id!==updated.id)]);setNotice(`已采纳自动分类建议：${pathText}`)}).catch(reason=>setEbayError(readableError(reason,'更新本地产品类目失败')))}
  const enterLocalManualPick=(product:EbayLocalProduct)=>{setLocalManualPick({id:product.id,categoryId:product.categoryId&&categoryWorkspace.categories.some(item=>item.categoryId===product.categoryId)?product.categoryId:''});setEbayError('')}
  const exitLocalManualPick=()=>setLocalManualPick(null)
  const confirmLocalManualPick=(product:EbayLocalProduct)=>{if(!localManualPick||localManualPick.id!==product.id)return;const categoryId=localManualPick.categoryId;const node=categoryWorkspace.categories.find(item=>item.categoryId===categoryId);if(!node)return;setLocalManualPick(null);const pathText=storePathText(categoryId);void window.desktop.ebay.setLocalCategory(product.id,categoryId,node.name).then(updated=>{setLocalProducts(current=>[updated,...current.filter(item=>item.id!==updated.id)]);setNotice(`已按手动选择归位类目：${pathText}`)}).catch(reason=>setEbayError(readableError(reason,'更新本地产品类目失败')))}
  const autoClassifyLocalCard=(productId:string)=>{setEbayError('');setBusy(`local-classify:${productId}`);window.desktop.ebay.autoClassifyLocal(productId).then(result=>{const suggestedId=result.categoryId||'';if(suggestedId){setLocalAutoSuggestions(current=>({...current,[productId]:{categoryId:suggestedId,categoryName:result.categoryName}}));setNotice(`自动分类建议：${storePathText(suggestedId)}，点「采纳建议」归入`)}else{const fallback=otherToolsFallbackCategory();if(fallback){void window.desktop.ebay.setLocalCategory(productId,fallback.categoryId,fallback.name).then(updated=>{setLocalProducts(current=>[updated,...current.filter(item=>item.id!==updated.id)]);setNotice(`未匹配到合适类目，已统一归入 ${storePathText(fallback.categoryId)}。${result.reason||''}`)}).catch(reason=>setEbayError(readableError(reason,'归入 Other tools 失败')))}else{setEbayError(`${result.reason||'未匹配到合适类目'}；当前店铺类目树缺少 Other tools，请点「手动分类」点选或先补类目。`)}}}).catch(reason=>setEbayError(readableError(reason,'自动分类失败'))).finally(()=>setBusy(''))}
  useEffect(()=>{
    if(activeTab!=='local'||!activeStore)return
    if(localCategoryBackfillAttempted.current.has(activeStore.id))return
    if(!localProducts.length)return
    const classifyTargets=localProducts.filter(item=>!item.categoryId).slice(0,10)
    const termTargets=localProducts.filter(item=>!item.coreTermZh&&!item.coreTermEn&&!classifyTargets.some(entry=>entry.id===item.id)).slice(0,10)
    if(!classifyTargets.length&&!termTargets.length)return
    localCategoryBackfillAttempted.current.add(activeStore.id)
    void (async()=>{
      let hit=0
      let fallbackHit=0
      const reasons:string[]=[]
      for(const target of classifyTargets){
        try{
          const result=await window.desktop.ebay.autoClassifyLocal(target.id)
          if(result.categoryId){hit+=1;setLocalProducts(current=>[result.product,...current.filter(item=>item.id!==result.product.id)])}
          else{
            const fallback=otherToolsFallbackCategory()
            if(fallback){
              try{
                const updated=await window.desktop.ebay.setLocalCategory(target.id,fallback.categoryId,fallback.name)
                hit+=1;fallbackHit+=1
                setLocalProducts(current=>[updated,...current.filter(item=>item.id!==updated.id)])
              }catch(reason){reasons.push(readableError(reason,'归入 Other tools 失败'))}
            }else if(result.reason)reasons.push(result.reason)
          }
        }catch(reason){reasons.push(readableError(reason,'自动分类失败'))}
      }
      let termReason=''
      for(const target of termTargets){
        try{
          const result=await window.desktop.ebay.localCoreTerms(target.id)
          setLocalProducts(current=>[result.product,...current.filter(item=>item.id!==result.product.id)])
          if(result.reason&&!termReason)termReason=result.reason
        }catch(reason){if(!termReason)termReason=readableError(reason,'核心商品词提取失败')}
      }
      const miss=classifyTargets.length-hit
      const parts:string[]=[]
      if(classifyTargets.length)parts.push(`自动分类完成：${hit} 个产品已归入类目树${fallbackHit?`（含 ${fallbackHit} 个无合适类目统一归入 Other tools）`:''}${miss?`，${miss} 个无合适类目（可在本地详情手工选择）`:''}${reasons.length?`；${reasons[0]}`:''}`)
      if(termReason)parts.push(`核心商品词提取未完成：${termReason}`)
      if(parts.length)setNotice(parts.join('；'))
    })()
  },[activeTab,activeStore?.id,localProducts])
  const prepareLocalEditorInSellerHub=async()=>{if(!localEditorProductId||!localEditorDraft)return;const productId=localEditorProductId;const draftAtClick=localEditorDraft;setBusy(`local-prepare:${productId}`);setEbayError('');let savedDraft:ReturnType<typeof ebayLocalProductDraft>|null=null;try{let product=await window.desktop.ebay.updateLocalProduct(productId,localEditorDraft);product=await ensurePlatformCategoryBeforePublish(product);setLocalProducts(current=>[product,...current.filter(item=>item.id!==product.id)]);savedDraft=ebayLocalProductDraft(product);setActiveTab('browser');setLocalEditorProductId('');setLocalEditorDraft(null);const result=await window.desktop.ebay.prepareLocalProductRevision(product.id);const filled=[...new Set(result.filledFields)],skipped=[...new Set(result.skippedFields)];setNotice(`本地 V${product.versionCount} 已保存，${ebayPreparedNoticeLead(result,filled)}${skipped.length?` ${skipped.length} 项未能自动写入（${skipped.join('、')}），请在页面人工补齐。`:''}图片仍由您在页面人工核对，系统没有提交。`)}catch(reason){setLocalEditorProductId(productId);setLocalEditorDraft(savedDraft??draftAtClick);setActiveTab('local');reportEbayFailure(reason,'本地版本已保留，但准备 eBay 修改页面失败')}finally{setBusy('')}}
  const uploadLocalEditorMedia=async(files:File[])=>{if(!localEditorProductId||!localEditorDraft||!files.length)return;const remaining=Math.max(0,24-localEditorDraft.media.length);const selected=files.slice(0,remaining);if(!selected.length){setEbayError('eBay 商品图片最多保留 24 张');return}setBusy(`local-media:${localEditorProductId}`);setEbayError('');try{const uploaded:EbayLocalProductUpdateInput['media']=[];for(const file of selected){const base64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');reader.onerror=()=>reject(reader.error||new Error('读取图片失败'));reader.readAsDataURL(file)});uploaded.push(await window.desktop.ebay.addLocalProductMedia(localEditorProductId,{fileName:file.name,mimeType:file.type||'image/jpeg',base64}))}setLocalEditorDraft(current=>current?({...current,media:[...current.media,...uploaded].slice(0,24).map((media,sortOrder)=>({...media,sortOrder}))}):current);setNotice(`已添加 ${uploaded.length} 张图片，保存新版本后写入本地产品。`)}catch(reason){setEbayError(readableError(reason,'添加本地商品图片失败'))}finally{setBusy('')}}
  const retryLocalEditorMedia=async(product:EbayLocalProduct|null)=>{if(!product)return;setBusy(`local-retry-media:${product.id}`);setEbayError('');try{const updated=await window.desktop.ebay.retryLocalMedia(product.id);refreshLocalProduct(updated);if(localEditorProductId===updated.id)setLocalEditorDraft(ebayLocalProductDraft(updated));if(publishEditorDraftId===updated.id)setPublishEditorDraft(ebayLocalProductDraft(updated));const failed=updated.snapshot.media.filter(item=>item.downloadStatus!=='DOWNLOADED'||!item.localPath).length;setNotice(failed?`重新下载完成，仍有 ${failed} 项落盘失败：可再次重试，或改用「选择文件」上传本机图片。`:'失败图片已全部重新下载到本地，「至少需要 1 张已保存到本地的商品图片」提示已消除。')}catch(reason){setEbayError(readableError(reason,'重新下载本地图片失败'))}finally{setBusy('')}}
  const removeLocalFromStage=async(product:EbayLocalProduct)=>{setBusy(`remove-local-stage:${product.id}`);setEbayError('');try{await window.desktop.ebay.removeLocalProductFromStage(product.id);setLocalProducts(current=>current.filter(item=>item.id!==product.id));if(selectedLocalProductId===product.id){setSelectedLocalProductId('');setSelectedListingId('')}setNotice(`已把「${product.title}」移出本地产品；历史快照与本地图片均保留，eBay 在线刊登未修改。`)}catch(reason){reportEbayFailure(reason,'移出本地产品失败')}finally{setBusy('')}}
  const removeLocalListing=async(item:EbayListing)=>{if(!activeStore)return;const confirmed=window.confirm(`确定从本地“线上产品”库彻底删除这个商品吗？\n\n${item.title}\n\n数据库记录会被物理删除，但不会结束或删除 eBay 平台上的在线刊登。之后再次采集时会作为新商品收录。`);if(!confirmed)return;setBusy(`remove:${item.id}`);setEbayError('');try{await window.desktop.ebay.removeLocalListing(activeStore.id,item.listingId);setListings(current=>current.filter(entry=>entry.id!==item.id));if(selectedListingId===item.id)setSelectedListingId('');await refreshStores();setNotice('商品已从本地数据库物理删除；eBay 在线刊登未被修改，再次采集时可作为新商品收录。')}catch(reason){setEbayError(readableError(reason,'删除线上产品失败'))}finally{setBusy('')}}
  const syncListingDetails=async(item=selectedListing)=>{if(!activeStore||!item)return null;setBusy(`details:${item.id}`);setEbayError('');try{const product=await window.desktop.ebay.downloadLocalProduct(activeStore.id,item.listingId);setLocalProducts(current=>[product,...current.filter(entry=>entry.id!==product.id)]);setSelectedLocalProductId(product.id);const updated=product.snapshot.sourceListing;setListings(current=>current.map(entry=>entry.id===updated.id?updated:entry));const synced=(updated.itemSpecifics||[]).map(specific=>({name:specific.name,value:specific.value,priority:'RECOMMENDED' as const,confidence:'HIGH' as const,needsConfirmation:false,source:'eBay 本地快照已保存'}));setTitleResult(current=>current?{...current,itemSpecifics:synced}:current);setSelectedReferenceUrls(current=>{const valid=new Set([...(updated.imageUrls||[]),updated.imageUrl].filter(Boolean));const next=current.filter(url=>valid.has(url));if(next.length!==current.length)saveEbayImageReferenceSelection(updated.listingId,next);return next});setImageCandidateReviews({});setAcceptedGeneratedImages({});setManuallyAcceptedShots({});setFinalImageInspection(null);setSourceImageRetry({});setNotice(`本地快照已更新至 V${product.versionCount}：${product.snapshot.media.filter(media=>media.downloadStatus==='DOWNLOADED').length} 张本地图片、${synced.length} 个 Item specifics，完整度 ${product.snapshot.completeness}%。`);return updated}catch(reason){setEbayError(readableError(reason,'更新本地产品快照失败'));return null}finally{if(activeTab!=='browser')void window.desktop.browser.hide();setBusy('')}}
  useEffect(()=>{
    if(activeTab!=='optimize'||optimizeMode!=='image'||!selectedListing||selectedSourceImages.length>1)return
    const key=`${selectedListing.id}:${selectedListing.updatedAt}`
    if(ebayImageSyncAttempted.current.has(key))return
    ebayImageSyncAttempted.current.add(key)
    void syncListingDetails(selectedListing)
  },[activeTab,optimizeMode,selectedListing?.id,selectedListing?.updatedAt])
  const updateResearchQuery=(value:string)=>{if(!selectedListing||!activeStore)return;setResearchQuery(value);saveEbayResearchQueryPreference(activeStore.id,selectedListing.listingId,{query:normalizeEbayMarketQuery(value),source:'MANUAL',locked:false})}
  const runMarketResearch=async()=>{
    if(!selectedListing||!activeStore)return
    if(!researchQuery.trim()){setEbayError('请输入能代表该商品的核心商品词');return}
    const request={storeId:activeStore.id,listingId:selectedListing.listingId,query:normalizeEbayMarketQuery(researchQuery),periodDays:researchPeriod,allowOmkarFallback:omkarFallbackAllowed}
    setBusy('market-research');setEbayError('');setMarketResearchNotice('');setEbayErrorAction(null);setEbayErrorActionFor('')
    try{
      const snapshot=await window.desktop.ebay.runMarketResearch(request)
      setMarketResearch(snapshot);setMarketResearchHistory(current=>[snapshot,...current.filter(item=>item.id!==snapshot.id)].slice(0,30));setResearchQuery(snapshot.query);setResearchPeriod(snapshot.periodDays===30||snapshot.periodDays===365?snapshot.periodDays:90);setTitleResult(null);setSelectedTitle('');setTitleDecision(null);titleDraftStore.current.MARKET={result:null,selectedTitle:''}
      const source=ebayMarketResearchChannelLabel(snapshot.source)
      const channelNotes=(snapshot.filters||[]).filter(item=>item.label==='来源说明'||item.label==='类目筛选').map(item=>item.value).join('；')
      if(snapshot.sampleCount>0){
        setMarketResearchNotice(`市场检索完成：通过 ${source} 读取 ${snapshot.sampleCount} 个真实结果。${snapshot.source==='EBAY_PRODUCT_RESEARCH'?'':'本次未能使用 eBay 登录态 Product Research，请核对来源。'}${channelNotes?`来源说明：${channelNotes}。`:''}已保留最新结论与建议关键词，请核对后生成六套标题方案。${snapshot.coreVariantsFallback?'千问变体拟定不可用，候选市场词已回落高频词表。':''}`)
      }else{
        setMarketResearchNotice(`市场检索完成但通过 ${source} 读取 0 个已成交样本。请更换核心商品词或扩大时间范围后重新检索。${channelNotes?`来源说明：${channelNotes}。`:''}`)
      }
    }catch(reason){
      const message=readableError(reason,'eBay 市场检索失败')
      setEbayError(message)
      const openResearch=()=>{if(activeStore&&selectedListing)void window.desktop.ebay.openMarketResearch({storeId:activeStore.id,listingId:selectedListing.listingId,query:researchQuery.trim()||selectedListing.title,periodDays:researchPeriod}).catch(()=>undefined)}
      if(/登录|会话已失效|安全验证|验证码/.test(message)){setEbayErrorActionFor(message);setEbayErrorAction({label:'去店铺采集重新登录 eBay',run:()=>setActiveTab('browser')})}
      else if(/401|403|invalid_api_key|missing_api_key|authentication|api key/i.test(message)){setEbayErrorActionFor(message);setEbayErrorAction({label:'去 Amazon 数据源配置重存 Key',run:()=>onOpenAmazonDataSource?.()})}
      else if(/成交|Research products|样本|类目/.test(message)){setEbayErrorActionFor(message);setEbayErrorAction({label:'打开 eBay 研究页核对条件',run:openResearch})}
      else{setEbayErrorAction(null);setEbayErrorActionFor('')}
    }finally{setBusy('')}
  }
  const decideMarketTerm=async(kind:'KEYWORD'|'COMBINATION'|'VARIANT',term:string,status:'CONFIRMED'|'REVIEW'|'EXCLUDED')=>{if(!selectedListing||!activeStore)return;const key=`market-decision:${kind}:${term}`;setBusy(key);setEbayError('');try{const snapshot=await window.desktop.ebay.decideMarketResearch({storeId:activeStore.id,listingId:selectedListing.listingId,kind,term,status});setMarketResearch(snapshot);setTitleResult(null);setSelectedTitle('');setTitleDecision(null);titleDraftStore.current.MARKET={result:null,selectedTitle:''};setNotice(status==='CONFIRMED'?`已确认“${term}”与当前商品事实一致。`:status==='EXCLUDED'?`已排除“${term}”，生成标题时不会使用。`:`“${term}”已恢复为待核对。`)}catch(reason){setEbayError(readableError(reason,'市场词决策保存失败'))}finally{setBusy('')}}
  // DeepSeek 侧失败（Key 失效、连不上、超时）都能在 AI总部 大模型 API Key 页自查并连接测试，故统一挂跳转按钮
  const attachAiServiceAction=(display:string)=>{if(!/DeepSeek|大模型|API Key|余额不足|未能连上|无法连接|401|403/i.test(display))return;setEbayErrorActionFor(display);setEbayErrorAction({label:'去 AI总部 大模型 API Key 配置',run:()=>onOpenLlmKeys?.()})}
  const loadTitleFactsPreview=async()=>{if(!selectedListing)return;setTitleFactsPreviewBusy(true);setTitleFactsPreviewError('');try{const preview=await runWithSessionRetry(token=>window.desktop.ebay.titleFactsPreview({storeId:activeStore?.id,listingId:selectedListing.listingId},token));setTitleFactsPreview(preview)}catch(reason){setTitleFactsPreview(null);setTitleFactsPreviewError(readableError(reason,'读取事实源失败'))}finally{setTitleFactsPreviewBusy(false)}}
  const loadOriginalInfoPreview=async()=>{setOriginalInfoTranslationError('');await loadTitleFactsPreview()}
  useEffect(()=>{if(titleSourceTab!=='ORIGINAL_FACTS'||!selectedListing?.listingId)return;void loadTitleFactsPreview()},[titleSourceTab,selectedListing?.listingId,activeStore?.id])
  const optimizeTitleFromFacts=async()=>{if(!selectedListing)return;if(!selectedOriginalTitleVerified){setEbayError('当前商品尚未取得 eBay 可验证原标题，请返回“店铺采集”，在店铺商品列表页重新采集。');return}setBusy('optimize-title-facts');setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('');try{const result=await runWithSessionRetry(token=>window.desktop.ebay.optimizeTitleFromFacts({listingId:selectedListing.listingId,title:selectedOriginalTitle,categoryName:selectedListing.categoryName,marketplaceId:selectedListing.marketplaceId,sku:selectedListing.sku,itemSpecifics:selectedListing.itemSpecifics||[],condition:selectedListing.condition||'',verifiedDescription:selectedLocalProduct?.snapshot.details.descriptionText||'',mode:'ORIGINAL_FACTS'},token));const preferred=pickDefaultFactsTitleVariant(result);setTitleResult(result);setTitleDecision(null);setSelectedTitle(preferred);titleDraftStore.current.ORIGINAL_FACTS={result,selectedTitle:preferred};setNotice('原标优化两套标题方案已生成，中文直译正在同步。')}catch(reason){setEbayError(readableError(reason,'原标优化生成失败'))}finally{setBusy('')}}
  const optimizeTitle=async()=>{if(!selectedListing)return;if(!selectedOriginalTitleVerified){setEbayError('当前商品尚未取得 eBay 可验证原标题，请返回“店铺采集”，在店铺商品列表页重新采集。');return}if(!marketResearchCurrent||!marketResearch){setEbayError('市场调研条件已变化，请按当前关键词、时间、类目和 Condition 重新获取数据。');return}if(!confirmedMarketTerms){setEbayError('请至少确认一个与当前商品事实一致的市场词，再生成标题。');return}setBusy('optimize-title');setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('');try{const result=await window.desktop.ebay.optimizeTitle({listingId:selectedListing.listingId,title:selectedOriginalTitle,categoryName:selectedListing.categoryName,marketplaceId:selectedListing.marketplaceId,sku:selectedListing.sku,itemSpecifics:selectedListing.itemSpecifics||[],condition:selectedListing.condition||'',verifiedDescription:selectedLocalProduct?.snapshot.details.descriptionText||'',marketResearch:{...marketResearch,combinations:[...marketResearch.combinations,...(marketResearch.coreVariants||[]).filter(item=>item.factStatus==='CONFIRMED')]},marketResearchHistory});setTitleResult(result);setTitleDecision(null);setSelectedTitle(result.variants.find(item=>item.id==='BALANCED')?.title||result.optimizedTitle);titleDraftStore.current.MARKET={result,selectedTitle:result.variants.find(item=>item.id==='BALANCED')?.title||result.optimizedTitle};setNotice('新版六套标题方案已生成，中文直译正在同步。')}catch(reason){const message=readableError(reason,'AI优化生成失败');const display=/insufficient balance/i.test(message)?'AI服务余额不足，标题、属性和描述生成暂不可用；产品合规检查仍可正常使用。':message;setEbayError(display);attachAiServiceAction(display)}finally{setBusy('')}}
  // 未核实词人工核认：逐词勾选/撤销，按「店铺＋商品＋标题文本」落盘；核认只放行未核实词，其余阻断仍由审计拦
  const toggleTitleManualVerify=(title:string,term:string)=>{
    if(!activeStore||!selectedListing)return
    const terms=titleManualVerified[title]||[]
    const next=terms.includes(term)?terms.filter(item=>item!==term):[...terms,term]
    const updated={...titleManualVerified,[title]:next}
    setTitleManualVerified(updated)
    saveEbayTitleManualVerify(activeStore.id,selectedListing.listingId,updated)
  }
  const renderTitleManualVerify=(title:string,audit:EbayTitleAudit)=>audit.unverifiedTerms.length?<div className="ebay-title-manual-verify">{audit.unverifiedTerms.map(term=>{const verified=!audit.pendingUnverifiedTerms.includes(term);return <span key={term} className={verified?'verified':''}><em>{verified?`已人工核实：${term}`:`未核实：${term}`}</em><button type="button" onClick={()=>toggleTitleManualVerify(title,term)}>{verified?'撤销核认':'我已核实'}</button></span>})}</div>:null
  const confirmTitleDecision=async()=>{if(!activeStore||!selectedListing||!titleResult||!selectedTitle||!selectedTitleAudit)return;const factsOnly=titleSourceTab==='ORIGINAL_FACTS';if(!factsOnly&&!marketResearch)return;const variant=titleResult.variants.find(item=>item.title===selectedTitle);if(!variant){setEbayError('请选择本次生成的一个标题方案');return}if(!selectedTitleAudit.passed){setEbayError('当前标题未通过字符、重复词或商品事实检查，请改选其他方案。');return}setBusy('confirm-title');setEbayError('');try{const decision=await runWithSessionRetry(token=>window.desktop.ebay.confirmTitleDecision({storeId:activeStore.id,listingId:selectedListing.listingId,originalTitle:selectedOriginalTitle,selectedTitle,selectedVariantId:variant.id,variants:titleResult.variants,verifiedFacts:titleAuditVerifiedFacts,manuallyVerifiedTerms:titleManualVerified[selectedTitle]||[],...(factsOnly?{source:'ORIGINAL_FACTS',factsKey:titleResult.factsKey,researchSnapshotId:''}:{source:'MARKET',researchSnapshotId:marketResearch!.id})},token));setTitleDecision(decision);setNotice('标题审核结果和证据快照已保存；不会在当前环节打开或写入 eBay，将在最终发布确认时统一交付。')}catch(reason){const detail=readableError(reason,'标题审核保存失败');setEbayError(detail==='请求参数不合法'||detail==='标题审核保存失败'?'标题审核保存失败：服务端未接受标题确认参数（服务端可能尚未升级支持原标优化方案编号），请联系管理员升级服务端后重试，或点击「重新生成两套标题方案」重新生成后再确认。':detail,'optimize','title')}finally{setBusy('')}}
  const clearImageWorkflowForSourceChange=()=>{
    setImageCandidateReviews({})
    setAcceptedGeneratedImages({})
    setManuallyAcceptedShots({})
    setFinalImageInspection(null)
  }
  // 「02 选择原图」：单张“选用”勾选切换（仅改草稿，点“确定”后才提交生效）
  const toggleSourceDraftSelection=(url:string)=>{
    setSourceDraftSelection(current=>current.includes(url)?current.filter(item=>item!==url):[...current,url])
  }
  // 「02 选择原图」：点击“确定”提交当前勾选，按商品持久化；原图集合变化后清空已生成的图片工作流
  const confirmSourceSelection=()=>{
    if(!selectedListing)return
    setConfirmedSourceSelection(sourceDraftSelection)
    saveEbaySourceSelection(selectedListing.listingId,sourceDraftSelection)
    setSourceGridExpanded(false)
    clearImageWorkflowForSourceChange()
    setNotice(`已确定选用 ${sourceDraftSelection.length} 张原图，后续生成阶段仅使用这些图。`)
  }
  /** 从原图选区剔除某张（简版档「非图文页图集」或尺寸不合格时调用） */
  const removeFromSourceSelection=(url:string)=>{
    if(!selectedListing)return
    setSourceDraftSelection(current=>current.filter(item=>item!==url))
    setConfirmedSourceSelection(current=>current?current.filter(item=>item!==url):null)
    saveEbaySourceSelection(selectedListing.listingId,sourceDraftSelection.filter(item=>item!==url))
    clearImageWorkflowForSourceChange()
    setNotice(`已从选区剔除 1 张原图。`)
  }
  const applyImageRoleSuggestions=(suggestions:Record<string,EbayImageSourceRole>,mode:'AUTO'|'ALL')=>{
    if(!selectedListing||!Object.keys(suggestions).length)return 0
    const touched=readEbayImageSourceTouched(selectedListing.listingId)
    const normalized=normalizeEbayImageSourceCuration(selectedSourceImages,readEbayImageSourceCuration(selectedListing.listingId))
    const next={...normalized}
    let applied=0
    selectedSourceImages.forEach((url,index)=>{
      const role=suggestions[url]
      const current=next[url]
      // 首图始终保持 HERO；手动标注过、已排除或建议不合法的条目不覆盖
      if(!role||!current||index===0||touched.has(url)||!current.enabled||role==='UNUSED'||!ebayImageSourceRoles.includes(role))return
      // AUTO 模式只覆盖仍为 normalize 默认值的条目；一键采纳覆盖所有未手动改过的条目
      if(mode==='AUTO'&&current.role!=='DETAIL')return
      if(current.role===role)return
      next[url]={...current,role}
      applied+=1
    })
    if(!applied)return 0
    setImageSourceCuration(next)
    saveEbayImageSourceCuration(selectedListing.listingId,next)
    return applied
  }
  // 人工改某张原图的角色：写回 curation 并登记 touched，自动识别不再覆盖这张图；首图固定主图、不提供「不使用」
  const setImageSourceRoleManually=(url:string,role:EbayImageSourceRole)=>{
    if(!selectedListing||!ebayImageSourceRoles.includes(role)||role==='UNUSED')return
    if(selectedSourceImages.indexOf(url)<=0)return
    const normalized=normalizeEbayImageSourceCuration(selectedSourceImages,readEbayImageSourceCuration(selectedListing.listingId))
    const current=normalized[url]
    if(!current||current.role===role)return
    const next={...normalized,[url]:{enabled:true,role}}
    setImageSourceCuration(next)
    saveEbayImageSourceCuration(selectedListing.listingId,next)
    const touched=readEbayImageSourceTouched(selectedListing.listingId)
    touched.add(url)
    saveEbayImageSourceTouched(selectedListing.listingId,touched)
    setNotice(`已把 1 张原图改为「${ebayImageSourceRoleLabels[role]}」，自动识别不会再覆盖这张图。`)
  }
  // 原图转存成功后面板回传新地址：App 自己把原图集合换成转存地址，并把按地址保存的选区、角色、参考图勾选与手动标注同一批次一起搬
  const applyStoredSourceUrls=(pairs:StoredSourceUrlPair[])=>{
    if(!selectedListing||!pairs.length)return
    const listingId=selectedListing.listingId
    const rawUrls=[...(selectedListing.imageUrls||[]),selectedListing.imageUrl].filter(Boolean)
    const {remap,applied}=mergeStoredSourceUrls(rawUrls,pairs,storedSourceUrls)
    if(!applied)return
    const swap=(urls:string[])=>swapSourceUrls(urls,remap)
    saveEbayStoredSourceUrls(listingId,remap)
    saveEbayImageSourceCuration(listingId,swapCurationKeys(readEbayImageSourceCuration(listingId),remap))
    const savedSelection=readEbaySourceSelection(listingId)
    if(savedSelection!==null)saveEbaySourceSelection(listingId,swap(savedSelection))
    saveEbayImageReferenceSelection(listingId,swap(readEbayImageReferenceSelection(listingId)))
    saveEbayImageSourceTouched(listingId,new Set(swap([...readEbayImageSourceTouched(listingId)])))
    setStoredSourceUrls(remap)
    setImageSourceCuration(current=>swapCurationKeys(current,remap))
    setSourceDraftSelection(swap)
    setConfirmedSourceSelection(current=>current?swap(current):null)
    setSelectedReferenceUrls(swap)
    setNotice(`已把 ${applied} 张原图换成转存后的地址，原图选择与角色标注保持不变。`)
  }
  // 「02 选择原图」初始化：切换商品或原图列表变化时，恢复已持久化的“确定”选择；从未确定过则默认全选（待用户点“确定”提交）
  useEffect(()=>{
    if(!selectedListing){setConfirmedSourceSelection(null);setSourceDraftSelection([]);setSourceGridExpanded(true);return}
    const saved=readEbaySourceSelection(selectedListing.listingId)
    if(saved!==null){
      const valid=saved.filter(url=>selectedSourceImages.includes(url))
      setConfirmedSourceSelection(valid)
      setSourceDraftSelection(valid)
      setSourceGridExpanded(false)
    } else {
      setConfirmedSourceSelection(null)
      setSourceDraftSelection(selectedSourceImages)
      setSourceGridExpanded(true)
    }
  },[selectedListing?.listingId,selectedSourceImagesKey])
  // 原图列表载入后立即自动预选分类（不再等到分镜卡生成后）；仅在该商品还没有任何手动分类记录时触发，同一图集只执行一次
  useEffect(()=>{
    if(activeTab!=='optimize'||optimizeMode!=='image'||!selectedListing||!activeImageSourceImages.length)return
    const key=`${selectedListing.listingId}:${selectedSourceImagesKey}`
    if(ebayImageAutoRoleAttempted.current.has(key))return
    if(readEbayImageSourceTouched(selectedListing.listingId).size)return
    ebayImageAutoRoleAttempted.current.add(key)
    let cancelled=false
    const identifyingNotice=`正在自动识别 ${activeImageSourceImages.length} 张图片的分类…`
    const clearIdentifyingNotice=()=>setNotice(current=>current===identifyingNotice?'':current)
    const reportRoleRecognitionIssue=(message:string)=>{
      if(cancelled)return
      setNotice(message)
      setNoticeActionFor(message)
      setNoticeAction({label:'去手动标注',run:()=>{document.querySelector<HTMLElement>('.ebay-stage-source-grid')?.scrollIntoView({behavior:'smooth',block:'center'})}})
    }
    setNotice(identifyingNotice)
    void window.desktop.image.suggestRoles({sourceImages:activeImageSourceImages,title:selectedTitleEnglish||selectedListing.title}).then(result=>{
      if(cancelled)return
      if(readEbayImageSourceTouched(selectedListing.listingId).size){clearIdentifyingNotice();return}
      const suggestions=Object.fromEntries(Object.entries(result.suggestions).filter(([,role])=>ebayImageSourceRoles.includes(role))) as Record<string,EbayImageSourceRole>
      if(!Object.keys(suggestions).length){reportRoleRecognitionIssue('自动识别图片分类未完成：识别服务没有返回任何可用分类。原图分类保持不变，你可以点图片下方的标识手动标注。');return}
      const applied=applyImageRoleSuggestions(suggestions,'AUTO')
      if(!applied){reportRoleRecognitionIssue('自动识别已完成，但没有需要更新的分类（识别结果与现有分类一致）。需要调整时，点图片下方的标识手动标注。');return}
      setNotice(`已自动分类 ${applied} 张原图，请在图片检查卡片中核对；手动改过分类的图片和首图不会被覆盖。`)
    }).catch(reason=>{
      if(cancelled)return
      if(readEbayImageSourceTouched(selectedListing.listingId).size){clearIdentifyingNotice();return}
      reportRoleRecognitionIssue(`自动识别图片分类未完成：${describeEbayImageRoleRecognitionError(reason)}。原图分类保持不变，你可以点图片下方的标识手动标注。`)
    })
    return()=>{cancelled=true;clearIdentifyingNotice()}
  },[activeTab,optimizeMode,selectedListing?.listingId,selectedSourceImagesKey,activeImageSourceImages.length])
  // 手动采纳的草稿地址；与自动通过的草稿一样可进入确认采用与自然化流程
  const manuallyAcceptedImageUrls=new Set(Object.values(manuallyAcceptedShots))
  const isGeneratedImageUsable=(purpose:EbayImagePurpose,imageUrl:string)=>imageCandidateReviews[purpose]?.find(item=>item.candidateUrl===imageUrl)?.status==='PASSED'||manuallyAcceptedImageUrls.has(imageUrl)
  const persistContentOptimization=async(result:EbayContentOptimizationResult)=>{
    if(!activeStore||!selectedListing||!selectedTitle)throw new Error('当前商品或标题尚未准备完成')
    const saved=await window.desktop.ebay.saveContentOptimization({storeId:activeStore.id,listingId:selectedListing.listingId,selectedTitle,result})
    setContentResult(saved.result)
    setContentResultTitle(saved.selectedTitle)
    setTitleResult(current=>current?{...current,description:saved.result.englishDescription}:current)
    return saved.result
  }
  const optimizeContent=async()=>{if(!selectedListing||!activeStore||!selectedTitle||!titleDecisionCurrent){setEbayError('请先在标题与关键词阶段选择方案并完成第四阶段审核确认');setOptimizeMode('title');return}setBusy('optimize-content');setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('');try{const result=await runWithSessionRetry(token=>window.desktop.ebay.optimizeContent({listingId:selectedListing.listingId,originalTitle:selectedOriginalTitle||selectedListing.title,selectedTitle,categoryName:selectedListing.categoryName,condition:selectedListing.condition,itemSpecifics:(titleResult?.itemSpecifics||selectedListing.itemSpecifics||[]).map(item=>({name:item.name,value:item.value})),sourceDescription:selectedLocalProduct?.snapshot.details.descriptionText||'',sellerNotes:selectedLocalProduct?.snapshot.details.sellerNotes||''},token));const saved=await persistContentOptimization(result);setNotice(`详情页已按 ${saved.sourceFacts.length} 条原始事实重新分类排版并自动保存，事实覆盖率 ${saved.validation.factCoverage}%；程序重启后会继续保留。`)}catch(reason){const display=readableError(reason,'AI详情内容生成或保存失败');setEbayError(display);attachAiServiceAction(display)}finally{setBusy('')}}
  const syncContentTranslation=async()=>{if(!contentResult||!currentContentTranslation)return;const pending=currentContentTranslation.segments.filter(segment=>segment.status!=='SYNCED');if(!pending.length){setNotice('中英文逐段翻译已经同步，无需重复翻译。');return}setBusy('translate-content');setEbayError('');try{const translated=await window.desktop.ebay.translateContent({segments:pending.map(segment=>({id:segment.id,english:segment.english}))});const updates=new Map(translated.segments.map(segment=>[segment.id,segment]));const segments=currentContentTranslation.segments.map(segment=>updates.get(segment.id)||segment);const translation={...translated,segments};await persistContentOptimization({...contentResult,englishDescription:currentEnglishDescription,translation,chineseReference:segments.map(segment=>segment.chinese).filter(Boolean).join('\n')});if(translated.error)setEbayError(`Qwen-MT Flash 翻译未完成：${translated.error}`);else setNotice(`Qwen-MT Flash 已同步并保存 ${translated.segments.length} 个变化段落，中英文编号、数量和顺序保持一致。`)}catch(reason){setEbayError(readableError(reason,'Qwen-MT Flash 翻译或保存失败'))}finally{setBusy('')}}
  const syncOriginalInfoTranslation=async()=>{
    if(!selectedListing||!currentOriginalInfoTranslation)return
    const listingId=selectedListing.listingId
    const pending=currentOriginalInfoTranslation.segments.filter(segment=>segment.status!=='SYNCED')
    if(!pending.length)return
    setOriginalInfoTranslationBusy(true)
    setOriginalInfoTranslationError('')
    try{
      const translated=await window.desktop.ebay.translateContent({segments:pending.map(segment=>({id:segment.id,english:segment.english}))})
      const updates=new Map(translated.segments.map(segment=>[segment.id,segment]))
      const translation={...translated,segments:currentOriginalInfoTranslation.segments.map(segment=>updates.get(segment.id)||segment)}
      setOriginalInfoTranslations(current=>({...current,[listingId]:translation}))
      if(translated.error)setOriginalInfoTranslationError(`产品原始信息翻译失败：${translated.error}`)
    }catch(reason){
      setOriginalInfoTranslationError(readableError(reason,'产品原始信息翻译失败'))
    }finally{
      setOriginalInfoTranslationBusy(false)
    }
  }
  const editFinalEnglishDescription=(description:string)=>{
    setTitleResult(current=>current?{...current,description}:current)
    setContentResult(current=>current?{...current,englishDescription:description}:current)
  }
  const saveFinalEnglishDescription=async(description:string)=>{
    if(!contentResult||!description.trim())return
    setBusy('save-content-edit')
    setEbayError('')
    try{
      await persistContentOptimization({...contentResult,englishDescription:description})
      setNotice('最终英文详情页修改已自动保存。')
    }catch(reason){setEbayError(readableError(reason,'最终英文详情保存失败'))}finally{setBusy('')}
  }
  const selectedImageModel=imageModels.find(model=>model.id===imageModel)
  const selectedImageModelReferenceLimit=ebayImageModelReferenceLimit(selectedImageModel)
  const confirmedGeneratedImages=ebayImagePurposes.reduce<Partial<Record<EbayImagePurpose,string[]>>>((current,purpose)=>{
    const imageUrls=(acceptedGeneratedImages[purpose]||[]).filter(imageUrl=>isGeneratedImageUsable(purpose,imageUrl))
    if(imageUrls.length)current[purpose]=imageUrls
    return current
  },{})
  const acceptedImagePurposes=ebayImagePurposes.filter(purpose=>confirmedGeneratedImages[purpose]?.length)
  const allImagePurposesAccepted=acceptedImagePurposes.length===ebayImagePurposes.length
  // 所有确认图扁平化去重（自然化按 url 粒度逐张处理）
  const confirmedGeneratedImageUrls=[...new Set(Object.values(confirmedGeneratedImages).flat())]
  const imageAdoptionComplete=Boolean(allImagePurposesAccepted&&confirmedGeneratedImageUrls.length)
  const finalImageUrls=(()=>{
    const images=[...selectedSourceImages]
    if(!images.length&&selectedListing?.imageUrl&&!deadSourceUrlSet.has(selectedListing.imageUrl))images.push(selectedListing.imageUrl)
    // 主图替换原图列表第 1 张
    const heroUrl=(confirmedGeneratedImages.HERO||[])[0]
    if(heroUrl){if(images.length)images[0]=heroUrl;else images.push(heroUrl)}
    // 其余阶段（产品图/痛点图/场景图）的确认图全部追加到列表末尾
    for(const purpose of ebayImagePurposes){
      if(purpose==='HERO')continue
      for(const url of (confirmedGeneratedImages[purpose]||[]))images.push(url)
    }
    return [...new Set(images.filter(Boolean))]
  })()
  const finalImageFingerprint=finalImageUrls.map(url=>url.startsWith('data:image/')?`${url.slice(0,32)}:${url.length}:${url.slice(-48)}`:url).join('|')
  const optimizedImage=finalImageUrls[0]||selectedSourceImage||(selectedListing?.imageUrl&&!deadSourceUrlSet.has(selectedListing.imageUrl)?selectedListing.imageUrl:'')||''
  const complianceRequest:ComplianceCheckRequest|null=selectedListing?{productId:selectedListing.id,platform:'EBAY',marketplaceSite:selectedListing.marketplaceId||'EBAY_US',country:ebayCountryForMarketplace(selectedListing.marketplaceId||'EBAY_US'),categoryId:selectedListing.categoryId,categoryName:selectedListing.categoryName,title:selectedTitle||selectedOriginalTitle||selectedListing.title,description:titleResult?.description||selectedLocalProduct?.snapshot.details.descriptionText||selectedLocalProduct?.snapshot.details.descriptionHtml||'',imageUrl:optimizedImage,itemSpecifics:(titleResult?.itemSpecifics||selectedListing.itemSpecifics||[]).map(item=>({name:item.name,value:item.value}))}:null
  const complianceInputFingerprint=complianceRequest?complianceCheckFingerprint(complianceRequest):''
  const complianceIsCurrent=Boolean(complianceCheck&&complianceCheck.inputFingerprint===complianceInputFingerprint&&complianceCheck.gateStatus!=='RECHECK_REQUIRED')
  const runComplianceCheckNow=async()=>{if(!complianceRequest||complianceAutoRunning)return;setComplianceAutoRunning(true);setComplianceAutoError('');setEbayError('');try{const result=await window.desktop.compliance.check(complianceRequest);setComplianceCheck(result);setComplianceReviewed(Boolean(result.reviewedAt))}catch(reason){const message=readableError(reason,'eBay详情页手动重新检查失败');setComplianceAutoError(message);setEbayError(message)}finally{setComplianceAutoRunning(false)}}
  useEffect(()=>{
    if(activeTab!=='optimize'||!selectedListing||!complianceRequest)return
    let cancelled=false
    setComplianceAutoError('')
    const timer=window.setTimeout(()=>{
      setComplianceAutoRunning(true)
      void window.desktop.compliance.latestCheck(selectedListing.id).then(async latest=>{
        if(cancelled)return
        if(latest&&latest.inputFingerprint===complianceInputFingerprint&&latest.gateStatus!=='RECHECK_REQUIRED'){
          setComplianceCheck(latest);setComplianceReviewed(Boolean(latest.reviewedAt));return
        }
        const result=await window.desktop.compliance.check(complianceRequest)
        if(cancelled)return
        setComplianceCheck(result);setComplianceReviewed(Boolean(result.reviewedAt))
      }).catch(reason=>{if(!cancelled){const message=readableError(reason,'eBay详情页自动检查失败');setComplianceAutoError(message);setEbayError(message)}}).finally(()=>{if(!cancelled)setComplianceAutoRunning(false)})
    },600)
    return()=>{cancelled=true;window.clearTimeout(timer);setComplianceAutoRunning(false)}
  },[activeTab,selectedListing?.id,complianceInputFingerprint])
  useEffect(()=>{
    let cancelled=false
    setFinalImageInspection(null)
    // 部分/零采纳沿用原图也允许进入后续环节（图片阶段「四类未齐仅提示」口径），
    // 故只要有最终图集就必须真跑检查；若以采纳齐全为触发条件，定价步会永久停「检查尚未返回」并禁用保存
    if(!finalImageUrls.length)return()=>{cancelled=true}
    setFinalImageChecking(true)
    const timer=window.setTimeout(()=>{
      void window.desktop.ebay.inspectFinalImages(finalImageUrls).then(report=>{
        if(!cancelled){setFinalImageInspection(report);setFinalImageCheckError('')}
      }).catch(reason=>{
        if(!cancelled)setFinalImageCheckError(readableError(reason,'最终图片自动检查失败，可点击「立即重新检查最终图集」重试。'))
      }).finally(()=>{
        if(!cancelled)setFinalImageChecking(false)
      })
    },400)
    return()=>{cancelled=true;window.clearTimeout(timer);setFinalImageChecking(false)}
  },[finalImageFingerprint])
  const runFinalImageInspectionNow=async()=>{
    if(!finalImageUrls.length||finalImageChecking)return
    setFinalImageChecking(true)
    setFinalImageCheckError('')
    try{
      setFinalImageInspection(await window.desktop.ebay.inspectFinalImages(finalImageUrls))
    }catch(reason){
      setFinalImageCheckError(readableError(reason,'最终图片自动检查失败，可点击「立即重新检查最终图集」重试。'))
    }finally{
      setFinalImageChecking(false)
    }
  }
  // 确认态回灌：面板未挂载（售价设定/重启后）也能恢复「已确认所有最终图片」，不清掉面板在途采纳
  useEffect(()=>{
    if(!selectedListing?.listingId)return
    const restored=readPersistedFinalAdoption(selectedListing.listingId)
    if(!restored)return
    setAcceptedGeneratedImages(current=>Object.keys(current).length?current:restored.mapped)
    setManuallyAcceptedShots(current=>({...restored.manual,...current}))
  },[selectedListing?.listingId,optimizeEntryTick])
  // 检查在途被取消或失败后图集仍在但报告为空：自动补跑，同一图集最多两次防死循环
  const finalImageHealRef=useRef({key:'',count:0})
  useEffect(()=>{
    if(!finalImageUrls.length||finalImageChecking||finalImageInspection||finalImageCheckError)return
    if(finalImageHealRef.current.key!==finalImageFingerprint)finalImageHealRef.current={key:finalImageFingerprint,count:0}
    if(finalImageHealRef.current.count>=2)return
    const timer=window.setTimeout(()=>{finalImageHealRef.current.count+=1;void runFinalImageInspectionNow()},1200)
    return()=>window.clearTimeout(timer)
  },[finalImageFingerprint,finalImageChecking,finalImageInspection,finalImageCheckError])
  useEffect(()=>{setDeadSourceUrls([]);probedSourceUrls.current=new Set()},[selectedListing?.listingId])
  useEffect(()=>{
    if(!finalImageInspection)return
    const deadKeys=new Set(finalImageInspection.images.filter(image=>isDefinitelyDeadImage(image)).map(image=>ebayDisplayImage(image.url)))
    if(!deadKeys.size)return
    const matched=selectedSourceImagesRaw.filter(url=>deadKeys.has(ebayDisplayImage(url)))
    if(!matched.length)return
    setDeadSourceUrls(current=>{const next=[...new Set([...current,...matched])];return next.length===current.length?current:next})
  },[finalImageInspection,selectedSourceImagesRawKey])
  // 最终图集看不到的图集原图（例如被主图替换掉的那张）单独探测一次，否则藏在图集里的死链永远不会浮出来
  useEffect(()=>{
    if(activeTab!=='optimize'||!selectedListing)return
    const finalKeys=new Set(finalImageUrls.map(ebayDisplayImage))
    const pending=selectedSourceImagesRaw.filter(url=>!finalKeys.has(ebayDisplayImage(url))&&!probedSourceUrls.current.has(url))
    if(!pending.length)return
    pending.forEach(url=>probedSourceUrls.current.add(url))
    let cancelled=false
    const timer=window.setTimeout(()=>{
      void window.desktop.ebay.inspectFinalImages(pending).then(report=>{
        if(cancelled)return
        const deadKeys=new Set(report.images.filter(image=>isDefinitelyDeadImage(image)).map(image=>ebayDisplayImage(image.url)))
        const matched=pending.filter(url=>deadKeys.has(ebayDisplayImage(url)))
        if(!matched.length)return
        setDeadSourceUrls(current=>{const next=[...new Set([...current,...matched])];return next.length===current.length?current:next})
      }).catch(()=>undefined)
    },800)
    return()=>{cancelled=true;window.clearTimeout(timer)}
  },[activeTab,selectedListing?.listingId,selectedSourceImagesRawKey,finalImageFingerprint])
  const deadSourceUrlsInListing=deadSourceUrls.filter(url=>selectedSourceImagesRaw.includes(url))
  const removeDeadSourceImages=async()=>{
    if(!activeStore||!deadSourceUrlsInListing.length)return
    setBusy('remove-dead-images');setEbayError('')
    try{
      const result=await window.desktop.ebay.removeUnrecoverableImages(deadSourceUrlsInListing)
      setDeadSourceUrls(current=>current.filter(url=>!result.removed.includes(url)))
      setLocalProducts(await window.desktop.ebay.localProducts(activeStore.id))
      setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(activeStore.id))
      setNotice(`已从图集中移除 ${result.removed.length} 张失效图；同步更新优品草稿 ${result.drafts} 条、本地产品 ${result.products} 个，被改动的原始数据已备份可回滚。`)
    }catch(reason){setEbayError(readableError(reason,'移除失效图失败'))}finally{setBusy('')}
  }
  const submitComplianceReview=async()=>{if(!complianceCheck||!complianceIsCurrent||complianceCheck.gateStatus!=='REVIEW_REQUIRED')return;const note=window.prompt('请输入本次人工复核结论，该内容将作为发布门禁留痕保存。','已核对商品事实、安全资料与适用规则。');if(note===null)return;setBusy('compliance-review');setEbayError('');try{const result=await window.desktop.compliance.reviewCheck(complianceCheck.id,'本机用户',note);setComplianceCheck(result);setComplianceReviewed(Boolean(result.reviewedAt));setNotice(`人工复核已留痕：${new Date(result.reviewedAt!).toLocaleString('zh-CN')}`)}catch(reason){setEbayError(readableError(reason,'人工复核保存失败'))}finally{setBusy('')}}
  useEffect(()=>{
    let cancelled=false
    const runId=++imageInspectionRunRef.current
    const isCurrentRun=()=>!cancelled&&runId===imageInspectionRunRef.current
    setImageVisualReport(null)
    if(!selectedLocalProductId||!selectedLocalProduct)return()=>{cancelled=true}
    if(premiumRestoreCarrier&&selectedLocalProductId===premiumRestoreCarrier.id)return()=>{cancelled=true}
    const product=selectedLocalProduct
    const inspectionKey=`${selectedLocalProductId}:${product.latestSnapshotId}`
    const staleRetryKey=`${inspectionKey}:stale-retry`
    void window.desktop.ebay.localProductImageVisualReport(selectedLocalProductId).then(async report=>{
      if(!isCurrentRun())return
      if(report){setImageVisualReport(report);return}
      if(!product.snapshot.media.length||ebayImageInspectionAttempted.current.has(inspectionKey))return
      ebayImageInspectionAttempted.current.add(inspectionKey)
      setBusy('visual-compliance-check')
      try{
        const inspected=await window.desktop.ebay.inspectLocalProductImages(selectedLocalProductId)
        if(isCurrentRun())setImageVisualReport(inspected)
      }catch(reason){
        if(!isCurrentRun())return
        if(isStaleSnapshotInspectionError(reason)){
          ebayImageInspectionAttempted.current.delete(inspectionKey)
          if(!ebayImageInspectionAttempted.current.has(staleRetryKey)){
            ebayImageInspectionAttempted.current.add(staleRetryKey)
            const refreshAndRetry=()=>setImageInspectionRetryTick(current=>current+1)
            if(activeStore){
              void window.desktop.ebay.localProducts(activeStore.id).then(rows=>{if(isCurrentRun())setLocalProducts(rows)}).catch(()=>undefined).finally(refreshAndRetry)
            }else refreshAndRetry()
            return
          }
        }
        const base=readableError(reason,'图片自动初步检查失败')
        const text=isStaleSnapshotInspectionError(reason)?'商品内容在图片检查期间再次更新，最新版本自动检查仍未完成；请点击「重试检查」按最新内容重新检查。':(/[\u4e00-\u9fa5]/.test(base)?base:'图片自动初步检查失败（模型或本地服务异常），请点击「重试检查」重试。')
        setEbayErrorActionFor(text)
        setEbayErrorAction({label:'重试检查',run:()=>{
          ebayImageInspectionAttempted.current.delete(inspectionKey)
          ebayImageInspectionAttempted.current.delete(staleRetryKey)
          setEbayError('','optimize','image')
          setImageInspectionRetryTick(current=>current+1)
        }})
        setEbayError(text,'optimize','image')
      }finally{
        if(isCurrentRun())setBusy(current=>current==='visual-compliance-check'?'':current)
      }
    }).catch(reason=>{
      if(!isCurrentRun())return
      setEbayError(readableError(reason,'读取已保存的图片检查结果失败'),'optimize','image')
    })
    return()=>{cancelled=true}
  },[selectedLocalProductId,selectedLocalProduct?.latestSnapshotId,imageInspectionRetryTick])
  const complianceReport=selectedListing?evaluateEbayCompliance(selectedListing,selectedLocalProduct?.snapshot.media||[],imageVisualReport):null
  const scoreBefore=0 // 仅兼容旧草稿数据结构；产品判断已改用合规门禁，不再计算竞争力分数。
  const scoreAfter=0
  const saveToPremium=async()=>{if(!selectedListing||!activeStore||!titleResult||!selectedTitle||!complianceReport)return;if(!complianceCheck||!complianceIsCurrent){setEbayError('当前内容尚未完成最新合规检查，请点击「立即重新检查」后再存入优品仓库。');return}if(complianceCheck.gateStatus==='BLOCKED'||complianceCheck.gateStatus==='RECHECK_REQUIRED'){setEbayError(`当前合规门禁为 ${complianceCheck.gateStatus}，请整改后重新检查。`);setOptimizeMode('image');return}if(complianceCheck.gateStatus==='REVIEW_REQUIRED'&&!complianceReviewed){setEbayError('合规知识库要求人工复核，完成证据核验后才能继续。');setOptimizeMode('image');return}if(!imageVisualReport&&!premiumRestoreCarrier){setEbayError('图片自动初步检查尚未完成。');setOptimizeMode('image');return}if(!imageAdoptionComplete){setEbayError('请先完成图片自然化处理并确认所有最终图片。');setOptimizeMode('image');return}if((!finalImageInspection||finalImageChecking)&&!imageAdoptionComplete){setEbayError('最终图片图集仍在自动检查，请稍候。');setOptimizeMode('image');return}const finalImageSaveIssues=resolveFinalImageInspectionIssues(imageAdoptionComplete,finalImageInspection);if(finalImageSaveIssues.blocked||finalImageSaveIssues.review){setEbayError(`最终图集中仍有 ${finalImageSaveIssues.blocked} 张未通过、${finalImageSaveIssues.review} 张需要人工确认；请处理后再保存。`);setOptimizeMode('image');return}if(!optimizedImage){setEbayError('商品缺少有效主图，请先在线上产品补充主图。');setOptimizeMode('image');return}if(selectedTitle.length>80){setEbayError('所选标题超过80字符，请重新选择或生成标题。');setOptimizeMode('title');return}if(!titleResult.description.trim()){setEbayError('结构化商品描述不能为空，请核对后再保存。');setOptimizeMode('content');return}if(!profitAssumptions.salePriceConfirmed){setEbayError('请先在「05 售价设定」点「采用为核算售价」或「恢复快照售价」确认核算售价。');setOptimizeMode('pricing');return}setBusy('save-premium');setEbayError('');const movedLocal=localProducts.find(item=>item.listingId===selectedListing.listingId);try{const saved=await runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft({storeId:activeStore.id,listingId:selectedListing.listingId,listing:selectedListing,selectedTitle,titleVariants:titleResult.variants,itemSpecifics:titleResult.itemSpecifics,description:titleResult.description,imageUrl:optimizedImage,imageUrls:finalImageUrls,storyboard:contentResult?.storyboard||[],marketDecision:titleResult.marketDecision||marketDecision||undefined,salePrice:effectiveSalePrice.toFixed(2),saleCurrency:selectedSaleCurrency,scoreBefore,scoreAfter,complianceCheckId:complianceCheck.id,complianceGateStatus:complianceCheck.gateStatus,complianceRuleSetVersion:complianceCheck.ruleSetVersion,complianceCheckedAt:complianceCheck.checkedAt,complianceReviewedAt:complianceCheck.reviewedAt,complianceInputFingerprint:complianceCheck.inputFingerprint,publishRef:movedLocal?.publishRef||undefined,draftSavedAt:movedLocal?.draftSavedAt||undefined},token));setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(activeStore.id));if(movedLocal){await window.desktop.ebay.removeLocalProduct(movedLocal.id);setLocalProducts(await window.desktop.ebay.localProducts(activeStore.id))}setNotice(`已按核算售价 ${ebayDisplayPrice(selectedSaleCurrency,effectiveSalePrice.toFixed(2))} 存入优品仓库；最终图集 ${finalImageUrls.length} 张${finalImageInspectionPassed?'通过自动检查':'已由人工确认'}并转存自有服务器，原 eBay 线上图片与线上售价未被修改。${movedLocal?'该产品已移出线上发布、落入优品仓库。':''}${saved.aiAssetRehostWarnings?.length?` 注意：${saved.aiAssetRehostWarnings.join('；')}`:''}`);setActiveTab('premium')}catch(reason){reportEbayFailure(reason,'保存优品仓库失败')}finally{setBusy('')}}
  const tabs=EBAY_WORKSPACE_TABS
  const draftPublishIssues=(draft:EbayOptimizationDraft)=>[
    !draft.complianceGateStatus?'缺少合规快照':draft.complianceGateStatus==='BLOCKED'||draft.complianceGateStatus==='RECHECK_REQUIRED'?'合规门禁未通过':draft.complianceGateStatus==='REVIEW_REQUIRED'&&!draft.complianceReviewedAt?'待人工复核':'',
    !draft.selectedTitle.trim()?'缺少标题':draft.selectedTitle.length>80?'标题超过80字符':'',
    !draft.listing.categoryName?'缺少类目':'',
    !draft.imageUrl?'缺少主图':'',
    !draft.description.trim()?'缺少英文详情':'',
    (()=>{const pending=draft.itemSpecifics.filter(item=>item.needsConfirmation||!item.value.trim());return pending.length?`属性待确认：${pending.map(item=>item.name).slice(0,6).join('、')}${pending.length>6?` 等 ${pending.length} 项`:''}`:''})()
  ].filter(Boolean)
  // eBay 硬必填缺口只用于点名展示：ReviseItem 页上这些字段有线上原值，APP 没记录不代表 eBay 缺值，挂进硬门禁会把可工作的按钮直接吞掉。
  // 集合按开页路由取：首次刊登/新建刊登页里政策与所在地由 eBay 给默认，点名它们只会误导。
  const draftPublishAdvisories=(draft:EbayOptimizationDraft)=>[
    (()=>{const product=localProducts.find(item=>item.listingId===draft.listing.listingId);if(!product)return '';const gaps=requiredFormGaps([],product.snapshot.details,ebayHardRequiredFieldsForRoute(resolveEbayListingTargetForProduct(product).kind));return gaps.length?`eBay 必填待补齐：${formatFormGaps(gaps)}`:''})()
  ].filter(Boolean)
  const premiumStageDrafts=localProductsReady?optimizationDrafts.filter(draft=>!draft.returnedAt&&draft.publishRef?.kind!=='listing'&&!scheduledCandidates.some(product=>Boolean(product.listingId)&&product.listingId===draft.listing.listingId)&&(publishDraftSettled||!localProducts.some(product=>Boolean(product.listingId)&&product.listingId===draft.listing.listingId&&Boolean(product.publishRef||product.draftSavedAt)))):[]
  const publishReadyDrafts=premiumStageDrafts.filter(draft=>draftPublishIssues(draft).length===0)
  const premiumListings=premiumStageDrafts.map(draft=>draft.listing)
  const premiumSelectedCategoryIds=(()=>{
    if(!activeCategoryIds.has(premiumCategoryId))return new Set<string>()
    const ids=new Set([premiumCategoryId])
    let changed=true
    while(changed){
      changed=false
      for(const item of categoryWorkspace.categories)if(ids.has(item.parentCategoryId)&&!ids.has(item.categoryId)){ids.add(item.categoryId);changed=true}
    }
    return ids
  })()
  const premiumNeedsReview=(draft:EbayOptimizationDraft)=>draft.complianceGateStatus==='REVIEW_REQUIRED'&&!draft.complianceReviewedAt
  const premiumMatchesCategory=(draft:EbayOptimizationDraft)=>{
    if(premiumCategoryId==='ALL')return true
    if(premiumCategoryId==='UNCLASSIFIED')return !activeCategoryIds.has(draft.listing.categoryId)
    if(premiumCategoryId==='PREMIUM_READY')return draftPublishIssues(draft).length===0
    if(premiumCategoryId==='PREMIUM_REVIEW')return premiumNeedsReview(draft)
    if(premiumCategoryId==='PREMIUM_MISSING_IMAGE')return !draft.imageUrl
    if(premiumCategoryId==='PREMIUM_MISSING_DECISION')return !draft.marketDecision
    return premiumSelectedCategoryIds.has(draft.listing.categoryId)
  }
  const premiumMatchesStatus=(draft:EbayOptimizationDraft)=>{
    if(premiumStatus==='READY')return draftPublishIssues(draft).length===0
    if(premiumStatus==='REVIEW')return premiumNeedsReview(draft)
    if(premiumStatus==='INCOMPLETE')return draftPublishIssues(draft).length>0
    return true
  }
  const visiblePremiumDrafts=premiumStageDrafts.filter(draft=>{
    const query=premiumSearch.trim().toLowerCase()
    return premiumMatchesCategory(draft)&&premiumMatchesStatus(draft)&&(!query||[draft.selectedTitle,draft.listing.title,draft.listing.sku,draft.listingId].some(value=>value.toLowerCase().includes(query)))
  })
  const { setPage: setLocalProductPage, setPageSize: setLocalProductPageSize, paginate: paginateLocalProducts } = useListPagination(listPageSizeStorageKey('ebay-local'), [storeScope, activeTab, selectedCategoryId, search])
  const localProductPageSlice=paginateLocalProducts(visibleLocalProducts)
  const pagedLocalProducts=localProductPageSlice.items
  const { setPage: setPremiumPage, setPageSize: setPremiumPageSize, paginate: paginatePremiumDrafts } = useListPagination(listPageSizeStorageKey('ebay-premium'), [storeScope, activeTab, premiumCategoryId, premiumStatus, premiumSearch])
  const premiumPageSlice=paginatePremiumDrafts(visiblePremiumDrafts)
  const pagedPremiumDrafts=premiumPageSlice.items
  const { setPage: setSchedulePage, setPageSize: setSchedulePageSize, paginate: paginateScheduledCandidates } = useListPagination(listPageSizeStorageKey('ebay-publish-schedule'), [storeScope, activeTab])
  const scheduledPageSlice=paginateScheduledCandidates(scheduledCandidates)
  const pagedScheduledCandidates=scheduledPageSlice.items
  const premiumUnclassifiedCount=premiumStageDrafts.filter(draft=>!activeCategoryIds.has(draft.listing.categoryId)).length
  const premiumReviewCount=premiumStageDrafts.filter(premiumNeedsReview).length
  const premiumMissingImageCount=premiumStageDrafts.filter(draft=>!draft.imageUrl).length
  const premiumMissingDecisionCount=premiumStageDrafts.filter(draft=>!draft.marketDecision).length
  const stageBadge={
    title:titleResult&&selectedTitle?'✓':'—',
    content:titleResult?.description.trim()?'✓':'—',
    image:imageAdoptionComplete?'✓':acceptedImagePurposes.length===ebayImagePurposes.length?'待自然化':acceptedImagePurposes.length?`已确认${acceptedImagePurposes.length}/${ebayImagePurposes.length}`:complianceAutoRunning?'…':imageVisualReport?(imageVisualReport.failed+imageVisualReport.review||'待优化'):selectedSourceImages.length||'—',
    video:contentResult?.storyboard.length?'✓':'—'
  }
  const optimizeStageOrder=['title','content','image','video','pricing'] as const
  const optimizeStageLabels={title:'标题优化',content:'描述优化',image:'图片优化',video:'视频生成',pricing:'售价设定'} as const
  const optimizeStageIndex=optimizeStageOrder.indexOf(optimizeMode)
  const nextOptimizeMode=optimizeStageOrder[optimizeStageIndex+1]
  const finalImageInspectionPassed=Boolean(imageAdoptionComplete&&finalImageInspection&&!finalImageInspection.blocked&&!finalImageInspection.review)
  const nextOptimizeReady=optimizeMode==='title'?titleDecisionCurrent:optimizeMode==='content'?Boolean(contentResult&&!staleContentTranslationCount):true
  const nextOptimizeStatus=optimizeMode==='title'
      ?titleDecisionCurrent?'标题方案已审核确认':'请先完成标题方案审核确认'
      :optimizeMode==='content'
        ?!contentResult?'请先生成并核对详情内容':staleContentTranslationCount?`还有 ${staleContentTranslationCount} 段中文翻译待同步`:'详情内容与中文翻译已同步'
        :optimizeMode==='image'
          ?!acceptedImagePurposes.length?'尚未采纳多生图片，可进入视频生成（沿用原图）'
            :!allImagePurposesAccepted?`已采纳 ${acceptedImagePurposes.length}/${ebayImagePurposes.length} 类，四类未齐仅提示，可进入视频生成`
            :finalImageCheckError?`${finalImageCheckError}可进入视频生成`
            :finalImageChecking||!finalImageInspection?(imageAdoptionComplete?'最终图集已确认，检查结果稍后回填，可进入视频生成':'正在自动检查最终图集，可进入视频生成')
            :finalImageInspection.blocked?`最终图集有 ${finalImageInspection.blocked} 张未通过，建议先处理；仍可进入视频生成`
            :'最终图集已确认并通过自动检查，可进入视频生成'
          :'视频分镜可继续调整，下一步进行售价核算'
  // 售价设定页的入库前置清单：灰按钮必须说清差哪一步，并给出可点的补救入口，而不是只把按钮禁用
  const deadFinalPositions=finalImageUrls.map((url,index)=>deadSourceUrlSet.has(url)?index+1:0).filter(Boolean)
  // 「✓ 已确认所有最终图片」即视为图片优化已过：人工确认豁免自动检查未通过/待复核，死图等独立门禁保留
  const pricingFinalImageIssues=resolveFinalImageInspectionIssues(imageAdoptionComplete,finalImageInspection)
  const pricingImageStageBlockers=[
    !imageVisualReport&&!premiumRestoreCarrier?'图片自动初步检查未完成':'',
    finalImageUrls.length===0?(acceptedImagePurposes.length?`四类图片仅确认 ${acceptedImagePurposes.length}/${ebayImagePurposes.length} 类`:'四类最终图片尚未确认'):'',
    !imageAdoptionComplete?`四类图片仅确认 ${acceptedImagePurposes.length}/${ebayImagePurposes.length} 类（缺：${ebayImagePurposes.filter(purpose=>!acceptedImagePurposes.includes(purpose)).map(purpose=>ebayImagePurposeLabels[purpose]).join('、')}）`:'',
    pricingFinalImageIssues.blocked?`最终图集有 ${pricingFinalImageIssues.blocked} 张未通过`:'',
    pricingFinalImageIssues.review?`最终图集有 ${pricingFinalImageIssues.review} 张待人工确认`:'',
    deadFinalPositions.length?`最终图集第 ${deadFinalPositions.join('、')} 张地址已失效且本机无法恢复，请先在图片优化里取消采纳或重新生成`:''
  ].filter(Boolean)
  const finalImageCheckPendingRaw=finalImageChecking||!finalImageInspection
  // 原口径：「已确认所有最终图片」即视为图片优化已过，待检不再出提示；重检按钮仍保留供主动补齐
  const pricingImageCheckPending=!pricingImageStageBlockers.length&&finalImageCheckPendingRaw&&!imageAdoptionComplete
  const pricingImageBlockers=[
    ...pricingImageStageBlockers,
    ...(imageAdoptionComplete?[]:[
      finalImageChecking?'最终图集正在自动检查':'',
      !finalImageChecking&&!finalImageInspection?'最终图集检查尚未返回':''
    ])
  ].filter(Boolean)
  const pricingSaveBlockers=[
    !selectedTitle?'缺少已确认标题':'',
    !complianceCheck?'尚未执行合规知识库检查':'',
    complianceCheck&&!complianceIsCurrent?'合规检查结论与当前内容不一致，需重新检查':'',
    complianceCheck&&(complianceCheck.gateStatus==='BLOCKED'||complianceCheck.gateStatus==='RECHECK_REQUIRED')?`合规门禁为 ${complianceCheck.gateStatus}`:'',
    complianceCheck?.gateStatus==='REVIEW_REQUIRED'&&!complianceReviewed?'合规知识库待人工复核':'',
    ...pricingImageBlockers,
    !profitAssumptions.salePriceConfirmed&&profitAssumptions.salePriceOverride==null?'点「采用为核算售价」或「恢复快照售价」确认核算售价':''
  ].filter(Boolean)
  const goToNextOptimizeStage=()=>{
    if(!nextOptimizeMode||!nextOptimizeReady)return
    setOptimizeMode(nextOptimizeMode)
    window.requestAnimationFrame(()=>ebayWorkspaceRoot.current?.scrollTo({top:0,behavior:'smooth'}))
  }
  const ebayLoginLabel=ebayLogin?.status==='ONLINE'?'会话有效':ebayLogin?.status==='VERIFICATION_REQUIRED'?'需要人工验证':ebayLogin?.status==='AUTO_LOGIN_RUNNING'||ebayLogin?.status==='CHECKING'?'正在自动登录':ebayLogin?.status==='CREDENTIALS_REQUIRED'?'凭据待补充':ebayLogin?.status==='ERROR'?'登录失败':'会话已失效'
  const categorySummary=categoryWorkspace.lastSync
  const categoryImportantChanges=categorySummary?(categorySummary.added+categorySummary.renamed+categorySummary.moved+categorySummary.removed):0
  const categorySyncedAt=categorySummary?new Date(categorySummary.syncedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'尚未同步'
  const selectStore=(store:EbayStore)=>{setStoreScope(store.id);setActiveTab('browser');setEbayError('')}
  const navigateEbay=(event:FormEvent)=>{event.preventDefault();try{const target=new URL(ebayAddress);if(!isEbaySiteUrl(target.toString()))throw new Error(EBAY_SITE_ALLOWED_MESSAGE);setEbayError('');ebayAddressPushedUrl.current=ebayAddress;void window.desktop.browser.navigate('web',target.toString())}catch(reason){const msg=reason instanceof Error?reason.message:String(reason);setEbayError(/访问|阻止/.test(msg)?msg:friendlyEbayError(msg).text)}}
  const createEbayBrowserTab=async()=>{if(!activeStore)return;setEbayError('');try{await window.desktop.ebay.newBrowserTab(activeStore.id)}catch(reason){setEbayError(readableError(reason,'新建eBay浏览页失败'))}}
  const activateEbayBrowserTab=async(tab:BrowserTab)=>{setEbayError('');try{await window.desktop.browser.switchTab(tab.id);const next=await window.desktop.browser.getState('web');setEbayBrowserState(next);setEbayAddress(next.url);ebayAddressPushedUrl.current=next.url}catch(reason){setEbayError(readableError(reason,'切换eBay浏览页失败'))}}
  const closeEbayBrowserTab=async(tabId:string)=>{setEbayError('');try{await window.desktop.browser.closeTab(tabId)}catch(reason){setEbayError(readableError(reason,'关闭eBay浏览页失败'))}}
  const syncEbayDeliveryLanguage=async()=>{const store=activeStore;if(!store)return;const flight=ebayDeliveryAutoApplyRef.current;if(flight&&flight.storeId===store.id&&flight.inFlight)return;try{const lng=await window.desktop.browser.getEbayDeliveryLanguage();const during=ebayDeliveryAutoApplyRef.current;if(during&&during.storeId===store.id&&during.inFlight)return;const live=ebayDeliveryCountryFromLanguage(lng);const stored=parseStoredEbayDeliveryCountry(localStorage.getItem(ebayDeliveryCountryStorageKey(store.id)));if(stored&&live&&stored===live){ebayDeliveryAutoApplyRef.current=null}else if(shouldAutoApplyEbayDeliveryNow(stored,live,ebayDeliveryAutoApplyRef.current,store.id)){ebayDeliveryAutoApplyRef.current={storeId:store.id,country:stored as EbayDeliveryCountry,inFlight:true};void switchEbayDeliveryCountry(stored as EbayDeliveryCountry);return}else if(ebayDeliveryAutoApplyRef.current&&ebayDeliveryAutoApplyRef.current.storeId===store.id){return}const next=live;if(next){setEbayDeliveryCountry(next);setEbayDeliveryLabel(next==='CN'?'中国':'美国');localStorage.setItem(ebayDeliveryCountryStorageKey(store.id),next)}}catch{/* 读回失败保留兜底态，不阻断浏览 */}}
  syncEbayDeliveryLanguageRef.current=()=>void syncEbayDeliveryLanguage()
  useEffect(()=>{if(!activeStore)return;const stored=parseStoredEbayDeliveryCountry(localStorage.getItem(ebayDeliveryCountryStorageKey(activeStore.id)));if(stored){setEbayDeliveryCountry(stored);setEbayDeliveryLabel(stored==='CN'?'中国':'美国')}void syncEbayDeliveryLanguage()},[activeStore?.id])
  const switchEbayDeliveryCountry=async(country:EbayDeliveryCountry)=>{setEbayDeliveryMenuOpen(false);setEbayDeliverySwitching(true);ebayDeliveryAutoApplyRef.current={storeId:activeStore?.id||'',country,inFlight:true};setEbayError('');setEbayErrorDetail(null);setEbayErrorAction(null);setEbayErrorActionFor('');try{const result=await window.desktop.browser.setEbayDeliveryCountry(country);setEbayDeliveryCountry(result.country);setEbayDeliveryLabel(result.label);if(result.country&&activeStore)localStorage.setItem(ebayDeliveryCountryStorageKey(activeStore.id),result.country);if(result.ok&&!result.refreshRequired){setNotice(result.reason)}else{const action=result.refreshRequired?{label:'刷新页面',run:()=>{void window.desktop.browser.reload('web').catch(()=>undefined)}}:{label:'去 eBay 收货地址设置',run:()=>{void window.desktop.browser.navigate('web',result.manualUrl).catch(()=>undefined)}};setEbayError(result.reason);setEbayErrorActionFor(result.reason);setEbayErrorAction(action)}}catch(reason){setEbayError(readableError(reason,'eBay收货地切换失败'))}finally{setEbayDeliverySwitching(false);const attempt=ebayDeliveryAutoApplyRef.current;if(attempt&&attempt.inFlight)ebayDeliveryAutoApplyRef.current={...attempt,inFlight:false}}}
  const translateEbayPage=async(mode:BrowserTranslationMode,silent=false)=>{if(ebayTranslationRunning.current)return;ebayTranslationRunning.current=true;if(!silent)setEbayTranslating(true);try{const status=await window.desktop.browser.translate(mode);setEbayTranslationCount(current=>current+status.translated);setEbayTranslationActive(true);setEbayTranslationMode(mode)}catch(reason){if(!silent)setEbayError(readableError(reason,'eBay网页翻译失败'))}finally{ebayTranslationRunning.current=false;if(!silent)setEbayTranslating(false)}}
  const restoreEbayTranslation=async()=>{try{await window.desktop.browser.restoreTranslation();setEbayTranslationActive(false);setEbayTranslationCount(0);setEbayTranslationMenuOpen(false)}catch(reason){setEbayError(readableError(reason,'恢复 eBay 原网页失败'))}}
  const ebayDeliveryTarget=activeTab==='browser'?ebayWorkspaceRoot.current?.querySelector('.ebay-browser-heading .browser-heading-actions')??null:null
  const ebayDeliveryButton=ebayDeliveryTarget?createPortal(<div className="ebay-delivery"><button type="button" className={`ebay-delivery-trigger ${ebayDeliveryMenuOpen?'active':''}`} disabled={ebayDeliverySwitching} onClick={()=>setEbayDeliveryMenuOpen(open=>!open)}><span>{ebayDeliverySwitching?'切换中…':`📍 ${ebayDeliveryLabel}`}</span><i>{ebayDeliveryMenuOpen?'⌃':'⌄'}</i></button>{ebayDeliveryMenuOpen&&<div className="ebay-delivery-menu">{EBAY_DELIVERY_OPTIONS.map(option=><button key={option.code} type="button" className={option.code===ebayDeliveryCountry?'active':''} disabled={ebayDeliverySwitching} onClick={()=>void switchEbayDeliveryCountry(option.code)}><span>{option.label}</span></button>)}</div>}</div>,ebayDeliveryTarget):null
  const loginBanner=activeTab==='browser'&&activeStore?<div className={`ebay-auto-login-banner status-${(ebayLogin?.status||'CHECKING').toLowerCase()}`}><i/><div><b>{activeStore.name} · {ebayLoginLabel}</b><small>{ebayLogin?.message||'正在检查登录状态'}</small></div><button type="button" disabled={ebayLogin?.status==='AUTO_LOGIN_RUNNING'||ebayLogin?.status==='CHECKING'} onClick={()=>void ensureEbayLogin()}>一键登录</button></div>:null
  const ebayInfoBoxes=<>
      {loginBanner}
  {deadSourceUrlsInListing.length>0&&!ebayFixedPresetOpen&&<div className="ebay-error-notice dead-image-notice" role="alert"><span>{`原图图集中有 ${deadSourceUrlsInListing.length} 张图片地址已失效且本机无法恢复，已自动从最终图集剔除，保存不会再被它卡住。`}</span><div><button type="button" disabled={busy==='remove-dead-images'} onClick={()=>void removeDeadSourceImages()}>{busy==='remove-dead-images'?'移除中…':`从图集中移除这 ${deadSourceUrlsInListing.length} 张失效图`}</button><button type="button" onClick={()=>{setOptimizeMode('image');window.requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ebay-workspace')?.scrollTo({top:0,behavior:'smooth'}))}}>去图片优化重新生成</button></div></div>}
  {notice&&!ebayFixedPresetOpen&&<div className="ebay-success-notice">{notice}{noticeAction&&noticeActionFor===notice&&<button type="button" onClick={()=>{const action=noticeAction;setNotice('');setNoticeAction(null);setNoticeActionFor('');action.run()}}>{noticeAction.label}</button>}<button onClick={()=>{setNotice('');setNoticeAction(null);setNoticeActionFor('')}}>×</button></div>}
  {ebayOfflineBanner&&<div className="ebay-error-notice ebay-cloud-offline-banner" role="status">{ebayOfflineBanner}</div>}
  {!ebayOfflineBanner&&ebayStoreKeyWarning&&<div className="ebay-error-notice ebay-cloud-store-key-notice" role="status">{ebayStoreKeyWarning}</div>}
  {visibleEbayError&&!ebayFixedPresetOpen&&<div ref={ebayErrorRef} className="ebay-error-notice" title={ebayErrorDetail?.text===visibleEbayError?ebayErrorDetail.detail:undefined}>{visibleEbayError}{ebayErrorAction&&ebayErrorActionFor===visibleEbayError&&<button type="button" onClick={()=>{const action=ebayErrorAction;setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('');action.run()}}>{ebayErrorAction.label}</button>}<button onClick={()=>{setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('')}}>×</button></div>}
  {downloadToast&&!ebayFixedPresetOpen&&<div className={`ebay-download-toast ${downloadToast.kind}`} role={downloadToast.kind==='error'?'alert':'status'} aria-live={downloadToast.kind==='error'?'assertive':'polite'}><span aria-hidden="true">{downloadToast.kind==='progress'?'↻':downloadToast.kind==='success'?'✓':downloadToast.kind==='warning'?'!':'×'}</span><div><b>{downloadToast.kind==='progress'?'正在下载':downloadToast.kind==='success'?'下载成功':downloadToast.kind==='warning'?'下载部分完成':'下载失败'}</b><p>{downloadToast.message}</p></div>{downloadToast.kind!=='progress'&&<button type="button" aria-label="关闭下载通知" onClick={()=>setDownloadToast(null)}>×</button>}</div>}
    </>
  const ebayInfoInAside=(activeTab==='browser'&&Boolean(activeStore)&&!ebayWorkbenchPanel.collapsed)||(activeTab==='library'&&!ebayCatalogPanel.collapsed)||(activeTab==='local'&&!ebayCatalogPanel.collapsed)||(activeTab==='premium'&&!ebayCatalogPanel.collapsed)||(activeTab==='optimize'&&!lockTitleMode)
  return <section className={`ebay-platform-page${activeTab==='optimize'&&!lockTitleMode?' ebay-optimize-shell':''}`}>
    <div className="ebay-store-bar">
      <div className="ebay-platform-identity"><span className={ebayPlatformLogo?'has-site-logo':''}>{ebayPlatformLogo?<img src={ebayPlatformLogo} alt="eBay平台Logo" onError={()=>setEbayPlatformLogo('')}/>:<i>e</i>}</span><div><b>eBay平台</b></div></div>
      <div className="ebay-store-scopes" aria-label="eBay店铺范围">
        <button className="ebay-add-store-card" onClick={addStore}><b>＋ 添加店铺</b></button>
        {stores.map(store=><button key={store.id} className={storeScope===store.id?'active':''} onClick={()=>selectStore(store)}><b>{store.name}</b></button>)}
      </div>
    </div>
    {!lockTitleMode&&!browserOnly&&<div className="ebay-business-nav">{tabs.map(tab=><button key={tab.id} className={activeTab===tab.id?'active':''} onClick={()=>setActiveTab(tab.id)}><b>{tab.name}</b></button>)}</div>}
    {browserOnly&&<div className="ebay-business-nav">{['浏览器','关键词热销','入选榜单','货源匹配','选品决策','立项入库'].map(name=><button key={name} className={searchTab===name?'active':''} onClick={()=>setSearchTab(name)}><b>{name}</b></button>)}</div>}
    {browserOnly&&!showBrowser&&(searchTab==='关键词热销'?<KeywordHotPanel/>:searchTab==='入选榜单'?<ShortlistPanel/>:<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>{searchTab}</h2><p>功能建设中…</p></div></section>)}
    <div ref={ebayWorkspaceRoot} className={`ebay-workspace ${activeTab==='browser'?'ebay-browser-workspace':''}${activeTab==='browser'&&browserFullscreen?' app-browser-fullscreen':''}`} style={{display:showBrowser?undefined:'none'}}>
      {ebayDeliveryButton}
      {activeTab==='browser'&&(activeStore?<div className={`ebay-browser-layout${ebayWorkbenchPanel.collapsed?' side-collapsed':''}`}>{ebayWorkbenchPanel.collapsed?<PanelExpandRail panel={ebayWorkbenchPanel} label="eBay店铺工作台" infoCount={infoCountFor('browser')}/>:<aside className="ebay-login-workbench collapsible-aside"><PanelCollapseButton panel={ebayWorkbenchPanel}/><div className="ebay-workbench-heading"><h2>ebay工作台</h2></div><section><header><span>01</span><div><b>平台与登录身份</b><small>查看登录状态和管理登录凭据</small></div></header><div className="ebay-login-status"><i/><div><b>{activeStore.name} · {activeStore.passwordSaved?'凭据已保存':'待配置'}</b><small>{activeStore.loginUsername||'尚未设置登录账号'}</small></div></div><CredentialPanel accountId={`ebay:${activeStore.id}`} platformCode="EBAY"/><button type="button" className="ebay-remove-store" disabled={busy===`remove-store:${activeStore.id}`} onClick={()=>void removeActiveStore()}>{busy===`remove-store:${activeStore.id}`?'删除中…':'删除店铺'}</button>{ebayInfoInAside&&<div className="ebay-workbench-info">{ebayInfoBoxes}</div>}</section></aside>}<main className="ebay-browser-panel"><div className="ebay-browser-heading"><div className="ebay-browser-heading-main"><div><small>WORKSPACE BROWSER</small><b>eBay浏览器</b></div></div><div className="browser-heading-actions">{browserOnly&&<div className="ebay-fill-actions"><button type="button" onClick={openResearchPage}>商品研究</button></div>}{browserOnly&&<div className="ebay-fill-actions"><button type="button" className={researchPluginOn?'active':''} onClick={()=>void toggleResearchPlugin()}>{researchPluginOn?'采集插件·已开启':'🤖 启用采集插件'}</button><button type="button" disabled={!researchPluginOn||researchSelCount===0} onClick={()=>void collectResearch()}>采集已选{researchSelCount>0?`(${researchSelCount})`:''}</button></div>}{!browserOnly&&<div className="ebay-fill-actions"><button type="button" disabled={!ebayFillOnListing||Boolean(ebayFillBusy)} title={ebayFillOnListing?'按产品真实内容填写当前刊登页':'当前页签不是 eBay 刊登页，打开刊登页后可用'} onClick={()=>void runCurrentTabFill('auto')}>{ebayFillBusy==='auto'?'自动填写中…':'自动填写'}</button><button type="button" disabled={!ebayFillOnListing||Boolean(ebayFillBusy)} title={ebayFillOnListing?'按预设填写当前刊登页':'当前页签不是 eBay 刊登页，打开刊登页后可用'} onClick={()=>void runCurrentTabFill('fixed')}>{ebayFillBusy==='fixed'?'固定填写中…':'固定填写'}</button><button type="button" onClick={openEbayFixedPreset}>预设</button><button type="button" onClick={openListingDetails} title="编辑当前填写目标商品的 eBay 刊登资料（类目属性/状况/政策/所在地）">刊登资料</button></div>}{!browserOnly&&ebayFixedPresetOpen&&<div className="ebay-fixed-preset-backdrop" role="dialog" aria-modal="true" aria-label="固定填写预设"><div className="ebay-fixed-preset-panel"><header><b>固定填写预设（{activeStore?.name||''}）</b><button type="button" aria-label="关闭" onClick={()=>setEbayFixedPresetOpen(false)}>×</button></header><label>物品状况<select value={ebayFixedPresetDraft.condition} onChange={event=>setEbayFixedPresetDraft(p=>({...p,condition:event.target.value as EbayFixedFillPreset['condition']}))}><option value="">不改动</option><option value="New">New</option><option value="Used">Used</option></select></label><label>数量<input type="number" min="1" value={ebayFixedPresetDraft.quantity} onChange={event=>setEbayFixedPresetDraft(p=>({...p,quantity:event.target.value}))}/></label><label>允许议价<select value={ebayFixedPresetDraft.bestOfferEnabled===null?'':String(ebayFixedPresetDraft.bestOfferEnabled)} onChange={event=>setEbayFixedPresetDraft(p=>({...p,bestOfferEnabled:event.target.value===''?null:event.target.value==='true'}))}><option value="">不改动</option><option value="true">开</option><option value="false">关</option></select></label><label>添加批量购买价格<select value={ebayFixedPresetDraft.volumePricingEnabled===null?'':String(ebayFixedPresetDraft.volumePricingEnabled)} onChange={event=>setEbayFixedPresetDraft(p=>({...p,volumePricingEnabled:event.target.value===''?null:event.target.value==='true'}))}><option value="">不改动</option><option value="true">开</option><option value="false">关</option></select></label>{ebayFixedPresetDraft.volumePricingEnabled===true&&<div className="ebay-fixed-preset-tiers"><label>购买2件折扣<select value={ebayFixedPresetDraft.volumeTier2} onChange={event=>setEbayFixedPresetDraft(p=>({...p,volumeTier2:event.target.value}))}>{Array.from({length:30},(_,i)=>i+1).map(n=><option key={n} value={String(n)}>{n}%</option>)}</select></label><label>购买3件折扣<select value={ebayFixedPresetDraft.volumeTier3} onChange={event=>setEbayFixedPresetDraft(p=>({...p,volumeTier3:event.target.value}))}>{Array.from({length:30},(_,i)=>i+1).map(n=><option key={n} value={String(n)}>{n}%</option>)}</select></label><label>购买4件+折扣<select value={ebayFixedPresetDraft.volumeTier4} onChange={event=>setEbayFixedPresetDraft(p=>({...p,volumeTier4:event.target.value}))}>{Array.from({length:30},(_,i)=>i+1).map(n=><option key={n} value={String(n)}>{n}%</option>)}</select></label></div>}<label>商品文件<select value={ebayFixedPresetDraft.productDocumentsEnabled===null?'':String(ebayFixedPresetDraft.productDocumentsEnabled)} onChange={event=>setEbayFixedPresetDraft(p=>({...p,productDocumentsEnabled:event.target.value===''?null:event.target.value==='true'}))}><option value="">不改动</option><option value="true">开</option><option value="false">关</option></select></label><label>运送政策<select value={ebayFixedPresetDraft.shippingPolicyId} onChange={event=>setEbayFixedPresetDraft(p=>({...p,shippingPolicyId:event.target.value}))}><option value="">不改动</option>{ebayFixedPresetDraft.shippingPolicyId&&!presetPolicyOptions.shippingPolicy.some(o=>o.id===ebayFixedPresetDraft.shippingPolicyId)&&<option value={ebayFixedPresetDraft.shippingPolicyId}>{ebayFixedPresetDraft.shippingPolicyId}</option>}{presetPolicyOptions.shippingPolicy.map(o=><option key={o.id} value={o.id}>{o.text}</option>)}</select></label><label>付款政策<select value={ebayFixedPresetDraft.paymentPolicyId} onChange={event=>setEbayFixedPresetDraft(p=>({...p,paymentPolicyId:event.target.value}))}><option value="">不改动</option>{ebayFixedPresetDraft.paymentPolicyId&&!presetPolicyOptions.paymentPolicy.some(o=>o.id===ebayFixedPresetDraft.paymentPolicyId)&&<option value={ebayFixedPresetDraft.paymentPolicyId}>{ebayFixedPresetDraft.paymentPolicyId}</option>}{presetPolicyOptions.paymentPolicy.map(o=><option key={o.id} value={o.id}>{o.text}</option>)}</select></label><label>退货政策<select value={ebayFixedPresetDraft.returnPolicyId} onChange={event=>setEbayFixedPresetDraft(p=>({...p,returnPolicyId:event.target.value}))}><option value="">不改动</option>{ebayFixedPresetDraft.returnPolicyId&&!presetPolicyOptions.returnPolicy.some(o=>o.id===ebayFixedPresetDraft.returnPolicyId)&&<option value={ebayFixedPresetDraft.returnPolicyId}>{ebayFixedPresetDraft.returnPolicyId}</option>}{presetPolicyOptions.returnPolicy.map(o=><option key={o.id} value={o.id}>{o.text}</option>)}</select></label><label>物品所在地<input value={ebayFixedPresetDraft.itemLocation} onChange={event=>setEbayFixedPresetDraft(p=>({...p,itemLocation:event.target.value}))}/></label><label>邮编<input value={ebayFixedPresetDraft.postalCode} onChange={event=>setEbayFixedPresetDraft(p=>({...p,postalCode:event.target.value}))}/></label><label className="ebay-fixed-preset-fee">推广·常规<input type="checkbox" checked={ebayFixedPresetDraft.promotedRegularEnabled} onChange={event=>setEbayFixedPresetDraft(p=>({...p,promotedRegularEnabled:event.target.checked}))}/></label><label>广告费率(%)<input type="number" min="1" max="100" value={ebayFixedPresetDraft.promotedRegularRate} onChange={event=>setEbayFixedPresetDraft(p=>({...p,promotedRegularRate:event.target.value}))}/></label><label className="ebay-fixed-preset-fee">推广·优先<input type="checkbox" checked={ebayFixedPresetDraft.promotedPriorityEnabled} onChange={event=>setEbayFixedPresetDraft(p=>({...p,promotedPriorityEnabled:event.target.checked}))}/></label><label className="ebay-fixed-preset-fee">慈善机构<input type="checkbox" checked={ebayFixedPresetDraft.charityEnabled} onChange={event=>setEbayFixedPresetDraft(p=>({...p,charityEnabled:event.target.checked}))}/></label><footer><button type="button" className="primary" onClick={saveEbayFixedPreset}>保存预设</button><button type="button" onClick={()=>setEbayFixedPresetOpen(false)}>取消</button></footer></div></div>}<div className="browser-translation"><button className={`translation-trigger ${ebayTranslationActive?'active':''}`} disabled={ebayTranslating} onClick={()=>ebayTranslationActive?setEbayTranslationMenuOpen(open=>!open):void translateEbayPage('BILINGUAL')}><span>{ebayTranslating?'翻译中…':ebayTranslationActive?`中文 ✓${ebayTranslationCount?` · ${ebayTranslationCount}`:''}`:'译 · 中文'}</span><i>{ebayTranslationMenuOpen?'⌃':'⌄'}</i></button>{ebayTranslationMenuOpen&&<div className="translation-menu"><b>网页翻译</b><small>Qwen-MT Flash · 自动识别语种</small><button className={ebayTranslationMode==='BILINGUAL'?'active':''} onClick={()=>{setEbayTranslationMenuOpen(false);void translateEbayPage('BILINGUAL')}}><span>原文 + 中文</span><em>推荐</em></button><button className={ebayTranslationMode==='CHINESE'?'active':''} onClick={()=>{setEbayTranslationMenuOpen(false);void translateEbayPage('CHINESE')}}><span>仅显示中文</span></button><button onClick={()=>void translateEbayPage(ebayTranslationMode)}><span>翻译新增内容</span></button><button className="restore" onClick={()=>void restoreEbayTranslation()}><span>恢复原网页</span></button></div>}</div></div></div><div className="tabs ebay-browser-tabs"><div className="tab-scroll">{ebayBrowserTabs.map(tab=><button key={tab.id} className={tab.active?'active':''} onClick={()=>void activateEbayBrowserTab(tab)}><span className={`ebay-tab-icon${tab.faviconUrl?' has-site-logo':''}`}>{tab.faviconUrl?<img src={tab.faviconUrl} alt="" onError={event=>{event.currentTarget.hidden=true}}/>:'e'}</span><b>{tab.title}</b>{tab.closable&&<i onClick={event=>{event.stopPropagation();void closeEbayBrowserTab(tab.id)}}>×</i>}</button>)}</div><button className="new-browser-tab" title="新建eBay浏览页" aria-label="新建eBay浏览页" onClick={()=>void createEbayBrowserTab()}>＋</button>{ebayBrowserState?.loading&&<span className="run-state loading"><i/>页面加载中</span>}</div><form className="address-bar ebay-address-bar" onSubmit={navigateEbay}><button type="button" title="后退" disabled={!ebayBrowserState?.canGoBack} onClick={()=>void window.desktop.browser.back('web')}>←</button><button type="button" title="前进" disabled={!ebayBrowserState?.canGoForward} onClick={()=>void window.desktop.browser.forward('web')}>→</button><button type="button" title="刷新" onClick={()=>void window.desktop.browser.reload('web')}>↻</button><input aria-label="eBay网页地址" value={ebayAddress} onChange={event=>setEbayAddress(event.target.value)}/><button className="address-go" type="submit">打开 <span>↗</span></button></form><div ref={ebayBrowserSlot} className="browser-slot ebay-browser-slot"><div className="browser-placeholder">正在打开 {activeStore.name} 的 eBay 独立浏览会话…</div></div></main></div>:<EbayEmpty title="尚未添加 eBay 店铺" description="点击顶部“添加店铺”，保存店名、登录账号和密码后进入独立浏览会话。" action="添加第一个店铺" onAction={addStore}/>)}
      {activeTab!=='browser'&&!lockTitleMode&&!configuration?.marketDataConfigured&&<div className="ebay-config-notice"><b>eBay 市场数据尚未配置 Omkar API Key</b><span>请在 AI总部的“Amazon 数据源配置”中保存 Key；同一 Key 同时用于 Amazon 和 eBay Scraper。</span></div>}
      {activeTab==='library'&&<div className={`ebay-library-layout${ebayCatalogPanel.collapsed?' side-collapsed':''}`}>
        {ebayCatalogPanel.collapsed?<PanelExpandRail panel={ebayCatalogPanel} label="产品目录" infoCount={infoCountFor('library')}/>:<aside className="ebay-product-catalog collapsible-aside">
          <div className="catalog-heading catalog-heading-row"><h2>产品目录</h2><PanelCollapseButton panel={ebayCatalogPanel}/></div>
          <small className="ebay-catalog-subtitle">{categoryWorkspace.categories.length?`eBay店铺目录 · ${categorySyncedAt}`:'尚未同步店铺目录'}</small>
          <button className={selectedCategoryId==='ALL'?'active':''} onClick={()=>setSelectedCategoryId('ALL')}>全部产品 <em>{listings.length}</em></button>
          {categoryWorkspace.categories.length?<EbayStoreCategoryTree categories={categoryWorkspace.categories} listings={listings} selected={selectedCategoryId} onSelect={setSelectedCategoryId}/>:<p className="ebay-category-empty">请先在“店铺采集”中同步目录</p>}
          <div className="ebay-catalog-filters"><b>其他筛选</b><button className={selectedCategoryId==='UNCLASSIFIED'?'active':''} onClick={()=>setSelectedCategoryId('UNCLASSIFIED')}>未分类 <em>{unclassifiedCount}</em></button><button className={selectedCategoryId==='MISSING_IMAGE'?'active':''} onClick={()=>setSelectedCategoryId('MISSING_IMAGE')}>缺少主图 <em>{imageIssues}</em></button></div>
          {ebayInfoInAside&&<div className="ebay-workbench-info">{ebayInfoBoxes}</div>}
        </aside>}
        <section ref={librarySectionRef}>
          <div className="ebay-toolbar ebay-toolbar-report"><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="搜索标题、SKU、Item ID"/><div className="ebay-library-source-tabs" role="group" aria-label="线上产品来源分类"><button type="button" className={librarySourceFilter==='ALL'?'active':''} onClick={()=>setLibrarySourceFilter('ALL')}>线上全部产品 <em>{listings.length}</em></button><button type="button" className={`ebay-library-source-app${librarySourceFilter==='APP_UPLOAD'?' active':''}`} title="由本 APP 成功上架（上架台账 Item ID/SKU 精确命中）的商品" onClick={()=>setLibrarySourceFilter('APP_UPLOAD')}>本地上传产品 <em>{appUploadListingCount}</em></button><button type="button" className={`ebay-library-source-platform${librarySourceFilter==='PLATFORM_DOWNLOAD'?' active':''}`} title="从 eBay 平台同步收录的非本 APP 上架商品" onClick={()=>setLibrarySourceFilter('PLATFORM_DOWNLOAD')}>平台下载产品 <em>{platformDownloadListingCount}</em></button></div><button disabled={!activeStore||activeStore.status!=='CONNECTED'||Boolean(busy)} onClick={()=>activeStore&&void syncStore(activeStore)}>{busy===`sync:${activeStore?.id}`?'同步中':'API同步'}</button><div className="ebay-library-sync"><div className="ebay-library-sync-status"><b>{categoryWorkspace.categories.length} 个目录</b><small>上次同步：{categorySyncedAt}</small>{categoryImportantChanges>0&&<em>{categoryImportantChanges} 项变化</em>}</div><div className="ebay-library-sync-actions"><button type="button" title={ebayLogin?.status==='ONLINE'?'同步 eBay 店铺目录':'请先完成店铺登录'} disabled={categorySyncing||ebayLogin?.status!=='ONLINE'} onClick={()=>void syncStoreCategories()}>{categorySyncing?'目录同步中…':'同步目录'}</button><button type="button" className="primary" title={ebayLogin?.status==='ONLINE'?'按店铺目录同步线上产品':'请先完成店铺登录'} disabled={!directoryProductCategories.length||ebayLogin?.status!=='ONLINE'} onClick={()=>void openDirectoryProductSync()}>同步产品</button></div></div></div>
          {visibleListings.length?<><div className="ebay-listing-grid">{pagedLibraryListings.map(item=>{const priceNumber=ebayMoneyNumber(item.price);const currencyCode=(item.currency||'').trim().toUpperCase();const cnyPrice=currencyCode==='CNY'||currencyCode==='RMB'||priceNumber<=0?0:priceNumber*readEbayProfitAssumptions(item.id).exchangeRate;const storeText=item.categoryId&&activeCategoryIds.has(item.categoryId)?storePathText(item.categoryId):'未分类';return <article className={`ebay-market-card ebay-online-product-card ${isLibraryAppUpload(item)?'is-app-upload':'is-platform-download'}`} key={item.id}>
            <button type="button" className="ebay-market-card-media" title={item.viewUrl?'在店铺采集浏览器新标签打开 eBay 原商品':'原商品链接缺失，请重新同步产品'} aria-label={`打开 eBay 原商品：${item.title}`} disabled={busy===`open:${item.id}`||!item.viewUrl} onClick={()=>void openOriginalProduct(item)}>
              {item.imageUrl?<img src={ebayDisplayImage(item.imageUrl)} alt={item.title} loading="lazy" onError={event=>{if(event.currentTarget.dataset.fallback)return;event.currentTarget.dataset.fallback='1';event.currentTarget.src=item.imageUrl}}/>:<span>无主图</span>}
            </button>
            <div className="ebay-market-card-body">
              <b title={item.title}>{item.title}</b>
              <div className="ebay-local-price-row"><strong>{ebayDisplayPrice(item.currency,item.price)}</strong>{cnyPrice>0&&<em>{ebayDisplayPrice('RMB',cnyPrice.toFixed(2))}</em>}</div>
              <dl className="candidate-source-facts">
                <div><dt>Item ID</dt><dd>{item.listingId}</dd></div>
                <div><dt>可售库存</dt><dd>{item.quantity.toLocaleString('zh-CN')}</dd></div>
                <div><dt>店铺类目</dt><dd title={storeText}>{storeText}</dd></div>
                <div><dt>在架状态</dt><dd>{item.status==='ACTIVE'?'在售':'已结束'}</dd></div>
                <div><dt>更新时间</dt><dd>{(item.updatedAt||'').slice(0,10)||'—'}</dd></div>
                <div><dt>中文标题</dt><dd title={item.translatedTitle||''}>{item.translatedTitle||'—'}</dd></div>
              </dl>
              <details className="ebay-card-menu">
                <summary aria-label={`打开 ${item.title} 的操作菜单`}>⋮</summary>
                <div>
                  <span className="ebay-card-menu-site">{item.marketplaceId==='EBAY_US'?'🇺🇸 美国站':item.marketplaceId.replace(/^EBAY_/,'eBay ')}</span>
                  <div className="ebay-card-actions"><button type="button" disabled={busy===`open:${item.id}`||!item.viewUrl} onClick={()=>void openOriginalProduct(item)}>原商品 ↗</button><button type="button" className="primary" disabled={busy===`download:${item.id}`} onClick={()=>void downloadLocalProduct(item)}>{busy===`download:${item.id}`?'下载中…':localProducts.some(product=>product.listingId===item.listingId)?'更新本地版本':'下载到本地'}</button><button type="button" className="danger" title="从本地线上产品库彻底删除该商品" aria-label={`删除 ${item.title}`} disabled={busy===`remove:${item.id}`} onClick={()=>void removeLocalListing(item)}>{busy===`remove:${item.id}`?'删除中…':'删除'}</button></div>
                </div>
              </details>
            </div>
          </article>})}</div>{libraryPaginationBar}</>:<EbayEmpty title={librarySourceFilter!=='ALL'&&listings.length>0?'当前来源分类暂无商品':selectedCategoryId==='ALL'?'暂无已上架商品':'当前目录暂无商品'} description={activeStore?'可切换其他目录，本页展示已发布到 eBay 的商品。':'请先在顶部添加或选择具体店铺。'}/>}
        </section>
      </div>}
      {activeTab==='local'&&<div className={`ebay-library-layout ebay-local-products-layout${ebayCatalogPanel.collapsed?' side-collapsed':''}`}>
        {ebayCatalogPanel.collapsed?<PanelExpandRail panel={ebayCatalogPanel} label="本地产品目录" infoCount={infoCountFor('local')}/>:<aside className="ebay-product-catalog collapsible-aside">
          <div className="catalog-heading catalog-heading-row"><h2>本地产品目录</h2><PanelCollapseButton panel={ebayCatalogPanel}/></div>
          <button className={selectedCategoryId==='ALL'?'active':''} onClick={()=>{setSelectedCategoryId('ALL');setLocalManualPick(null)}}>全部产品 <em>{localStageProducts.length}</em></button>
          {categoryWorkspace.categories.length?<EbayStoreCategoryTree categories={categoryWorkspace.categories} listings={localListings} selected={localManualPick?localManualPick.categoryId:selectedCategoryId} onSelect={assignLocalCategoryFromTree}/>:<p className="ebay-category-empty">请先同步 eBay 店铺目录</p>}
          <div className="ebay-catalog-filters"><b>快照状态</b><button className={selectedCategoryId==='UNCLASSIFIED'?'active':''} onClick={()=>{setSelectedCategoryId('UNCLASSIFIED');setLocalManualPick(null)}}>未分类 <em>{localListings.filter(item=>!activeCategoryIds.has(item.categoryId)).length}</em></button><button className={selectedCategoryId==='MISSING_IMAGE'?'active':''} onClick={()=>{setSelectedCategoryId('MISSING_IMAGE');setLocalManualPick(null)}}>缺少本地图片 <em>{localStageProducts.filter(product=>!product.snapshot.media.some(media=>media.downloadStatus==='DOWNLOADED')).length}</em></button></div>
          {ebayInfoInAside&&<div className="ebay-workbench-info">{ebayInfoBoxes}</div>}
        </aside>}
        <section ref={localSectionRef}>
          <div className="ebay-toolbar"><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="搜索本地产品标题、SKU、Item ID"/><span className="ebay-local-library-note">AI优化仅使用这里保存的快照</span></div>
          {visibleLocalProducts.length?<div className="ebay-listing-grid">{pagedLocalProducts.map(product=>{const item=product.snapshot.sourceListing;const localMedia=product.snapshot.media.find(media=>media.downloadStatus==='DOWNLOADED');const imageUrl=ebayLocalMediaUrl(localMedia?.localPath||'',localMedia?.remoteUrl||item.imageUrl);const currencyCode=(item.currency||'').trim().toUpperCase();const priceNumber=ebayMoneyNumber(item.price);const cnyPrice=currencyCode==='CNY'||currencyCode==='RMB'||priceNumber<=0?0:priceNumber*readEbayProfitAssumptions(product.id).exchangeRate;const wpId=palletWarehouseIdFromListingId(product.listingId);const palletItem=wpId?localPalletByWp[wpId]:undefined;const dlRecord=wpId?localDownloadsByWp[wpId]:undefined;const downloadable=isSupplyDownloadOpenable(dlRecord);const estimatedTotalText=dlRecord?.estimatedTotal||'';const scoreValue=palletItem?(palletItem.gigaIndex??palletItem.score??null):null;const scoreGrade=scoreValue===null?null:Math.round(scoreValue)>=80?'A':Math.round(scoreValue)>=65?'B':'C';const inventoryText=palletItem&&(palletItem.sellableInventory!==null&&palletItem.sellableInventory!==undefined)?palletItem.sellableInventory.toLocaleString('zh-CN'):palletItem?.salesText?.replace(/^(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*/i,'')||'待补采';const palletCatalogText=palletItem?.category?`${palletItem.category} / ${palletItem.subcategory||'—'} / ${palletItem.tertiaryCategory||'—'}`:'—';const currentStoreText=product.categoryId&&activeCategoryIds.has(product.categoryId)?storePathText(product.categoryId):'未分类';const localManualActive=localManualPick?.id===product.id;const localSuggestion=localAutoSuggestions[product.id]||null;const localAdopted=!!(localSuggestion&&product.categoryId===localSuggestion.categoryId);const draftNode=localManualActive&&localManualPick?.categoryId?categoryWorkspace.categories.find(entry=>entry.categoryId===localManualPick?.categoryId)||null:null;const draftChildren=draftNode?categoryWorkspace.categories.filter(entry=>entry.parentCategoryId===draftNode.categoryId):[];const localManualHint=!draftNode?'请在左侧目录树点选一级类目':draftNode.level===1?'请继续点选二级类目':draftNode.level===2&&draftChildren.length?'该二级类目还有三级类目，请继续点选三级类目':'类目已选齐，点「确定」写入店铺类目';const localManualReady=!!draftNode&&(draftNode.level>=3||(draftNode.level===2&&!draftChildren.length));const mediaInner=<>{imageUrl?<img src={imageUrl} alt={product.title} loading="lazy" onError={event=>{if(event.currentTarget.dataset.fallback)return;event.currentTarget.dataset.fallback='1';event.currentTarget.src=localMedia?.remoteUrl||item.imageUrl}}/>:<span>无本地主图</span>}{palletItem?.promotionText?<span className="candidate-promotion">{palletItem.promotionText}</span>:null}{palletItem?<span className={`score-badge${scoreValue===null?' pending':''}`} title={scoreValue===null?'GIGA Index 未采集，待重读补采':`评分依据：GIGA Index ${palletItem.gigaIndex}`}>{scoreValue===null?'待评分':`${Math.round(scoreValue)}分 · ${scoreGrade}级`}</span>:null}</>;return <article className={`ebay-market-card ebay-local-product-card${localManualActive?' ebay-local-card-active':''}`} key={product.id} onClick={event=>{if((event.target as HTMLElement).closest('button, input, select, textarea, a'))return;if(localManualActive)exitLocalManualPick();else enterLocalManualPick(product)}}>
            <button type="button" className="ebay-market-card-media" title="点击打开本地产品编辑" aria-label={`打开本地产品编辑：${product.title}`} disabled={busy===`local-detail:${product.id}`} onClick={()=>void openLocalEditor(product)}>{mediaInner}</button>
            <div className="ebay-market-card-body">
              <b title={product.title}>{product.title}</b>
              <div className="ebay-local-price-row"><strong>{ebayDisplayPrice(item.currency,item.price)}</strong>{cnyPrice>0&&<em>{ebayDisplayPrice('RMB',cnyPrice.toFixed(2))}</em>}</div>
              {palletItem?<dl className="candidate-source-facts">
                <div><dt>原货盘</dt><dd>{palletItem.warehouseCode==='GIGACLOUD'?'大健云仓':palletItem.warehouseCode} · Item Code {palletItem.itemCode||'—'}</dd></div>
                <div><dt>地区货盘</dt><dd>{palletItem.region||'—'}</dd></div>
                <div><dt>预估总额</dt><dd title={estimatedTotalText?`${estimatedTotalText} (含物流费)`:''}>{estimatedTotalText?`${estimatedTotalText} (含物流费)`:'待补采'}</dd></div>
                <div><dt>物流费</dt><dd>{palletItem.shippingFeeText||'待补采'}</dd></div>
                <div><dt>可售库存</dt><dd>{inventoryText}</dd></div>
                <div><dt>货盘类目</dt><dd title={palletCatalogText}>{palletCatalogText}</dd></div>
                <div><dt>店铺类目</dt><dd title={currentStoreText}>{currentStoreText}</dd></div>
                <div><dt>GIGA Index</dt><dd>{palletItem.gigaIndexText??palletItem.gigaIndex??'待补采'}</dd></div>
                <div><dt>采集时间</dt><dd>{(palletItem.collectedAt||'').slice(0,10)||'—'}</dd></div>
                <div><dt>中文产品</dt><dd title={product.coreTermZh||''}>{product.coreTermZh||'—'}</dd></div>
                <div><dt>英文产品</dt><dd title={product.coreTermEn||''}>{product.coreTermEn||'—'}</dd></div>
              </dl>:null}
              {localManualActive||localSuggestion||!product.categoryId?(
              <div className="inbound-category-row" onClick={event=>{event.stopPropagation();if((event.target as HTMLElement).closest('button'))return;if(localManualActive)exitLocalManualPick();else enterLocalManualPick(product)}}>
                {localManualActive?(<>
                  <span className={`path ${localManualReady?'recommend':'empty'}`}>手动选择：{draftNode?storePathText(draftNode.categoryId):'—'}</span>
                  <span className="hint">{localManualHint}</span>
                  <button type="button" className="primary" disabled={!localManualReady} onClick={()=>confirmLocalManualPick(product)}>确定</button>
                  <button type="button" onClick={exitLocalManualPick}>取消</button>
                </>) : localSuggestion?(<>
                  <span className="path recommend">自动分类：{storePathText(localSuggestion.categoryId)}</span>
                  <button type="button" className={localAdopted?'adopted':''} disabled={localAdopted} onClick={()=>adoptLocalSuggestion(product)}>{localAdopted?'已采纳':'采纳建议'}</button>
                </>) : (<span className="path empty">未匹配到推荐类目，请手动选择</span>)}
              </div>) : null}
              <div className="ebay-card-actions ebay-local-card-actions"><button type="button" className="primary" onClick={()=>{if(!product.categoryId){setEbayError('进入 AI优化 前请先选好该产品的「店铺类目」：点击卡上类目行进入指派模式后在左侧本地产品目录点选，或点击类目行中的「自动分类」；归类完成后即可进入 AI优化。');return}setEbayError('');selectForOptimization(product)}}>AI优化</button><button type="button" disabled={busy===`local-classify:${product.id}`} onClick={()=>autoClassifyLocalCard(product.id)}>{busy===`local-classify:${product.id}`?'类目检索中…':'自动分类'}</button><button type="button" className={localManualActive?'primary':''} onClick={()=>{if(localManualActive)exitLocalManualPick();else enterLocalManualPick(product)}}>{localManualActive?'手动分类中':'手动分类'}</button>{downloadable?<button type="button" title="查看下载图文页" onClick={()=>void window.desktop.warehouses.openDownload(wpId).catch(reason=>setEbayError(readableError(reason,'打开下载图文页')))}>本地详情</button>:null}{item.viewUrl&&<button type="button" onClick={()=>void openOriginalProduct(item)}>原商品 ↗</button>}<button type="button" className="danger" disabled={busy===`remove-local-stage:${product.id}`} onClick={()=>void removeLocalFromStage(product)}>{busy===`remove-local-stage:${product.id}`?'移除中…':'移除入选'}</button></div>
            </div>
          </article>})}</div>:<EbayEmpty title="本地产品库暂无商品" description="请在『我的货盘』选择产品点击“送eBay”，系统会保存标题、价格与主图快照；也可继续从线上产品下载。" action="前往我的货盘" onAction={()=>onOpenMyPallet?.()}/>}{visibleLocalProducts.length>0&&<ListPaginationBar slice={localProductPageSlice} onPageChange={setLocalProductPage} onPageSizeChange={setLocalProductPageSize} ariaLabel="本地产品分页" scrollTargetRef={localSectionRef}/>}
        </section>
      </div>}
      {activeTab==='optimize'&&<div className={`ebay-optimize-layout${lockTitleMode?' ebay-optimize-single':''}`}>{!lockTitleMode&&<aside><b>优化任务 · V2</b><button className={optimizeMode==='title'?'active':''} onClick={()=>setOptimizeMode('title')}>标题优化 <em>{stageBadge.title}</em></button><button className={optimizeMode==='content'?'active':''} onClick={()=>setOptimizeMode('content')}>描述优化 <em>{stageBadge.content}</em></button><button className={optimizeMode==='image'?'active':''} onClick={()=>setOptimizeMode('image')}>图片优化 <em>{stageBadge.image}</em></button><button className={optimizeMode==='video'?'active':''} onClick={()=>setOptimizeMode('video')}>视频生成 <em>{stageBadge.video}</em></button><button className={optimizeMode==='pricing'?'active':''} onClick={()=>setOptimizeMode('pricing')}>售价设定 <em>{profitReady?`${estimatedProfitCny>=0?'+':''}${estimatedProfitCny.toFixed(0)}`:'待录入'}</em></button>{ebayInfoInAside&&<div className="ebay-workbench-info">{ebayInfoBoxes}</div>}</aside>}<section>{selectedListing?<div className="ebay-optimization-workbench"><div className="ebay-selected-product">{selectedLocalPreview?<img src={selectedLocalPreview} alt={selectedTitleEnglish} onError={event=>{if(event.currentTarget.dataset.fallback)return;event.currentTarget.dataset.fallback='1';event.currentTarget.src=selectedLocalMedia?.remoteUrl||selectedLocalProduct?.snapshot.sourceListing.imageUrl||''}}/>:<span>无本地主图</span>}<div className="ebay-selected-title-pair">{!selectedTitle&&<small className="ebay-title-label">eBay 原文</small>}<b>{selectedTitle||selectedTitleEnglish}</b><p className="ebay-title-translation">{selectedTitle?(titleVariantTranslations[selectedTitle]||'正在生成中文直译…'):(selectedTitleChinese||'正在生成中文直译…')}</p></div></div>
        {optimizeMode==='image'&&complianceReport&&<div className="ebay-diagnosis-panel ebay-compliance-panel ebay-image-initial-check"><header><div><b>图片优化 · 01 初步检查</b><small>自动对照 eBay 官方图片政策与展示指南，不评价美观和转化率。</small></div><div className="ebay-compliance-actions"><span className={`ebay-auto-check-status ${complianceAutoRunning?'checking':complianceAutoError?'failed':complianceIsCurrent?'checked':'pending'}`}><b>{complianceAutoRunning?'正在自动检查官方规则…':complianceAutoError?'自动检查失败':complianceIsCurrent?'✓ 已自动检查官方规则':'等待自动检查'}</b><small>{complianceAutoRunning?'正在读取当前商品内容':complianceAutoError?complianceAutoError:complianceIsCurrent&&complianceCheck?new Date(complianceCheck.checkedAt).toLocaleString('zh-CN'):'商品内容变化后自动执行'}</small></span><button type="button" disabled={complianceAutoRunning} onClick={()=>void runComplianceCheckNow()}>立即重新检查</button><span className={`ebay-auto-check-status ebay-source-sync-status ${selectedLocalProduct?'checked':'pending'}`}><b>{selectedLocalProduct?'✓ 原商品资料已同步':'等待同步原商品资料'}</b><small>{selectedLocalProduct?`本地快照 V${selectedLocalProduct.versionCount} · ${new Date(selectedLocalProduct.snapshot.capturedAt).toLocaleString('zh-CN')} · ${selectedDownloadedMedia.length} 张图片`:'请先从线上产品下载并建立本地快照'}</small></span></div></header><div className="ebay-remediation-heading ebay-source-select-heading"><div><b>02 选择原图</b><small>已选用 {sourceDraftSelection.length}/{selectedSourceImages.length}{confirmedSourceSelection!==null?` · 已确定 ${activeImageSourceImages.length} 张进入生成选择区`:' · 点击“确定”后所选原图才会进入生成选择区'}</small></div><span className="ebay-original-gallery-heading-actions">{selectedPalletDownloadable&&<button type="button" title="点击查看该商品的下载图文详情页" aria-label={`查看下载图文页：${selectedLocalProduct?.title||''}`} onClick={()=>void window.desktop.warehouses.openDownload(selectedPalletWpId).catch(reason=>setEbayError(readableError(reason,'打开下载图文页')))}>查看页面</button>}<button type="button" className="primary" disabled={!selectedSourceImages.length} onClick={confirmSourceSelection}>确定</button><button disabled={busy===`details:${selectedListing.id}`} onClick={()=>void syncListingDetails()}>{busy===`details:${selectedListing.id}`?'正在读取…':selectedSourceImages.length>1?'重新读取产品原图':'读取产品原图'}</button></span></div>{!selectedSourceImages.length?<div className="ebay-ai-placeholder">尚未读取原商品图集。系统会自动尝试同步，也可以点击上方按钮重新读取。</div>:confirmedSourceSelection!==null&&!sourceGridExpanded?<button type="button" className="ebay-source-collapsed-bar" onClick={()=>setSourceGridExpanded(true)}>✓ 已确定 {activeImageSourceImages.length} 张原图进入生成选择区 · 点击展开重新挑选 ▾</button>:<div className="ebay-original-gallery-extra">{curatedImageSourceEntries.map(({url,originalIndex})=>{const selected=sourceDraftSelection.includes(url);const retry=sourceImageRetry[url]||0;const retrySrc=retry>0&&/^https?:/.test(url)?url+(url.includes('?')?'&':'?')+'ydretry='+retry:url;return <article className={selected?'':'excluded'} key={url}>{(sourceImageRetry[url]||0)>=2?<div className="ebay-source-img-failed"><span>图片加载失败，已自动重试 1 次仍不成功</span><button type="button" onClick={()=>setSourceImageRetry(current=>({...current,[url]:0}))}>重试加载</button></div>:<img key={`${url}#${sourceImageRetry[url]||0}`} src={retrySrc} alt={`产品原图 ${originalIndex+1}`} onError={()=>setSourceImageRetry(current=>({...current,[url]:(current[url]||0)+1}))}/>}<span>{originalIndex===0?'原主图':`原图 ${originalIndex+1}`}</span><button type="button" className={selected?'ebay-source-pick selected':'ebay-source-pick'} onClick={()=>toggleSourceDraftSelection(url)}>{selected?'✓ 已选用':'选用'}</button></article>})}</div>}</div>}
        {optimizeMode==='title'&&<div className="ebay-title-workbench">
          {!selectedOriginalTitleVerified&&<div className="ebay-ai-placeholder">原标题尚未取得。请返回“店铺采集”从商品列表重新采集。</div>}
          <div className="ebay-title-source-tabs" role="tablist" aria-label="标题生成方式">
            <button type="button" role="tab" aria-selected={titleSourceTab==='ORIGINAL_FACTS'} className={titleSourceTab==='ORIGINAL_FACTS'?'active':''} onClick={()=>switchTitleSourceTab('ORIGINAL_FACTS')}>原标优化</button>
            <button type="button" role="tab" aria-selected={titleSourceTab==='MARKET'} className={titleSourceTab==='MARKET'?'active':''} onClick={()=>switchTitleSourceTab('MARKET')}>数据优化</button>
          </div>
          {titleSourceTab==='ORIGINAL_FACTS'&&<section className="ebay-market-research ebay-title-facts-panel">
            <div className="ebay-market-controls"><div className="ebay-title-facts-summary" title={titleFactsPreview?formatEbayTitleFactsSourceDetail(titleFactsPreview):undefined}><b>事实源：原标题＋产品下载页内容</b><small>{titleFactsPreviewBusy?'正在读取本次生成要用的事实源…':titleFactsPreview?formatEbayTitleFactsSummary(titleFactsPreview):(titleFactsPreviewError||'尚未读取事实源，请点击「重试读取」。')}</small></div><label><span className="ebay-market-label-row">核心商品词{factsQueryGlossChip}</span><input value={researchQuery} maxLength={EBAY_MARKET_QUERY_MAX_LENGTH} onChange={event=>updateResearchQuery(event.target.value)} placeholder="例如 Jersey Display Frame"/></label><div className="ebay-market-actions"><button type="button" disabled={titleFactsPreviewBusy||!selectedListing} onClick={()=>void loadTitleFactsPreview()}>{titleFactsPreviewBusy?'正在读取…':'重试读取'}</button><button className="primary" disabled={busy==='optimize-title-facts'||!selectedOriginalTitleVerified||titleFactsPreviewBusy||!titleFactsPreview||titleFactsPreview.source==='NONE'} onClick={()=>void optimizeTitleFromFacts()}>{busy==='optimize-title-facts'?'正在生成两套标题方案…':titleResult?'重新生成两套标题方案（会调用模型）':'生成标题方案'}</button></div></div>
          </section>}
          {titleSourceTab==='MARKET'&&<section className="ebay-market-research">
            <div className="ebay-market-controls"><label><span className="ebay-market-label-row">核心商品词{marketQueryGlossChip}</span><input value={researchQuery} maxLength={EBAY_MARKET_QUERY_MAX_LENGTH} onChange={event=>updateResearchQuery(event.target.value)} placeholder="例如 Jersey Display Frame"/></label><label>时间范围<select value={researchPeriod} onChange={event=>setResearchPeriod(Number(event.target.value) as 30|90|365)}><option value={30}>近30天</option><option value={90}>近90天</option><option value={365}>近365天</option></select></label><label className="ebay-market-channel"><input type="checkbox" checked={omkarFallbackAllowed} onChange={event=>setOmkarFallbackAllowed(event.target.checked)}/><span>研究页无结果时允许改用 Omkar API</span></label><div className="ebay-market-actions"><button className="primary" disabled={busy==='market-research'||!researchQuery.trim()} onClick={()=>void runMarketResearch()}>{busy==='market-research'?'正在读取已成交数据…':'检索已成交市场数据'}</button></div></div>
            {queryGlossFailure&&<div className="ebay-market-gloss-error"><span>{queryGlossFailure}</span><button type="button" onClick={retryQueryGloss}>重新获取释义</button></div>}
            {marketResearch?<>
              {!marketResearchCurrent&&<div className="ebay-market-stale">检索条件已变化，这份结果不能用于生成标题，请重新检索。</div>}
              <div className="ebay-market-latest">
                <header><div><b>最新市场结论</b><small>{marketResearch.query} · 近 {marketResearch.periodDays} 天 · {ebayMarketResearchChannelLabel(marketResearch.source)}</small></div><button className="ebay-market-source" onClick={()=>activeStore&&void window.desktop.ebay.openProduct(activeStore.id,marketResearch.sourceUrl,'eBay 市场研究')}>打开研究页 </button></header>
                {marketResearchNotice&&<div className="ebay-market-notice"><span>{marketResearchNotice}</span><button type="button" aria-label="关闭提示" onClick={()=>setMarketResearchNotice('')}>×</button></div>}
                {termsGlossFailure&&<div className="ebay-market-gloss-error"><span>{termsGlossFailure}</span><button type="button" onClick={retryMarketTermGloss}>重新获取释义</button></div>}
                <div className="ebay-market-summary"><span><b>{marketResearch.sampleCount}</b><small>有效市场样本</small></span><span><b>{ebayMarketResearchChannelShortLabel(marketResearch.source)}</b><small>数据来源</small></span><span><b>{confirmedMarketTerms}</b><small>已确认市场词</small></span><span><b>{reviewMarketTerms}</b><small>待核对市场词</small></span></div>
                <div className="ebay-market-latest-conclusion"><b>{marketDecision?.summary||'已读取最新已成交市场数据。'}</b><p>{marketDecision?.titleReadiness==='READY'?'当前证据可用于生成六套标题方案。':marketDecision?.titleReadiness==='BLOCKED'?'当前样本或市场词不足，请重新检索或确认关键词。':'可继续生成标题，但建议先核对待确认市场词。'}</p></div>
                <div className="ebay-market-latest-terms"><b>建议用于标题的已确认市场词</b><div>{confirmedMarketTermStats.length?confirmedMarketTermStats.slice(0,8).map(item=><span className="ebay-market-term-tag" key={`${item.term}:${item.count}`}><b>{item.term}</b>{(()=>{const gloss=ebayMarketTermDisplayGloss(item.term,item.zh,marketUnavailable);return gloss?<i>中文：{gloss}</i>:null})()}<em>{item.count}次 / {item.coverage}%</em></span>):<small>尚无已确认市场词，请在下方核对候选词。</small>}</div></div>
                {reviewMarketTermItems.length?<><div className="ebay-market-term-principles"><b>候选市场词核对原则</b><ol><li>根据核心商品词扩展：只保留同义、近义或明确相关的词。</li><li>根据原产品标题优化：优先保留原标题已证实的卖点与规格。</li><li>根据原产品页内容补充：仅采用详情页明确写出的材质、尺寸、颜色、适配等事实。</li><li>根据检索已成交市场数据补充：市场词只作需求参考，必须与商品事实一致。</li></ol><p>市场热度不代表商品具备该属性；无证据的规格、颜色、材质、适配词应排除或保持待核对，不得进入标题。</p></div><details className="ebay-market-keyword-review"><summary>核对 {reviewMarketTerms} 个候选市场词</summary>{reviewMarketTermItems.map(item=><article key={`${item.kind}:${item.term}`}><div><b>{item.term}{(()=>{const gloss=ebayMarketTermDisplayGloss(item.term,item.zh,marketUnavailable);return gloss?<i className="ebay-market-term-translation">中文：{gloss}</i>:null})()}</b><small>{item.count}次 · 覆盖 {item.coverage}% · {item.factSource}</small></div><span className="ebay-market-term-actions"><button disabled={busy===`market-decision:${item.kind}:${item.term}`} onClick={()=>void decideMarketTerm(item.kind,item.term,'CONFIRMED')}>确认使用</button><button className="excluded" disabled={busy===`market-decision:${item.kind}:${item.term}`} onClick={()=>void decideMarketTerm(item.kind,item.term,'EXCLUDED')}>排除</button></span></article>)}</details></>:null}
              </div>
            </>:<div className="ebay-ai-placeholder">输入核心商品词后检索 eBay 已成交市场数据。系统会在应用内新建研究页，并在这里保留最新结论。</div>}
          </section>}
          {/* 旧版市场分析过程区已停止渲染，仅保留最新结论和关键词核对。 
          <section className="ebay-market-research">
            <div className="ebay-market-controls"><label>核心商品词<input value={researchQuery} onChange={event=>updateResearchQuery(event.target.value)} placeholder="例如 Jersey Display Frame"/></label><label>时间范围<select value={researchPeriod} onChange={event=>setResearchPeriod(Number(event.target.value) as 30|90|365)}><option value={30}>近30天</option><option value={90}>近90天</option><option value={365}>近365天</option></select></label><div className="ebay-market-actions"><button className="primary" disabled={busy==='market-research'||!researchQuery.trim()} onClick={()=>void runMarketResearch()}>{busy==='market-research'?'后台搜索中…':'搜索并分析市场'}</button></div></div>
            {marketResearch?<>
              {!marketResearchCurrent&&<div className="ebay-market-stale">调研条件已变化，这份数据不能用于生成标题，请重新获取。</div>}
              <div className="ebay-market-snapshot-context"><b>本次研究条件</b><span>{marketResearch.query}</span><span>近 {marketResearch.periodDays} 天</span><span>{marketResearch.categoryName||'全部类目'}</span><span>{marketResearch.condition||'未限定 Condition'}</span>{marketResearch.filters?.map((filter,index)=><span key={`${filter.label}:${filter.value}:${index}`}>{filter.value}</span>)}</div>
              <div className="ebay-market-summary"><span><b>{marketResearch.sampleCount}</b><small>去重有效样本{marketResearch.rawSampleCount&&marketResearch.rawSampleCount!==marketResearch.sampleCount?` / 原始 ${marketResearch.rawSampleCount}`:''}</small></span><span><b>{marketAnalysisSampleCount}</b><small>进入标题分析的前排样本</small></span><span><b>{marketRankingLabel}</b><small>{marketResearch.rankingBasis==='SOLD_QUANTITY'?`销量证据 ${marketResearch.soldQuantityEvidenceCount||0}/${marketResearch.sampleCount}`:'销量字段不足，不冒充销量榜'}</small></span><span><b>{ebayMarketResearchChannelShortLabel(marketResearch.source)}</b><small>{marketResearch.captureMode==='AUTOMATIC'?'后台真实搜索快照':'人工筛选页面快照'}</small></span>{marketResearch.metrics.map(metric=><span key={metric.key}><b>{metric.value||'—'}</b><small>{metric.label}{metric.available?'':'（接口未提供）'}</small></span>)}</div>
              {marketResearch.findings?.length?<div className="ebay-market-findings"><b>市场分析报告</b><div>{marketResearch.findings.map(item=><article className={item.level.toLowerCase()} key={item.key}><span>{item.title}</span><strong>{item.conclusion}</strong><small>{item.evidence}</small></article>)}</div></div>:null}
              <details className="ebay-market-history">
                <summary><span><b>历史研究与趋势</b><small>已保存 {marketResearchHistory.length} 次市场研究 · 同条件历史 {comparableMarketResearch.length} 次</small></span><em>{previousMarketResearch?'可对比':'等待下一次同条件研究'}</em></summary>
                {previousMarketResearch?<div className="ebay-market-trends"><header><span>当前：{new Date(marketResearch.fetchedAt).toLocaleString('zh-CN')}</span><span>上次：{new Date(previousMarketResearch.fetchedAt).toLocaleString('zh-CN')}</span></header>{marketTrendRows.length?<div>{marketTrendRows.map(item=><article className={item.direction.toLowerCase()} key={item.key}><small>{item.label}</small><b>{item.current}</b><span>{item.direction==='UP'?'↑':item.direction==='DOWN'?'↓':'→'} 上次 {item.previous}</span></article>)}</div>:<p>两次研究没有同时提供可比较的指标；系统不会用缺失数据推算趋势。</p>}</div>:<div className="ebay-market-history-empty">保持关键词、类目、Condition 和时间范围一致，再采集一次即可生成趋势。</div>}
                <div className="ebay-market-history-list">{marketResearchHistory.slice(0,8).map(item=><article key={item.id}><div><b>{new Date(item.fetchedAt).toLocaleString('zh-CN')}</b><small>{item.query} · 近 {item.periodDays} 天 · {item.categoryName||'全部类目'}</small></div><span>{item.sampleCount} 个样本</span><em className={sameEbayResearchConditions(item,marketResearch)?'same':'different'}>{item.id===marketResearch.id?'本次':sameEbayResearchConditions(item,marketResearch)?'同条件':'不同条件'}</em></article>)}</div>
              </details>
              {marketDecision&&<div className={`ebay-market-decision-report ${marketDecision.titleReadiness.toLowerCase()}`}>
                <header><div><small>PHASE 3 · DECISION REPORT</small><b>市场决策与标题门禁</b><p>{marketDecision.summary}</p></div><span>{marketDecision.titleReadiness==='READY'?'可生成标题':marketDecision.titleReadiness==='REVIEW'?'需人工复核':'暂不可生成'}</span></header>
                <div className="ebay-market-decision-metrics"><span><b>{marketDecision.confidence==='HIGH'?'高':marketDecision.confidence==='MEDIUM'?'中':'低'}</b><small>标题数据可信度</small></span><span><b>{marketDecision.analysisSampleCount}</b><small>前排分析样本</small></span><span><b>{marketDecision.rankingBasis==='SOLD_QUANTITY'?'销量排序':'结果顺序'}</b><small>排名依据</small></span><span><b>{marketDecision.comparableSnapshotCount}</b><small>同条件历史</small></span><span><b>{marketDecision.confirmedTerms.length}</b><small>已确认市场词</small></span><span><b>{marketDecision.missingMetrics.length}</b><small>缺失指标</small></span></div>
                <div className="ebay-market-decision-signals">{marketDecision.signals.map(item=><article className={item.status.toLowerCase()} key={item.key}><span>{item.label}</span><b>{item.conclusion}</b><small>{item.evidence}</small></article>)}</div>
                <footer><span>证据快照：{marketDecision.currentSnapshotId.slice(0,8)}{marketDecision.previousSnapshotId?` · 对比 ${marketDecision.previousSnapshotId.slice(0,8)}`:' · 无同条件对比快照'}</span><span>{marketDecision.missingMetrics.length?`未取得：${marketDecision.missingMetrics.join('、')}`:'7 项市场指标均已取得'}</span></footer>
              </div>}
              <div className="ebay-market-decision-summary"><b>前 {marketAnalysisSampleCount} 个样本 · 市场词人工决策</b><span>已确认 {confirmedMarketTerms}</span><span>待核对 {reviewMarketTerms}</span><span>已排除 {excludedMarketTerms}</span><small>词频只统计标题分析池；标题只会使用“已确认”市场词，待核对和已排除词不会进入生成依据。</small></div>
              <div className="ebay-market-evidence">
                <div><b>前 {marketAnalysisSampleCount} 个标题 · 关键词与事实交集</b>{marketResearch.keywords.map(item=><p key={item.term}><strong>{item.term}</strong><span>{item.count}次 · {item.coverage}%</span><em className={item.factStatus.toLowerCase()}>{item.factStatus==='CONFIRMED'?'已确认':item.factStatus==='EXCLUDED'?'已排除':'待核对'}</em><small>{item.factSource}</small><span className="ebay-market-term-actions"><button className={item.factStatus==='CONFIRMED'?'active':''} disabled={busy===`market-decision:KEYWORD:${item.term}`} onClick={()=>void decideMarketTerm('KEYWORD',item.term,'CONFIRMED')}>确认使用</button><button className={item.factStatus==='EXCLUDED'?'excluded active':''} disabled={busy===`market-decision:KEYWORD:${item.term}`} onClick={()=>void decideMarketTerm('KEYWORD',item.term,'EXCLUDED')}>排除</button>{item.factSource.startsWith('人工')&&<button disabled={busy===`market-decision:KEYWORD:${item.term}`} onClick={()=>void decideMarketTerm('KEYWORD',item.term,'REVIEW')}>恢复待核对</button>}</span></p>)}</div>
                <div><b>前 {marketAnalysisSampleCount} 个标题 · 高频词组合</b>{marketResearch.combinations.map(item=><p key={item.term}><strong>{item.term}</strong><span>{item.count}次 · {item.coverage}%</span><em className={item.factStatus.toLowerCase()}>{item.factStatus==='CONFIRMED'?'已确认':item.factStatus==='EXCLUDED'?'已排除':'待核对'}</em><small>{item.factSource}</small><span className="ebay-market-term-actions"><button className={item.factStatus==='CONFIRMED'?'active':''} disabled={busy===`market-decision:COMBINATION:${item.term}`} onClick={()=>void decideMarketTerm('COMBINATION',item.term,'CONFIRMED')}>确认使用</button><button className={item.factStatus==='EXCLUDED'?'excluded active':''} disabled={busy===`market-decision:COMBINATION:${item.term}`} onClick={()=>void decideMarketTerm('COMBINATION',item.term,'EXCLUDED')}>排除</button>{item.factSource.startsWith('人工')&&<button disabled={busy===`market-decision:COMBINATION:${item.term}`} onClick={()=>void decideMarketTerm('COMBINATION',item.term,'REVIEW')}>恢复待核对</button>}</span></p>)}</div>
              </div>
              <details className="ebay-market-samples"><summary>查看标题分析池：前 {marketAnalysisSampleCount} 个有效样本（共 {marketResearch.sampleCount} 个）· {marketRankingLabel}</summary>{marketResearch.samples.slice(0,marketAnalysisSampleCount).map((sample,index)=><article key={`${sample.url}:${index}`}><span>{index+1}</span><div><b>{sample.title}</b><small>{sample.price?`${sample.currency} ${sample.price}`:'价格未读取'}{sample.soldQuantity?` · 已售 ${sample.soldQuantity}`:''}{sample.soldDate?` · 成交 ${sample.soldDate}`:''}</small></div></article>)}</details><button className="ebay-market-source" onClick={()=>activeStore&&void window.desktop.ebay.openProduct(activeStore.id,marketResearch.sourceUrl,'eBay 市场数据')}>查看 eBay 数据来源 ↗</button>
            </>:<div className="ebay-ai-placeholder">填写或确认核心商品词后点击“搜索并分析市场”。系统将在后台读取真实 eBay 数据，并保持当前 AI 优化页面不跳转。</div>}
          </section> */}
          {visibleTitleVariants.length?<section className="ebay-title-review"><header><div><b>{titleSourceTab==='ORIGINAL_FACTS'?'两套标题方案审核与确认':'六套标题方案审核与确认'}</b></div><span className={titleDecisionCurrent?'confirmed':'pending'}>{titleDecisionCurrent?'已确认':'待确认'}</span></header><div className={titleSourceTab==='ORIGINAL_FACTS'?'ebay-title-variants ebay-title-variants-two':'ebay-title-variants'}>{visibleTitleVariants.map(variant=>{const audit=auditEbayTitle(variant.title,selectedOriginalTitle,confirmedTermsForAudit,titleAuditVerifiedFacts,titleManualVerified[variant.title]||[]);const idealLength=audit.characterCount>=62&&audit.characterCount<=80;return <label className={selectedTitle===variant.title?'selected':''} key={variant.id}><input type="radio" name="title-variant" checked={selectedTitle===variant.title} onChange={()=>setSelectedTitle(variant.title)}/><span><b>{variant.name}</b><em>{audit.characterCount}/80</em></span><strong>{variant.title}</strong><div className="ebay-title-chinese"><small>中文直译</small><p>{titleVariantTranslations[variant.title]||(titleVariantTranslationLoading?'正在生成中文直译…':'中文直译暂不可用')}</p></div><div className="ebay-title-audit-badges"><em className={audit.withinLimit?'pass':'fail'}>{audit.withinLimit?'不超过80字':'超过80字'}</em><em className={idealLength?'pass':'recommend'}>{idealLength?'长度62–80字':'已核实信息不足62字'}</em><em className={audit.duplicateTerms.length?'fail':'pass'}>{audit.duplicateTerms.length?`重复：${audit.duplicateTerms.join('、')}`:'无重复词'}</em><em className={audit.pendingUnverifiedTerms.length?'fail':audit.unverifiedTerms.length?'manual':'pass'}>{audit.pendingUnverifiedTerms.length?`未核实：${audit.pendingUnverifiedTerms.join('、')}`:audit.unverifiedTerms.length?`未核实词已人工核实：${audit.unverifiedTerms.join('、')}`:'商品事实已核对'}</em></div>{renderTitleManualVerify(variant.title,audit)}<small>{titleSourceTab==='ORIGINAL_FACTS'?'不依赖市场词':`命中市场词：${audit.confirmedTermHits.join('、')||'无'}`}{variant.rationale?` · ${variant.rationale}`:''}</small></label>})}</div><div className="ebay-title-comparison"><article><small>eBay 原标题</small><b>{selectedOriginalTitle}</b><div className="ebay-title-chinese ebay-title-comparison-translation"><small>中文直译</small><p>{selectedTitleChinese||'中文直译暂不可用'}</p></div></article><article><small>待采用标题</small><b>{selectedTitle}</b><div className="ebay-title-chinese ebay-title-comparison-translation"><small>中文直译</small><p>{titleVariantTranslations[selectedTitle]||(titleVariantTranslationLoading?'正在生成中文直译…':'中文直译暂不可用')}</p></div></article></div><footer><div>{selectedTitleAudit?.passed?<><b>自动检查通过</b><small>{titleSourceTab==='ORIGINAL_FACTS'?'不依赖市场词':`命中市场词：${selectedTitleAudit.confirmedTermHits.join('、')}`}</small></>:<><b>自动检查未通过</b><small>{selectedTitleAudit?.pendingUnverifiedTerms.length?`存在未核实词：${selectedTitleAudit.pendingUnverifiedTerms.join('、')}`:'请选择合格方案'}</small>{selectedTitleAudit&&renderTitleManualVerify(selectedTitle,selectedTitleAudit)}</>}</div><button className="primary" disabled={!selectedTitleAudit?.passed||busy==='confirm-title'||titleDecisionCurrent} onClick={()=>void confirmTitleDecision()}>{busy==='confirm-title'?'保存审核中…':titleDecisionCurrent?'标题已确认':'确认采用此标题'}</button></footer>{titleDecision&&!titleDecisionCurrent&&<div className="ebay-title-stale">已有审核记录，但证据或当前选择已变化，需要重新确认。</div>}</section>:<div className="ebay-ai-placeholder">{titleSourceTab==='ORIGINAL_FACTS'?'点击「生成标题方案」，基于原标题与产品下载页内容产出两套可选标题。':!marketResearch?'请先检索 eBay 已成交市场数据。':!marketResearchCurrent?'检索条件已变化，请重新检索已成交市场数据。':confirmedMarketTerms?'已确认市场词，可以生成标题方案。':'请至少确认一个与商品事实一致的市场词。'}</div>}
          {titleSourceTab==='MARKET'&&<button className="primary" disabled={busy==='optimize-title'||!selectedOriginalTitleVerified||!marketResearchCurrent||marketDecision?.titleReadiness==='BLOCKED'||!confirmedMarketTerms} onClick={()=>void optimizeTitle()}>{busy==='optimize-title'?'正在生成六套标题方案…':titleResult?'重新生成六套标题方案（会调用模型）':'生成六套标题方案'}</button>}
          {titleDecision&&<section className={`ebay-title-save-state ${titleDecisionCurrent?'saved':'stale'}`}><span>{titleDecisionCurrent?'✓':'!'}</span><div><b>{titleDecisionCurrent?'标题方案已确认并保存':'标题方案已变化，需要重新确认'}</b><p>{titleDecisionCurrent?'本环节只保存标题和证据快照，不会打开或写入 eBay。完成其他优化后，在“线上发布”统一检查并交付。':'市场证据或当前选择已变化，旧标题不会进入最终发布资料。'}</p></div><em>{titleDecisionCurrent?'等待最终发布确认':'待重新确认'}</em></section>}
        </div>}
        {optimizeMode==='image'&&<div className="ebay-image-workbench">
          <EbayImageStagePanel
            sourceImages={activeImageSourceImages}
            sourceLabels={activeImageSourceEntries.map(entry=>ebayImageSourceRoleLabels[entry.role])}
            sourceRoles={activeImageSourceEntries.map(entry=>entry.role)}
            sourceRoleOptions={ebayImageSourceRoles.filter(role=>role!=='UNUSED').map(role=>({value:role,label:ebayImageSourceRoleLabels[role]}))}
            onChangeSourceRole={(url,role)=>setImageSourceRoleManually(url,role as EbayImageSourceRole)}
            sourceChecks={buildSourceComplianceChecks(activeImageSourceEntries.map(entry=>({url:originalSourceUrl(entry.url,storedSourceUrls),role:entry.role})), selectedLocalProduct?.snapshot.media||[], imageVisualReport, selectedPalletDownload?.imageAssets).map((check,index)=>({...check,url:activeImageSourceEntries[index].url}))}
            title={selectedTitle||selectedOriginalTitle||selectedListing.title}
            description={currentEnglishDescription||''}
            itemSpecifics={selectedListing.itemSpecifics||[]}
            coreTerm={researchQuery||researchQuerySuggestion.query}
            searchTerms={topMarketingSearchTerms(confirmedMarketTermStats)}
            imageModels={imageModels}
            listingId={selectedListing.listingId}
            finalInspection={finalImageInspection}
            onRemoveFromSelection={removeFromSourceSelection}
            onAssetsStored={(items)=>applyStoredSourceUrls(items)}
            onPersisted={(state)=>{const sid=selectedListing.storeId||storeScope;if(!sid)return;window.desktop.ebay.saveListingSyncState({storeId:sid,listingId:selectedListing.listingId,imageSimplified:state}).then(saved=>{if(saved?.updatedAt)listingSyncAppliedRef.current.image[selectedListing.listingId]=saved.updatedAt}).catch(()=>undefined)}}
            onAllStagesConfirmed={(images)=>{
              const mapped:Partial<Record<EbayImagePurpose,string[]>>={}
              const manual:Record<string,string>={}
              for(const purpose of ebayImagePurposes){
                const urls=images[purpose]
                if(!urls||!urls.length)continue
                mapped[purpose]=urls
                // 面板采纳的图片视为“人工已采纳”，接入旧的可用性判断链（isGeneratedImageUsable）
                urls.forEach((url,index)=>{manual[`STAGE-${purpose}-${index}`]=url})
              }
              setAcceptedGeneratedImages(mapped)
              setManuallyAcceptedShots(current=>({...current,...manual}))
              if(ebayImagePurposes.every(purpose=>(images[purpose]||[]).length))setNotice('四类图片已采纳完成，系统正在自动执行最终图集检查。')
            }}
          />
        </div>}
        {optimizeMode==='content'&&<div className="ebay-description-workbench ebay-content-v2">
          <header><div><b>详情页与多语言核对</b><small>DeepSeek 负责英文内容优化；Qwen-MT Flash 按最终英文逐段翻译，中文仅用于内部核对。</small></div><button className="primary" disabled={!selectedTitle||busy==='optimize-content'} onClick={()=>void optimizeContent()}>{busy==='optimize-content'?'生成中…':contentResult?'重新生成内容方案':'生成详情内容方案'}</button></header>
          {contentResult||currentEnglishDescription?<>
            {contentResult&&<div className="ebay-content-validation"><article><small>事实覆盖率</small><b>{contentResult.validation.factCoverage}%</b><span>{contentResult.validation.coveredFactCount}/{contentResult.validation.sourceFactCount} 条</span></article><article><small>数字规格</small><b>{contentResult.validation.numericFactCount}</b><span>{contentResult.validation.missingNumericFacts.length?'存在遗漏':'全部保留'}</span></article><article><small>痛点解决</small><b>{contentResult.benefits.length}</b><span>均绑定事实依据</span></article><article><small>应用场景</small><b>{contentResult.scenarios.length}</b><span>均绑定事实依据</span></article><article className={contentResult.validation.passed?'passed':'failed'}><small>完整性门禁</small><b>{contentResult.validation.passed?'通过':'拦截'}</b><span>{contentResult.validation.unsupportedClaimCount?`${contentResult.validation.unsupportedClaimCount} 项已拦截`:'0 项无依据表达'}</span></article></div>}
            <details className="ebay-content-facts ebay-original-info" onToggle={event=>{if(event.currentTarget.open)void loadOriginalInfoPreview()}}>
              <summary>查看产品原始信息</summary>
              <div className="ebay-original-info-body">
                {titleFactsPreview&&<div className="ebay-original-info-source"><span>来源：{titleFactsPreview.source==='SERVER_PAGE'?'最新本地详情下载页':titleFactsPreview.source==='LOCAL_SNAPSHOT'?'本地快照（服务器详情暂不可用）':'暂无可用来源'}</span><time>读取于 {new Date(titleFactsPreview.fetchedAt).toLocaleString('zh-CN')}</time></div>}
                {titleFactsPreview?.source==='LOCAL_SNAPSHOT'&&titleFactsPreview.failure&&<Notice tone="warning" className="ebay-original-info-source-warning">{describeEbayTitleFactsFailure(titleFactsPreview.failure)}</Notice>}
                {titleFactsPreviewBusy?<LoadingState className="ebay-original-info-status" label="正在读取产品原始信息…"/>:titleFactsPreviewError||originalInfoReadFailure?<Notice tone="danger" className="ebay-original-info-error" role="alert"><b>产品原始信息读取失败</b><p>{titleFactsPreviewError||originalInfoReadFailure}</p><Button type="button" onClick={()=>void loadOriginalInfoPreview()}>重试读取</Button></Notice>:originalInfo&&(originalInfo.specs.length||originalInfo.features.length)?<>
                  <div className="ebay-content-language-bar ebay-original-info-language-bar"><div><b>原始信息语言</b><small>中文仅供内部核对，不会写入 eBay</small></div><div className="ebay-translation-actions"><div className="ebay-translation-view" aria-label="产品原始信息语言"><Button type="button" className={originalInfoTranslationView==='ENGLISH'?'active':''} onClick={()=>setOriginalInfoTranslationView('ENGLISH')}>英文</Button><Button type="button" className={originalInfoTranslationView==='CHINESE'?'active':''} onClick={()=>setOriginalInfoTranslationView('CHINESE')}>中文</Button><Button type="button" className={originalInfoTranslationView==='BILINGUAL'?'active':''} onClick={()=>setOriginalInfoTranslationView('BILINGUAL')}>中英对照</Button></div><Button type="button" className={`ebay-translation-sync ${staleOriginalInfoTranslationCount?'pending':'synced'}`} disabled={!staleOriginalInfoTranslationCount||originalInfoTranslationBusy} onClick={()=>void syncOriginalInfoTranslation()}>{originalInfoTranslationBusy?'正在翻译…':staleOriginalInfoTranslationCount?`更新中文（${staleOriginalInfoTranslationCount}）`:'✓ 中文已同步'}</Button></div></div>
                  {originalInfoTranslationError&&<Notice tone="danger" className="ebay-original-info-error" role="alert"><b>产品原始信息翻译失败</b><p>{originalInfoTranslationError}</p><Button type="button" disabled={originalInfoTranslationBusy} onClick={()=>void syncOriginalInfoTranslation()}>重试翻译</Button></Notice>}
                  <div className="ebay-original-info-grid">
                    {originalInfo.specs.length>0&&<section><h4>产品规格 <span>{originalInfo.specs.length} 条</span></h4><div>{originalInfo.specs.map((item,index)=>{const id=`S${String(index+1).padStart(3,'0')}`;const segment=currentOriginalInfoTranslation?.segments.find(item=>item.id===id);return <article key={`${item.key}:${item.value}:${index}`}>{originalInfoTranslationView!=='CHINESE'&&<p className="english"><b>{item.key}</b><span>{item.value}</span></p>}{originalInfoTranslationView!=='ENGLISH'&&<p className={`chinese ${segment?.status==='SYNCED'?'':'pending'}`}>{segment?.chinese||'中文待更新，请点击“更新中文”。'}</p>}</article>})}</div></section>}
                    {originalInfo.features.length>0&&<section><h4>产品特点 <span>{originalInfo.features.length} 条</span></h4><div>{originalInfo.features.map((feature,index)=>{const id=`F${String(index+1).padStart(3,'0')}`;const segment=currentOriginalInfoTranslation?.segments.find(item=>item.id===id);return <article key={`${feature}:${index}`}>{originalInfoTranslationView!=='CHINESE'&&<p className="english">{feature}</p>}{originalInfoTranslationView!=='ENGLISH'&&<p className={`chinese ${segment?.status==='SYNCED'?'':'pending'}`}>{segment?.chinese||'中文待更新，请点击“更新中文”。'}</p>}</article>})}</div></section>}
                  </div>
                </>:<PrimitiveEmptyState className="ebay-original-info-status" title="最新本地详情中没有可展示的产品规格或产品特点。"/>}
              </div>
            </details>
            {contentResult&&<details className="ebay-content-facts"><summary>查看原始事实依据 · {contentResult.sourceFacts.length} 条</summary><div>{contentResult.sourceFacts.map(fact=><article key={fact.id}><em>{fact.id}</em><span><b>{fact.sourceLabel}</b><small>{fact.text}</small></span></article>)}</div></details>}
            {currentContentTranslation&&<div className="ebay-content-language-bar"><div><b>内容语言</b><small>中文仅供内部核对，不会写入 eBay</small></div><div className="ebay-translation-actions"><div className="ebay-translation-view"><button className={contentTranslationView==='ENGLISH'?'active':''} onClick={()=>setContentTranslationView('ENGLISH')}>英文</button><button className={contentTranslationView==='CHINESE'?'active':''} onClick={()=>setContentTranslationView('CHINESE')}>中文</button><button className={contentTranslationView==='BILINGUAL'?'active':''} onClick={()=>setContentTranslationView('BILINGUAL')}>中英对照</button></div><button className={`ebay-translation-sync ${staleContentTranslationCount?'pending':'synced'}`} disabled={!staleContentTranslationCount||busy==='translate-content'} onClick={()=>void syncContentTranslation()}>{busy==='translate-content'?'正在翻译…':staleContentTranslationCount?`更新中文（${staleContentTranslationCount}）`:'✓ 中文已同步'}</button></div></div>}
            {currentContentTranslation?.error&&<p className="ebay-translation-error">Qwen-MT Flash 上次未完成：{currentContentTranslation.error}</p>}
            <div className={`ebay-content-sections ${contentTranslationView.toLowerCase()}`}>{contentResult?contentResult.sections.map(section=>{const titleTranslation=currentContentTranslation?.segments.find(segment=>segment.english.toLocaleLowerCase()===section.title.toLocaleLowerCase());const contentTranslations=section.content.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>currentContentTranslation?.segments.find(segment=>segment.english===line));const chineseTitle=titleTranslation?.chinese||'标题中文待更新';const chineseContent=contentTranslations.map(segment=>segment?.chinese||'该段英文已变化，请更新中文。').join('\n');const translationSynced=titleTranslation?.status==='SYNCED'&&contentTranslations.length>0&&contentTranslations.every(segment=>segment?.status==='SYNCED');return <article key={section.id} className={translationSynced?'translated':'translation-pending'}>{contentTranslationView!=='CHINESE'&&<div className="ebay-content-language-copy"><b>{section.title}</b><p>{section.content}</p></div>}{contentTranslationView!=='ENGLISH'&&<div className="ebay-content-language-copy chinese"><b>{chineseTitle}</b><p>{chineseContent}</p></div>}</article>}):<article><div className="ebay-content-language-copy"><b>详情页</b><p>{currentEnglishDescription}</p></div></article>}</div>
            <details className="ebay-final-description" open><summary><span><b>查看/编辑最终英文详情页</b><small>由上方全部结构化模块自动拼装；修改后离开输入框即保存</small></span></summary><label>最终英文详情页<textarea value={currentEnglishDescription} onChange={event=>editFinalEnglishDescription(event.target.value)} onBlur={event=>void saveFinalEnglishDescription(event.currentTarget.value)}/></label></details>
          </>:<div className="ebay-ai-placeholder">请先完成并选择标题，然后基于本地eBay完整原始详情生成内容。</div>}
          <div className="ebay-description-rules"><b>一致性保护</b><span>✓ 原始规格、包装、安装和注意事项完整保留</span><span>✓ 痛点、客户利益及场景必须绑定真实事实编号</span><span>✓ Qwen-MT Flash 逐段翻译，数字、单位、SKU 与段落顺序保持一致</span><span>✓ 中文稿不作为 eBay 发布内容</span></div>
        </div>}
        {optimizeMode==='pricing'&&<div className="ebay-profit-workbench">
          <header><div><b>售价与利润核算</b><small>录入完整经营成本，计算当前利润、保本售价与目标毛利售价。</small></div><span className={!profitAssumptions.purchaseCostUsd?'pending':!pricingReady?'negative':'positive'}>{!profitAssumptions.purchaseCostUsd?'待录采购成本':!pricingReady?'费率合计过高':'目标售价已生成'}</span></header>
          <div className="ebay-profit-summary">
            {(()=>{const usdFactor=selectedSaleCurrency==='CNY'?Math.max(0.0001,profitAssumptions.exchangeRate):1;const cards=computeEbayProfitCards({exchangeRate:profitAssumptions.exchangeRate,purchaseCostUsd:profitAssumptions.purchaseCostUsd,logisticsCostUsd:profitAssumptions.logisticsCostUsd,packagingCostCny:profitAssumptions.packagingCostCny,fulfillmentCostCny:profitAssumptions.fulfillmentCostCny,otherCostCny:profitAssumptions.otherCostCny,salePriceUsd:pricingReady?targetSalePrice/usdFactor:0,platformFeeRate:effectivePlatformFeeRate,salesTaxRate:profitAssumptions.salesTaxRate,internationalShippingRate:profitAssumptions.internationalShippingRate,fixedFeeUsd:profitAssumptions.platformFeeMode==='CATEGORY_RULE'?(targetSalePrice>0&&targetSalePrice<=10?0.3:0.4):profitAssumptions.platformFixedFeeCny/Math.max(0.0001,profitAssumptions.exchangeRate),promotionFeeRate:profitAssumptions.promotionFeeRate,returnLossRate:profitAssumptions.returnLossRate});return <><article className={profitReady?'positive':'pending'}><small>产品成本（美元）</small><b>{profitReady?ebayDisplayPrice('USD',cards.productCostUsd.toFixed(2)):'待核算'}</b><span>采购+物流+包装+仓配+其他</span></article><article className={pricingReady?'positive':'pending'}><small>销售成本（美元）</small><b>{pricingReady?ebayDisplayPrice('USD',cards.sellingCostUsd.toFixed(2)):'待核算'}</b><span>平台与经营费率+推广佣金+退货预留</span></article><article className={pricingReady?'positive':'pending'}><small>销售价格（美元）</small><b>{pricingReady?ebayDisplayPrice('USD',cards.salePriceUsd.toFixed(2)):'待核算'}</b><span>建议销售价 · 目标毛利率 {profitAssumptions.targetMarginRate.toFixed(1)}% 反推</span></article><article className={!pricingReady?'pending':cards.grossProfitUsd>=0?'positive':'negative'}><small>产品毛利（美元）</small><b>{pricingReady?(cards.grossProfitUsd>=0?ebayDisplayPrice('USD',cards.grossProfitUsd.toFixed(2)):`USD -${Math.abs(cards.grossProfitUsd).toFixed(2)}`):'待核算'}</b><span>销售价格−产品成本−销售成本</span></article></>})()}
          </div>
          <div className="ebay-profit-input-groups">
            <section>
              <header><b>成本要素</b><small>采购与物流按美元（$）单件录入，其余按人民币（¥）单件录入</small></header>
              <div className="ebay-profit-autofill-row">
                <small className={palletFxError||costAutoFillNotice.includes('保持原值')?'warn':''}>{palletFxError||costAutoFillNotice||costAutoFillSummary||'正在按本产品数据自动填充成本要素…'}</small>
                <span>
                  <button type="button" disabled={costRefilling} onClick={()=>void refillPricingCosts()}>{costRefilling?'正在重新填充…':'按产品数据重新填充'}</button>
                  {palletFxError?<button type="button" disabled={palletFxLoading} onClick={()=>void refreshPalletFxRate()}>{palletFxLoading?'正在取汇率…':'重试取最新汇率'}</button>:null}
                </span>
              </div>
              <div className="ebay-profit-fields">
                <label>外币→人民币核算汇率<input type="number" min="0" step="0.0001" value={profitAssumptions.exchangeRate} onChange={event=>updateProfitAssumption('exchangeRate',event.target.value)}/><small>{!profitAssumptions.autoFill?'用于把美元成本折算为人民币，并换算固定成交费。':Math.abs(profitAssumptions.exchangeRate-profitAssumptions.autoFill.cnyPerUsd)<0.0001?`自动取自最新汇率 ${profitAssumptions.autoFill.cnyPerUsd.toFixed(4)}${rateTakenAtText?` · ${rateTakenAtText}取值`:''}，可手动覆盖。`:`已手动改为 ${profitAssumptions.exchangeRate}（自动取值 ${profitAssumptions.autoFill.cnyPerUsd.toFixed(4)}${rateTakenAtText?` · ${rateTakenAtText}取值`:''}，点「按产品数据重新填充」才会覆盖）。`}</small></label>
                <label>采购成本（美元）<input type="number" min="0" step="0.01" value={profitAssumptions.purchaseCostUsd} onChange={event=>updateProfitAssumption('purchaseCostUsd',event.target.value)}/><small>{!profitAssumptions.autoFill?.purchaseSource?'供应链采购价或含税采购价（美元）。':Math.abs(profitAssumptions.purchaseCostUsd-profitAssumptions.autoFill.purchaseUsd)<0.005?`${profitAssumptions.autoFill.purchaseSource}，按核算汇率折合 ¥${autoFilledCny(profitAssumptions.autoFill.purchaseUsd).toFixed(2)}，可手动覆盖。`:`已手动改为 $${profitAssumptions.purchaseCostUsd.toFixed(2)}（自动取值 $${profitAssumptions.autoFill.purchaseUsd.toFixed(2)}，点「按产品数据重新填充」才会覆盖）。`}</small></label>
                <label>物流成本（美元）<input type="number" min="0" step="0.01" value={profitAssumptions.logisticsCostUsd} onChange={event=>updateProfitAssumption('logisticsCostUsd',event.target.value)}/><small>{!profitAssumptions.autoFill?.logisticsSource?'头程、尾程和跨境运输（美元）。':Math.abs(profitAssumptions.logisticsCostUsd-profitAssumptions.autoFill.logisticsUsd)<0.005?`${profitAssumptions.autoFill.logisticsSource}，按核算汇率折合 ¥${autoFilledCny(profitAssumptions.autoFill.logisticsUsd).toFixed(2)}，可手动覆盖。`:`已手动改为 $${profitAssumptions.logisticsCostUsd.toFixed(2)}（自动取值 $${profitAssumptions.autoFill.logisticsUsd.toFixed(2)}，点「按产品数据重新填充」才会覆盖）。`}</small></label>
                <label>包装成本<input type="number" min="0" step="0.01" value={profitAssumptions.packagingCostCny} onChange={event=>updateProfitAssumption('packagingCostCny',event.target.value)}/><small>包装材料和加固耗材。</small></label>
                <label>仓配履约成本<input type="number" min="0" step="0.01" value={profitAssumptions.fulfillmentCostCny} onChange={event=>updateProfitAssumption('fulfillmentCostCny',event.target.value)}/><small>入库、拣货、出库等仓配费用。</small></label>
                <label>其他固定成本<input type="number" min="0" step="0.01" value={profitAssumptions.otherCostCny} onChange={event=>updateProfitAssumption('otherCostCny',event.target.value)}/><small>支付、税费或其他单件杂项。</small></label>
              </div>
            </section>
            <section>
              <header><b>平台与经营费率</b><small>类目规则可自动估算，也可按账单手动覆盖</small></header>
              <div className="ebay-profit-fields">
                <label>eBay 费率来源<select value={profitAssumptions.platformFeeMode} onChange={event=>updateProfitFeeMode(event.target.value as EbayProfitFeeMode)}><option value="CATEGORY_RULE">按商品类目估算</option><option value="MANUAL">手动输入费率</option></select><small>{profitAssumptions.platformFeeMode==='CATEGORY_RULE'?categoryFeeRule.label:'使用自定义平台费率和固定费。'}</small></label>
                <label>eBay 成交费率（%）<input type="number" min="0" max="100" step="0.1" value={profitAssumptions.platformFeeMode==='CATEGORY_RULE'?effectivePlatformFeeRate:profitAssumptions.platformFeeRate} disabled={profitAssumptions.platformFeeMode==='CATEGORY_RULE'} onChange={event=>updateProfitAssumption('platformFeeRate',event.target.value)}/><small>按计费基数（售价+销售税）计提，不含固定成交费。</small></label>
                <label>固定成交费（人民币）<input type="number" min="0" step="0.01" value={profitAssumptions.platformFeeMode==='CATEGORY_RULE'?effectivePlatformFixedFeeCny.toFixed(2):profitAssumptions.platformFixedFeeCny} disabled={profitAssumptions.platformFeeMode==='CATEGORY_RULE'} onChange={event=>updateProfitAssumption('platformFixedFeeCny',event.target.value)}/><small>{profitAssumptions.platformFeeMode==='CATEGORY_RULE'?'按每笔订单外币固定费换算。':'填写每笔订单固定费用。'}</small></label>
                <label>收货州（法定税率）<select value={profitAssumptions.salesTaxJurisdiction} onChange={event=>updateSalesTaxJurisdiction(event.target.value)}><option value={US_SALES_TAX_NATIONAL}>全国平均（51 辖区简单平均 {usSalesTaxNationalAverageRate()}%）</option>{US_SALES_TAX_TABLE.map(item=><option key={item.code} value={item.code}>{item.name}（{item.code}）· {item.combinedRate}%</option>)}</select><small>eBay 依美国各州法律对买家代收销售税，逐单按收货地址计；核算取所选辖区代表值（{US_SALES_TAX_TABLE_VERSION}）。</small></label>
                <label>代收销售税率（%）<input type="number" min="0" max="100" step="0.01" value={profitAssumptions.salesTaxRate} onChange={event=>updateProfitAssumption('salesTaxRate',event.target.value)}/><small>{salesTaxTableRate===null?'未识别收货州，税率保持手填值，请重新选择收货州。':profitAssumptions.salesTaxRateTouched?`已手动改为 ${profitAssumptions.salesTaxRate}%（${salesTaxJurisdictionLabel}表内 ${salesTaxTableRate}%，重新选择收货州才会覆盖）。`:`自动取自${salesTaxJurisdictionLabel}法定综合税率 ${salesTaxTableRate}%（${US_SALES_TAX_TABLE_VERSION}），可手动覆盖。`}</small></label>
                <label>国际运费费率（%）<input type="number" min="0" max="100" step="0.1" value={profitAssumptions.internationalShippingRate} onChange={event=>updateProfitAssumption('internationalShippingRate',event.target.value)}/><small>跨境发货按计费基数收取（美国站当前 1.3%），本土发货可置 0。</small></label>
              </div>
            </section>
            <section className="target">
              <header><b>目标利润</b><small>推广佣金与退货预留按销售额计提；建议销售价按目标毛利率反推，可采用为核算售价</small></header>
              <div className="ebay-profit-fields">
                <label>推广成交佣金（%）<input type="number" min="0" max="100" step="0.1" value={profitAssumptions.promotionFeeRate} onChange={event=>updateProfitAssumption('promotionFeeRate',event.target.value)}/><small>广告成交后按销售额计提的比例。</small></label>
                <label>退货损耗预留（%）<input type="number" min="0" max="100" step="0.1" value={profitAssumptions.returnLossRate} onChange={event=>updateProfitAssumption('returnLossRate',event.target.value)}/><small>按历史退货与不可回收成本预留。</small></label>
                <label>目标毛利率（%）<input type="number" min="0" max="80" step="0.1" value={profitAssumptions.targetMarginRate} onChange={event=>updateProfitAssumption('targetMarginRate',event.target.value)}/><small>目标毛利按销售额口径计算。</small></label>
                <label>建议销售价（{selectedSaleCurrency}）<span className="ebay-profit-target-price"><input readOnly value={targetSalePrice.toFixed(2)}/><button type="button" onClick={()=>setSalePriceOverride(profitAssumptions.salePriceOverride==null?Math.round(targetSalePrice*100)/100:null)}>{profitAssumptions.salePriceOverride==null?'采用为核算售价':'恢复快照售价'}</button></span><small>{profitAssumptions.salePriceOverride==null?`按目标毛利率 ${profitAssumptions.targetMarginRate.toFixed(1)}% 反推；当前核算仍按快照售价 ${ebayDisplayPrice(selectedSaleCurrency,String(selectedSalePrice))}。`:`核算与对账已采用 ${ebayDisplayPrice(selectedSaleCurrency,String(profitAssumptions.salePriceOverride))}；快照售价 ${ebayDisplayPrice(selectedSaleCurrency,String(selectedSalePrice))} 仅作对照。`}</small></label>
              </div>
            </section>
          </div>
          <div className="ebay-profit-formula"><b>核算结果</b><span>当前销售额{profitAssumptions.salePriceOverride!=null?'（已采用建议销售价）':''} ¥{saleRevenueCny.toFixed(2)} − 固定成本 ¥{fixedOperatingCostCny.toFixed(2)} − 平台比例费 ¥{platformFeeBreakdownCny.finalValueFee.toFixed(2)} − 国际运费 ¥{internationalShippingFeeCny.toFixed(2)} − 推广 ¥{promotionFeeCny.toFixed(2)} − 退货预留 ¥{returnLossCny.toFixed(2)} = 预计利润 ¥{estimatedProfitCny.toFixed(2)}</span><span>保本价 = 固定成本 ÷（1 − 综合比例费率 {(variableCostRate*100).toFixed(1)}%）；目标售价再扣除目标毛利率 {profitAssumptions.targetMarginRate.toFixed(1)}%。</span><span>eBay 后台对账（美元，与结算页同口径）：计费基数 ${ebaySettlement.feeBase.toFixed(2)} → 成交费 ${ebaySettlement.finalValueFee.toFixed(2)} + 国际运费 ${ebaySettlement.internationalShippingFee.toFixed(2)} = 商品总费用 ${ebaySettlement.goodsFeeTotal.toFixed(2)}；加固定成交费 ${ebaySettlement.fixedFee.toFixed(2)} = 总费用 ${ebaySettlement.totalFees.toFixed(2)}；净收益 ${ebaySettlement.netProceeds.toFixed(2)}（售价−总费用，不扣采购/物流，仅对账）</span><small>类目费率是本地规则估算，可切换为手动覆盖；费率按首档上限内计（如家居与园艺 $2,500、汽配 $1,000），超出部分 eBay 另按低档费率收取，高客单请手动覆盖。最终利润以 eBay 实际账单、广告账单和物流账单为准。参数按本地产品独立保存。</small></div>
        </div>}
        {optimizeMode==='video'&&(contentResult?<EbayVideoStudio listingId={selectedListing.listingId} title={selectedTitle||selectedTitleEnglish} description={currentEnglishDescription} chineseDescription={contentResult.chineseReference||''} imageUrls={finalImageUrls} storyboard={contentResult.storyboard} imagesReady={finalImageInspectionPassed} originalVideoUrls={(selectedPalletDownload?.pageUrl&&selectedPalletDownload.videoAssets?.length)?selectedPalletDownload.videoAssets.map(name=>`${selectedPalletDownload!.pageUrl}/assets/${name}`):[]} canBackfillVideos={Boolean(selectedPalletDownload&&selectedPalletDownload.status==='DOWNLOADED')} backfillingVideos={videoBackfilling} onBackfillVideos={()=>void backfillPalletVideos()} onConfirmOriginalVideo={()=>setNotice(`已确认使用原产品视频（${selectedPalletDownload?.videoAssets?.length||0} 个），点击「下一步：售价设定」继续。`)}/>:<div className="ebay-video-storyboard"><header><div><b>15秒产品视频生成</b><small>视频会直接读取描述优化内容和图片优化最终稿。</small></div><button className="primary" disabled={!selectedTitle||busy==='optimize-content'} onClick={()=>void optimizeContent()}>{busy==='optimize-content'?'生成中…':'先生成描述与视频脚本'}</button></header><div className="ebay-ai-placeholder">请先完成02描述优化，系统将自动生成视频脚本并进入方舟视频工作台。</div></div>)}
        {titleResult&&!lockTitleMode&&<div className="ebay-optimization-footer"><div><small>{optimizeMode==='pricing'?(premiumRestoreCarrier?'恢复载体沿用草稿已检结果 · 保存后不会直接修改线上商品':'保存后不会直接修改线上商品'):`当前环节：${optimizeStageLabels[optimizeMode]}`}</small><b>{optimizeMode==='pricing'?(pricingSaveBlockers.length?`还差 ${pricingSaveBlockers.length} 步：${pricingSaveBlockers.join(' · ')}`:`合规门禁已通过 · 核算售价 ${ebayDisplayPrice(selectedSaleCurrency,String(effectiveSalePrice))} · 可存入优品仓库${pricingImageCheckPending?'（最终图集检查结果尚未返回，可点「立即重新检查最终图集」补齐）':''}`):nextOptimizeStatus}</b></div>{optimizeMode==='pricing'?<>{pricingImageStageBlockers.length?<button type="button" onClick={()=>{setOptimizeMode('image');window.requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ebay-workspace')?.scrollTo({top:0,behavior:'smooth'}))}}>去图片优化补齐最终图集</button>:null}{!pricingImageStageBlockers.length&&finalImageCheckPendingRaw?<button type="button" disabled={finalImageChecking} onClick={()=>void runFinalImageInspectionNow()}>立即重新检查最终图集</button>:null}{!complianceIsCurrent?<button type="button" disabled={complianceAutoRunning} onClick={()=>void runComplianceCheckNow()}>立即重新检查</button>:null}<button className="primary" disabled={Boolean(pricingSaveBlockers.length)||busy==='save-premium'} title={pricingSaveBlockers.length?pricingSaveBlockers.join('；'):'按当前核算售价与最终图集存入优品仓库'} onClick={()=>void saveToPremium()}>{busy==='save-premium'?'保存中…':'确认并存入优品仓库'}</button></>:<button className="primary" disabled={!nextOptimizeReady} title={nextOptimizeReady?'进入下一个优化环节':nextOptimizeStatus} onClick={goToNextOptimizeStage}>下一步：{nextOptimizeMode?optimizeStageLabels[nextOptimizeMode]:''}</button>}</div>}</div>:lockTitleMode?<div className="ebay-title-empty-state"><div className="ebay-title-tools"><div className="ebay-title-tools-row"><button type="button" className={titleBrowserUrl==='https://www.ebay.com/'?'active':''} onClick={()=>void openTitleBrowser('https://www.ebay.com/')}>eBay</button><button type="button" className={titleBrowserUrl==='https://www.gigab2b.com/'?'active':''} onClick={()=>void openTitleBrowser('https://www.gigab2b.com/')}>大健云仓</button><button type="button" className={titleCustomUrlOpen?'active':''} onClick={()=>setTitleCustomUrlOpen(open=>!open)}>新建</button><span className="ebay-title-tools-spacer"/><button type="button" className="primary" disabled={!titleUrlInput.trim()||busy==='read-title-url'} onClick={()=>void readTitleProductByUrl()}>{busy==='read-title-url'?'正在读取…':'读取产品'}</button></div>{titleCustomUrlOpen&&<div className="ebay-title-custom-url-row"><input value={titleCustomUrl} onChange={event=>setTitleCustomUrl(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')openTitleCustomUrl()}} placeholder="输入任意网址，例如 https://www.aliexpress.com"/><button type="button" disabled={!titleCustomUrl.trim()} onClick={openTitleCustomUrl}>访问</button></div>}</div><div className="ebay-title-url-form"><header><b>输入目标产品网址</b><small>粘贴 eBay 商品链接，系统读取产品并建立本地快照后，原地开始标题优化。</small></header><div className="ebay-title-url-row"><input value={titleUrlInput} onChange={event=>setTitleUrlInput(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')void readTitleProductByUrl()}} placeholder="https://www.ebay.com/itm/123456789012"/><button type="button" className="primary" disabled={!titleUrlInput.trim()||busy==='read-title-url'} onClick={()=>void readTitleProductByUrl()}>{busy==='read-title-url'?'正在读取…':'读取产品'}</button></div>{titleUrlError&&<p className="ebay-title-url-error">{titleUrlError}</p>}</div>{titleBrowserUrl&&<div className="ebay-title-browser"><div className="ebay-title-browser-bar"><span title={titleBrowserUrl}>{titleBrowserUrl}</span><button type="button" onClick={closeTitleBrowser}>关闭浏览器</button></div><div ref={titleBrowserSlot} className="ebay-title-browser-slot"><div className="browser-placeholder">正在打开浏览器…</div></div></div>}</div>:<EbayEmpty title="请选择本地产品" description="AI优化读取本地产品快照，请先从我的货盘送入产品，或从线上产品下载后在本地产品选择进入。" action="前往本地产品" onAction={()=>setActiveTab('local')}/>}</section></div>}
      {activeTab==='premium'&&<div className={`ebay-library-layout ebay-premium-layout${ebayCatalogPanel.collapsed?' side-collapsed':''}`}>
        {ebayCatalogPanel.collapsed?<PanelExpandRail panel={ebayCatalogPanel} label="优品目录" infoCount={infoCountFor('premium')}/>:<aside className="ebay-product-catalog collapsible-aside">
          <div className="catalog-heading catalog-heading-row"><h2>优品目录</h2><PanelCollapseButton panel={ebayCatalogPanel}/></div>
          <button className={premiumCategoryId==='ALL'?'active':''} onClick={()=>setPremiumCategoryId('ALL')}>全部优品 <em>{premiumStageDrafts.length}</em></button>
          {categoryWorkspace.categories.length?<EbayStoreCategoryTree categories={categoryWorkspace.categories} listings={premiumListings} selected={premiumCategoryId} onSelect={setPremiumCategoryId}/>:<p className="ebay-category-empty">请先在“店铺采集”中同步目录</p>}
          <div className="ebay-catalog-filters">
            <b>状态与缺失项</b>
            <button className={premiumCategoryId==='PREMIUM_READY'?'active':''} onClick={()=>setPremiumCategoryId('PREMIUM_READY')}>发布就绪 <em>{publishReadyDrafts.length}</em></button>
            <button className={premiumCategoryId==='PREMIUM_REVIEW'?'active':''} onClick={()=>setPremiumCategoryId('PREMIUM_REVIEW')}>待人工复核 <em>{premiumReviewCount}</em></button>
            <button className={premiumCategoryId==='PREMIUM_MISSING_IMAGE'?'active':''} onClick={()=>setPremiumCategoryId('PREMIUM_MISSING_IMAGE')}>缺少主图 <em>{premiumMissingImageCount}</em></button>
            <button className={premiumCategoryId==='PREMIUM_MISSING_DECISION'?'active':''} onClick={()=>setPremiumCategoryId('PREMIUM_MISSING_DECISION')}>缺少市场决策 <em>{premiumMissingDecisionCount}</em></button>
            <button className={premiumCategoryId==='UNCLASSIFIED'?'active':''} onClick={()=>setPremiumCategoryId('UNCLASSIFIED')}>未分类 <em>{premiumUnclassifiedCount}</em></button>
          </div>
          {ebayInfoInAside&&<div className="ebay-workbench-info">{ebayInfoBoxes}</div>}
        </aside>}
        <section ref={premiumSectionRef} className="ebay-premium-content">
          <div className="ebay-toolbar ebay-premium-toolbar">
            <input value={premiumSearch} onChange={event=>setPremiumSearch(event.target.value)} placeholder="搜索优化标题、SKU、Item ID"/>
            <select value={premiumStatus} onChange={event=>setPremiumStatus(event.target.value as typeof premiumStatus)}>
              <option value="ALL">全部状态</option>
              <option value="READY">发布就绪</option>
              <option value="REVIEW">待人工复核</option>
              <option value="INCOMPLETE">待完善</option>
            </select>
            <span>当前显示 {visiblePremiumDrafts.length} 个优品</span>
          </div>
          {visiblePremiumDrafts.length?<div className="ebay-premium-card-grid">{pagedPremiumDrafts.map(draft=>{
            const issues=draftPublishIssues(draft).concat(draftPublishAdvisories(draft))
            const fullyReady=!issues.length
            return <article className={`ebay-premium-card ${fullyReady?'ready':'incomplete'}`} key={draft.id}>
              <div className="ebay-premium-card-media">{draft.imageUrl?<img src={draft.imageUrl} alt={draft.selectedTitle}/>:<span>无主图</span>}<em>{fullyReady?'发布就绪':premiumNeedsReview(draft)?'待复核':'待完善'}</em></div>
              <div className="ebay-premium-card-body">
                <small>Item ID {draft.listingId}</small>
                <b>{draft.selectedTitle}</b>
                <p>{draft.listing.categoryName||'未分类'} · {draft.itemSpecifics.length} 个属性</p>
                {(()=>{const wpId=palletWarehouseIdFromListingId(draft.listingId);const palletItem=wpId?localPalletByWp[wpId]:undefined;if(!palletItem)return null;const dlRecord=wpId?localDownloadsByWp[wpId]:undefined;const estimatedTotalText=dlRecord?.estimatedTotal||'';const inventoryText=palletItem.sellableInventory!==null&&palletItem.sellableInventory!==undefined?palletItem.sellableInventory.toLocaleString('zh-CN'):palletItem.salesText?.replace(/^(?:Available\s*Stock|可售库存|库存)\s*[:：]?\s*/i,'')||'待补采';const palletCatalogText=palletItem.category?`${palletItem.category} / ${palletItem.subcategory||'—'} / ${palletItem.tertiaryCategory||'—'}`:'—';const currentStoreText=draft.listing.categoryId&&activeCategoryIds.has(draft.listing.categoryId)?storePathText(draft.listing.categoryId):'未分类';return <dl className="candidate-source-facts">
                  <div><dt>原货盘</dt><dd>{palletItem.warehouseCode==='GIGACLOUD'?'大健云仓':palletItem.warehouseCode} · Item Code {palletItem.itemCode||'—'}</dd></div>
                  <div><dt>地区货盘</dt><dd>{palletItem.region||'—'}</dd></div>
                  <div><dt>预估总额</dt><dd title={estimatedTotalText?`${estimatedTotalText} (含物流费)`:''}>{estimatedTotalText?`${estimatedTotalText} (含物流费)`:'待补采'}</dd></div>
                  <div><dt>物流费</dt><dd>{palletItem.shippingFeeText||'待补采'}</dd></div>
                  <div><dt>可售库存</dt><dd>{inventoryText}</dd></div>
                  <div><dt>货盘类目</dt><dd title={palletCatalogText}>{palletCatalogText}</dd></div>
                  <div><dt>店铺类目</dt><dd title={currentStoreText}>{currentStoreText}</dd></div>
                  <div><dt>GIGA Index</dt><dd>{palletItem.gigaIndexText??palletItem.gigaIndex??'待补采'}</dd></div>
                  <div><dt>采集时间</dt><dd>{(palletItem.collectedAt||'').slice(0,10)||'—'}</dd></div>
                  <div><dt>中文产品</dt><dd title={palletItem.coreTermZh||''}>{palletItem.coreTermZh||'—'}</dd></div>
                  <div><dt>英文产品</dt><dd title={palletItem.coreTermEn||''}>{palletItem.coreTermEn||'—'}</dd></div>
                </dl>})()}
                {(()=>{const orphan=orphanDrafts.find(item=>item.listingId===draft.listing.listingId);if(!orphan)return null;return <div className="ebay-premium-orphan-notice"><span>eBay 后台已有该商品的草稿（草稿号 {orphan.ebayDraftId}，上次更新 {orphan.updatedText||'—'}），但它没有出现在「线上发布」里。点下面的按钮会按优品草稿重建本地版本并继续编辑这条草稿，不会重复新建。</span><button onClick={()=>{void openPublishEditorFromDraft(draft)}}>继续编辑这条 eBay 草稿</button></div>})()}
                <div className="ebay-premium-card-actions"><button className={fullyReady?'ebay-premium-ok':'ebay-premium-redo'} disabled={busy==='publish-localize-media'||busy===`premium-return:${draft.id}`} onClick={()=>openOptimizedVersion(draft)}>{fullyReady?'优化成功':'重新优化'}</button><button className="ebay-premium-return" disabled={busy==='publish-localize-media'||busy===`premium-return:${draft.id}`} onClick={()=>void sendPremiumBackToLocal(draft)}>打回本地</button><button disabled={busy==='publish-localize-media'||busy===`premium-return:${draft.id}`} onClick={()=>{void openPublishEditorFromDraft(draft)}}>{busy==='publish-localize-media'?'正在保存图片到本地…':'进入发布'}</button></div>
              </div>
            </article>
          })}</div>:optimizationDrafts.length?<EbayEmpty title="当前筛选下暂无优品" description="可切换目录、状态或清空搜索条件继续查看。"/>:<EbayEmpty title="优品仓库暂无商品" description="完成产品合规检查和AI内容优化，经人工确认的版本会保存到这里；原线上商品不会被直接覆盖。" action="进入AI优化" onAction={()=>setActiveTab('optimize')}/>}{visiblePremiumDrafts.length>0&&<ListPaginationBar slice={premiumPageSlice} onPageChange={setPremiumPage} onPageSizeChange={setPremiumPageSize} ariaLabel="优品仓库分页" scrollTargetRef={premiumSectionRef}/>}
        </section>
      </div>}
      {activeTab==='publish'&&<div className="ebay-stage-panel ebay-publish-stage">
        {notice&&<div className="ebay-success-notice">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
        {ebayError&&<div className="ebay-error-notice">{ebayError}{ebayErrorAction&&ebayErrorActionFor===ebayError&&<button onClick={()=>{const action=ebayErrorAction;setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('');action.run()}}>{ebayErrorAction.label}</button>}<button onClick={()=>{setEbayError('');setEbayErrorAction(null);setEbayErrorActionFor('')}}>×</button></div>}
        {publishEditorDraftId&&publishEditorProduct&&publishEditorDraft?<EbayLocalListingEditor inline mode="core" nativeChinese={ebayDeliveryCountry==='CN'} product={publishEditorProduct} draft={publishEditorDraft} uploading={busy===`publish-media:${publishEditorProduct?.id}`} preparing={busy===`publish-prepare:${publishEditorProduct?.id}`} categories={categoryWorkspace.categories} platformCategory={inlinePlatformCategory} palletCoreTerms={palletCoreTermsForListing(publishEditorProduct.listingId,localPalletByWp)} retryingMedia={busy===`local-retry-media:${publishEditorProduct.id}`} onRetryMedia={()=>void retryLocalEditorMedia(publishEditorProduct)} onChange={setPublishEditorDraft} onClose={()=>{publishEditorSession.current='';setPublishEditorDraftId('');setPublishEditorProduct(null);setPublishEditorDraft(null)}} onUpload={files=>void uploadPublishEditorMedia(files)} onPrepare={()=>{void preparePublishEditorInSellerHub()}} onSetCategory={(categoryId,categoryName)=>void setLocalCategory(categoryId,categoryName,publishEditorProduct?.id)} onAutoClassify={()=>void autoClassifyLocal(publishEditorProduct?.id)} gaps={publishEditorDraft?requiredFormGaps([],formValuesFromInput(publishEditorDraft),ebayHardRequiredFieldsForRoute(publishEditorRouteKind)):[]} routeKind={publishEditorRouteKind} businessPolicies={publishEditorPolicies} attributeSection={attributeSlotsByProduct[publishEditorProduct.id]?.section} attributeSlotsAt={attributeSlotsByProduct[publishEditorProduct.id]?.at||''} suggestedCard={attributeSlotsByProduct[publishEditorProduct.id]?.card??null} readingPolicies={busy==='publish-read-policies'} onReadPolicies={()=>{void readBusinessPoliciesFor(publishEditorProduct,'publish-read-policies')}} readingSpecifics={busy.startsWith('publish-read-specifics')} fillingSpecifics={busy.startsWith('publish-fill-specifics')} onReadSpecifics={()=>readSpecificsFor(publishEditorProduct,'publish')} onFillSpecifics={()=>void fillSpecificsFor(publishEditorProduct,publishEditorDraft,setPublishEditorDraft,`publish-fill-specifics:${publishEditorProduct?.id||''}`)} specificsFilledAt={publishEditorProduct?specificsFilledAtByProduct[publishEditorProduct.id]||'':''} policyCarrierItemId={policyCarrierItemId} onPolicyCarrierItemIdChange={setPolicyCarrierForActiveStore}/>:<>
        <section ref={scheduleSectionRef} className="ebay-scheduled-publish">
          {publishDraftVerification.status==='ready'&&publishDraftVerification.error&&<div className="ebay-error-notice" role="status">后台更新失败，当前保留上次成功核实结果：{publishDraftVerification.error}</div>}
          <header><b>本地定时发布</b>{publishDraftVerification.status==='refreshing'&&<span className="ebay-scheduled-refresh-note" role="status">正在后台更新 eBay 草稿核实结果，当前商品可继续操作。</span>}<div className="ebay-scheduled-head-actions"><button type="button" className={scheduledCandidates.length&&scheduledCandidates.every(p=>scheduledPublish[p.id]?.enabled)?'primary':''} onClick={()=>{setSchedulePlanError('');setScheduleScope({kind:'select'});setSchedulePlanDraft({rows:schedulePlan.rows.map(r=>({...r}))})}}>全选自动发布</button><button type="button" onClick={()=>{setSchedulePlanError('');setScheduleScope({kind:'plan'});setSchedulePlanDraft({rows:schedulePlan.rows.map(r=>({...r}))})}}>时间设置</button></div></header>
          {scheduledCandidates.length?pagedScheduledCandidates.map(product=>{const sch=scheduledPublish[product.id]||{enabled:false,at:''};const m=product.snapshot.media.find(item=>item.mediaType==='IMAGE');const img=m?(m.localPath?`cross-media://local/${encodeURIComponent(m.localPath)}`:m.remoteUrl):'';const onlineQty=listings.find(l=>l.listingId===product.listingId&&l.status==='ACTIVE')?.quantity;const palletCore=palletCoreTermsForListing(product.listingId,localPalletByWp);return (
            <article key={product.id} className="ebay-scheduled-row">
              {img?<img src={img} alt=""/>:<span className="ebay-scheduled-noimg">无图</span>}
              <div className="ebay-scheduled-title"><b title={product.title}>{product.title}</b><small className="ebay-scheduled-coreline"><span className="ebay-scheduled-coreterm">{palletCore?.zh||product.coreTermZh||'—'}</span><span className="ebay-scheduled-coreterm-en">{palletCore?.en||product.coreTermEn||'—'}</span>{'  '}<span className="ebay-scheduled-titlezh">{product.titleZh||'全译生成中…'}</span></small></div>
              <div className="ebay-scheduled-metrics"><span className="ebay-scheduled-price" title="产品价格（美元）">{`售价 ${scheduledUsdPrice(product)}`}</span><span className="ebay-scheduled-qty" title={product.draftQuantityAt?`eBay 草稿库存读回 ${new Date(product.draftQuantityAt).toLocaleString('zh-CN')}`:onlineQty!==undefined?`eBay 在架库存（listings 同步）${onlineQty}`:'尚未读回 eBay 库存'}>{`库存 ${product.draftQuantity===undefined||product.draftQuantity===null?(onlineQty!==undefined?onlineQty:'—'):product.draftQuantity}`}</span></div>
              <div className="ebay-scheduled-actions">
              <button type="button" disabled={busy===`sched-back-premium:${product.id}`} onClick={()=>void sendBackToPremium(product)}>{busy===`sched-back-premium:${product.id}`?'打回中…':'打回优品'}</button>
              <button type="button" onClick={()=>{const draft=optimizationDrafts.find(item=>!item.returnedAt&&item.listing.listingId===product.listingId);if(draft)openOptimizedVersion(draft);else selectForOptimization(product)}}>重新优化</button>
              <button type="button" onClick={()=>openPublishVersion(product)}>本地版本</button>
              <button type="button" disabled={Boolean(busy)} title={product.publishRef?.kind==='draft'?'已有 eBay 草稿：打开该草稿的「继续完成草稿」页（沿用草稿栏原链接，不重新填写）':'串联填写并保存草稿到 eBay 草稿栏'} onClick={()=>product.publishRef?.kind==='draft'?void viewPublishDraft(product):void manualPublishLocal(product)}>手动发布</button>
              <button type="button" className={sch.enabled?'primary':''} onClick={()=>{setSchedulePlanError('');setScheduleScope({kind:'product',id:product.id});setSchedulePlanDraft(sch.ownPlan?{rows:sch.ownPlan.rows.map(r=>({...r})),...(sch.ownPlan.custom?{custom:{...sch.ownPlan.custom}}:{})}:{rows:schedulePlan.rows.map(r=>({...r}))})}}>{sch.enabled?'自动发布·开':'自动发布'}</button>
              {(()=>{const st=scheduleStatus(sch);const ownRow=sch.ownPlan?allocateBatches([product.id],sch.ownPlan,new Date().toISOString().slice(0,10))[product.id]:undefined;const row=ownRow||allocateBatches(scheduledCandidates.filter(p=>scheduledPublish[p.id]?.enabled&&!scheduledPublish[p.id]?.ownPlan).map(p=>p.id),schedulePlan,new Date().toISOString().slice(0,10))[product.id];return sch.lastFailedAt&&st==='failed'?<span className="ebay-scheduled-fail" title={sch.lastError||''}>发布失败</span>:st==='skipped'?<span className="ebay-scheduled-skip" title="已在 eBay 草稿栏，本次到点跳过重复发布">已在草稿·跳过</span>:st==='waiting'?<span className="ebay-scheduled-wait" title="下一次自动发布（北京时间）">{nextRunBeijingText({...sch,tz:row?.tz||sch.tz,start:row?.start||sch.start,end:row?.end||sch.end,productId:product.id},new Date().toISOString())}</span>:null})()}
              </div>
              {sch.lastFailedAt&&scheduleStatus(sch)==='failed'?<div className="ebay-scheduled-fail-detail"><b>发布失败</b><em>{sch.lastError||'自动发布失败但未取得原因，请到 eBay 页面人工核对'}</em><button type="button" onClick={()=>void viewPublishDraft(product)}>打开 eBay 核对</button></div>:null}
            </article>) }):<p className="ebay-scheduled-empty">{publishDraftVerification.storeId!==activeStore?.id||publishDraftVerification.status==='checking'?'正在核实 eBay 后台草稿，核实完成后显示可发布商品。':publishDraftVerification.status==='refreshing'?'正在后台更新 eBay 草稿核实结果。':publishDraftVerification.status==='failed'?publishDraftVerification.error:'暂无已核实存在 eBay 后台草稿的商品；本地编辑内容仍保留在优品仓库。'} <button type="button" onClick={()=>setPublishDraftCheckVersion(value=>value+1)}>重新核实草稿</button> <button type="button" onClick={()=>setActiveTab('premium')}>返回优品仓库</button></p>}{scheduledCandidates.length>0&&<ListPaginationBar slice={scheduledPageSlice} onPageChange={setSchedulePage} onPageSizeChange={setSchedulePageSize} ariaLabel="本地定时发布分页" scrollTargetRef={scheduleSectionRef}/>}
        </section></>}
      </div>}
    </div>
    {localEditorProduct&&localEditorProduct.snapshot.details.semanticFallback&&<div className="ebay-config-notice"><b>来源标记：{localEditorProduct.snapshot.details.semanticFallback.label}</b><span>{localEditorProduct.snapshot.details.semanticFallback.note}（读取时间 {new Date(localEditorProduct.snapshot.details.semanticFallback.at).toLocaleString('zh-CN')}）</span></div>}
    {publishNoMatchDraft&&<div className="ebay-store-dialog-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setPublishNoMatchDraft(null)}}><div className="ebay-store-dialog" role="dialog" aria-modal="true" aria-labelledby="ebay-publish-nomatch-title"><header><div><h3 id="ebay-publish-nomatch-title">该优品尚未同步为本地产品</h3><p>「进入发布」需要本地产品快照承载图片与字段；该优品草稿对应的商品还没有本地版本，无法直接开发布编辑器。请先去本地产品同步或下载该商品，再回来进入发布。</p></div><button type="button" aria-label="关闭" onClick={()=>setPublishNoMatchDraft(null)}>×</button></header><footer><button type="button" onClick={()=>setPublishNoMatchDraft(null)}>关闭</button><button type="button" className="primary" onClick={()=>{setPublishNoMatchDraft(null);setActiveTab('local')}}>去本地产品</button></footer></div></div>}
    {localEditorProduct&&localEditorDraft&&<EbayLocalListingEditor mode={localEditorMode} nativeChinese={ebayDeliveryCountry==='CN'} product={localEditorProduct} draft={localEditorDraft} uploading={busy===`local-media:${localEditorProduct.id}`} preparing={busy===`local-prepare:${localEditorProduct.id}`} categories={categoryWorkspace.categories} onSetCategory={(categoryId,categoryName)=>void setLocalCategory(categoryId,categoryName)} onAutoClassify={()=>void autoClassifyLocal()} platformCategory={overlayPlatformCategory} palletCoreTerms={palletCoreTermsForListing(localEditorProduct.listingId,localPalletByWp)} retryingMedia={busy===`local-retry-media:${localEditorProduct.id}`} onRetryMedia={()=>void retryLocalEditorMedia(localEditorProduct)} onChange={setLocalEditorDraft} onPrepare={()=>void prepareLocalEditorInSellerHub()} onUpload={files=>void uploadLocalEditorMedia(files)} gaps={localEditorDraft?requiredFormGaps([],formValuesFromInput(localEditorDraft),ebayHardRequiredFieldsForRoute(localEditorRouteKind)):[]} routeKind={localEditorRouteKind} businessPolicies={publishEditorPolicies} attributeSection={attributeSlotsByProduct[localEditorProduct.id]?.section} attributeSlotsAt={attributeSlotsByProduct[localEditorProduct.id]?.at||''} suggestedCard={attributeSlotsByProduct[localEditorProduct.id]?.card??null} readingPolicies={busy==='local-read-policies'} onReadPolicies={()=>{void readBusinessPoliciesFor(localEditorProduct??null,'local-read-policies')}} readingSpecifics={busy.startsWith('local-read-specifics')} fillingSpecifics={busy.startsWith('local-fill-specifics')} onReadSpecifics={()=>readSpecificsFor(localEditorProduct,'local')} onFillSpecifics={()=>void fillSpecificsFor(localEditorProduct,localEditorDraft,setLocalEditorDraft,`local-fill-specifics:${localEditorProduct?.id||''}`)} specificsFilledAt={localEditorProduct?specificsFilledAtByProduct[localEditorProduct.id]||'':''} policyCarrierItemId={policyCarrierItemId} onPolicyCarrierItemIdChange={setPolicyCarrierForActiveStore} onClose={()=>{if(!busy.startsWith('local-')){setLocalEditorProductId('');setLocalEditorDraft(null);setLocalEditorMode('core')}}}/>}
    {directoryProductSyncOpen&&<div className="ebay-store-dialog-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)void closeDirectoryProductSync()}}>
      <div className="ebay-store-dialog ebay-directory-product-dialog" role="dialog" aria-modal="true" aria-labelledby="ebay-directory-product-dialog-title">
        <header><div><small>EBAY DIRECTORY SYNC V2</small><h3 id="ebay-directory-product-dialog-title">同步产品（双方向）</h3><p>下载方向：eBay → APP 收录所选目录内全部在线商品（含非本 APP 上架商品）；上传方向：跳转线上发布走既有发布门禁。</p></div><button type="button" aria-label="关闭" disabled={directoryProductSyncing} onClick={()=>void closeDirectoryProductSync()}>×</button></header>
        <div className="ebay-directory-sync-mode"><div><b>同步方向</b><small>{directoryProductSyncDirection==='DOWNLOAD'?`eBay → APP 下载（收录所选目录全部在售商品；本 APP 台账 ${directoryLedgerCount} 条仅作溯源参考）`:'APP → eBay 上传（前往线上发布页，不会在本弹窗直接上架或改动 eBay 商品）'}</small></div><div style={{display:'flex',gap:14}}><label style={{display:'flex',alignItems:'center',gap:4}}><input type="radio" name="directory-product-sync-direction" checked={directoryProductSyncDirection==='DOWNLOAD'} disabled={directoryProductSyncing} onChange={()=>setDirectoryProductSyncDirection('DOWNLOAD')}/>eBay → APP 下载</label><label style={{display:'flex',alignItems:'center',gap:4}}><input type="radio" name="directory-product-sync-direction" checked={directoryProductSyncDirection==='UPLOAD'} disabled={directoryProductSyncing} onChange={()=>setDirectoryProductSyncDirection('UPLOAD')}/>APP → eBay 上传</label></div></div>
        {directoryProductSyncCheckpoint&&!directoryProductSyncing&&<div className="ebay-directory-resume"><div><b>发现未完成的同步任务</b><small>已完成 {directoryProductSyncCheckpoint.completedCategoryIds.length}/{directoryProductSyncCheckpoint.categoryIds.length} 个目录 · 失败 {directoryProductSyncCheckpoint.failedCategoryIds.length} 个</small></div><button type="button" onClick={()=>void syncDirectoryProducts('RESUME')}>继续上次任务</button></div>}
        {directoryProductSyncDirection==='DOWNLOAD'&&<><label className="ebay-directory-store-url"><span>公开店铺主页</span><input value={directoryProductStoreUrl} disabled={directoryProductSyncing} onChange={event=>setDirectoryProductStoreUrl(event.target.value)} placeholder="自动识别；失败时可填写 https://www.ebay.com/str/店铺名"/><small>{activeStore?.publicStoreVerifiedAt?`已验证：${new Date(activeStore.publicStoreVerifiedAt).toLocaleString('zh-CN',{hour12:false})}`:'首次同步将自动识别并保存，无需提前打开店铺页面'}</small></label>
        {(directoryProductSyncPhase||directoryProductSyncError)&&<div className={`ebay-directory-sync-progress${directoryProductSyncError?' error':''}`}><i/><div><b>{directoryProductSyncError||directoryProductSyncPhase}</b>{directoryProductSyncProgress&&<><small>{directoryProductSyncProgress.categoryName&&`${directoryProductSyncProgress.categoryName} · `}目录 {directoryProductSyncProgress.completedCategories}/{directoryProductSyncProgress.categoryCount}{directoryProductSyncProgress.expected?` · 商品 ${directoryProductSyncProgress.found}/${directoryProductSyncProgress.expected}`:''}</small><span><em style={{width:`${directoryProductSyncProgress.percent}%`}}/></span><small>总体进度 {directoryProductSyncProgress.percent}% · 失败目录 {directoryProductSyncProgress.failedCategories}</small></>}</div></div>}
        <label className="ebay-directory-select-all"><input type="checkbox" checked={directoryProductCategoryIds.length===directoryProductCategories.length&&directoryProductCategories.length>0} onChange={event=>setDirectoryProductCategoryIds(event.target.checked?directoryProductCategories.map(item=>item.categoryId):[])}/><span>全部有商品的目录</span><em>已选 {directoryProductCategoryIds.length} / {directoryProductCategories.length}</em></label>
        <div className="ebay-directory-product-list">{directoryProductCategories.map(category=><label key={category.categoryId} style={{paddingLeft:`${10+Math.max(0,category.level-1)*14}px`}}><input type="checkbox" checked={directoryProductCategoryIds.includes(category.categoryId)} onChange={event=>setDirectoryProductCategoryIds(current=>event.target.checked?[...current,category.categoryId]:current.filter(id=>id!==category.categoryId))}/><span>{category.name}</span><em>{category.listingCount} 个</em></label>)}</div></>}
        {directoryProductSyncResult&&<div className="ebay-directory-sync-result"><b>{directoryProductSyncResult.failed?'部分同步完成':'同步完成'}</b><span>新增 {directoryProductSyncResult.imported}</span><span>更新 {directoryProductSyncResult.updated}</span><span>移动目录 {directoryProductSyncResult.moved}</span><span>重新上架 {directoryProductSyncResult.reactivated}</span><span>疑似下架 {directoryProductSyncResult.suspectedEnded}</span><span>确认下架 {directoryProductSyncResult.ended}</span><span>未变化 {directoryProductSyncResult.unchanged}</span><span>保护优化稿 {directoryProductSyncResult.protectedOptimizations}</span><span>线上产品共 {directoryProductSyncResult.total}</span>{directoryProductSyncResult.failedCategoryIds.length>0&&<button type="button" onClick={()=>{setDirectoryProductCategoryIds(directoryProductSyncResult.failedCategoryIds);void syncDirectoryProducts('RESUME',directoryProductSyncResult.failedCategoryIds)}}>仅重试失败目录</button>}{directoryProductSyncResult.errors.length>0&&<small>{directoryProductSyncResult.errors.join('；')}</small>}{directoryProductSyncResult.changes.length>0&&<details className="ebay-product-sync-changes"><summary>查看本次变更商品（{directoryProductSyncResult.changes.length}）</summary><PagedSyncChangesList changes={directoryProductSyncResult.changes} storageKey={listPageSizeStorageKey('ebay-library:sync-result-changes')} keyPrefix={`${directoryProductSyncResult.runId}:`}/></details>}</div>}
        {directoryProductSyncRuns.length>0&&<section className="ebay-product-sync-history"><div><b>最近同步记录</b><small>最多显示最近 5 次</small></div>{directoryProductSyncRuns.slice(0,5).map(run=><article key={run.id}><span className={run.status.toLowerCase()}>{run.status==='SUCCESS'?'成功':run.status==='PARTIAL'?'部分完成':'失败'}</span><time>{new Date(run.syncedAt).toLocaleString('zh-CN',{hour12:false})}</time><p>新增 {run.imported} · 更新 {run.updated} · 移动 {run.moved} · 疑似下架 {run.suspectedEnded} · 确认下架 {run.ended}</p><em>完整读取 {run.scannedCategoryCount}/{run.categoryCount} 个目录</em>{run.changes.length>0&&<details className="ebay-product-sync-changes"><summary>查看 {run.changes.length} 项商品变更</summary><PagedSyncChangesList changes={run.changes} storageKey={listPageSizeStorageKey(`ebay-library:sync-run-changes:${run.id}`)} keyPrefix={`${run.id}:`}/></details>}</article>)}</section>}
        <footer>{directoryProductSyncing?<><button type="button" onClick={()=>void controlDirectoryProductSync('CANCEL')}>取消任务</button><button className="primary" type="button" onClick={()=>void controlDirectoryProductSync(directoryProductSyncPaused?'RESUME':'PAUSE')}>{directoryProductSyncPaused?'继续同步':'暂停同步'}</button></>:<><button type="button" onClick={()=>void closeDirectoryProductSync()}>{directoryProductSyncResult?'完成':'取消'}</button>{directoryProductSyncDirection==='UPLOAD'?<button className="primary" type="button" disabled={!activeStore||directoryProductSyncing} onClick={()=>void confirmDirectoryProductUpload()}>前往线上发布</button>:<button className="primary" type="button" disabled={!directoryProductCategoryIds.length} onClick={()=>void syncDirectoryProducts('NEW')}>{directoryProductSyncResult?'重新开始':'开始增量同步'}</button>}</>}</footer>
      </div>
    </div>}
    {schedulePlanDraft&&<div className="ebay-store-dialog-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)closeScheduleDialog()}}><div className="ebay-store-dialog ebay-schedule-plan-dialog" role="dialog" aria-modal="true" aria-labelledby="ebay-schedule-time-title"><header><div><h3 id="ebay-schedule-time-title">自动发布时间设置</h3>{scheduleScope?.kind==='product'?<p>只对「{localProducts.find(item=>item.id===scheduleScopeProductId)?.title||'该产品'}」生效，其它产品的时间设置不变。</p>:scheduleScope?.kind==='select'?<p>对当前列出的全部 {scheduledCandidates.length} 个产品生效。</p>:null}</div><button type="button" aria-label="关闭时间设置" onClick={closeScheduleDialog}>×</button></header><div className="ebay-schedule-plan"><div className="ebay-schedule-batch-panel"><div className="ebay-schedule-plan-head"><span>选取</span><span>目标时区</span><span>当地时间</span><span>北京时间</span><span>发布%</span></div>{schedulePlanDraft.rows.map((row,i)=>{const label=SCHEDULE_TZ_OPTIONS.find(o=>o.tz===row.tz)?.label||row.tz;const update=(patch:Partial<typeof row>)=>{setSchedulePlanError('');setSchedulePlanDraft({rows:schedulePlanDraft.rows.map((r,k)=>k===i?{...r,...patch}:r)})};return <div className="ebay-schedule-plan-row" key={row.tz}><span><input type="checkbox" aria-label={`选取${label}`} checked={row.selected} onChange={event=>setSchedulePlanDraft({rows:schedulePlanDraft.rows.map((r,k)=>k===i?{...r,selected:event.target.checked}:r),custom:{selected:false,minutes:schedulePlanDraft.custom?.minutes||30}})}/></span><span>{label}</span><span className="ebay-schedule-plan-times"><input type="time" value={row.start} onChange={event=>update({start:event.target.value})}/>–<input type="time" value={row.end} onChange={event=>update({end:event.target.value})}/></span><span className="ebay-schedule-beijing">{scheduleBeijingText(row.tz,row.start||'19:00',row.end||'21:00',new Date().toISOString())}</span><span className="ebay-schedule-plan-ratio"><input type="number" min={0} max={100} aria-label={`${label}发布比例`} value={row.ratio} onChange={event=>update({ratio:Number(event.target.value)||0})}/><em>%</em></span></div>})}</div><div className="ebay-schedule-custom-panel"><div className="ebay-schedule-custom-head"><span>选取</span><span>设置方式</span><span>发布分钟</span><span>北京时间</span><span>当地东部时间</span></div><div className="ebay-schedule-plan-row ebay-schedule-custom-row"><span><input type="radio" name="schedule-custom" aria-label="选取自行设置" checked={Boolean(schedulePlanDraft.custom?.selected)} onChange={()=>setSchedulePlanDraft({rows:schedulePlanDraft.rows.map(r=>({...r,selected:false})),custom:{selected:true,minutes:schedulePlanDraft.custom?.minutes||30}})}/></span><span>自行设置</span><span className="ebay-schedule-plan-times"><input type="number" min={1} aria-label="发布分钟" value={schedulePlanDraft.custom?.minutes??30} onChange={event=>setSchedulePlanDraft({...schedulePlanDraft,custom:{selected:true,minutes:Number(event.target.value)||0}})}/>分钟后</span><span className="ebay-schedule-beijing">{zonedDisplay(customRunIso(schedulePlanDraft.custom?.minutes||30,new Date().toISOString()),'Asia/Shanghai')}</span><span className="ebay-schedule-beijing">{zonedDisplay(customRunIso(schedulePlanDraft.custom?.minutes||30,new Date().toISOString()),'America/New_York')}</span></div></div></div>{schedulePlanError&&<p className="ebay-schedule-plan-error">{schedulePlanError}</p>}<footer>{scheduleScope?.kind==='product'&&scheduledPublish[scheduleScopeProductId]?.enabled&&<button type="button" onClick={()=>turnOffProductSchedule(scheduleScopeProductId)}>关闭自动发布</button>}<button type="button" onClick={closeScheduleDialog}>取消</button><button type="button" className="primary" onClick={()=>{if(scheduleScope?.kind==='product')confirmProductSchedule(scheduleScopeProductId);else if(scheduleScope?.kind==='select')confirmSelectSchedule();else confirmSchedulePlan()}}>确认</button></footer></div></div>}
    {fitmentConfirm&&<div className="ebay-store-dialog-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)cancelFitmentFill()}}><div className="ebay-store-dialog ebay-fitment-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="ebay-fitment-confirm-title"><header><div><h3 id="ebay-fitment-confirm-title">适用性确认清单</h3><p>确认后才会把下列内容写进当前 eBay 刊登页的「适用性」，并按原口径自动填写类目属性；取消则本次一个字段都不写。</p></div><button type="button" aria-label="关闭" onClick={cancelFitmentFill}>×</button></header><ul className="ebay-fitment-confirm-list"><li><b>品牌</b><span>{fitmentConfirm.plan.make}</span></li><li><b>车型</b><span>{fitmentConfirm.plan.model}</span></li><li><b>年份</b><span>{fitmentConfirm.plan.years.join('、')}</span></li><li><b>车款</b><span>{fitmentConfirm.plan.trimKeywords.length?`只勾选名称同时含「${fitmentConfirm.plan.trimKeywords.join('」与「')}」的车款`:'按品牌＋车型＋年份全选全部车款'}</span></li></ul><p className="ebay-fitment-confirm-note">{describeEbayFitmentPlan(fitmentConfirm.plan)}</p><footer><button type="button" onClick={cancelFitmentFill}>取消</button><button type="button" className="primary" onClick={()=>void confirmFitmentFill()}>确认并自动填写</button></footer></div></div>}
    {storeFormOpen&&<div className="ebay-store-dialog-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&busy!=='create')setStoreFormOpen(false)}}><form className="ebay-store-dialog" role="dialog" aria-modal="true" aria-labelledby="ebay-store-dialog-title" onSubmit={event=>void submitStore(event)}><header><div><small>EBAY STORE</small><h3 id="ebay-store-dialog-title">添加 eBay 店铺</h3><p>保存店铺登录记录；密码使用 macOS 系统安全存储加密。</p></div><button type="button" aria-label="关闭" disabled={busy==='create'} onClick={()=>setStoreFormOpen(false)}>×</button></header><label>店名<span>*</span><input autoFocus value={storeDraft.name} onChange={event=>setStoreDraft(current=>({...current,name:event.target.value}))} placeholder="例如：美国主店" maxLength={80}/></label><label>eBay 登录账号<span>*</span><input value={storeDraft.username} onChange={event=>setStoreDraft(current=>({...current,username:event.target.value}))} autoComplete="off" placeholder="邮箱、手机号或用户名" maxLength={160}/></label><label>eBay 登录密码<span>*</span><input type="password" value={storeDraft.password} onChange={event=>setStoreDraft(current=>({...current,password:event.target.value}))} autoComplete="new-password" placeholder="输入当前店铺登录密码"/></label><div className="ebay-store-dialog-site"><span>浏览会话</span><b>按店铺独立保存，不与其他店铺共享</b></div><footer><button type="button" disabled={busy==='create'} onClick={()=>setStoreFormOpen(false)}>取消</button><button className="primary" type="submit" disabled={!storeDraft.name.trim()||!storeDraft.username.trim()||!storeDraft.password||busy==='create'}>{busy==='create'?'正在创建…':'确认添加'}</button></footer></form></div>}
  </section>
}

function PagedSyncChangesList({changes,storageKey,keyPrefix=''}:{changes:EbayProductSyncRun['changes'];storageKey:string;keyPrefix?:string}){
  const listRef=useRef<HTMLDivElement|null>(null)
  const { setPage, setPageSize, paginate }=useListPagination(storageKey,[changes])
  const slice=paginate(changes)
  return <>
    <div ref={listRef}>{slice.items.map(change=><div key={`${keyPrefix}${change.type}:${change.listingId}`}><span>{change.type==='IMPORTED'?'新增':change.type==='UPDATED'?'更新':change.type==='MOVED'?'移动':change.type==='REACTIVATED'?'重新上架':change.type==='SUSPECTED_ENDED'?'疑似下架':'确认下架'}</span><p><b>{change.title||change.listingId}</b><small>{change.beforeCategory&&change.afterCategory&&change.beforeCategory!==change.afterCategory?`${change.beforeCategory} → ${change.afterCategory}`:change.beforeCategory||change.afterCategory||`Item ID ${change.listingId}`}</small></p></div>)}</div>
    <ListPaginationBar slice={slice} onPageChange={setPage} onPageSizeChange={setPageSize} ariaLabel="同步变更明细分页" scrollTargetRef={listRef}/>
  </>
}

function EbayEmpty({title,description,action,onAction}:{title:string;description:string;action?:string;onAction?:()=>void}){
  return <div className="ebay-empty"><span>◎</span><b>{title}</b><small>{description}</small>{action&&onAction&&<button className="primary" onClick={onAction}>{action}</button>}</div>
}

// 运营知识库：已重构为自研知识库中心（两大类 + 自研文件管理），见 KnowledgeHub.tsx

function ComplianceKnowledgePage(){
  type Tab='overview'|'profiles'|'templates'|'reviews'|'monitoring'|'approvals'|'permits'|'enforcement'|'alerts'|'platform'|'regulations'|'recalls'
  const [tab,setTab]=useState<Tab>('overview')
  const [workspace,setWorkspace]=useState<ComplianceKnowledgeWorkspace|null>(null)
  const [selectedRuleId,setSelectedRuleId]=useState('')
  const [editing,setEditing]=useState(false)
  const [busy,setBusy]=useState('')
  const [message,setMessage]=useState('')
  const [failure,setFailure]=useState('')
  const [selectedProfileId,setSelectedProfileId]=useState('')
  const [profileDraft,setProfileDraft]=useState<ComplianceProductProfileDraft|null>(null)
  const [documentDraft,setDocumentDraft]=useState<ComplianceDocumentDraft|null>(null)
  const [templateDraft,setTemplateDraft]=useState<ComplianceCategoryTemplateDraft|null>(null)
  const blankRule=():ComplianceRuleDraft=>({code:'',platform:'EBAY',marketplaceSite:'ALL',country:'ALL',category:'ALL',ruleType:'PLATFORM_POLICY',riskLevel:'P2',reviewStatus:'DRAFT',title:'',summary:'',keywords:[],requiredFields:[],remediation:'',sourceUrl:'',effectiveFrom:new Date().toISOString().slice(0,10)})
  const [draft,setDraft]=useState<ComplianceRuleDraft>(blankRule)
  const load=async()=>{try{setWorkspace(await window.desktop.compliance.workspace());setFailure('')}catch(reason){setFailure(readableError(reason,'合规知识库加载失败'))}}
  useEffect(()=>{void load()},[])
  usePageRefresh(load)
  const selectedRule=workspace?.rules.find(item=>item.id===selectedRuleId)||workspace?.rules[0]
  useEffect(()=>{if(!selectedRuleId&&workspace?.rules[0])setSelectedRuleId(workspace.rules[0].id)},[workspace?.rules.length])
  const editRule=(rule?:ComplianceRule)=>{setDraft(rule?{id:rule.id,code:rule.code,platform:rule.platform,marketplaceSite:rule.marketplaceSite,country:rule.country,category:rule.category,ruleType:rule.ruleType,riskLevel:rule.riskLevel,reviewStatus:rule.reviewStatus,title:rule.version.title,summary:rule.version.summary,keywords:rule.version.condition.keywords||[],requiredFields:rule.version.condition.requiredFields||[],remediation:rule.version.remediation,sourceUrl:rule.version.sourceUrl,effectiveFrom:rule.version.effectiveFrom}:blankRule());setEditing(true);setFailure('')}
  const saveRule=async(event:FormEvent)=>{event.preventDefault();setBusy('save');setFailure('');try{const saved=await window.desktop.compliance.saveRule(draft);await load();setSelectedRuleId(saved.id);setEditing(false);setMessage(`规则 ${saved.code} 已保存为 v${saved.currentVersion}`)}catch(reason){setFailure(readableError(reason,'规则保存失败'))}finally{setBusy('')}}
  const changeStatus=async(rule:ComplianceRule,status:ComplianceReviewStatus)=>{setBusy(`status:${rule.id}`);setFailure('');try{await window.desktop.compliance.setRuleStatus(rule.id,status);await load();setMessage(status==='ACTIVE'?'规则已启用，将进入后续合规检查。':'规则状态已更新。')}catch(reason){setFailure(readableError(reason,'规则状态更新失败'))}finally{setBusy('')}}
  const syncSource=async(sourceId:string)=>{const label=workspace?.sources.find(item=>item.id===sourceId)?.name||sourceId;setBusy(`sync:${sourceId}`);setFailure('');try{const result=await window.desktop.compliance.syncSource(sourceId);setWorkspace(result.workspace);setMessage(result.imported!==undefined?`${label} 官方数据同步完成：${result.imported} 条；对应市场商品已重新检查。`:result.changed?`${label} 检测到变化，已生成 ${result.versionsCreated||0} 个待审核规则版本。`:`${label} 检测完成，官方内容没有变化。`)}catch(reason){setFailure(readableError(reason,`${label} 自动检测失败`))}finally{setBusy('')}}
  const recheckProfiles=async(platform='ALL',country='ALL')=>{setBusy('recheck');setFailure('');try{const result=await window.desktop.compliance.recheckProfiles(platform,country);await load();setMessage(`持续重检完成：检查 ${result.checked}/${result.total} 个，阻断 ${result.blocked} 个，待复核 ${result.reviewRequired} 个，跳过 ${result.skipped} 个。`)}catch(reason){setFailure(readableError(reason,'商品批量重检失败'))}finally{setBusy('')}}
  const openProfile=(productId:string)=>{const profile=workspace?.profiles.find(item=>item.productId===productId);if(!profile)return;setSelectedProfileId(productId);setProfileDraft({...profile})}
  const saveProfile=async(event:FormEvent)=>{event.preventDefault();if(!profileDraft)return;setBusy('profile');try{await window.desktop.compliance.saveProfile(profileDraft);await load();setMessage('商品合规档案已保存。')}catch(reason){setFailure(readableError(reason,'合规档案保存失败'))}finally{setBusy('')}}
  const startDocument=()=>{if(!selectedProfileId)return;setDocumentDraft({productId:selectedProfileId,documentType:'SAFETY_DOCUMENT',name:'',documentNumber:'',issuer:'',modelNumbers:'',countries:'',issuedAt:'',expiresAt:'',status:'PENDING_REVIEW',fileName:'',filePath:'',reviewNote:''})}
  const chooseDocument=async()=>{const chosen=await window.desktop.compliance.chooseDocument();if(chosen&&documentDraft)setDocumentDraft({...documentDraft,...chosen})}
  const saveDocument=async(event:FormEvent)=>{event.preventDefault();if(!documentDraft)return;setBusy('document');try{await window.desktop.compliance.saveDocument(documentDraft);await load();setDocumentDraft(null);setMessage('合规文件已存档，当前状态为待审核。')}catch(reason){setFailure(readableError(reason,'合规文件保存失败'))}finally{setBusy('')}}
  const newTemplate=()=>setTemplateDraft({name:'',platform:'EBAY',marketplaceSite:'ALL',country:'ALL',category:'ALL',requiredFields:[],requiredDocuments:[],requiredWarnings:[],logisticsRequirements:[],requiresManualReview:true,active:true})
  const saveTemplate=async(event:FormEvent)=>{event.preventDefault();if(!templateDraft)return;setBusy('template');try{await window.desktop.compliance.saveTemplate(templateDraft);await load();setTemplateDraft(null);setMessage('类目合规模板已保存。')}catch(reason){setFailure(readableError(reason,'类目模板保存失败'))}finally{setBusy('')}}
  const updateTask=async(taskId:string,status:ComplianceTaskStatus)=>{const assignee=status==='IN_REVIEW'?window.prompt('请输入复核负责人','合规专员')||'':window.prompt('请输入处理结论','已核验并完成整改')||'';if(!assignee)return;setBusy(`task:${taskId}`);try{await window.desktop.compliance.updateTask(taskId,status,status==='IN_REVIEW'?assignee:'',status==='RESOLVED'?assignee:'');await load();setMessage(status==='RESOLVED'?'合规任务已留痕并完成。':'任务已进入复核。')}catch(reason){setFailure(readableError(reason,'任务更新失败'))}finally{setBusy('')}}
  const reviewSourceChange=async(changeId:string,decision:'APPROVED'|'REJECTED')=>{const reviewedBy=window.prompt('请输入审批人','合规负责人')||'';if(!reviewedBy.trim())return;const note=window.prompt(decision==='APPROVED'?'请输入批准依据':'请输入驳回原因',decision==='APPROVED'?'已核对官方原文、适用范围和生效日期':'变化内容不适用或证据不足')||'';if(!note.trim())return;setBusy(`change:${changeId}`);setFailure('');try{const result=await window.desktop.compliance.reviewSourceChange(changeId,decision,reviewedBy,note);setWorkspace(result.workspace);setMessage(`政策变化已${decision==='APPROVED'?'批准':'驳回'}；自动重检 ${result.recheck.checked}/${result.recheck.total} 个商品，阻断 ${result.recheck.blocked} 个。`)}catch(reason){setFailure(readableError(reason,'政策变化审批失败'))}finally{setBusy('')}}
  const exportPermit=async(permitId:string)=>{setBusy(`permit:${permitId}`);setFailure('');try{const result=await window.desktop.compliance.exportPermit(permitId);if(!result.canceled)setMessage(`发布合规许可已导出：${result.filePath}`)}catch(reason){setFailure(readableError(reason,'发布合规许可导出失败'))}finally{setBusy('')}}
  const updateAlert=async(alertId:string,status:ComplianceAlertStatus)=>{const note=window.prompt(status==='ACKNOWLEDGED'?'请输入接收人或处理说明':'请输入关闭结论',status==='ACKNOWLEDGED'?'合规专员已接收':'问题已核验并处理')||'';if(!note)return;setBusy(`alert:${alertId}`);try{await window.desktop.compliance.updateAlert(alertId,status,note);await load();setMessage(status==='RESOLVED'?'告警已关闭并留痕。':'告警已接收。')}catch(reason){setFailure(readableError(reason,'告警状态更新失败'))}finally{setBusy('')}}
  const updateEnforcement=async(caseId:string,status:ComplianceEnforcementStatus)=>{const value=window.prompt(status==='IN_PROGRESS'?'请输入处置负责人':'请输入实际处理结论',status==='IN_PROGRESS'?'合规专员':'已在平台核验并完成下架或整改')||'';if(!value.trim())return;setBusy(`enforcement:${caseId}`);setFailure('');try{await window.desktop.compliance.updateEnforcementCase(caseId,status,status==='IN_PROGRESS'?value:'',status==='RESOLVED'?value:'');await load();setMessage(status==='RESOLVED'?'在售处置已完成并留痕。':'在售风险已接收处理。')}catch(reason){setFailure(readableError(reason,'在售处置更新失败'))}finally{setBusy('')}}
  const exportEvidence=async()=>{setBusy('export');setFailure('');try{const result=await window.desktop.compliance.exportEvidence();if(!result.canceled)setMessage(`合规证据报告已导出：${result.filePath}`)}catch(reason){setFailure(readableError(reason,'合规证据报告导出失败'))}finally{setBusy('')}}
  if(!workspace)return <section className="compliance-page"><div className="compliance-loading">{failure||'正在读取合规知识库…'}</div></section>
  const visibleRules=workspace.rules.filter(rule=>tab==='platform'?rule.platform!=='ALL':tab==='regulations'?rule.country!=='ALL'||rule.ruleType==='PRODUCT_SAFETY':true)
  return <section className="compliance-page">
    <header className="compliance-hero"><div><small>COMPLIANCE OPERATIONS CENTER</small><h1>合规知识库</h1><p>打通官方数据、规则版本、商品档案、发布许可和在售风险处置的完整合规闭环。</p></div><span>第八版 · 在售持续监管</span></header>
    <nav className="compliance-tabs" aria-label="合规中心栏目"><button aria-current={tab==='overview'?'page':undefined} className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}>运营总览</button><button aria-current={tab==='profiles'?'page':undefined} className={tab==='profiles'?'active':''} onClick={()=>setTab('profiles')}>商品档案</button><button aria-current={tab==='templates'?'page':undefined} className={tab==='templates'?'active':''} onClick={()=>setTab('templates')}>类目模板</button><button aria-current={tab==='reviews'?'page':undefined} className={tab==='reviews'?'active':''} onClick={()=>setTab('reviews')}>复核任务</button><button aria-current={tab==='monitoring'?'page':undefined} className={tab==='monitoring'?'active':''} onClick={()=>setTab('monitoring')}>持续监测</button><button aria-current={tab==='approvals'?'page':undefined} className={tab==='approvals'?'active':''} onClick={()=>setTab('approvals')}>变更审批{workspace.sourceChanges.some(item=>item.status==='PENDING_REVIEW')?<em>{workspace.sourceChanges.filter(item=>item.status==='PENDING_REVIEW').length}</em>:null}</button><button aria-current={tab==='permits'?'page':undefined} className={tab==='permits'?'active':''} onClick={()=>setTab('permits')}>发布许可{workspace.metrics.validPermits?<em>{workspace.metrics.validPermits}</em>:null}</button><button aria-current={tab==='enforcement'?'page':undefined} className={tab==='enforcement'?'active':''} onClick={()=>setTab('enforcement')}>在售监管{workspace.metrics.openEnforcementCases?<em>{workspace.metrics.openEnforcementCases}</em>:null}</button><button aria-current={tab==='alerts'?'page':undefined} className={tab==='alerts'?'active':''} onClick={()=>setTab('alerts')}>告警审计{workspace.alerts.some(item=>item.status==='OPEN')?<em>{workspace.alerts.filter(item=>item.status==='OPEN').length}</em>:null}</button><button aria-current={tab==='platform'?'page':undefined} className={tab==='platform'?'active':''} onClick={()=>setTab('platform')}>平台规则</button><button aria-current={tab==='regulations'?'page':undefined} className={tab==='regulations'?'active':''} onClick={()=>setTab('regulations')}>国家法规</button><button aria-current={tab==='recalls'?'page':undefined} className={tab==='recalls'?'active':''} onClick={()=>setTab('recalls')}>风险召回</button></nav>
    {failure&&<div className="compliance-alert error" role="alert">{failure}</div>}{message&&<div className="compliance-alert success" role="status" aria-live="polite">{message}<button aria-label="关闭提示" onClick={()=>setMessage('')}>×</button></div>}
    {tab==='reviews'&&<ComplianceDocumentReview documents={workspace.documents} onChanged={load}/>} 
    {documentDraft&&<PagePortal><div className="compliance-editor-backdrop"><form className="compliance-editor" onSubmit={saveDocument}><header><div><b>添加合规文件</b><small>上传后默认待审核，不会直接解除发布门禁</small></div><button type="button" onClick={()=>setDocumentDraft(null)}>×</button></header><div className="editor-grid"><label>文件类型<input required value={documentDraft.documentType} onChange={event=>setDocumentDraft({...documentDraft,documentType:event.target.value})}/></label><label>文件名称<input required value={documentDraft.name} onChange={event=>setDocumentDraft({...documentDraft,name:event.target.value})}/></label><label>证书/文件编号<input value={documentDraft.documentNumber} onChange={event=>setDocumentDraft({...documentDraft,documentNumber:event.target.value})}/></label><label>签发机构<input value={documentDraft.issuer} onChange={event=>setDocumentDraft({...documentDraft,issuer:event.target.value})}/></label><label>适用型号<input value={documentDraft.modelNumbers} onChange={event=>setDocumentDraft({...documentDraft,modelNumbers:event.target.value})}/></label><label>适用国家<input value={documentDraft.countries} onChange={event=>setDocumentDraft({...documentDraft,countries:event.target.value})}/></label><label>签发日期<input type="date" value={documentDraft.issuedAt} onChange={event=>setDocumentDraft({...documentDraft,issuedAt:event.target.value})}/></label><label>有效期<input type="date" value={documentDraft.expiresAt} onChange={event=>setDocumentDraft({...documentDraft,expiresAt:event.target.value})}/></label></div><div className="compliance-file-picker"><button type="button" onClick={()=>void chooseDocument()}>选择文件</button><span>{documentDraft.fileName||'尚未选择文件'}</span></div><footer><button type="button" onClick={()=>setDocumentDraft(null)}>取消</button><button className="primary" disabled={busy==='document'}>保存并提交审核</button></footer></form></div></PagePortal>}
    {templateDraft&&<PagePortal><div className="compliance-editor-backdrop"><form className="compliance-editor" onSubmit={saveTemplate}><header><div><b>{templateDraft.id?'编辑类目模板':'新建类目模板'}</b><small>模板会根据平台、站点、国家和类目自动匹配</small></div><button type="button" onClick={()=>setTemplateDraft(null)}>×</button></header><div className="editor-grid"><label>模板名称<input required value={templateDraft.name} onChange={event=>setTemplateDraft({...templateDraft,name:event.target.value})}/></label><label>平台<input required value={templateDraft.platform} onChange={event=>setTemplateDraft({...templateDraft,platform:event.target.value})}/></label><label>站点<input value={templateDraft.marketplaceSite} onChange={event=>setTemplateDraft({...templateDraft,marketplaceSite:event.target.value})}/></label><label>国家/地区<input value={templateDraft.country} onChange={event=>setTemplateDraft({...templateDraft,country:event.target.value})}/></label><label>适用类目<input value={templateDraft.category} onChange={event=>setTemplateDraft({...templateDraft,category:event.target.value})}/></label><label><input type="checkbox" checked={templateDraft.requiresManualReview} onChange={event=>setTemplateDraft({...templateDraft,requiresManualReview:event.target.checked})}/>发布前需人工复核</label></div><label>必填字段（逗号分隔）<input value={templateDraft.requiredFields.join(',')} onChange={event=>setTemplateDraft({...templateDraft,requiredFields:event.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></label><label>必需文件（逗号分隔）<input value={templateDraft.requiredDocuments.join(',')} onChange={event=>setTemplateDraft({...templateDraft,requiredDocuments:event.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></label><label>必需警告（逗号分隔）<input value={templateDraft.requiredWarnings.join(',')} onChange={event=>setTemplateDraft({...templateDraft,requiredWarnings:event.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></label><label>物流要求（逗号分隔）<input value={templateDraft.logisticsRequirements.join(',')} onChange={event=>setTemplateDraft({...templateDraft,logisticsRequirements:event.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></label><footer><button type="button" onClick={()=>setTemplateDraft(null)}>取消</button><button className="primary" disabled={busy==='template'}>保存模板</button></footer></form></div></PagePortal>}
    {tab==='overview'&&<div className="compliance-metrics compliance-v2-metrics"><article><small>商品合规档案</small><b>{workspace.metrics.profiles}</b><span>已进入持续监测</span></article><article><small>待处理任务</small><b>{workspace.metrics.openTasks}</b><span>规则、资料与复核</span></article><article><small>过期/将过期文件</small><b>{workspace.metrics.expiringDocuments}</b><span>需及时更新</span></article><article><small>P0 阻断商品</small><b>{workspace.metrics.blockedProducts}</b><span>不允许进入发布</span></article></div>}
    {tab==='profiles'&&<div className="compliance-v2-workspace"><aside><header><b>商品合规档案</b><small>{workspace.profiles.length} 个商品</small></header>{workspace.profiles.map(profile=><button key={profile.id} className={selectedProfileId===profile.productId?'active':''} onClick={()=>openProfile(profile.productId)}><b>{profile.title||profile.productId}</b><small>{profile.marketplaceSite} · {profile.categoryName||'未设类目'} · {workspace.documents.filter(item=>item.productId===profile.productId).length}份资料</small></button>)}</aside><main>{profileDraft?<form className="compliance-profile-form" onSubmit={saveProfile}><header><div><b>{profileDraft.title||'商品档案'}</b><small>{profileDraft.marketplaceSite} · {profileDraft.country} · {profileDraft.productId}</small></div><button className="primary" disabled={busy==='profile'}>{busy==='profile'?'保存中…':'保存档案'}</button></header><div className="compliance-profile-grid">{([['brand','品牌'],['manufacturer','制造商'],['importer','进口商'],['euResponsiblePerson','欧盟负责人'],['model','型号'],['batchNumber','批次'],['barcode','条码'],['originCountry','原产地'],['materials','材料'],['ageGrade','适用年龄'],['batteryType','电池类型']] as const).map(([key,label])=><label key={key}>{label}<input value={profileDraft[key]} onChange={event=>setProfileDraft({...profileDraft,[key]:event.target.value})}/></label>)}</div><section className="compliance-document-section"><header><div><b>合规文件</b><small>文件审核状态直接参与发布门禁</small></div><button type="button" onClick={startDocument}>＋ 添加文件</button></header>{workspace.documents.filter(item=>item.productId===profileDraft.productId).map(item=><article key={item.id}><span className={`document-status ${item.status.toLowerCase()}`}>{item.status}</span><p><b>{item.name}</b><small>{item.documentType} · {item.fileName||'未上传文件'}{item.expiresAt?` · 有效至 ${item.expiresAt}`:''}</small></p></article>)}</section></form>:<div className="compliance-v2-empty">选择商品后维护制造商、责任人、型号、批次、标签和证书资料。</div>}</main></div>}
    {tab==='templates'&&<div className="compliance-template-panel"><header><div><b>类目合规模板</b><small>按平台、站点、国家和类目计算发布必需资料</small></div><button className="primary" onClick={newTemplate}>＋ 新建模板</button></header><div className="compliance-template-grid">{workspace.templates.map(template=><article key={template.id}><header><div><b>{template.name}</b><small>{template.platform} · {template.marketplaceSite} · {template.country} · {template.category}</small></div><span>{template.active?'已启用':'已停用'}</span></header><p><strong>必填字段：</strong>{template.requiredFields.join('、')||'无'}</p><p><strong>必需文件：</strong>{template.requiredDocuments.join('、')||'无'}</p><footer><em>{template.requiresManualReview?'发布前需人工复核':'资料齐全可自动通过'}</em><button onClick={()=>setTemplateDraft({...template})}>编辑</button></footer></article>)}</div></div>}
    {tab==='reviews'&&<div className="compliance-task-panel"><header><div><b>合规复核与整改任务</b><small>规则变更、资料缺失、过期和召回命中统一留痕</small></div><span>{workspace.metrics.openTasks} 项待处理</span></header><div>{workspace.tasks.map(task=><article key={task.id}><span className={`risk ${task.riskLevel.toLowerCase()}`}>{task.riskLevel}</span><div><b>{task.title}</b><small>{task.taskType} · 商品 {task.productId}</small><p>{task.detail}</p><em>期限 {task.dueAt?new Date(task.dueAt).toLocaleString('zh-CN'):'未设定'}{task.assignee?` · ${task.assignee}`:''}{task.resolution?` · ${task.resolution}`:''}</em></div><strong className={`task-status ${task.status.toLowerCase()}`}>{task.status}</strong><footer>{task.status==='OPEN'&&<button disabled={busy===`task:${task.id}`} onClick={()=>void updateTask(task.id,'IN_REVIEW')}>接收复核</button>}{task.status!=='RESOLVED'&&task.status!=='DISMISSED'&&<button className="primary" disabled={busy===`task:${task.id}`} onClick={()=>void updateTask(task.id,'RESOLVED')}>完成处理</button>}</footer></article>)}</div></div>}
    {tab==='approvals'&&<div className="compliance-change-approval"><header><div><b>官方政策变化审批</b><small>只有批准后的规则版本才进入检查引擎；驳回会恢复上一有效版本。</small></div><span>{workspace.sourceChanges.filter(item=>item.status==='PENDING_REVIEW').length} 项待审批</span></header><div>{workspace.sourceChanges.length?workspace.sourceChanges.map(change=>{const source=workspace.sources.find(item=>item.id===change.sourceId);const affected=workspace.rules.filter(rule=>change.affectedRuleIds.includes(rule.id));const state=change.status==='PENDING_REVIEW'?'pending':change.status==='REJECTED'?'rejected':'approved';return <article key={change.id} className={state}><header><div><span>{state==='pending'?'待审批':state==='rejected'?'已驳回':'已批准'}</span><b>{source?.name||change.sourceId}</b></div><time>{new Date(change.detectedAt).toLocaleString('zh-CN')}</time></header><p>{change.summary}</p><section><small>受影响规则 {affected.length} 条</small>{affected.map(rule=><span key={rule.id}><b>{rule.code}</b><em>v{rule.currentVersion} · {rule.reviewStatus==='PENDING_REVIEW'?'待生效':rule.reviewStatus==='ACTIVE'?'已生效':'未启用'}</em></span>)}</section>{change.reviewedBy&&<aside><b>{change.reviewedBy}</b><span>{change.reviewNote}</span><time>{change.reviewedAt?new Date(change.reviewedAt).toLocaleString('zh-CN'):''}</time></aside>}{state==='pending'&&<footer><button disabled={busy===`change:${change.id}`} onClick={()=>void reviewSourceChange(change.id,'REJECTED')}>驳回变化</button><button className="primary" disabled={busy===`change:${change.id}`} onClick={()=>void reviewSourceChange(change.id,'APPROVED')}>{busy===`change:${change.id}`?'处理中…':'批准并重检'}</button></footer>}</article>}):<div className="compliance-audit-empty">尚未检测到官方政策变化。</div>}</div></div>}
    {tab==='permits'&&<div className="compliance-permit-panel"><header><div><b>发布合规许可</b><small>许可绑定商品内容指纹、规则版本和检查记录；有效期默认 7 天，任何关键变化都会自动吊销。</small></div><span>{workspace.metrics.validPermits} 张有效许可</span></header><div>{workspace.permits.length?workspace.permits.map(permit=>{const profile=workspace.profiles.find(item=>item.productId===permit.productId);return <article key={permit.id} className={permit.status.toLowerCase()}><header><span>{permit.status==='VALID'?'有效':permit.status==='REVOKED'?'已吊销':'已过期'}</span><b>{profile?.title||permit.productId}</b><time>{new Date(permit.issuedAt).toLocaleString('zh-CN')}</time></header><dl><div><dt>平台站点</dt><dd>{permit.platform} · {permit.marketplaceSite}</dd></div><div><dt>门禁结论</dt><dd>{permit.gateStatus}</dd></div><div><dt>规则版本</dt><dd>{permit.ruleSetVersion}</dd></div><div><dt>有效期至</dt><dd>{new Date(permit.expiresAt).toLocaleString('zh-CN')}</dd></div></dl>{permit.revokeReason&&<p>{permit.revokeReason}</p>}<footer><small>许可编号 {permit.id}</small><button disabled={busy===`permit:${permit.id}`} onClick={()=>void exportPermit(permit.id)}>{busy===`permit:${permit.id}`?'导出中…':'导出许可凭证'}</button></footer></article>}):<div className="compliance-audit-empty">商品通过最新合规检查后，将自动签发发布许可。</div>}</div></div>}
    {tab==='enforcement'&&<div className="compliance-enforcement-panel"><header><div><b>在售商品合规监管</b><small>仅对实际在线商品生成处置单；系统不会擅自操作平台下架，需人工在平台完成后回填结论。</small></div><span>{workspace.metrics.openEnforcementCases} 个待处置</span></header><div className="compliance-enforcement-summary"><article><small>紧急下架</small><b>{workspace.enforcementCases.filter(item=>item.status!=='RESOLVED'&&item.recommendedAction==='REMOVE_LISTING').length}</b></article><article><small>暂停并复核</small><b>{workspace.enforcementCases.filter(item=>item.status!=='RESOLVED'&&item.recommendedAction==='PAUSE_AND_REVIEW').length}</b></article><article><small>整改后重检</small><b>{workspace.enforcementCases.filter(item=>item.status!=='RESOLVED'&&item.recommendedAction==='CORRECT_AND_RECHECK').length}</b></article><article><small>已完成</small><b>{workspace.enforcementCases.filter(item=>item.status==='RESOLVED').length}</b></article></div><section>{workspace.enforcementCases.length?workspace.enforcementCases.map(item=><article className={`compliance-enforcement-case ${item.status.toLowerCase()}`} key={item.id}><span className={`risk ${item.riskLevel.toLowerCase()}`}>{item.riskLevel}</span><div><header><b>{item.title||item.productId}</b><strong>{item.status==='OPEN'?'待接收':item.status==='IN_PROGRESS'?'处置中':'已完成'}</strong></header><small>{item.platform} · {item.marketplaceSite} · Listing {item.listingId}</small><p>{item.reason}</p><em>{item.recommendedAction==='REMOVE_LISTING'?'建议：立即下架并核验召回或禁售范围':item.recommendedAction==='PAUSE_AND_REVIEW'?'建议：暂停销售，补充资料并重新检查':'建议：修正线上内容后重新执行合规检查'}</em>{item.assignee&&<small>负责人：{item.assignee}</small>}{item.resolution&&<small>处理结论：{item.resolution}</small>}</div><footer>{item.viewUrl&&<a href={item.viewUrl} target="_blank" rel="noreferrer">查看线上商品 ↗</a>}{item.status==='OPEN'&&<button disabled={busy===`enforcement:${item.id}`} onClick={()=>void updateEnforcement(item.id,'IN_PROGRESS')}>接收处置</button>}{item.status!=='RESOLVED'&&<button className="primary" disabled={busy===`enforcement:${item.id}`} onClick={()=>void updateEnforcement(item.id,'RESOLVED')}>完成并留痕</button>}</footer></article>):<div className="compliance-audit-empty">当前没有在售商品合规处置单。</div>}</section></div>}
    {tab==='alerts'&&<div className="compliance-audit-workspace"><header><div><b>合规告警与审计</b><small>来源异常、政策变化、召回命中和发布阻断统一进入告警；处理动作永久留痕。</small></div><button className="primary" disabled={busy==='export'} onClick={()=>void exportEvidence()}>{busy==='export'?'导出中…':'导出证据报告'}</button></header><div className="compliance-alert-summary"><article><small>未接收</small><b>{workspace.alerts.filter(item=>item.status==='OPEN').length}</b></article><article><small>处理中</small><b>{workspace.alerts.filter(item=>item.status==='ACKNOWLEDGED').length}</b></article><article><small>已关闭</small><b>{workspace.alerts.filter(item=>item.status==='RESOLVED').length}</b></article><article><small>审计记录</small><b>{workspace.auditEvents.length}</b></article></div><div className="compliance-audit-columns"><section><header><b>告警中心</b><small>按风险和状态排序</small></header>{workspace.alerts.length?workspace.alerts.map(alert=><article className={`compliance-alert-item ${alert.status.toLowerCase()}`} key={alert.id}><span className={`risk ${alert.riskLevel.toLowerCase()}`}>{alert.riskLevel}</span><div><b>{alert.title}</b><small>{alert.alertType} · {alert.entityId} · {new Date(alert.updatedAt).toLocaleString('zh-CN')}</small><p>{alert.detail}</p>{alert.note&&<em>{alert.note}</em>}</div><strong>{alert.status==='OPEN'?'未接收':alert.status==='ACKNOWLEDGED'?'处理中':'已关闭'}</strong><footer>{alert.status==='OPEN'&&<button disabled={busy===`alert:${alert.id}`} onClick={()=>void updateAlert(alert.id,'ACKNOWLEDGED')}>接收</button>}{alert.status!=='RESOLVED'&&<button className="primary" disabled={busy===`alert:${alert.id}`} onClick={()=>void updateAlert(alert.id,'RESOLVED')}>关闭告警</button>}</footer></article>):<div className="compliance-audit-empty">当前没有合规告警。</div>}</section><section><header><b>审计轨迹</b><small>最近 500 条关键操作</small></header>{workspace.auditEvents.length?workspace.auditEvents.map(event=><article className="compliance-audit-event" key={event.id}><span>✓</span><div><b>{event.action}</b><small>{event.entityType} · {event.entityId}</small><p>{event.detail}</p></div><time>{new Date(event.createdAt).toLocaleString('zh-CN')}</time></article>):<div className="compliance-audit-empty">完成同步、检查或复核后，这里会形成审计记录。</div>}</section></div></div>}
    {tab==='monitoring'&&<div className="compliance-monitoring"><header><div><b>规则与商品持续监测</b><small>三个官方召回库和三个平台政策来源每 24 小时检测；来源变化生成待审核规则版本，并重新执行相关商品门禁。</small></div><button className="primary" disabled={busy==='recheck'} onClick={()=>void recheckProfiles()}>{busy==='recheck'?'重检中…':'全部商品重检'}</button></header><div className="monitoring-platforms"><article><b>eBay</b><span>{workspace.profiles.filter(item=>item.platform==='EBAY').length} 个档案</span><button disabled={busy==='recheck'} onClick={()=>void recheckProfiles('EBAY')}>重检 eBay</button></article><article><b>Ozon</b><span>{workspace.profiles.filter(item=>item.platform==='OZON').length} 个档案</span><button disabled={busy==='recheck'} onClick={()=>void recheckProfiles('OZON')}>重检 Ozon</button></article><article><b>AliExpress</b><span>{workspace.profiles.filter(item=>item.platform==='ALIEXPRESS').length} 个档案</span><button disabled={busy==='recheck'} onClick={()=>void recheckProfiles('ALIEXPRESS')}>重检 AliExpress</button></article></div><section><header><div><b>权威来源状态</b><small>检测失败会保留错误，不会把登录页、验证码或空页面当成政策正文。</small></div></header>{workspace.sources.map(source=><div className="monitoring-source" key={source.id}><span className={`source-dot ${source.syncStatus.toLowerCase()}`}/><p><b>{source.name}</b><small>{source.authority} · {source.syncMode} · {source.lastCheckedAt?`最近检测 ${new Date(source.lastCheckedAt).toLocaleString('zh-CN')}`:'尚未检测'}{source.changeCount?` · 已发现 ${source.changeCount} 次变化`:''}</small>{source.lastError&&<small className="source-error">{source.lastError}</small>}</p><button disabled={busy.startsWith('sync:')} onClick={()=>void syncSource(source.id)}>{busy===`sync:${source.id}`?'检测中…':source.sourceType==='PLATFORM'?'立即检测':'立即同步'}</button><em>{source.syncStatus==='READY'?'可用':source.syncStatus==='ERROR'?'检测异常':'待配置'}</em></div>)}</section>{workspace.sourceChanges.length>0&&<section className="source-change-panel"><header><div><b>官方政策变化记录</b><small>变化只生成待审核版本，未经人工审核不会直接改写生效规则。</small></div></header>{workspace.sourceChanges.map(change=>{const source=workspace.sources.find(item=>item.id===change.sourceId);return <article key={change.id}><span className={change.status==='REVIEWED'?'reviewed':'pending'}>{change.status==='REVIEWED'?'已审核':'待审核'}</span><p><b>{source?.name||change.sourceId}</b><small>{new Date(change.detectedAt).toLocaleString('zh-CN')} · 影响 {change.affectedRuleIds.length} 条规则</small><em>{change.summary}</em></p></article>})}</section>}</div>}
    {tab==='overview'&&<><div className="compliance-metrics"><article><small>已启用规则</small><b>{workspace.metrics.activeRules}</b><span>进入检查引擎</span></article><article><small>待人工审核</small><b>{workspace.metrics.pendingReview}</b><span>未生效规则</span></article><article><small>官方召回</small><b>{workspace.metrics.recalls}</b><span>本地可检索</span></article><article><small>待同步来源</small><b>{workspace.metrics.staleSources}</b><span>超过 7 天或未配置</span></article></div><div className="compliance-overview-grid"><article><header><div><b>权威数据源</b><small>未配置的来源不会伪装成已同步</small></div></header><div className="compliance-source-list">{workspace.sources.map(source=><div key={source.id}><span className={`source-dot ${source.syncStatus.toLowerCase()}`}/><p><b>{source.name}</b><small>{source.authority} · {source.syncMode}</small></p><em>{source.syncStatus==='READY'?'可用':source.syncStatus==='ERROR'?'同步异常':'待配置'}</em></div>)}</div></article><article><header><div><b>发布前门禁</b><small>检查结果不只是参考分数</small></div></header><div className="compliance-gates"><span className="p0"><b>P0 禁止发布</b><small>禁售、确认侵权或命中召回</small></span><span className="p1"><b>P1 待人工复核</b><small>关键证书或安全信息不足</small></span><span className="p2"><b>P2 整改后重检</b><small>图片、文案或属性需修复</small></span><span className="passed"><b>已通过</b><small>才能进入线上发布</small></span></div></article></div></>}
    {(tab==='platform'||tab==='regulations')&&<div className="compliance-rule-workspace"><aside><header><div><b>{tab==='platform'?'平台规则':'国家法规'}</b><small>{visibleRules.length} 条结构化规则</small></div><button onClick={()=>editRule()}>＋ 新增</button></header><div>{visibleRules.map(rule=><button key={rule.id} className={selectedRule?.id===rule.id?'active':''} onClick={()=>setSelectedRuleId(rule.id)}><span className={`risk ${rule.riskLevel.toLowerCase()}`}>{rule.riskLevel}</span><p><b>{rule.version.title}</b><small>{rule.code} · v{rule.currentVersion}</small></p><em>{rule.reviewStatus==='ACTIVE'?'已启用':rule.reviewStatus==='PENDING_REVIEW'?'待审核':rule.reviewStatus==='INACTIVE'?'已停用':'草稿'}</em></button>)}</div></aside><main>{selectedRule?<><header><div><small>{selectedRule.platform} · {selectedRule.marketplaceSite} · {selectedRule.country}</small><h2>{selectedRule.version.title}</h2></div><button onClick={()=>editRule(selectedRule)}>编辑新版本</button></header><dl className="compliance-rule-detail"><div><dt>风险等级</dt><dd>{selectedRule.riskLevel}</dd></div><div><dt>规则类型</dt><dd>{selectedRule.ruleType}</dd></div><div><dt>生效日期</dt><dd>{selectedRule.version.effectiveFrom}</dd></div><div><dt>当前版本</dt><dd>v{selectedRule.currentVersion}</dd></div></dl><section><b>判定说明</b><p>{selectedRule.version.summary}</p></section><section><b>整改路径</b><p>{selectedRule.version.remediation}</p></section><section><b>官方依据</b><a href={selectedRule.version.sourceUrl}>{selectedRule.version.sourceUrl}</a></section><section><b>版本历史</b><div className="rule-version-list">{selectedRule.versions.map(version=><span key={version.id}><b>v{version.version}</b><small>{version.effectiveFrom} · {new Date(version.createdAt).toLocaleString('zh-CN')}</small></span>)}</div></section><footer><button disabled={busy===`status:${selectedRule.id}`} onClick={()=>void changeStatus(selectedRule,selectedRule.reviewStatus==='ACTIVE'?'INACTIVE':'ACTIVE')}>{selectedRule.reviewStatus==='ACTIVE'?'停用规则':'审核并启用'}</button>{selectedRule.reviewStatus==='DRAFT'&&<button onClick={()=>void changeStatus(selectedRule,'PENDING_REVIEW')}>提交审核</button>}</footer></>:<p>暂无规则</p>}</main></div>}
    {tab==='recalls'&&<div className="compliance-recall-panel"><header><div><b>风险召回库</b><small>美国 CPSC、英国 OPSS 与 EU Safety Gate 均使用官方机器数据自动同步并参与发布门禁。</small></div><div className="compliance-recall-actions"><button className="primary" disabled={busy.startsWith('sync:')} onClick={()=>void syncSource('source-cpsc')}>{busy==='sync:source-cpsc'?'同步中…':'同步 CPSC'}</button><button className="primary" disabled={busy.startsWith('sync:')} onClick={()=>void syncSource('source-uk-opss')}>{busy==='sync:source-uk-opss'?'同步中…':'同步 UK OPSS'}</button><button className="primary" disabled={busy.startsWith('sync:')} onClick={()=>void syncSource('source-eu-safety-gate')}>{busy==='sync:source-eu-safety-gate'?'同步中…':'同步 Safety Gate'}</button></div></header><div className="compliance-recall-table"><div className="head"><span>召回商品</span><span>风险</span><span>日期</span><span>来源</span></div>{workspace.recalls.length?workspace.recalls.map(item=>{const source=workspace.sources.find(entry=>entry.id===item.sourceId);return <div key={item.id}><span><b>{item.title}</b><small>{item.products||item.description}</small></span><span>{item.hazards||'待核对'}</span><span>{item.recallDate||'-'}</span><span><a href={item.sourceUrl} target="_blank" rel="noreferrer">{source?.name||item.sourceId} ↗</a></span></div>}):<p>尚未同步官方召回数据。点击右上角同步后，数据才会进入本地检查引擎。</p>}</div></div>}
    {editing&&<PagePortal><div className="compliance-editor-backdrop"><form className="compliance-editor" onSubmit={saveRule}><header><div><b>{draft.id?'编辑规则新版本':'新增合规规则'}</b><small>保存时生成新版本，不覆盖历史依据</small></div><button type="button" onClick={()=>setEditing(false)}>×</button></header><div className="editor-grid"><label>规则编码<input required value={draft.code} onChange={event=>setDraft({...draft,code:event.target.value})}/></label><label>风险等级<select value={draft.riskLevel} onChange={event=>setDraft({...draft,riskLevel:event.target.value as ComplianceRiskLevel})}><option>P0</option><option>P1</option><option>P2</option><option>P3</option></select></label><label>平台<input value={draft.platform} onChange={event=>setDraft({...draft,platform:event.target.value})}/></label><label>站点<input value={draft.marketplaceSite} onChange={event=>setDraft({...draft,marketplaceSite:event.target.value})}/></label><label>国家/地区<input value={draft.country} onChange={event=>setDraft({...draft,country:event.target.value})}/></label><label>适用类目<input value={draft.category} placeholder="ALL 或具体类目 ID" onChange={event=>setDraft({...draft,category:event.target.value})}/></label><label>规则类型<input value={draft.ruleType} onChange={event=>setDraft({...draft,ruleType:event.target.value})}/></label></div><label>规则标题<input required value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})}/></label><label>判定说明<textarea required value={draft.summary} onChange={event=>setDraft({...draft,summary:event.target.value})}/></label><label>命中关键词（逗号分隔）<input value={draft.keywords.join(', ')} onChange={event=>setDraft({...draft,keywords:event.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></label><label>必填字段（逗号分隔）<input value={draft.requiredFields.join(', ')} onChange={event=>setDraft({...draft,requiredFields:event.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></label><label>整改建议<textarea required value={draft.remediation} onChange={event=>setDraft({...draft,remediation:event.target.value})}/></label><div className="editor-grid"><label>官方来源<input required type="url" value={draft.sourceUrl} onChange={event=>setDraft({...draft,sourceUrl:event.target.value})}/></label><label>生效日期<input required type="date" value={draft.effectiveFrom} onChange={event=>setDraft({...draft,effectiveFrom:event.target.value})}/></label></div><footer><button type="button" onClick={()=>setEditing(false)}>取消</button><button className="primary" disabled={busy==='save'}>{busy==='save'?'保存中…':'保存新版本'}</button></footer></form></div></PagePortal>}
  </section>
}

function ComplianceDocumentReview({documents,onChanged}:{documents:ComplianceDocumentRecord[];onChanged:()=>Promise<void>}){
  const pending=documents.filter(item=>item.status==='PENDING_REVIEW')
  const [busy,setBusy]=useState('')
  const decide=async(document:ComplianceDocumentRecord,status:'APPROVED'|'REJECTED')=>{const note=window.prompt(status==='APPROVED'?'请输入核验依据':'请输入驳回原因',status==='APPROVED'?'已核对型号、签发机构和适用市场':'文件与当前商品或销售市场不匹配')||'';if(!note)return;setBusy(document.id);try{await window.desktop.compliance.saveDocument({...document,status,reviewNote:note});await onChanged()}finally{setBusy('')}}
  if(!pending.length)return <section className="compliance-document-review"><header><div><b>证书与文件待审核</b><small>当前没有待审核文件</small></div><span>0</span></header></section>
  return <section className="compliance-document-review"><header><div><b>证书与文件待审核</b><small>只有人工核验通过后才参与发布门禁</small></div><span>{pending.length}</span></header>{pending.map(document=><article key={document.id}><div><b>{document.name}</b><small>{document.documentType} · {document.fileName||'未上传文件'} · 商品 {document.productId}</small></div><button disabled={busy===document.id} onClick={()=>void decide(document,'REJECTED')}>驳回</button><button className="primary" disabled={busy===document.id} onClick={()=>void decide(document,'APPROVED')}>核验通过</button></article>)}</section>
}

function NavButton({ label, icon, count, active, onClick }: { label: string; icon: string; count?: number; active: boolean; onClick: () => void }) {
  const iconPaths: Record<string, ReactNode> = {
    collect: <><path d="M4 7h16v12H4z"/><path d="M8 4h8M8 11h8M8 15h5"/></>,
    candidate: <><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    compare: <><path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3"/></>,
    select: <><path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></>,
    stock: <><path d="M4 8l8-4 8 4-8 4zM4 8v9l8 4 8-4V8M12 12v9"/></>,
    listing: <><path d="M5 20h14V9H5zM8 5h8M12 16V4M9 7l3-3 3 3"/></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M4 17l5-5 4 4 2-2 5 4"/></>,
    realshift: <><path d="M4 18l7-7M9 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM17 12l1.2 2.8L21 16l-2.8 1.2L17 20l-1.2-2.8L13 16l2.8-1.2z"/><path d="M5 21l-2-2 9-9 2 2z"/></>,
    purchase: <><path d="M3 6h2l2 9h10l2-6H7M9 20h.01M17 20h.01"/></>,
    finance: <><path d="M4 20h16M6 17V9M10 17V5M14 17v-4M18 17V7"/></>,
    support: <><path d="M4 13v-2a8 8 0 0116 0v2M4 13h3v6H5a2 2 0 01-2-2v-2a2 2 0 011-2zM20 13h-3v6h2a2 2 0 002-2v-2a2 2 0 00-1-2zM17 19c0 2-2 2-5 2"/></>,
    feishu: <><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12h8M12 8v8"/></>,
    archive: <g strokeWidth="1.6"><rect x="3" y="4" width="18" height="4.6" rx="1" fill="#f7b500" stroke="#2b3445"/><path d="M5 8.6V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.6z" fill="#ffffff" stroke="#2b3445"/><rect x="10" y="12" width="4" height="2.2" rx="1.1" fill="#f7b500" stroke="#2b3445" strokeWidth="1.2"/></g>,
    'my-pallet': <g strokeWidth="1.6"><rect x="3" y="4" width="18" height="4.6" rx="1" fill="#38c1ae" stroke="#2b3445"/><path d="M5 8.6V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.6z" fill="#ffffff" stroke="#2b3445"/><path d="M12 16.8l-2.6-2.5a1.75 1.75 0 0 1 2.6-2.35 1.75 1.75 0 0 1 2.6 2.35z" fill="#f2635f" stroke="#2b3445" strokeWidth="1.2"/></g>,
    compliance: <><path d="M12 3l7 3v5c0 4.8-2.8 8.2-7 10-4.2-1.8-7-5.2-7-10V6z"/><path d="M9 12l2 2 4-5"/></>,
    ebay: <><path d="M4 9h16l-1 11H5zM7 9V7a5 5 0 0110 0v2"/><path d="M8 14h8M8 17h5"/></>,
    'ai-crossborder': <g strokeWidth="1.6"><circle cx="12" cy="12" r="8.6" fill="#38c1ae" stroke="#2b3445"/><path d="M3.4 12h17.2" stroke="#ffffff"/><path d="M12 3.4c2.3 2.4 3.6 5.3 3.6 8.6s-1.3 6.2-3.6 8.6c-2.3-2.4-3.6-5.3-3.6-8.6s1.3-6.2 3.6-8.6z" fill="none" stroke="#ffffff"/></g>,
    'ai-advisor': <g strokeWidth="1.6"><path d="M12 3a6 6 0 0 0-3.4 10.9c.7.5 1.2 1.3 1.4 2.1h4c.2-.8.7-1.6 1.4-2.1A6 6 0 0 0 12 3z" fill="#f7b500" stroke="#2b3445"/><path d="M9.8 18.5h4.4" stroke="#2b3445"/><path d="M10.6 21h2.8" stroke="#2b3445"/><path d="M12 7.5v3M10.5 9h3" stroke="#ffffff"/></g>,
    'ai-collect': <g strokeWidth="1.6"><circle cx="12" cy="12" r="8.6" fill="#f2635f" stroke="#2b3445"/><circle cx="12" cy="12" r="5.2" fill="#ffffff" stroke="#2b3445"/><circle cx="12" cy="12" r="2" fill="#f2635f" stroke="none"/><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4" stroke="#2b3445"/></g>,
    'ai-search-collect': <g strokeWidth="1.6"><circle cx="10.5" cy="10.5" r="7" fill="#4da3e8" stroke="#2b3445"/><circle cx="10.5" cy="10.5" r="3.4" fill="#ffffff" stroke="#2b3445" strokeWidth="1.2"/><path d="M15.6 15.6L20.2 20.2" stroke="#2b3445" strokeWidth="2.6" strokeLinecap="round"/></g>,
    'ai-art': <g strokeWidth="1.6"><path d="M12 2.8c-5.1 0-9.2 4.1-9.2 9.2s4.1 9.2 9.2 9.2c.9 0 1.6-.7 1.6-1.6 0-.4-.15-.8-.4-1.1-.28-.28-.42-.65-.42-1.1 0-.9.7-1.6 1.6-1.6h1.8c2.8 0 5-2.3 5-5.1 0-4.5-4.1-7.9-9.2-7.9z" fill="#4da3e8" stroke="#2b3445"/><circle cx="8" cy="10" r="1.3" fill="#f2635f" stroke="none"/><circle cx="12" cy="7" r="1.3" fill="#f7b500" stroke="none"/><circle cx="16" cy="10" r="1.3" fill="#38c1ae" stroke="none"/></g>,
    'ai-video': <g strokeWidth="1.6"><rect x="2.5" y="6.5" width="13" height="11" rx="2" fill="#f2635f" stroke="#2b3445"/><path d="M15.5 12l6-3.4v6.8z" fill="#f2635f" stroke="#2b3445"/><path d="M7.5 9.5l4.5 2.5-4.5 2.5z" fill="#ffffff" stroke="none"/></g>,
    'ai-tasks': <><path d="M9 4.5H7A2.5 2.5 0 004.5 7v12A2.5 2.5 0 007 21.5h10a2.5 2.5 0 002.5-2.5V7A2.5 2.5 0 0017 4.5h-2"/><rect x="9" y="2.5" width="6" height="4" rx="1.2"/><path d="M9 13.5l2.2 2.2 4.3-4.7"/></>,
    'ai-employee': <g strokeWidth="1.6"><circle cx="12" cy="7.6" r="3.6" fill="#f7b500" stroke="#2b3445"/><path d="M5.2 20.5v-.8a5.6 5.6 0 0 1 5.6-5.6h2.4a5.6 5.6 0 0 1 5.6 5.6v.8z" fill="#4da3e8" stroke="#2b3445"/></g>,
    'ai-planet': <g strokeWidth="1.6"><circle cx="12" cy="12" r="5" fill="#f7b500" stroke="#2b3445"/><path d="M3.6 15.2c4.6 1.6 11.6-.5 16.4-4.8" fill="none" stroke="#4da3e8" strokeWidth="2"/><circle cx="18.6" cy="6.2" r="1.6" fill="#f2635f" stroke="#2b3445"/></g>,
    'ai-hq': <g strokeWidth="1.6"><rect x="6.5" y="2.8" width="11" height="18.4" rx="1.2" fill="#4da3e8" stroke="#2b3445"/><rect x="9" y="6" width="2.4" height="2.2" rx=".5" fill="#ffffff" stroke="none"/><rect x="12.6" y="6" width="2.4" height="2.2" rx=".5" fill="#ffffff" stroke="none"/><rect x="9" y="10" width="2.4" height="2.2" rx=".5" fill="#ffffff" stroke="none"/><rect x="12.6" y="10" width="2.4" height="2.2" rx=".5" fill="#ffffff" stroke="none"/><rect x="9" y="14" width="2.4" height="2.2" rx=".5" fill="#ffffff" stroke="none"/><rect x="12.6" y="14" width="2.4" height="2.2" rx=".5" fill="#ffffff" stroke="none"/><rect x="10.4" y="17.6" width="3.2" height="3.6" fill="#f7b500" stroke="#2b3445" strokeWidth="1.2"/><path d="M3.5 21.2h17" stroke="#2b3445"/></g>,
    'cb-news': <g strokeWidth="1.6"><rect x="4.5" y="4" width="15" height="16" rx="1.5" fill="#ffffff" stroke="#2b3445"/><path d="M19.5 8h1a1 1 0 0 1 1 1v9.5a1.5 1.5 0 0 1-3 0" fill="#ffffff" stroke="#2b3445"/><rect x="7" y="7" width="6" height="4.5" rx="1" fill="#f2635f" stroke="none"/><path d="M15 8h2.5M15 10.5h2.5" stroke="#2b3445"/><path d="M7 14.5h10.5M7 17.5h7" stroke="#2b3445"/></g>,
    'ie-browser': <g strokeWidth="1.6"><rect x="3" y="5" width="18" height="14" rx="2" fill="#4da3e8" stroke="#2b3445"/><path d="M3 9.5h18" stroke="#2b3445"/><rect x="6" y="12.5" width="7" height="4" rx="1" fill="#ffffff" stroke="none"/><circle cx="16.8" cy="14.5" r="1.6" fill="#f7b500" stroke="none"/><circle cx="5.6" cy="7.3" r=".9" fill="#ffffff" stroke="none"/><circle cx="8.2" cy="7.3" r=".9" fill="#f2635f" stroke="none"/></g>
  }
  return <button type="button" className={active ? 'nav-active' : ''} onClick={onClick}><span className="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true">{iconPaths[icon]}</svg></span><span className="nav-label">{label}</span>{count ? <em>{count}</em> : null}</button>
}

function FeishuBotPage({ activeTask }: { activeTask: SelectionTask | null }) {
  const commands = [
    { command: '采集 Ozon 无线吸尘器 30', description: '在 Ozon 按关键词采集，最后的数字是目标数量' },
    { command: '采集 1688 无线吸尘器 30', description: '在 1688 采集并返回 AI 优选数量' },
    { command: '状态', description: '查询最近一个任务的状态和任务 ID' },
    { command: '帮助', description: '在飞书中查看机器人可用指令' }
  ]
  return <section className="feishu-page">
    <div className="feishu-overview">
      <div><small>FEISHU BOT</small><h2>用一条飞书指令驱动选品工作台</h2><p>机器人通过长连接接收指令，复用当前桌面应用的浏览器、采集器和本地数据库。</p></div>
      <div className="feishu-flow"><span>飞书指令</span><i>→</i><span>本地执行</span><i>→</i><span>结果回传</span></div>
    </div>
    <div className="feishu-grid">
      <article className="feishu-card command-card"><div className="feishu-card-title"><div><b>指令中心</b><small>在机器人单聊或群聊 @ 机器人后发送</small></div><span>4 条指令</span></div><div className="command-list">{commands.map(item=><div key={item.command}><code>{item.command}</code><p>{item.description}</p></div>)}</div></article>
      <article className="feishu-card"><div className="feishu-card-title"><div><b>运行状态</b><small>机器人与桌面端共用同一个任务执行器</small></div></div><div className="bot-status-row"><span className="bot-status-icon">✓</span><div><b>机器人代码已启用</b><small>启动桌面应用后自动建立飞书长连接</small></div></div><dl className="feishu-details"><div><dt>当前机制</dt><dd>单任务互斥</dd></div><div><dt>消息安全</dt><dd>消息 ID 去重</dd></div><div><dt>凭证保存</dt><dd>本地环境文件</dd></div><div><dt>最近任务</dt><dd>{activeTask?.name || '暂无任务'}</dd></div><div><dt>任务状态</dt><dd>{activeTask?.stage || '-'}</dd></div></dl></article>
      <article className="feishu-card setup-card"><div className="feishu-card-title"><div><b>飞书后台检查清单</b><small>完成并发布后，机器人才能正式收发消息</small></div></div><ol><li><span>1</span><div><b>开启机器人能力</b><small>在飞书开放平台的应用能力中启用机器人</small></div></li><li><span>2</span><div><b>选择长连接订阅</b><small>订阅 im.message.receive_v1，无需配置公网回调地址</small></div></li><li><span>3</span><div><b>申请消息权限</b><small>读取单聊或群聊 @ 消息，并允许应用身份发消息</small></div></li><li><span>4</span><div><b>设置可用范围并发布</b><small>将使用人加入可用范围，创建并发布应用版本</small></div></li></ol></article>
      <article className="feishu-card feedback-card"><div className="feishu-card-title"><div><b>反馈规则</b><small>任务执行过程中的飞书回复</small></div></div><div className="feedback-step"><span>→</span><div><b>已接收</b><small>回复平台、关键词和目标数量</small></div></div><div className="feedback-step success"><span>✓</span><div><b>任务完成</b><small>回复采集数量、AI 优选数量和任务 ID</small></div></div><div className="feedback-step failed"><span>!</span><div><b>任务失败</b><small>回复可读的失败原因，便于重试或处理登录问题</small></div></div><p className="feishu-note">注意：采集依赖本机浏览器会话，电脑和桌面应用需保持运行。</p></article>
    </div>
  </section>
}

function EmptyState({ title, description, action, onAction }: { title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span>◎</span><h2>{title}</h2><p>{description}</p>{action&&onAction&&<button className="primary" onClick={onAction}>{action}</button>}</div>
}

const supportedLanguages = ['中文 zh-CN','英语 en-US','俄语 ru-RU','西班牙语 es-ES','葡萄牙语 pt-BR','法语 fr-FR','德语 de-DE','意大利语 it-IT','波兰语 pl-PL','土耳其语 tr-TR','阿拉伯语 ar-SA','日语 ja-JP','韩语 ko-KR','泰语 th-TH','越南语 vi-VN','印尼语 id-ID']

function AiSupportFramework() {
  const conversationPanel = usePanelCollapse('support-conversations')
  return <section className="support-page">
    <div className="support-subnav"><button className="active">会话工作台</button><button>知识库</button><button>自动化</button><button>质检报表</button><button>渠道设置</button></div>
    <div className={`support-workspace${conversationPanel.collapsed?' side-collapsed':''}`}>
      {conversationPanel.collapsed?<PanelExpandRail panel={conversationPanel} label="客户会话"/>:<aside className="conversation-pane collapsible-aside"><PanelCollapseButton panel={conversationPanel}/><div className="pane-title"><div><b>客户会话</b><small>0 个待处理</small></div><button>筛选</button></div><input className="support-search" placeholder="搜索客户、订单号、会话" /><div className="queue-tabs"><button className="active">待处理</button><button>AI 处理中</button><button>待人工</button></div><div className="support-empty"><span>◌</span><b>尚未接入客服渠道</b><small>后续可连接 Ozon、邮件、网站聊天及其他跨境平台。</small></div></aside>}
      <main className="chat-pane"><div className="chat-header"><div><b>多语种 AI 客服</b><small>建议回复模式 · 人工确认后发送</small></div><span className="support-status">安全模式</span></div><div className="chat-onboarding"><div className="ai-orb">AI</div><h2>客服功能框架已就绪</h2><p>接入渠道后，客户原文会自动识别语言、生成中文工作译文，并以客户语言生成回复草稿。</p><div className="language-cloud">{supportedLanguages.map(language=><span key={language}>{language}</span>)}</div></div><div className="composer-disabled"><div>AI 建议回复将在这里生成</div><button disabled>发送回复</button></div></main>
      <aside className="context-pane"><div className="context-section"><b>客户与订单上下文</b><div className="context-row"><span>客户</span><em>待关联</em></div><div className="context-row"><span>销售订单</span><em>待关联</em></div><div className="context-row"><span>物流状态</span><em>待查询</em></div><div className="context-row"><span>原始语言</span><em>自动检测</em></div><div className="context-row"><span>回复语言</span><em>跟随客户</em></div></div><div className="context-section"><b>AI 处理边界</b><ul><li>查询订单、库存和物流</li><li>基于知识库建议回复</li><li>低置信度自动转人工</li><li>退款、取消、补发必须审批</li></ul></div><div className="context-section"><b>知识与审计</b><small>保存知识引用、模型版本、翻译记录、工具调用和人工修改，支持全程追溯。</small></div></aside>
    </div>
  </section>
}

function AmazonDataSourcePage({ onBack }: { onBack: () => void }) {
  const { profile } = useSession()
  const canEditOrg = hasPermission(profile, 'role.manage')
  const [settings, setSettings] = useState({ configured: false, site: 'US', pages: 1, maxSamples: 24, cacheHours: 24 })
  const [apiKey, setApiKey] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const refreshAmazonSettings=()=>{void window.desktop.aiEmployee.amazonDataSource.get().then(setSettings).catch(error => setStatus(error instanceof Error ? error.message : '读取配置失败'))}
  useEffect(() => { refreshAmazonSettings() }, [])
  usePageRefresh(refreshAmazonSettings)
  const save = async () => {
    setBusy(true); setStatus('')
    const key = apiKey.trim()
    try {
      const next = await window.desktop.aiEmployee.amazonDataSource.save({ apiKey: key, site: 'US', pages: settings.pages, maxSamples: settings.maxSamples, cacheHours: settings.cacheHours })
      if (canEditOrg && key) await runWithSessionRetry(token => updateOrgAiSettings({ OMKAR_API_KEY: key }).then(() => window.desktop.org.refreshAiSettings(token)))
      setSettings(next); setApiKey(''); setStatus(canEditOrg ? '配置已安全保存，全成员自动继承' : '配置已安全保存')
    } catch (error) { setStatus(error instanceof Error ? error.message : '保存失败') } finally { setBusy(false) }
  }
  const clear = async () => {
    setBusy(true)
    try {
      await window.desktop.aiEmployee.amazonDataSource.clear()
      if (canEditOrg) await runWithSessionRetry(token => updateOrgAiSettings({ OMKAR_API_KEY: '' }).then(() => window.desktop.org.refreshAiSettings(token)))
      setSettings(current => ({ ...current, configured: false })); setApiKey(''); setStatus('API Key 已清除')
    } catch (error) { setStatus(error instanceof Error ? error.message : '清除失败') } finally { setBusy(false) }
  }
  const test = async () => { setBusy(true); setStatus('正在测试连接…'); try { const result = await window.desktop.aiEmployee.amazonDataSource.test(); setStatus(result.ok ? `${result.message} · 返回 ${result.samples ?? 0} 条样本` : result.message) } catch (error) { setStatus(error instanceof Error ? error.message : '测试失败') } finally { setBusy(false) } }
  return <section className="content-page"><div className="page-toolbar"><div><b>Amazon 数据源配置</b><small>Amazon 市场数据抓取与接口配置</small></div><button type="button" onClick={onBack}>返回 大模型API Key</button></div><div className="content-page-grid"><article className="content-card"><h3>数据源与凭据</h3><label>数据源<select defaultValue="omkarcloud"><option value="omkarcloud">omkarcloud Amazon Scraper API</option><option disabled value="browser">内置 Amazon 浏览器抓取（备用）</option><option disabled value="auto">自动优先模式（下一阶段）</option></select></label><label>Amazon API Key<input type="password" value={apiKey} onChange={event => setApiKey(event.target.value)} placeholder={settings.configured ? '已配置，留空表示不修改' : '输入 API Key'} autoComplete="new-password" disabled={!canEditOrg} /></label><div className="content-actions"><button className="primary" disabled={busy || !canEditOrg || !apiKey.trim()} onClick={() => void save()}>保存配置</button><button disabled={busy || !settings.configured} onClick={() => void test()}>测试连接</button><button disabled={busy || !canEditOrg || !settings.configured} onClick={() => void clear()}>清除 Key</button></div><p className="content-note">{canEditOrg ? 'API Key 由桌面端安全存储并同步组织密文，全成员自动继承；不写入浏览器缓存、报告或普通日志。' : '组织级密钥由主帐号配置，成员自动继承。'}</p></article><article className="content-card"><h3>抓取参数</h3><label>Amazon站点<select value={settings.site} onChange={event => setSettings(current => ({ ...current, site: event.target.value }))}><option value="US">Amazon美国站（US）</option><option disabled value="UK">Amazon英国站（后续支持）</option><option disabled value="DE">Amazon德国站（后续支持）</option><option disabled value="JP">Amazon日本站（后续支持）</option></select></label><label>搜索页数<input type="number" min="1" max="2" value={settings.pages} onChange={event => setSettings(current => ({ ...current, pages: Number(event.target.value) }))} /></label><label>最大样本数<input type="number" min="1" max="48" value={settings.maxSamples} onChange={event => setSettings(current => ({ ...current, maxSamples: Number(event.target.value) }))} /></label><label>缓存时长（小时）<input type="number" min="1" max="168" value={settings.cacheHours} onChange={event => setSettings(current => ({ ...current, cacheHours: Number(event.target.value) }))} /></label></article><article className="content-card"><h3>当前状态</h3><p>凭据状态：{settings.configured ? '已配置' : '未配置'}</p><p>站点：Amazon美国站（US）</p><p>当前策略：omkarcloud API</p>{status && <p role="status">{status}</p>}</article></div></section>
}
