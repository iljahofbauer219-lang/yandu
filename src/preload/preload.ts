import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { BrowserBounds, BrowserState, BrowserTab, BrowserTranslationMode, BrowserTranslationStatus, BuiltInCollectorState, CandidateUpdateRequest, CandidateWorkspace, CollectionPreviewConfirmRequest, CollectionPreviewResult, CollectorPluginImportResult, ComparisonImportRequest, ComparisonPromotionRequest, ComparisonPromotionResult, ComparisonUpdateRequest, ComplianceAlert, ComplianceAlertStatus, ComplianceCategoryTemplate, ComplianceCategoryTemplateDraft, ComplianceCheckRequest, ComplianceCheckResult, ComplianceDocumentDraft, ComplianceDocumentRecord, ComplianceEnforcementCase, ComplianceEnforcementStatus, ComplianceKnowledgeWorkspace, ComplianceProductProfile, ComplianceProductProfileDraft, ComplianceReviewStatus, ComplianceRule, ComplianceRuleDraft, ComplianceSourceChangeDecision, ComplianceSourceChangeReviewResult, ComplianceTaskRecord, ComplianceTaskStatus, DelistedPalletItem, EbayAcceptanceBatch, EbayAcceptanceRunRequest, EbayBrowserPluginState, EbayCategoryWorkspace, EbayCollectionImportResult, EbayConfigurationStatus, EbayContentOptimizationRecord, EbayContentOptimizationRecordInput, EbayContentOptimizationRequest, EbayContentOptimizationResult, EbayContentTranslationRequest, EbayContentTranslationResult, EbayDeliveryCountry, EbayDeliveryCountryResult, EbayDirectoryProductSyncCheckpoint, EbayDirectoryProductSyncProgress, EbayDirectoryProductSyncRequest, EbayDirectoryProductSyncResult, EbayImageCandidateReview, EbayImageCandidateReviewRequest, EbayImageGroundingPlan, EbayImageGroundingRequest, EbayImageRoleSuggestionRequest, EbayImageRoleSuggestionResult, EbayImageStage, EbayImageVisualInspectionReport, EbayImageVisualReviewInput, EbayListing, EbayLocalProduct, EbayLocalProductMedia, EbayLocalProductMediaUploadInput, EbayLocalProductSnapshot, EbayLocalProductUpdateInput, EbayLoginResult, EbayMarketResearchDecisionRequest, EbayMarketResearchRequest, EbayMarketResearchSnapshot, EbayOptimizationDraft, EbayOptimizationDraftInput, EbayOptimizationExportInput, EbayOptimizationExportResult, EbayPlatformCategoryOption, EbayProductSyncRun, EbayPublishComplianceValidation, EbayPublishTask, EbayReportImportResult, EbayStageFactCard, EbayStageGroundingRequest, EbayStageModelRecommendation, EbayStageStoryboardCard, EbayStageStoryboardRequest, EbayStore, EbaySyncResult, EbayTitleOptimizationRequest, EbayTitleOptimizationResult, EbayTitleStageDraft, EbayTitleStageDraftInput, EbayVideoStudioConfiguration, EbayVideoStudioProgress, EbayVideoStudioProject, EbayVideoStudioRequest, EliminatedProductRecord, EliminateRequest, ImageGenerationRequest, ImageGenerationResult, ImageMarketingTranslationRequest, ImageMarketingTranslationResult, ImageModelConnection, ImportedProductSource, InboundErpIntakeInput, InboundProcessingItem, InboundSnapshot, MarketplaceAccountProfile, MarketplaceCredentialInput, MarketplaceCredentialStatus, MarketplaceMediaAsset, MarketplaceMediaAssetType, MarketplacePlatformCode, MarketplacePlatformProfile, MarketplacePublishAudit, MarketplacePublishDraft, MarketplacePublishDraftUpdate, MarketplaceSelectionProduct, NetworkStrategy, PalletWarehouseItem, Platform, RealShiftRequest, RealShiftResult, SelectionDecision, SelectionImportRequest, SelectionTaskDraft, SupplyActivationResult, SupplyProductDownload, SupplyWarehouseProduct, TaskProgress, WorkflowCounts, WorkflowHistoryExport, WorkflowMigrationResult } from '../shared/contracts'
import type { ComplianceBatchRecheckResult, EbayImageInspectionReport } from '../shared/contracts'
import type { CollectedSupplyProduct, SelectionTask } from '../shared/contracts'
import type { SharedCandidateView } from '@sourcing/candidate-domain/workspace'
import type { EbayMarketingFacts } from '../shared/ebayImageCategoryPlan'
import type { EbayVideoCapabilityVerificationRequest } from '../shared/contracts'
import type { EbayShortlistItem } from '../shared/ebayResearch'
import type { EbayBusinessPolicyKind, EbayLocalListingRequirements, EbayLocalRevisionPreparationResult, EbayStoreBusinessPolicy } from '../shared/contracts'
import type { EbayItemSpecificsSection } from '../shared/ebayItemSpecificsModel'
import type { EbayTitleDecision, EbayTitleDecisionInput } from '../shared/contracts'
import type { EbayTitleFactsPreview } from '../shared/contracts'
import type { EbayListingSyncState } from '../shared/contracts'
import type { ImagePackageTextExtractionRequest, ImagePackageTextExtractionResult, LinduoChatModelView, LinduoMemberTierView, LinduoModelTierView, UserLinduoExceptionView } from '../shared/contracts'
import type { AdvisorApprovalDecision, AdvisorChatEvent, AdvisorChatRequest, AdvisorIncomingDocument, AdvisorIncomingImage, AdvisorPersonalizationSettings, AdvisorRemoteSession } from '../shared/advisor'
import type { AiEmployeeAskRequest, AiEmployeeChatModelProfile, AiEmployeePickResult } from '../shared/aiEmployee'
import type { ExtractedProductInfo } from '../shared/selectionExtract'
import type { InboundCategorySuggestion } from '../shared/inboundCategorySuggestion'
import type { AmazonDataSourceSearchResult, AmazonListingEvidence, AmazonMarketSample, AmazonReviewEvidence, AmazonSearchIntent } from '../shared/amazonScraper'
import type { KbAgentKey, KbDocsView, KbListView, KbView } from '../shared/knowledge'
import type { GuardianRetryRequest, GuardianRetryResult, GuardianRunEvent, GuardianRunLog, GuardianSkill, GuardianSkillInput, GuardianState } from '../shared/kbGuardian'
import type { GigaPageExpiredNotice } from '../shared/gigaSession'
import type { DevRuleAppendResult, DevRuleDocument, DevRuleOptimizeResult, DevRuleSectionSaveResult } from '../shared/devRules'

contextBridge.exposeInMainWorld('desktop', {
  platform: ipcRenderer.sendSync('app:platform') as string,
  // Electron 32+ 移除了 File.path，渲染器取本地路径必须经 preload 调 webUtils
  file: {
    getPathForFile: (file: File): string => webUtils.getPathForFile(file)
  },
  windowControls: {
    minimize: (): Promise<void> => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: (): Promise<boolean> => ipcRenderer.invoke('window:maximize-toggle'),
    close: (): Promise<void> => ipcRenderer.invoke('window:close'),
    isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window:is-maximized'),
    onMaximized: (callback: (maximized: boolean) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) => callback(maximized)
      ipcRenderer.on('window:maximized', listener)
      return () => ipcRenderer.removeListener('window:maximized', listener)
    }
  },
  system: {
    openVpnPanel: (): Promise<void> => ipcRenderer.invoke('system:open-vpn-panel'),
    openExternal: (url: string): Promise<void> => ipcRenderer.invoke('system:open-external', url),
    watchSkillStatus: (): Promise<{ checks: Record<string, boolean>; root: string; version: string }> => ipcRenderer.invoke('watch-skill:status'),
    watchSkillPickVideo: (): Promise<string | null> => ipcRenderer.invoke('watch-skill:pick-video'),
    watchSkillDownloadYoutube: (url:string): Promise<string> => ipcRenderer.invoke('watch-skill:download-youtube',url),
    watchSkillAnalyze: (videoPath: string): Promise<{ id:string; videoPath:string; createdAt:string; status:'COMPLETED'|'FAILED'; report:string; framePaths:string[]; error?:string }> => ipcRenderer.invoke('watch-skill:analyze', videoPath),
    watchSkillTasks: (): Promise<Array<{ id:string; videoPath:string; createdAt:string; status:'COMPLETED'|'FAILED'; report:string; framePaths:string[]; error?:string }>> => ipcRenderer.invoke('watch-skill:tasks')
    ,resource2SkillStatus: (): Promise<{sourceReady:boolean;officialRuntimeReady:boolean;python311Ready:boolean;adapterReady:boolean;domains:string[];note:string}> => ipcRenderer.invoke('resource2skill:status')
    ,resource2SkillDrafts: (): Promise<Array<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}>> => ipcRenderer.invoke('resource2skill:drafts')
    ,resource2SkillGenerate: (taskId:string,domain:string): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}> => ipcRenderer.invoke('resource2skill:generate',taskId,domain)
    ,resource2SkillModelSettings: (): Promise<{configured:boolean;baseUrl:string}> => ipcRenderer.invoke('resource2skill:model-settings')
    ,resource2SkillModelSettingsSave: (input:{apiKey:string;baseUrl:string}): Promise<{configured:boolean;baseUrl:string}> => ipcRenderer.invoke('resource2skill:model-settings-save',input)
    ,resource2SkillModelSettingsClear: (): Promise<{configured:boolean}> => ipcRenderer.invoke('resource2skill:model-settings-clear')
    ,resource2SkillOfficialAnalyze: (input:{url:string;domain:string}): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}> => ipcRenderer.invoke('resource2skill:official-analyze',input)
    ,resource2SkillTextDistill: (input:{reportPath:string;domain:string;sourceUrl?:string}): Promise<{analysis:string;domain:string;sourceUrl:string;reportPath:string}> => ipcRenderer.invoke('resource2skill:text-distill',input)
    ,resource2SkillDistillWatch: (input:{taskId:string;domain:string}): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}> => ipcRenderer.invoke('resource2skill:distill-watch',input)
    ,resource2SkillSave: (input:{id:string;name:string;content:string}): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string;filePath:string}> => ipcRenderer.invoke('resource2skill:save',input)
  },
  serverConfig: {
    get: (): Promise<string> => ipcRenderer.invoke('server-config:get'),
    set: (url: string): Promise<string> => ipcRenderer.invoke('server-config:set', url)
  },
  devRules: {
    read: (pageKey: string, accessToken: string): Promise<DevRuleDocument> => ipcRenderer.invoke('dev-rules:read', pageKey, accessToken),
    saveSection: (pageKey: string, sectionIndex: number, heading: string, body: string, accessToken: string): Promise<DevRuleSectionSaveResult> => ipcRenderer.invoke('dev-rules:save-section', pageKey, sectionIndex, heading, body, accessToken),
    append: (pageKey: string, title: string, body: string, accessToken: string): Promise<DevRuleAppendResult> => ipcRenderer.invoke('dev-rules:append', pageKey, title, body, accessToken),
    optimize: (draft: string, accessToken: string): Promise<DevRuleOptimizeResult> => ipcRenderer.invoke('dev-rules:optimize', draft, accessToken)
  },
  appInfo: {
    buildStamp: (): Promise<{ version: string; builtAt: string; installedVersion: string; installedBuiltAt: string; hot: boolean } | null> => ipcRenderer.invoke('app:build-stamp'),
    checkUpdate: (): Promise<{ current: string; latest: string; isLatest: boolean; error: string }> => ipcRenderer.invoke('app:check-update'),
    checkUpdateNow: (): Promise<{ current: string; latest: string; isLatest: boolean; error: string }> => ipcRenderer.invoke('app:check-update-now'),
    openDownload: (): Promise<boolean> => ipcRenderer.invoke('app:open-download'),
    installUpdate: (): Promise<boolean> => ipcRenderer.invoke('app:install-update'),
    publicIp: (): Promise<{ ip: string; country: string; org: string; isVpn: boolean } | null> => ipcRenderer.invoke('app:public-ip'),
    onUpdateStatus: (callback: (status: { phase: 'downloading' | 'downloaded' | 'error'; version: string; percent?: number; message?: string }) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: { phase: 'downloading' | 'downloaded' | 'error'; version: string; percent?: number; message?: string }) => callback(status)
      ipcRenderer.on('app:update-status', listener)
      return () => ipcRenderer.removeListener('app:update-status', listener)
    }
  },
  llmKeys: {
    list: (): Promise<Array<{ id: string; configured: boolean; maskedKey: string }>> => ipcRenderer.invoke('llm-keys:list'),
    save: (id: string, value: string): Promise<{ ok: boolean; error?: string }> => ipcRenderer.invoke('llm-keys:save', { id, value }),
    test: (id: string): Promise<{ ok: boolean; latencyMs?: number; error?: string }> => ipcRenderer.invoke('llm-keys:test', { id }),
    restart: (): Promise<void> => ipcRenderer.invoke('llm-keys:restart')
  },
  linduoLogin: {
    getStatus: (accessToken: string): Promise<{
      loggedIn: boolean; username: string | null; expiresAt: string | null; lastUsedAt: string | null; expiresInSeconds: number | null
    }> => ipcRenderer.invoke('linduo-login:status', accessToken),
    login: (accessToken: string, username: string, password: string): Promise<{ ok: true; expiresAt: string | null }> =>
      ipcRenderer.invoke('linduo-login:login', accessToken, username, password),
    logout: (accessToken: string): Promise<{ ok: true }> => ipcRenderer.invoke('linduo-login:logout', accessToken),
    listPricing: (accessToken: string): Promise<{
      items: Array<{
        modelId: string; vendor: string; inputPrice: number | null; outputPrice: number | null; cachePrice: number | null
        currency: 'USD'; billingType: string; pricePerUnit: number | null; unitLabel: string | null
        fetchedAt: string; stale: boolean
      }>
      refreshedAt: string | null
      allStale: boolean
    }> => ipcRenderer.invoke('linduo-pricing:list', accessToken),
    refreshPricing: (accessToken: string, credentials?: { username: string; password: string }): Promise<{
      ok: boolean; count: number; refreshedAt: string; durationMs: number; fromFallback?: boolean; error?: string
    }> => ipcRenderer.invoke('linduo-pricing:refresh', accessToken, credentials)
  },
  linduoChat: {
    listChatModels: (accessToken: string): Promise<LinduoChatModelView[]> =>
      ipcRenderer.invoke('linduo-chat-models:list', accessToken),
    listAllChatModels: (accessToken: string): Promise<LinduoChatModelView[]> =>
      ipcRenderer.invoke('linduo-chat-models:list-all', accessToken),
    setChatModelEnabled: (accessToken: string, id: string, enabled: boolean): Promise<LinduoChatModelView> =>
      ipcRenderer.invoke('linduo-chat-models:set-enabled', accessToken, id, enabled),
    listExceptions: (accessToken: string): Promise<Array<UserLinduoExceptionView & { userName: string }>> =>
      ipcRenderer.invoke('linduo-exceptions:list', accessToken),
    setException: (accessToken: string, userId: string, modelId: string, kind: 'GRANT' | 'REVOKE'): Promise<{ userId: string; modelId: string; kind: 'GRANT' | 'REVOKE'; grantedBy: string; grantedAt: string }> =>
      ipcRenderer.invoke('linduo-exceptions:set', accessToken, userId, modelId, kind),
    revokeException: (accessToken: string, userId: string, modelId: string): Promise<{ ok: true }> =>
      ipcRenderer.invoke('linduo-exceptions:revoke', accessToken, userId, modelId),
    listTiers: (accessToken: string): Promise<LinduoModelTierView[]> =>
      ipcRenderer.invoke('linduo-tiers:list', accessToken),
    getTierModels: (accessToken: string, tierId: string): Promise<{ tier: LinduoModelTierView; models: LinduoChatModelView[] }> =>
      ipcRenderer.invoke('linduo-tiers:get-models', accessToken, tierId),
    setTierModels: (accessToken: string, tierId: string, modelIds: string[]): Promise<LinduoModelTierView> =>
      ipcRenderer.invoke('linduo-tiers:set-models', accessToken, tierId, modelIds),
    getMemberTierAndExceptions: (accessToken: string, memberId: string): Promise<LinduoMemberTierView> =>
      ipcRenderer.invoke('linduo-members:get-tier-and-exceptions', accessToken, memberId),
    setMemberTier: (accessToken: string, memberId: string, tierId: string | null): Promise<LinduoMemberTierView> =>
      ipcRenderer.invoke('linduo-members:set-tier', accessToken, memberId, tierId),
    getMyTierAndExceptions: (accessToken: string): Promise<LinduoMemberTierView> =>
      ipcRenderer.invoke('linduo-me:get-tier-and-exceptions', accessToken),
    getPreferredModel: (accessToken: string): Promise<{ modelId: string | null }> =>
      ipcRenderer.invoke('linduo-preferred:get', accessToken),
    setPreferredModel: (accessToken: string, modelId: string | null): Promise<{ modelId: string | null }> =>
      ipcRenderer.invoke('linduo-preferred:set', accessToken, modelId)
  },
  kb: {
    list: (): Promise<KbListView> => ipcRenderer.invoke('kb:list'),
    createCustom: (request: { name: string; description: string }): Promise<KbView> => ipcRenderer.invoke('kb:create-custom', request),
    ensureAgent: (agentKey: KbAgentKey): Promise<KbView> => ipcRenderer.invoke('kb:ensure-agent', agentKey),
    remove: (kbId: string): Promise<void> => ipcRenderer.invoke('kb:delete', kbId),
    docs: (kbId: string): Promise<KbDocsView> => ipcRenderer.invoke('kb:docs', kbId),
    upload: (request: { kbId: string; filePaths: string[]; category?: string }): Promise<string[]> => ipcRenderer.invoke('kb:upload', request),
    createCategory: (request: { kbId: string; name: string; parent?: string }): Promise<void> => ipcRenderer.invoke('kb:category-create', request),
    renameCategory: (request: { kbId: string; oldName: string; newName: string }): Promise<void> => ipcRenderer.invoke('kb:category-rename', request),
    deleteCategory: (request: { kbId: string; name: string }): Promise<void> => ipcRenderer.invoke('kb:category-delete', request),
    assignDocs: (request: { kbId: string; docIds: string[]; category: string | null }): Promise<void> => ipcRenderer.invoke('kb:doc-assign', request),
    parse: (request: { kbId: string; docIds: string[] }): Promise<void> => ipcRenderer.invoke('kb:parse', request),
    stopParse: (request: { kbId: string; docIds: string[] }): Promise<void> => ipcRenderer.invoke('kb:stop-parse', request),
    deleteDocs: (request: { kbId: string; docIds: string[] }): Promise<void> => ipcRenderer.invoke('kb:delete-docs', request)
  },
  kbGuardian: {
    state: (): Promise<GuardianState> => ipcRenderer.invoke('kbGuardian:list-skills'),
    create: (input: GuardianSkillInput): Promise<GuardianSkill> => ipcRenderer.invoke('kbGuardian:create-skill', input),
    update: (id: string, input: GuardianSkillInput): Promise<GuardianSkill> => ipcRenderer.invoke('kbGuardian:update-skill', id, input),
    remove: (id: string): Promise<void> => ipcRenderer.invoke('kbGuardian:delete-skill', id),
    runNow: (id: string): Promise<{ queued: boolean; reason?: string }> => ipcRenderer.invoke('kbGuardian:run-now', id),
    logs: (skillId?: string): Promise<GuardianRunLog[]> => ipcRenderer.invoke('kbGuardian:list-logs', skillId),
    pickDir: (): Promise<string | null> => ipcRenderer.invoke('kbGuardian:pick-dir'),
    // J 阶段新增：按 logId 重试该次运行中所有失败的文件
    retryFailed: (request: GuardianRetryRequest): Promise<GuardianRetryResult> => ipcRenderer.invoke('kbGuardian:retry-failed', request),
    // J 阶段新增：按 logId 拉取单条日志详情
    getLogDetail: (logId: string): Promise<GuardianRunLog | null> => ipcRenderer.invoke('kbGuardian:get-log-detail', { logId }),
    onRunEvent: (callback: (event: GuardianRunEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, event: GuardianRunEvent) => callback(event)
      ipcRenderer.on('kbGuardian:run-event', listener)
      return () => ipcRenderer.removeListener('kbGuardian:run-event', listener)
    }
  },
  aiEmployee: {
    ask: (request: AiEmployeeAskRequest & { requestId?: string }): Promise<{ ok: boolean; content: string }> => ipcRenderer.invoke('ai-employee:ask', request),
    // 三件套护栏 #2：渲染端主动取消进行中的 ask（命中主进程 activeChats 并 abort 上游 fetch）
    cancelAsk: (requestId: string): Promise<boolean> => ipcRenderer.invoke('ai-employee:cancel-ask', requestId),
    // P2 阶段:订阅执行步骤事件
    onEvent: (callback: (event: import('../shared/executionEvent').ExecutionEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: import('../shared/executionEvent').ExecutionEvent) => callback(payload)
      ipcRenderer.on('ai-employee:event', listener)
      return () => ipcRenderer.removeListener('ai-employee:event', listener)
    },
    models: (position?: string): Promise<AiEmployeeChatModelProfile[]> => ipcRenderer.invoke('ai-employee:chat-models', position),
    pickAttachments: (): Promise<AiEmployeePickResult> => ipcRenderer.invoke('ai-employee:pick-attachments'),
    materializeMarkdownReport: (content: string): Promise<{ content: string; materialized: boolean }> => ipcRenderer.invoke('ai-employee:materialize-markdown-report', content),
    browserShow: (bounds: BrowserBounds): Promise<void> => ipcRenderer.invoke('ai-employee:browser:show', bounds),
    browserHide: (): Promise<void> => ipcRenderer.invoke('ai-employee:browser:hide'),
    browserNavigate: (url: string): Promise<void> => ipcRenderer.invoke('ai-employee:browser:navigate', url),
    browserBack: (): Promise<void> => ipcRenderer.invoke('ai-employee:browser:back'),
    browserForward: (): Promise<void> => ipcRenderer.invoke('ai-employee:browser:forward'),
    browserReload: (): Promise<void> => ipcRenderer.invoke('ai-employee:browser:reload'),
    browserUrl: (): Promise<string> => ipcRenderer.invoke('ai-employee:browser:url'),
    extractCurrent: (): Promise<{ ok: boolean; info?: ExtractedProductInfo; prompt?: string; message?: string }> => ipcRenderer.invoke('ai-employee:extract-current'),
    cnyUsdRate: (): Promise<{ usdPerCny: number; fetchedAt: string; source: string } | null> => ipcRenderer.invoke('ai-employee:cny-usd-rate'),
    amazonResolve: (keyword: string): Promise<{ asin: string; title: string } | null> => ipcRenderer.invoke('ai-employee:amazon-resolve', keyword),
        amazonMarketStats: (keyword: string): Promise<AmazonMarketSample[] | null> => ipcRenderer.invoke('ai-employee:amazon-market-stats', keyword),
    amazonListingEvidence: (asins: string[]): Promise<AmazonListingEvidence[]> => ipcRenderer.invoke('ai-employee:amazon-listing-evidence', asins),
    amazonReviewEvidence: (asins: string[]): Promise<AmazonReviewEvidence[]> => ipcRenderer.invoke('ai-employee:amazon-review-evidence', asins),
    deriveAmazonKeywords: (intent: AmazonSearchIntent): Promise<string[]> => ipcRenderer.invoke('ai-employee:derive-amazon-keywords', intent),
    inferEvidence: (input: unknown): Promise<unknown> => ipcRenderer.invoke('ai-employee:infer-evidence', input),
    amazonDataSource: {
      get: (): Promise<{ configured: boolean; site: string; pages: number; maxSamples: number; cacheHours: number }> => ipcRenderer.invoke('amazon-data-source:get'),
      save: (input: { apiKey?: string; site: string; pages: number; maxSamples: number; cacheHours: number }): Promise<{ configured: boolean; site: string; pages: number; maxSamples: number; cacheHours: number }> => ipcRenderer.invoke('amazon-data-source:save', input),
      clear: (): Promise<void> => ipcRenderer.invoke('amazon-data-source:clear'),
      test: (): Promise<{ ok: boolean; message: string; samples?: number }> => ipcRenderer.invoke('amazon-data-source:test'),
      search: (keyword: string): Promise<AmazonDataSourceSearchResult> => ipcRenderer.invoke('amazon-data-source:search', keyword)
    },
    exportDocument: (request: { title: string; roleName: string; createdAt: number; messages: Array<{ role: 'user' | 'assistant'; content: string }>; format: 'word' | 'pdf' | 'markdown' }): Promise<{ canceled: boolean; filePath?: string }> => ipcRenderer.invoke('ai-employee:export-document', request),
    exportWordReport: (request: { title: string; markdown: string; roleName?: string }): Promise<{ canceled: boolean; filePath?: string; byteSize?: number; error?: string }> => ipcRenderer.invoke('ai-employee:export-word-report', request),
    sampleLibrary: {
      list: (): Promise<{ ok: boolean; samples?: Array<{
        letter: 'A' | 'B' | 'C' | 'D'
        decision: '✅ 建议入场' | '⚠️ 有条件谨慎入场' | '❌ 不建议入场' | '❓ 数据不足，不能判定'
        title: string
        subtitle: string
        reason: string
        keyMetrics: { baseMargin: number | null; downsideProfit: number | null; directCount: number | null; coveragePercent: number | null }
        markdownFile: string
        docxFile: string
        markdownSize: number
        docxSize: number
        failedGates: string[]
        markdownPath: string
        docxPath: string
        artifactDir?: string
        content?: string
        markdownError?: string
      }>; error?: string }> => ipcRenderer.invoke('ai-sample-library:list'),
      openDocx: (request: { filePath: string }): Promise<{ ok: boolean; filePath?: string; error?: string }> => ipcRenderer.invoke('ai-sample-library:open-docx', request)
    },
    sampleLibraryKb: {
      describe: (): Promise<{ agentName: string; agentRole: string; kbName: string; description: string; categoryRoot: string }> => ipcRenderer.invoke('sample-library-kb:describe'),
      preview: (): Promise<{
        kb: KbView
        plan: Array<{
          name: string
          filePath: string
          category: string
          meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number }
        }>
        summary: {
          agentKey: KbAgentKey
          kbName: string
          description: string
          categoryRoot: string
          totalDocs: number
          totalBytes: number
          byCategory: Record<string, number>
        }
      }> => ipcRenderer.invoke('sample-library-kb:preview'),
      ingest: (options?: { parse?: boolean }): Promise<{
        kbId: string
        plan: Array<{ name: string; filePath: string; category: string; meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number } }>
        uploaded: Array<{ name: string; filePath: string; category: string; meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number } }>
        skipped: Array<{ name: string; filePath: string; category: string; meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number } }>
        parsed: string[]
        errors: Array<{ file: string; error: string }>
        durationMs: number
      }> => ipcRenderer.invoke('sample-library-kb:ingest', options ?? {}),
      // I.2 阶段新增：报告样例库 → 守卫自动同步（预置技能）
      launch: (): Promise<{
        present: boolean
        skill: GuardianSkill | null
        ranNow: boolean
        runNowReason?: string
      }> => ipcRenderer.invoke('sample-library-kb:guardian-launch'),
      guardianStatus: (): Promise<{ present: boolean; skill: GuardianSkill | null; state: GuardianState }> => ipcRenderer.invoke('sample-library-kb:guardian-status')
    },
    exportListing: (request: { title: string; format: 'word' | 'markdown' | 'csv'; material: string; packages: Array<{ siteLabel: string; languageCode: string; conclusion: string; content: string }> }): Promise<{ canceled: boolean; filePath?: string }> => ipcRenderer.invoke('listing:export', request),
    onBrowserUrl: (callback: (url: string) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, url: string) => callback(url)
      ipcRenderer.on('ai-employee:browser:url', listener)
      return () => ipcRenderer.removeListener('ai-employee:browser:url', listener)
    },
    onBrowserLoading: (callback: (loading: boolean) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, loading: boolean) => callback(loading)
      ipcRenderer.on('ai-employee:browser:loading', listener)
      return () => ipcRenderer.removeListener('ai-employee:browser:loading', listener)
    }
  },
  browser: {
    show: (platform: Platform, tabId?: string | null) => ipcRenderer.invoke('browser:show', platform, tabId ?? undefined),
    hide: () => ipcRenderer.invoke('browser:hide'),
    setModalSuppressed: (token: string, suppressed: boolean) => ipcRenderer.invoke('browser:set-modal-suppressed', token, suppressed),
    setBounds: (bounds: BrowserBounds) => ipcRenderer.invoke('browser:bounds', bounds),
    navigate: (platform: Platform, url: string) => ipcRenderer.invoke('browser:navigate', platform, url),
    back: (platform: Platform) => ipcRenderer.invoke('browser:back', platform),
    forward: (platform: Platform) => ipcRenderer.invoke('browser:forward', platform),
    reload: (platform: Platform) => ipcRenderer.invoke('browser:reload', platform),
    getState: (platform: Platform) => ipcRenderer.invoke('browser:state:get', platform),
    activateSupply: (platformCode: '1688' | 'GIGACLOUD'): Promise<SupplyActivationResult> => ipcRenderer.invoke('browser:supply:activate', platformCode),
    ensureSupplyLogin: (): Promise<SupplyActivationResult> => ipcRenderer.invoke('browser:supply:ensure-login'),
    openSupply: (platformCode: '1688' | 'GIGACLOUD', url: string): Promise<string> => ipcRenderer.invoke('browser:supply:open', platformCode, url),
    openTab: (platform: Platform, url: string, title?: string, group?: string) => ipcRenderer.invoke('browser:open-tab', platform, url, title, group),
    ensureDefaultNav: () => ipcRenderer.invoke('browser:ensure-default-nav'),
    newTab: (platform?: 'ie' | 'web', group?: string) => ipcRenderer.invoke('browser:new-tab', platform, group),
    switchTab: (tabId: string) => ipcRenderer.invoke('browser:switch-tab', tabId),
    closeTab: (tabId: string) => ipcRenderer.invoke('browser:close-tab', tabId),
    create1688SearchUrl: (keyword: string): Promise<string> => ipcRenderer.invoke('browser:1688-search-url', keyword),
    translate: (mode: BrowserTranslationMode): Promise<BrowserTranslationStatus> => ipcRenderer.invoke('browser:translate', mode),
    restoreTranslation: (): Promise<void> => ipcRenderer.invoke('browser:translation:restore'),
    startCollector: (): Promise<BuiltInCollectorState> => ipcRenderer.invoke('browser:collector:start'),
    syncServerCollected: (urls: string[]): Promise<void> => ipcRenderer.invoke('browser:collector:sync-server-collected', urls),
    collectorState: (): Promise<BuiltInCollectorState> => ipcRenderer.invoke('browser:collector:list'),
    removeCollectorProduct: (url: string): Promise<BuiltInCollectorState> => ipcRenderer.invoke('browser:collector:remove', url),
    cancelCollector: (): Promise<void> => ipcRenderer.invoke('browser:collector:cancel'),
    confirmCollector: (orgId: string, accessToken: string): Promise<CollectorPluginImportResult> => ipcRenderer.invoke('browser:collector:confirm', orgId, accessToken),
    startEbayPlugin: (): Promise<EbayBrowserPluginState> => ipcRenderer.invoke('browser:ebay-plugin:start'),
    ebayPluginState: (): Promise<EbayBrowserPluginState> => ipcRenderer.invoke('browser:ebay-plugin:state'),
    removeEbayPluginProduct: (url:string): Promise<EbayBrowserPluginState> => ipcRenderer.invoke('browser:ebay-plugin:remove',url),
    clearEbayPluginProducts: (): Promise<EbayBrowserPluginState> => ipcRenderer.invoke('browser:ebay-plugin:clear'),
    stopEbayPlugin: (): Promise<void> => ipcRenderer.invoke('browser:ebay-plugin:stop'),
    setEbayDeliveryCountry: (country: EbayDeliveryCountry): Promise<EbayDeliveryCountryResult> => ipcRenderer.invoke('browser:ebay-delivery-country:set', country),
    getEbayDeliveryLanguage: (): Promise<string|null> => ipcRenderer.invoke('browser:ebay-delivery-language:get'),
    onTabs: (callback: (tabs: BrowserTab[]) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, tabs: BrowserTab[]) => callback(tabs)
      ipcRenderer.on('browser:tabs', listener)
      return () => ipcRenderer.removeListener('browser:tabs', listener)
    },
    onState: (callback: (state: BrowserState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: BrowserState) => callback(state)
      ipcRenderer.on('browser:state', listener)
      return () => ipcRenderer.removeListener('browser:state', listener)
    },
    onGigaPageExpired: (callback: (notice: GigaPageExpiredNotice) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, notice: GigaPageExpiredNotice) => callback(notice)
      ipcRenderer.on('browser:giga-page-expired', listener)
      return () => ipcRenderer.removeListener('browser:giga-page-expired', listener)
    }
  },
  erp: {
    injectCollector: (supplier: { id: string; code: string; name: string; domains: string[] }, crawlRules: Record<string, unknown>): Promise<{ active: boolean; injectedViews: number }> => ipcRenderer.invoke('erp:inject-collector', supplier, crawlRules),
    drainOutbox: (): Promise<{ active: boolean; supplierId: string; items: any[] }> => ipcRenderer.invoke('erp:drain-outbox'),
    syncStates: (states: Array<{ id: string; state: string }>): Promise<void> => ipcRenderer.invoke('erp:sync-states', states),
    collectorState: (): Promise<{ active: boolean; supplier: { id: string; code: string; name: string; domains: string[] } | null }> => ipcRenderer.invoke('erp:collector-state'),
    stopCollector: (): Promise<void> => ipcRenderer.invoke('erp:stop-collector')
  },
  tasks: {
    latest: () => ipcRenderer.invoke('task:latest'),
    create: (task: SelectionTaskDraft) => ipcRenderer.invoke('task:create', task),
    start: (taskId: string) => ipcRenderer.invoke('task:start', taskId),
    preview: (taskId: string): Promise<CollectionPreviewResult> => ipcRenderer.invoke('task:preview', taskId),
    confirmPreview: (request: CollectionPreviewConfirmRequest) => ipcRenderer.invoke('task:confirm-preview', request),
    onProgress: (callback: (progress: TaskProgress) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, progress: TaskProgress) => callback(progress)
      ipcRenderer.on('task:progress', listener)
      return () => ipcRenderer.removeListener('task:progress', listener)
    }
  },
  candidates: {
    list: (orgId: string, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:list', orgId, accessToken),
    sync: (orgId: string, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:sync', orgId, accessToken),
    retry: (orgId: string, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:retry', orgId, accessToken),
    enqueue: (request: { orgId: string; task: SelectionTask; products: CollectedSupplyProduct[] }, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:enqueue', request, accessToken),
    delete: (request: CandidateUpdateRequest & { orgId: string }, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:delete', request, accessToken),
    restore: (request: CandidateUpdateRequest & { orgId: string }, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:restore', request, accessToken),
    purge: (request: CandidateUpdateRequest & { orgId: string }, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:purge', request, accessToken),
    reread: (request: { orgId: string; platformCode: string; url: string }, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:reread', request, accessToken),
    excludedKeys: (orgId: string, accessToken: string): Promise<string[]> => ipcRenderer.invoke('candidate:excluded-keys', orgId, accessToken)
  },
  selections: {
    list: (orgId: string, accessToken: string) => ipcRenderer.invoke('selection:list', orgId, accessToken),
    import: (orgId: string, request: SelectionImportRequest, accessToken: string) => ipcRenderer.invoke('selection:import', orgId, request, accessToken),
    decide: (orgId: string, id: string, decision: SelectionDecision, accessToken: string) => ipcRenderer.invoke('selection:decide', orgId, id, decision, accessToken),
    categorize: (orgId: string, id: string, category: string, subcategory: string, tertiaryCategory: string, accessToken: string) => ipcRenderer.invoke('selection:categorize', orgId, id, category, subcategory, tertiaryCategory, accessToken),
    returnToCandidates: (orgId: string, id: string, accessToken: string): Promise<void> => ipcRenderer.invoke('selection:return-to-candidates', orgId, id, accessToken)
  },
  eliminations: {
    list: (orgId: string, accessToken: string): Promise<EliminatedProductRecord[]> => ipcRenderer.invoke('elimination:list', orgId, accessToken),
    eliminate: (orgId: string, input: EliminateRequest, accessToken: string): Promise<EliminatedProductRecord> => ipcRenderer.invoke('elimination:eliminate', orgId, input, accessToken),
    reenable: (orgId: string, id: string, accessToken: string): Promise<EliminatedProductRecord> => ipcRenderer.invoke('elimination:reenable', orgId, id, accessToken),
    delete: (orgId: string, ids: string[], accessToken: string): Promise<EliminatedProductRecord[]> => ipcRenderer.invoke('elimination:delete', orgId, ids, accessToken),
    getSetting: (key: string): Promise<string> => ipcRenderer.invoke('elimination:settings:get', key),
    setSetting: (key: string, value: string): Promise<string> => ipcRenderer.invoke('elimination:settings:set', key, value)
  },
  comparisons: {
    list: (orgId: string, accessToken: string) => ipcRenderer.invoke('comparison:list', orgId, accessToken),
    import: (orgId: string, request: ComparisonImportRequest, accessToken: string) => ipcRenderer.invoke('comparison:import', orgId, request, accessToken),
    update: (orgId: string, request: ComparisonUpdateRequest, accessToken: string) => ipcRenderer.invoke('comparison:update', orgId, request, accessToken),
    promote: (orgId: string, request: ComparisonPromotionRequest, accessToken: string): Promise<ComparisonPromotionResult> => ipcRenderer.invoke('comparison:promote', orgId, request, accessToken)
  },
  workflow: {
    counts: (): Promise<WorkflowCounts> => ipcRenderer.invoke('workflow:counts'),
    exportLocalHistory: (): Promise<WorkflowHistoryExport> => ipcRenderer.invoke('workflow:export-local-history'),
    migrateHistory: (orgId: string, accessToken: string, history: WorkflowHistoryExport, dryRun: boolean): Promise<WorkflowMigrationResult> => ipcRenderer.invoke('workflow:migrate-history', orgId, accessToken, history, dryRun)
  },
  compliance: {
    workspace: ():Promise<ComplianceKnowledgeWorkspace> => ipcRenderer.invoke('compliance:workspace'),
    saveRule: (draft:ComplianceRuleDraft):Promise<ComplianceRule> => ipcRenderer.invoke('compliance:rule:save',draft),
    setRuleStatus: (ruleId:string,status:ComplianceReviewStatus):Promise<ComplianceRule> => ipcRenderer.invoke('compliance:rule:status',ruleId,status),
    syncRecalls: (sourceId:string):Promise<{imported:number;workspace:ComplianceKnowledgeWorkspace}> => ipcRenderer.invoke('compliance:recalls:sync',sourceId),
    syncSource: (sourceId:string):Promise<{workspace:ComplianceKnowledgeWorkspace;imported?:number;changed?:boolean;versionsCreated?:number}> => ipcRenderer.invoke('compliance:source:sync',sourceId),
    check: (request:ComplianceCheckRequest):Promise<ComplianceCheckResult> => ipcRenderer.invoke('compliance:check',request),
    latestCheck: (productId:string):Promise<ComplianceCheckResult|undefined> => ipcRenderer.invoke('compliance:check:latest',productId),
    reviewCheck: (checkId:string,reviewedBy:string,note:string):Promise<ComplianceCheckResult> => ipcRenderer.invoke('compliance:check:review',checkId,reviewedBy,note),
    saveProfile: (draft:ComplianceProductProfileDraft):Promise<ComplianceProductProfile> => ipcRenderer.invoke('compliance:profile:save',draft),
    chooseDocument: ():Promise<{fileName:string;filePath:string}|undefined> => ipcRenderer.invoke('compliance:document:choose'),
    saveDocument: (draft:ComplianceDocumentDraft):Promise<ComplianceDocumentRecord> => ipcRenderer.invoke('compliance:document:save',draft),
    saveTemplate: (draft:ComplianceCategoryTemplateDraft):Promise<ComplianceCategoryTemplate> => ipcRenderer.invoke('compliance:template:save',draft),
    updateTask: (taskId:string,status:ComplianceTaskStatus,assignee:string,resolution:string):Promise<ComplianceTaskRecord> => ipcRenderer.invoke('compliance:task:update',taskId,status,assignee,resolution),
    updateAlert: (alertId:string,status:ComplianceAlertStatus,note:string):Promise<ComplianceAlert> => ipcRenderer.invoke('compliance:alert:update',alertId,status,note),
    updateEnforcementCase: (caseId:string,status:ComplianceEnforcementStatus,assignee:string,resolution:string):Promise<ComplianceEnforcementCase> => ipcRenderer.invoke('compliance:enforcement:update',caseId,status,assignee,resolution),
    reviewSourceChange: (changeId:string,decision:ComplianceSourceChangeDecision,reviewedBy:string,note:string):Promise<ComplianceSourceChangeReviewResult> => ipcRenderer.invoke('compliance:source-change:review',changeId,decision,reviewedBy,note),
    exportPermit: (permitId:string):Promise<{canceled:boolean;filePath?:string}> => ipcRenderer.invoke('compliance:permit:export',permitId),
    exportEvidence: ():Promise<{canceled:boolean;filePath?:string}> => ipcRenderer.invoke('compliance:evidence:export'),
    recheckProfiles: (platform='ALL',country='ALL'):Promise<ComplianceBatchRecheckResult> => ipcRenderer.invoke('compliance:profiles:recheck',platform,country)
  },
  member: {
    announce: (label: string): Promise<boolean> => ipcRenderer.invoke('member:announce', label)
  },
  warehouses: {
    list: (orgId: string, accessToken: string): Promise<SupplyWarehouseProduct[]> => ipcRenderer.invoke('warehouse:list', orgId, accessToken),
    listDelisted: (orgId: string, accessToken: string): Promise<SupplyWarehouseProduct[]> => ipcRenderer.invoke('warehouse:list-delisted', orgId, accessToken),
    delistedPallet: (): Promise<DelistedPalletItem[]> => ipcRenderer.invoke('warehouse:delisted-pallet'),
    delist: (orgId: string, id: string, reason: string, accessToken: string): Promise<SupplyWarehouseProduct> => ipcRenderer.invoke('warehouse:delist', orgId, id, reason, accessToken),
    restore: (orgId: string, id: string, accessToken: string): Promise<SupplyWarehouseProduct> => ipcRenderer.invoke('warehouse:restore', orgId, id, accessToken),
    setRegion: (orgId: string, id: string, region: string, accessToken: string): Promise<SupplyWarehouseProduct> => ipcRenderer.invoke('warehouse:set-region', orgId, id, region, accessToken),
    copyPallet: (orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('warehouse:copy-pallet', orgId, id, accessToken),
    deleteProduct: (id: string, accessToken: string): Promise<SupplyWarehouseProduct[]> => ipcRenderer.invoke('warehouse:delete-product', id, accessToken),
    returnPreferred: (orgId: string, id: string, accessToken: string): Promise<SupplyWarehouseProduct> => ipcRenderer.invoke('warehouse:return-preferred', orgId, id, accessToken),
    download: (orgId: string, warehouseProductId: string, accessToken: string): Promise<SupplyProductDownload> => ipcRenderer.invoke('warehouse:download', orgId, warehouseProductId, accessToken),
    downloads: (accessToken?: string): Promise<SupplyProductDownload[]> => ipcRenderer.invoke('warehouse:download-list', accessToken),
    openDownload: (warehouseProductId: string): Promise<boolean> => ipcRenderer.invoke('warehouse:open-download', warehouseProductId)
  },
  pallet: {
    list: (orgId?: string, accessToken?: string): Promise<PalletWarehouseItem[]> => ipcRenderer.invoke('pallet:list', orgId, accessToken),
    remove: (ids: string[], accessToken: string): Promise<PalletWarehouseItem[]> => ipcRenderer.invoke('pallet:remove', ids, accessToken),
    coreTerms: (orgId: string, warehouseProductId: string, accessToken: string): Promise<{ item: { warehouseProductId: string; coreTermZh: string; coreTermEn: string }; reason: string }> => ipcRenderer.invoke('pallet:core-terms', orgId, warehouseProductId, accessToken),
    saveCoreTerms: (orgId: string, payload: { warehouseProductId: string; coreTermZh: string; coreTermEn: string }, accessToken: string): Promise<{ warehouseProductId: string; coreTermZh: string; coreTermEn: string }> => ipcRenderer.invoke('pallet:core-terms:save', orgId, payload, accessToken),
    translateCoreTerm: (zh: string): Promise<{ en: string; reason: string }> => ipcRenderer.invoke('pallet:core-terms:translate', zh),
    autoClassify: (orgId: string, payload: { warehouseProductId: string; sourceCategory?: string; tree: { categories: { name: string; children: string[] }[]; tertiary: Record<string, { name: string }[]> } }, accessToken: string): Promise<{ suggestion: InboundCategorySuggestion | null; reason: string; coreTermZh: string; coreTermEn: string }> => ipcRenderer.invoke('pallet:auto-classify', orgId, payload, accessToken)
  },
  org: {
    refreshAiSettings: (accessToken: string): Promise<{ ok: boolean }> => ipcRenderer.invoke('org:refresh-ai-settings', accessToken),
    migrateLocalAiSettings: (accessToken: string, dryRun: boolean): Promise<{ keys: string[]; masked?: Record<string, string>; ok?: boolean }> => ipcRenderer.invoke('org:migrate-local-ai-settings', accessToken, dryRun)
  },
  myPallet: {
    list: (accessToken?: string): Promise<PalletWarehouseItem[]> => ipcRenderer.invoke('my-pallet:list', accessToken),
    ids: (accessToken?: string): Promise<string[]> => ipcRenderer.invoke('my-pallet:ids', accessToken),
    add: (warehouseProductIds: string[], accessToken?: string): Promise<PalletWarehouseItem[]> => ipcRenderer.invoke('my-pallet:add', warehouseProductIds, accessToken),
    remove: (warehouseProductIds: string[], accessToken?: string): Promise<PalletWarehouseItem[]> => ipcRenderer.invoke('my-pallet:remove', warehouseProductIds, accessToken),
    sendToEbay: (storeId: string | undefined, warehouseProductId: string): Promise<EbayLocalProduct> => ipcRenderer.invoke('my-pallet:send-to-ebay', storeId, warehouseProductId)
  },
  inbound: {
    list: (orgId: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:list', orgId, accessToken),
    erpIntake: (orgId: string, rows: InboundErpIntakeInput[], accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('erp:intake', orgId, rows, accessToken),
    reedit: (orgId: string, id: string, snapshot: InboundSnapshot, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:reedit', orgId, id, snapshot, accessToken),
    confirm: (orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:confirm', orgId, id, accessToken),
    reject: (orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:reject', orgId, id, accessToken),
    reopen: (orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:reopen', orgId, id, accessToken),
    return: (orgId: string, warehouseProductId: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:return', orgId, warehouseProductId, accessToken)
  },
  marketplaceSelections: {
    list: (marketplaceCode: MarketplacePlatformCode): Promise<MarketplaceSelectionProduct[]> => ipcRenderer.invoke('marketplace-selection:list', marketplaceCode),
    import: (marketplaceCode: MarketplacePlatformCode, supplyProductId: string): Promise<MarketplaceSelectionProduct> => ipcRenderer.invoke('marketplace-selection:import', marketplaceCode, supplyProductId)
  },
  marketplaceMedia: {
    list: (marketplaceSelectionId: string): Promise<MarketplaceMediaAsset[]> => ipcRenderer.invoke('marketplace-media:list',marketplaceSelectionId),
    save: (marketplaceSelectionId: string, assetType: MarketplaceMediaAssetType, imageUrl: string, localPath = '', selected = false): Promise<MarketplaceMediaAsset> => ipcRenderer.invoke('marketplace-media:save',marketplaceSelectionId,assetType,imageUrl,localPath,selected),
    select: (id: string): Promise<MarketplaceMediaAsset> => ipcRenderer.invoke('marketplace-media:select',id)
  },
  marketplacePublish: {
    list: (marketplaceCode: MarketplacePlatformCode): Promise<MarketplacePublishDraft[]> => ipcRenderer.invoke('marketplace-publish:list',marketplaceCode),
    create: (marketplaceSelectionId: string, storeId = ''): Promise<MarketplacePublishDraft> => ipcRenderer.invoke('marketplace-publish:create',marketplaceSelectionId,storeId),
    update: (request: MarketplacePublishDraftUpdate, action: string): Promise<MarketplacePublishDraft> => ipcRenderer.invoke('marketplace-publish:update',request,action),
    audits: (marketplaceCode: MarketplacePlatformCode): Promise<MarketplacePublishAudit[]> => ipcRenderer.invoke('marketplace-publish:audits',marketplaceCode)
  },
  ebay: {
    status: ():Promise<EbayConfigurationStatus> => ipcRenderer.invoke('ebay:status'),
    stores: (workspace?:string):Promise<EbayStore[]> => ipcRenderer.invoke('ebay:stores:list',workspace),
    createStore: (name:string,username:string,password:string,marketplaceId='EBAY_US',workspace='ebay'):Promise<EbayStore> => ipcRenderer.invoke('ebay:stores:create',name,username,password,marketplaceId,workspace),
    removeStore: (storeId:string):Promise<boolean> => ipcRenderer.invoke('ebay:stores:remove',storeId),
    research: {
      collect: (items:Array<Omit<import('../shared/ebayResearch').ResearchCollectedItem,'id'|'collectedAt'>>):Promise<import('../shared/ebayResearch').ResearchCollectedItem[]> => ipcRenderer.invoke('ebay:research:collect',items),
      collectedList: ():Promise<import('../shared/ebayResearch').ResearchCollectedItem[]> => ipcRenderer.invoke('ebay:research:collected:list')
    },
    shortlist: {
      add: (items:Array<Omit<EbayShortlistItem,'id'|'addedAt'>>):Promise<EbayShortlistItem[]> => ipcRenderer.invoke('ebay:shortlist:add',items),
      remove: (id:string):Promise<boolean> => ipcRenderer.invoke('ebay:shortlist:remove',id),
      list: ():Promise<EbayShortlistItem[]> => ipcRenderer.invoke('ebay:shortlist:list')
    },
    authorize: (storeId:string):Promise<EbayStore> => ipcRenderer.invoke('ebay:authorize',storeId),
    openSellerHub: (storeId:string):Promise<string> => ipcRenderer.invoke('ebay:seller-hub:open',storeId),
    newBrowserTab: (storeId:string):Promise<string> => ipcRenderer.invoke('ebay:browser-tab:new',storeId),
    openProduct: (storeId:string,url:string,title:string):Promise<string> => ipcRenderer.invoke('ebay:product:open',storeId,url,title),
    ensureLogin: (storeId:string):Promise<EbayLoginResult> => ipcRenderer.invoke('ebay:login:ensure',storeId),
    importReport: (storeId:string):Promise<EbayReportImportResult|null> => ipcRenderer.invoke('ebay:report:import',storeId),
    listings: (storeId?:string):Promise<EbayListing[]> => ipcRenderer.invoke('ebay:listings:list',storeId),
    localProducts: (storeId?:string):Promise<EbayLocalProduct[]> => ipcRenderer.invoke('ebay:local-products:list',storeId),
    setLocalCategory: (localProductId:string, categoryId:string, categoryName:string):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:set-category',localProductId,categoryId,categoryName),
    setLocalProductMeta: (localProductId:string, meta:{titleZh?:string;titleZhAt?:string;draftQuantity?:number|null;draftQuantityAt?:string}):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:set-meta',localProductId,meta),
    readDraftQuantity: (storeId:string, listingId?:string, title?:string):Promise<{quantity:number|null;at:string;url:string}> => ipcRenderer.invoke('ebay:local-products:draft-quantity',storeId,listingId,title),
    draftQuantityBackground: (storeId:string, listingId?:string, title?:string):Promise<{quantity:number|null;at:string;url:string}> => ipcRenderer.invoke('ebay:local-products:draft-quantity-background',storeId,listingId,title),
    schedulerPutConfig: (storeId:string, publishMap:unknown, plan:unknown, fixedPreset:unknown):Promise<boolean> => ipcRenderer.invoke('ebay:scheduler:put-config',storeId,publishMap,plan,fixedPreset),
    schedulerGetConfig: (storeId:string):Promise<{publishMap:string;plan:string;fixedPreset:string}|null> => ipcRenderer.invoke('ebay:scheduler:get-config',storeId),
    onSchedulerChanged: (callback:(payload:{storeId:string;map:Record<string,unknown>})=>void) => {
      const listener=(_event:Electron.IpcRendererEvent,payload:{storeId:string;map:Record<string,unknown>})=>callback(payload)
      ipcRenderer.on('ebay:scheduler:changed',listener)
      return ()=>ipcRenderer.removeListener('ebay:scheduler:changed',listener)
    },
    onSchedulerProductsChanged: (callback:(payload:{storeId:string})=>void) => {
      const listener=(_event:Electron.IpcRendererEvent,payload:{storeId:string})=>callback(payload)
      ipcRenderer.on('ebay:scheduler:products-changed',listener)
      return ()=>ipcRenderer.removeListener('ebay:scheduler:products-changed',listener)
    },
    setLocalPlatformCategory: (localProductId:string, categoryId:string, categoryName:string):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:set-platform-category',localProductId,categoryId,categoryName),
    platformCategories: (storeId:string, query:string):Promise<EbayPlatformCategoryOption[]> => ipcRenderer.invoke('ebay:local-products:platform-categories',storeId,query),
    autoClassifyLocal: (localProductId:string):Promise<{product:EbayLocalProduct;engine:'rule'|'llm'|'none';categoryId:string|null;categoryName:string;reason:string}> => ipcRenderer.invoke('ebay:local-products:auto-classify',localProductId),
    localCoreTerms: (localProductId:string):Promise<{product:EbayLocalProduct;reason:string}> => ipcRenderer.invoke('ebay:local-products:core-terms',localProductId),
    retryLocalMedia: (localProductId:string):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:retry-media',localProductId),
    suggestResearchQuery: (title:string,categoryName:string):Promise<{query:string|null;reason:string}> => ipcRenderer.invoke('ebay:research-query:suggest',{title,categoryName}),
    localProductSnapshots: (localProductId:string):Promise<EbayLocalProductSnapshot[]> => ipcRenderer.invoke('ebay:local-products:snapshots',localProductId),
    downloadLocalProduct: (storeId:string,listingId:string):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:download',storeId,listingId),
    readProductByUrl: (storeId:string,url:string):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:product:read-url',storeId,url),
    updateLocalProduct: (localProductId:string,changes:EbayLocalProductUpdateInput):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:update',localProductId,changes),
    seedLocalProductFromPremium: (storeId:string,draft:EbayOptimizationDraft,draftId:string):Promise<EbayLocalProduct> => ipcRenderer.invoke('ebay:local-products:seed-from-premium',storeId,draft,draftId),
    localProductMediaData: (localProductId:string,mediaId:string):Promise<string> => ipcRenderer.invoke('ebay:local-products:media-data',localProductId,mediaId),
    addLocalProductMedia: (localProductId:string,input:EbayLocalProductMediaUploadInput):Promise<EbayLocalProductMedia> => ipcRenderer.invoke('ebay:local-products:media-add',localProductId,input),
    downloadLocalProductMedia: (localProductId:string,urls:string[]):Promise<{media:EbayLocalProductMedia[];failures:string[]}> => ipcRenderer.invoke('ebay:local-products:media-download',localProductId,urls),
    inspectLocalProductImages: (localProductId:string):Promise<EbayImageVisualInspectionReport> => ipcRenderer.invoke('ebay:local-products:inspect-visual',localProductId),
    inspectFinalImages: (imageUrls:string[]):Promise<EbayImageInspectionReport> => ipcRenderer.invoke('ebay:images:inspect-final',imageUrls),
    removeUnrecoverableImages: (imageUrls:string[]):Promise<{drafts:number;products:number;removed:string[]}> => ipcRenderer.invoke('ebay:images:remove-unrecoverable',imageUrls),
    localProductImageVisualReport: (localProductId:string):Promise<EbayImageVisualInspectionReport|null> => ipcRenderer.invoke('ebay:local-products:visual-report',localProductId),
    reviewLocalProductImageRule: (input:EbayImageVisualReviewInput):Promise<EbayImageVisualInspectionReport> => ipcRenderer.invoke('ebay:local-products:visual-review',input),
    localProductRequirements: (storeId:string,listingId:string,title:string,categoryId='',productId=''):Promise<EbayLocalListingRequirements> => ipcRenderer.invoke('ebay:local-products:requirements',storeId,listingId,title,categoryId,productId),
    localProductSpecificsSection: (productId:string):Promise<{section:EbayItemSpecificsSection;sourceUrl:string;readAt:string}|null> => ipcRenderer.invoke('ebay:local-products:specifics-section',productId),
    categorySpecificsSection: (storeId:string,categoryKey:string):Promise<{section:EbayItemSpecificsSection;sourceUrl:string;readAt:string}|null> => ipcRenderer.invoke('ebay:category-specifics:get',storeId,categoryKey),
    businessPolicies: (storeId:string,kind?:EbayBusinessPolicyKind):Promise<EbayStoreBusinessPolicy[]> => ipcRenderer.invoke('ebay:business-policies:list',storeId,kind),
    prepareLocalProductRevision: (localProductId:string):Promise<EbayLocalRevisionPreparationResult> => ipcRenderer.invoke('ebay:local-products:prepare-revision',localProductId),
    fillCurrentTab: (localProductId:string, mode:'auto'|'fixed', preset?:unknown):Promise<{url:string;mode:string;filledFields:string[];skippedFields:string[];warnings:string[];inferredFields:string[];filledAt:string}> => ipcRenderer.invoke('ebay:fill-current-tab',localProductId,mode,preset),
    fitmentPlan: (localProductId:string):Promise<import('../shared/ebayFitmentPlan').EbayFitmentPlan|null> => ipcRenderer.invoke('ebay:fitment:plan',localProductId),
    applyFitment: (localProductId:string, plan:import('../shared/ebayFitmentPlan').EbayFitmentPlan):Promise<{status:'APPLIED'|'SKIPPED';reason:string;selectedTrims:string[];url:string;warnings?:string[]}> => ipcRenderer.invoke('ebay:fitment:apply',localProductId,plan),
    fitmentSection: (localProductId:string):Promise<{plan:import('../shared/ebayFitmentPlan').EbayFitmentPlan;applied:string[];sourceUrl:string;readAt:string}|null> => ipcRenderer.invoke('ebay:fitment:get',localProductId),
    saveCurrentDraft: (localProductId?:string):Promise<{status:'SAVED'|'FAILED';url:string;message:string;savedAt:string;draftId:string;draftUrl:string}> => ipcRenderer.invoke('ebay:save-current-draft',localProductId),
    draftRows: (storeId:string):Promise<{rows:Array<{draftId:string;title:string;quantity:number|null;href:string;updatedText:string;order:number}>;pageOk:boolean;reason:string;url:string}> => ipcRenderer.invoke('ebay:draft-rows',storeId),
    findActiveListingIdByTitle: (title:string):Promise<{itemId:string;draftId?:string;url:string}> => ipcRenderer.invoke('ebay:find-active-listing-by-title',title),
    readCurrentDraftTitle: ():Promise<{title:string;url:string}> => ipcRenderer.invoke('ebay:read-current-draft-title'),
    publishCurrentListing: (localProductId?:string):Promise<{status:'PUBLISHED'|'FAILED';url:string;message:string;publishedAt:string;itemId:string}> => ipcRenderer.invoke('ebay:publish-current-listing',localProductId),
    readCurrentEbaySettings: (storeId:string):Promise<{paymentPolicy:{current:string;options:Array<{id:string;text:string}>};shippingPolicy:{current:string;options:Array<{id:string;text:string}>};returnPolicy:{current:string;options:Array<{id:string;text:string}>};itemLocation:string;postalCode:string}> => ipcRenderer.invoke('ebay:read-current-settings',storeId),
    specificsLlmSuggestions: (input:{title:string;descriptionText:string;slots:Array<{name:string;control:string;options:string[];maxLength:number}>}):Promise<Array<{name:string;value:string}>> => ipcRenderer.invoke('ebay:specifics-llm',input),
    removeLocalProduct: (localProductId:string):Promise<boolean> => ipcRenderer.invoke('ebay:local-products:remove',localProductId),
    removeLocalProductFromStage: (localProductId:string):Promise<boolean> => ipcRenderer.invoke('ebay:local-products:remove-from-stage',localProductId),
    pushEbayCloudSession: (session:{accessToken?:string;orgId?:string;scopeKey?:string;isOwner?:boolean;userId?:string}):void => { ipcRenderer.send('ebay:cloud-session',session) },
    cloudSyncStatus: ():Promise<{online:boolean;lastSyncAt:string|null;message:string;offlineCacheMessage:string;warnings:string[]}> => ipcRenderer.invoke('ebay:cloud-sync:status'),
    listingSyncStates: (storeId:string):Promise<EbayListingSyncState[]> => ipcRenderer.invoke('ebay:listing-sync-states:list',storeId),
    saveListingSyncState: (input:{storeId:string;listingId:string;imageSimplified?:unknown;profitAssumptions?:unknown;baseUpdatedAt?:string}):Promise<EbayListingSyncState> => ipcRenderer.invoke('ebay:listing-sync-states:save',input),
    migratePublished: (storeId:string, localProductId:string, itemId:string):Promise<{migrated:boolean;title:string;itemId:string}> => ipcRenderer.invoke('ebay:local-products:migrate-published',storeId,localProductId,itemId),
    verifyPublishDrafts: (storeId:string):Promise<import('../shared/ebayDraftDedup').EbayVerifiedPublishDraft[]> => ipcRenderer.invoke('ebay:local-products:verify-publish-drafts',storeId),
    orphanPublishDrafts: (storeId:string):Promise<import('../shared/ebayOrphanDrafts').OrphanPublishDraft[]> => ipcRenderer.invoke('ebay:local-products:orphan-publish-drafts',storeId),
    reconcilePublished: (storeId:string,excludeIds?:string[]):Promise<Array<{localProductId:string;title:string;itemId:string}>> => ipcRenderer.invoke('ebay:local-products:reconcile-published',storeId,excludeIds),
    removeLocalListing: (storeId:string,listingId:string):Promise<boolean> => ipcRenderer.invoke('ebay:listings:remove-local',storeId,listingId),
    updateListingCategory: (storeId:string,listingId:string,categoryId:string):Promise<EbayListing> => ipcRenderer.invoke('ebay:listings:category:update',storeId,listingId,categoryId),
    syncListingDetails: (storeId:string,listingId:string):Promise<EbayListing> => ipcRenderer.invoke('ebay:listings:details:sync',storeId,listingId),
    marketResearch: (storeId:string,listingId:string):Promise<EbayMarketResearchSnapshot|undefined> => ipcRenderer.invoke('ebay:market-research:get',storeId,listingId),
    marketResearchHistory: (storeId:string,listingId:string):Promise<EbayMarketResearchSnapshot[]> => ipcRenderer.invoke('ebay:market-research:history',storeId,listingId),
    openMarketResearch: (request:EbayMarketResearchRequest):Promise<string> => ipcRenderer.invoke('ebay:market-research:open',request),
    runMarketResearch: (request:EbayMarketResearchRequest):Promise<EbayMarketResearchSnapshot> => ipcRenderer.invoke('ebay:market-research:run',request),
    decideMarketResearch: (request:EbayMarketResearchDecisionRequest):Promise<EbayMarketResearchSnapshot> => ipcRenderer.invoke('ebay:market-research:decide',request),
    translateMarketResearchTerms: (storeId:string,listingId:string,terms:string[]):Promise<{translations:Record<string,string>;snapshot?:EbayMarketResearchSnapshot;failed?:boolean;error?:string;unavailable?:string[]}> => ipcRenderer.invoke('ebay:market-research:translate',storeId,listingId,terms),
    marketResearchBackfillReport: ():Promise<{at:string;items:Array<{listingId:string;title:string;status:'FILLED'|'SKIPPED'|'FAILED';message?:string}>}|null> => ipcRenderer.invoke('ebay:market-research:backfill-report'),
    translateMarketResearchGloss: (storeId:string,listingId:string,terms:string[]):Promise<{translations:Record<string,string>;failed?:boolean;error?:string;unavailable?:string[]}> => ipcRenderer.invoke('ebay:market-research:gloss',storeId,listingId,terms),
    titleDecision: (storeId:string,listingId:string):Promise<EbayTitleDecision|undefined> => ipcRenderer.invoke('ebay:title-decision:get',storeId,listingId),
    confirmTitleDecision: (input:EbayTitleDecisionInput,accessToken?:string):Promise<EbayTitleDecision> => ipcRenderer.invoke('ebay:title-decision:confirm',input,accessToken),
    sync: (storeId:string):Promise<EbaySyncResult> => ipcRenderer.invoke('ebay:sync',storeId),
    uploadLedger: (storeId:string):Promise<import('../shared/ebayLibrarySyncScope').EbayUploadLedgerRecord[]> => ipcRenderer.invoke('ebay:upload-ledger:list',storeId),
    scanActiveSkuMap: (storeId:string):Promise<{complete:boolean;reason:string;rows:import('../shared/ebayActiveSkuScan').EbayActiveSkuRow[];expectedTotal:number|null}> => ipcRenderer.invoke('ebay:sku-scan:active-map',storeId),
    cleanupNonAppListings: (storeId:string, input:{confirmPhrase:string;expectedRemoveCount:number;activeSkuRows:Array<{listingId:string;sku:string}>;skuScanComplete:boolean}):Promise<{keepCount:number;removeCount:number;cloudDeleted:number;localDeleted:number}> => ipcRenderer.invoke('ebay:listings:cleanup-non-app',storeId,input),
    categoryWorkspace: (storeId:string):Promise<EbayCategoryWorkspace> => ipcRenderer.invoke('ebay:categories:get',storeId),
    syncCategories: (storeId:string):Promise<EbayCategoryWorkspace> => ipcRenderer.invoke('ebay:categories:sync',storeId),
    productSyncRuns: (storeId:string):Promise<EbayProductSyncRun[]> => ipcRenderer.invoke('ebay:product-sync-runs:list',storeId),
    pendingDirectorySync: (storeId:string):Promise<EbayDirectoryProductSyncCheckpoint|undefined> => ipcRenderer.invoke('ebay:category-products:pending',storeId),
    controlDirectorySync: (storeId:string,action:'PAUSE'|'RESUME'|'CANCEL'):Promise<{taskId:string;status:string}> => ipcRenderer.invoke('ebay:category-products:control',storeId,action),
    onDirectorySyncProgress: (callback:(progress:EbayDirectoryProductSyncProgress)=>void) => { const listener=(_event:Electron.IpcRendererEvent,progress:EbayDirectoryProductSyncProgress)=>callback(progress);ipcRenderer.on('ebay:directory-sync:progress',listener);return()=>ipcRenderer.removeListener('ebay:directory-sync:progress',listener) },
    syncDirectoryProducts: (request:EbayDirectoryProductSyncRequest):Promise<EbayDirectoryProductSyncResult> => ipcRenderer.invoke('ebay:category-products:sync',request),
    confirmCollection: (storeId:string):Promise<EbayCollectionImportResult> => ipcRenderer.invoke('ebay:collection:confirm',storeId),
    optimizeTitle: (request:EbayTitleOptimizationRequest):Promise<EbayTitleOptimizationResult> => ipcRenderer.invoke('ebay:optimize:title',request),
    optimizeTitleFromFacts: (request:EbayTitleOptimizationRequest,accessToken?:string):Promise<EbayTitleOptimizationResult> => ipcRenderer.invoke('ebay:optimize:title-from-facts',request,accessToken),
    titleFactsPreview: (input:{storeId?:string;listingId:string},accessToken?:string):Promise<EbayTitleFactsPreview> => ipcRenderer.invoke('ebay:title:facts-preview',input,accessToken),
    titleStageDrafts: (storeId:string,listingId:string):Promise<EbayTitleStageDraft[]> => ipcRenderer.invoke('ebay:title-stage-draft:list',storeId,listingId),
    saveTitleStageDraft: (input:EbayTitleStageDraftInput):Promise<EbayTitleStageDraft> => ipcRenderer.invoke('ebay:title-stage-draft:save',input),
    optimizeContent: (request:EbayContentOptimizationRequest, accessToken?:string):Promise<EbayContentOptimizationResult> => ipcRenderer.invoke('ebay:optimize:content',request,accessToken||''),
    contentOptimization: (storeId:string,listingId:string):Promise<EbayContentOptimizationRecord|undefined> => ipcRenderer.invoke('ebay:content-optimization:get',storeId,listingId),
    saveContentOptimization: (input:EbayContentOptimizationRecordInput):Promise<EbayContentOptimizationRecord> => ipcRenderer.invoke('ebay:content-optimization:save',input),
    translateContent: (request:EbayContentTranslationRequest):Promise<EbayContentTranslationResult> => ipcRenderer.invoke('ebay:translate:content',request),
    exportOptimization: (input:EbayOptimizationExportInput):Promise<EbayOptimizationExportResult|null> => ipcRenderer.invoke('ebay:optimization:export',input),
    optimizationDrafts: (storeId?:string):Promise<EbayOptimizationDraft[]> => ipcRenderer.invoke('ebay:optimization-drafts:list',storeId),
    saveOptimizationDraft: (input:EbayOptimizationDraftInput, accessToken?:string):Promise<EbayOptimizationDraft> => ipcRenderer.invoke('ebay:optimization-drafts:save',input,accessToken),
    validateOptimizationDraft: (draftId:string):Promise<EbayPublishComplianceValidation> => ipcRenderer.invoke('ebay:optimization-drafts:validate',draftId),
    publishTasks: (storeId?:string):Promise<EbayPublishTask[]> => ipcRenderer.invoke('ebay:publish-tasks:list',storeId),
    preparePublishTask: (draftId:string):Promise<EbayPublishTask> => ipcRenderer.invoke('ebay:publish-tasks:prepare',draftId),
    generatePublishVideo: (draftId:string, accessToken?:string):Promise<EbayPublishTask> => ipcRenderer.invoke('ebay:publish-video:generate',draftId,accessToken),
    preparePublishVideoUpload: (draftId:string):Promise<EbayPublishTask> => ipcRenderer.invoke('ebay:publish-video:prepare-upload',draftId),
    videoStudioConfiguration: ():Promise<EbayVideoStudioConfiguration> => ipcRenderer.invoke('ebay:video-studio:configuration'),
    checkVideoStudioCapabilities: ():Promise<EbayVideoStudioConfiguration> => ipcRenderer.invoke('ebay:video-studio:check-capabilities'),
    verifyVideoStudioCapability: (request:EbayVideoCapabilityVerificationRequest):Promise<EbayVideoStudioConfiguration> => ipcRenderer.invoke('ebay:video-studio:verify-capability',request),
    videoStudioProjects: (listingId:string):Promise<EbayVideoStudioProject[]> => ipcRenderer.invoke('ebay:video-studio:list',listingId),
    confirmVideoStudioProject: (listingId:string,projectId:string):Promise<EbayVideoStudioProject[]> => ipcRenderer.invoke('ebay:video-studio:confirm',listingId,projectId),
    pickVideoStudioImages: ():Promise<Array<{name:string;dataUrl:string}>> => ipcRenderer.invoke('ebay:video-studio:pick-images'),
    generateVideoStudio: (request:EbayVideoStudioRequest, accessToken?:string):Promise<EbayVideoStudioProject> => ipcRenderer.invoke('ebay:video-studio:generate',request,accessToken),
    onVideoStudioProgress: (callback:(progress:EbayVideoStudioProgress)=>void) => { const listener=(_event:Electron.IpcRendererEvent,progress:EbayVideoStudioProgress)=>callback(progress);ipcRenderer.on('ebay:video-studio:progress',listener);return()=>ipcRenderer.removeListener('ebay:video-studio:progress',listener) },
    acceptanceBatches: (storeId:string):Promise<EbayAcceptanceBatch[]> => ipcRenderer.invoke('ebay:acceptance:list',storeId),
    runAcceptance: (request:EbayAcceptanceRunRequest):Promise<EbayAcceptanceBatch> => ipcRenderer.invoke('ebay:acceptance:run',request)
  },
  image: {
    models: (): Promise<ImageModelConnection> => ipcRenderer.invoke('image:models'),
    generate: (request: ImageGenerationRequest, accessToken?: string, recoverable?: boolean): Promise<ImageGenerationResult> => ipcRenderer.invoke('image:generate', request, accessToken, recoverable),
    recoverAssets: (urls: string[], accessToken?: string): Promise<{ items: import('../shared/contracts').ImageAssetRecoveryItem[] }> => ipcRenderer.invoke('image:recover-assets', urls, accessToken),
    ground: (request:EbayImageGroundingRequest):Promise<EbayImageGroundingPlan> => ipcRenderer.invoke('image:ground',request),
    extractPackageText: (request:ImagePackageTextExtractionRequest):Promise<ImagePackageTextExtractionResult> => ipcRenderer.invoke('image:extract-package-text',request),
    reviewCandidate: (request:EbayImageCandidateReviewRequest):Promise<EbayImageCandidateReview> => ipcRenderer.invoke('image:review-candidate',request),
    suggestRoles: (request:EbayImageRoleSuggestionRequest):Promise<EbayImageRoleSuggestionResult> => ipcRenderer.invoke('image:suggest-roles',request),
    stageGrounding: (request:EbayStageGroundingRequest):Promise<EbayStageFactCard> => ipcRenderer.invoke('image:stage-grounding',request),
    marketingFacts: (request:{title:string;description:string;itemSpecifics:Array<{name:string;value:string}>;listingId?:string}):Promise<EbayMarketingFacts|null> => ipcRenderer.invoke('image:marketing-facts',request),
    stageStoryboard: (request:EbayStageStoryboardRequest):Promise<EbayStageStoryboardCard[]> => ipcRenderer.invoke('image:stage-storyboard',request),
    stageModelRecommend: (stage:EbayImageStage):Promise<EbayStageModelRecommendation> => ipcRenderer.invoke('image:stage-model-recommend',stage),
    fingerprints: (urls: string[]):Promise<Array<{ url: string; hash: string }>> => ipcRenderer.invoke('image:fingerprints', urls),
    realshift: (request: RealShiftRequest): Promise<RealShiftResult> => ipcRenderer.invoke('image:realshift', request),
    realshiftPreflight: (): Promise<{ ok: boolean; message: string }> => ipcRenderer.invoke('image:realshift:preflight'),
    selectRealshift: (reportPath: string, choice: 'original' | 'processed'): Promise<{ selectionPath: string }> => ipcRenderer.invoke('image:realshift:select', reportPath, choice),
    pickRealshiftImage: (): Promise<string | null> => ipcRenderer.invoke('image:realshift:pick')
    ,pickProductImages: ():Promise<ImportedProductSource|null> => ipcRenderer.invoke('image:source:pick-local')
    ,readProductUrl: (url:string):Promise<ImportedProductSource> => ipcRenderer.invoke('image:source:read-url',url)
    ,translateMarketing: (request:ImageMarketingTranslationRequest):Promise<ImageMarketingTranslationResult> => ipcRenderer.invoke('image:translate-marketing',request)
  },
  advisor: {
    models: () => ipcRenderer.invoke('advisor:models'),
    listSessions: () => ipcRenderer.invoke('advisor:sessions:list'),
    getSession: (taskId: string) => ipcRenderer.invoke('advisor:sessions:get', taskId),
    selectBranch: (taskId: string, branchId: string) => ipcRenderer.invoke('advisor:sessions:select-branch', taskId, branchId),
    renameSession: (taskId: string, title: string) => ipcRenderer.invoke('advisor:sessions:rename', taskId, title),
    deleteSession: (taskId: string) => ipcRenderer.invoke('advisor:sessions:delete', taskId),
    exportSession: (taskId: string) => ipcRenderer.invoke('advisor:sessions:export', taskId),
    getDefaultProject: () => ipcRenderer.invoke('advisor:project:default'),
    getOrphanScratch: () => ipcRenderer.invoke('advisor:project:orphan-scratch'),
    selectProject: () => ipcRenderer.invoke('advisor:project:select'),
    revealProject: (projectPath: string) => ipcRenderer.invoke('advisor:project:reveal', projectPath),
    downloadOutputFile: (filePath: string) => ipcRenderer.invoke('advisor:download-output-file', { filePath }),
    getConnectionStatus: () => ipcRenderer.invoke('advisor:connection:status'),
    connect: (): Promise<AdvisorRemoteSession> => ipcRenderer.invoke('advisor:connect'),
    disconnect: (): Promise<void> => ipcRenderer.invoke('advisor:disconnect'),
    getPersonalization: () => ipcRenderer.invoke('advisor:personalization:get'),
    savePersonalization: (settings: Partial<AdvisorPersonalizationSettings>) => ipcRenderer.invoke('advisor:personalization:save', settings),
    resetMemory: () => ipcRenderer.invoke('advisor:personalization:reset-memory'),
    sendChat: (request: AdvisorChatRequest) => ipcRenderer.invoke('advisor:chat:send', request),
    steerChat: (requestId: string, message: string) => ipcRenderer.invoke('advisor:chat:steer', { requestId, message }),
    stopChat: (requestId: string) => ipcRenderer.invoke('advisor:chat:stop', requestId),
    selectImages: (sessionId: string) => ipcRenderer.invoke('advisor:images:select', sessionId),
    listImages: (sessionId: string) => ipcRenderer.invoke('advisor:images:list', sessionId),
    cloneImages: (sourceSessionId: string, targetSessionId: string) => ipcRenderer.invoke('advisor:images:clone', { sourceSessionId, targetSessionId }),
    discardImages: (sessionId: string) => ipcRenderer.invoke('advisor:images:discard-session', sessionId),
    previewImage: (sessionId: string, id: string) => ipcRenderer.invoke('advisor:images:preview', { sessionId, id }),
    analyzeImages: (sessionId: string) => ipcRenderer.invoke('advisor:images:analysis', sessionId),
    saveImages: (sessionId: string, images: AdvisorIncomingImage[]) => ipcRenderer.invoke('advisor:images:save', { sessionId, images }),
    removeImage: (sessionId: string, id: string) => ipcRenderer.invoke('advisor:images:remove', { sessionId, id }),
    selectDocuments: (sessionId: string) => ipcRenderer.invoke('advisor:documents:select', sessionId),
    listDocuments: (sessionId: string) => ipcRenderer.invoke('advisor:documents:list', sessionId),
    saveDocuments: (sessionId: string, documents: AdvisorIncomingDocument[]) => ipcRenderer.invoke('advisor:documents:save', { sessionId, documents }),
    removeDocument: (sessionId: string, id: string) => ipcRenderer.invoke('advisor:documents:remove', { sessionId, id }),
    selectAttachments: (sessionId: string) => ipcRenderer.invoke('advisor:attachments:select', sessionId),
    resolveApproval: (approvalId: string, decision: AdvisorApprovalDecision) => ipcRenderer.invoke('advisor:approval:resolve', { approvalId, decision }),
    onChatEvent: (callback: (event: AdvisorChatEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: AdvisorChatEvent) => callback(payload)
      ipcRenderer.on('advisor:chat:event', listener)
      return () => ipcRenderer.removeListener('advisor:chat:event', listener)
    }
  },
  marketplace: {
    profiles: (): Promise<{ platforms: MarketplacePlatformProfile[]; accounts: MarketplaceAccountProfile[] }> => ipcRenderer.invoke('marketplace:profiles'),
    addAccount: (platformCode: MarketplacePlatformCode, name: string): Promise<MarketplaceAccountProfile> => ipcRenderer.invoke('marketplace:account:add', platformCode, name),
    activate: (platformCode: MarketplacePlatformCode, accountId: string, strategy: NetworkStrategy): Promise<void> => ipcRenderer.invoke('marketplace:activate', platformCode, accountId, strategy),
    credentialStatus: (accountId: string): Promise<MarketplaceCredentialStatus> => ipcRenderer.invoke('marketplace:credential:status', accountId),
    saveCredential: (input: MarketplaceCredentialInput): Promise<MarketplaceCredentialStatus> => ipcRenderer.invoke('marketplace:credential:save', input),
    deleteCredential: (accountId: string): Promise<MarketplaceCredentialStatus> => ipcRenderer.invoke('marketplace:credential:delete', accountId),
    openCredentialLogin: (accountId: string, platformCode: string, loginUrl?: string): Promise<string> => ipcRenderer.invoke('marketplace:credential:open-login', accountId, platformCode, loginUrl),
    fillCredential: (accountId: string, submit = false): Promise<{ usernameFilled:boolean; passwordFilled:boolean; submitted:boolean; verificationRequired:boolean; url:string }> => ipcRenderer.invoke('marketplace:credential:fill', accountId, submit)
  },
  articleCrawler: {
    status: (): Promise<{
      state: 'STOPPED' | 'STARTING' | 'RUNNING' | 'START_FAILED'
      config: { installPath: string; webUiUrl: string; dataDir: string; autoStart: boolean }
      dockerAvailable: boolean
      dockerComposeAvailable: boolean
      installPathValid: boolean
      dataDirValid: boolean
      webUiReachable: boolean
      message: string
      lastCheckedAt: string
    }> => ipcRenderer.invoke('article-crawler:status'),
    start: (): Promise<{
      state: 'STOPPED' | 'STARTING' | 'RUNNING' | 'START_FAILED'
      config: { installPath: string; webUiUrl: string; dataDir: string; autoStart: boolean }
      dockerAvailable: boolean
      dockerComposeAvailable: boolean
      installPathValid: boolean
      dataDirValid: boolean
      webUiReachable: boolean
      message: string
      lastCheckedAt: string
    }> => ipcRenderer.invoke('article-crawler:start'),
    stop: () => ipcRenderer.invoke('article-crawler:stop'),
    getConfig: (): Promise<{ installPath: string; webUiUrl: string; dataDir: string; autoStart: boolean }> => ipcRenderer.invoke('article-crawler:config:get'),
    saveConfig: (input: { installPath?: string; webUiUrl?: string; dataDir?: string; autoStart?: boolean }): Promise<{ installPath: string; webUiUrl: string; dataDir: string; autoStart: boolean }> => ipcRenderer.invoke('article-crawler:config:save', input),
    pickInstallPath: (): Promise<string | null> => ipcRenderer.invoke('article-crawler:pick-install-path'),
    openInstallDir: (): Promise<void> => ipcRenderer.invoke('article-crawler:open-install-dir'),
    openDataDir: (): Promise<void> => ipcRenderer.invoke('article-crawler:open-data-dir'),
    listArticles: (): Promise<Array<{
      fileName: string
      filePath: string
      platform: string
      title: string
      url: string
      author: string
      publishTime: string
      sizeBytes: number
      charCount: number
      content: string
      format: 'markdown' | 'json'
    }>> => ipcRenderer.invoke('article-crawler:list-articles'),
    extract: (url: string): Promise<{
      fileName: string
      filePath: string
      platform: string
      title: string
      url: string
      author: string
      publishTime: string
      sizeBytes: number
      charCount: number
      content: string
      format: 'markdown' | 'json'
    }> => ipcRenderer.invoke('article-crawler:extract', url),
    importToKnowledge: (request: { kbId?: string; filePaths: string[]; category?: string }): Promise<{
      kbId: string
      kbName: string
      uploaded: Array<{ fileName: string; docId: string }>
      failed: Array<{ fileName: string; error: string }>
    }> => ipcRenderer.invoke('article-crawler:import', request)
  }
})
