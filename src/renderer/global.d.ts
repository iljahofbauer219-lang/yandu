import type { BrowserBounds, BrowserState, BrowserTab, BrowserTranslationMode, BrowserTranslationStatus, BuiltInCollectorState, CandidateUpdateRequest, CandidateWorkspace, CollectedOzonProduct, CollectedSupplyProduct, CollectionPreviewConfirmRequest, CollectionPreviewResult, CollectorPluginImportResult, ComparisonImportRequest, ComparisonPromotionRequest, ComparisonPromotionResult, ComparisonRecordView, ComparisonUpdateRequest, ComplianceAlert, ComplianceAlertStatus, ComplianceCategoryTemplate, ComplianceCategoryTemplateDraft, ComplianceCheckRequest, ComplianceCheckResult, ComplianceDocumentDraft, ComplianceDocumentRecord, ComplianceEnforcementCase, ComplianceEnforcementStatus, ComplianceKnowledgeWorkspace, ComplianceProductProfile, ComplianceProductProfileDraft, ComplianceReviewStatus, ComplianceRule, ComplianceRuleDraft, ComplianceSourceChangeDecision, ComplianceSourceChangeReviewResult, ComplianceTaskRecord, ComplianceTaskStatus, DelistedPalletItem, EbayAcceptanceBatch, EbayAcceptanceRunRequest, EbayBrowserPluginState, EbayCategoryWorkspace, EbayCollectionImportResult, EbayConfigurationStatus, EbayContentOptimizationRecord, EbayContentOptimizationRecordInput, EbayContentOptimizationRequest, EbayContentOptimizationResult, EbayContentTranslationRequest, EbayContentTranslationResult, EbayDeliveryCountry, EbayDeliveryCountryResult, EbayDirectoryProductSyncCheckpoint, EbayDirectoryProductSyncProgress, EbayDirectoryProductSyncRequest, EbayDirectoryProductSyncResult, EbayImageCandidateReview, EbayImageCandidateReviewRequest, EbayImageGroundingPlan, EbayImageGroundingRequest, EbayImageRoleSuggestionRequest, EbayImageRoleSuggestionResult, EbayListing, EbayLocalProduct, EbayLocalProductSnapshot, EbayLocalProductUpdateInput, EbayLoginResult, EbayMarketResearchDecisionRequest, EbayMarketResearchRequest, EbayMarketResearchSnapshot, EbayOptimizationDraft, EbayOptimizationDraftInput, EbayOptimizationExportInput, EbayOptimizationExportResult, EbayPlatformCategoryOption, EbayProductSyncRun, EbayPublishComplianceValidation, EbayPublishTask, EbayReportImportResult, EbayStore, EbaySyncResult, EbayTitleOptimizationRequest, EbayTitleOptimizationResult, EbayTitleStageDraft, EbayTitleStageDraftInput, EbayVideoStudioConfiguration, EbayVideoStudioProgress, EbayVideoStudioProject, EbayVideoStudioRequest, EliminatedProductRecord, EliminateRequest, ImageGenerationRequest, ImageGenerationResult, ImageMarketingTranslationRequest, ImageMarketingTranslationResult, ImageModelConnection, ImportedProductSource, InboundErpIntakeInput, InboundProcessingItem, InboundSnapshot, MarketplaceAccountProfile, MarketplaceCredentialInput, MarketplaceCredentialStatus, MarketplaceMediaAsset, MarketplaceMediaAssetType, MarketplacePlatformCode, MarketplacePlatformProfile, MarketplacePublishAudit, MarketplacePublishDraft, MarketplacePublishDraftUpdate, MarketplaceSelectionProduct, NetworkStrategy, PalletWarehouseItem, Platform, RealShiftRequest, RealShiftResult, SelectionCatalogItem, SelectionDecision, SelectionImportRequest, SelectionTask, SelectionTaskDraft, SupplyActivationResult, SupplyProductDownload, SupplyWarehouseProduct, TaskProgress, WorkflowCounts } from '../shared/contracts'
import type { ComplianceBatchRecheckResult } from '../shared/contracts'
import type { SharedCandidateView } from '@sourcing/candidate-domain/workspace'
import type { EbayMarketingFacts } from '../shared/ebayImageCategoryPlan'
import type { InboundCategorySuggestion } from '../shared/inboundCategorySuggestion'
import type { EbayImageInspectionReport, EbayImageVisualInspectionReport, EbayImageVisualReviewInput, EbayLocalProductMedia, EbayLocalProductMediaUploadInput } from '../shared/contracts'
import type { EbayVideoCapabilityVerificationRequest } from '../shared/contracts'
import type { EbayBusinessPolicyKind, EbayLocalListingRequirements, EbayLocalRevisionPreparationResult, EbayStoreBusinessPolicy } from '../shared/contracts'
import type { EbayItemSpecificsSection } from '../shared/ebayItemSpecificsModel'
import type { EbayFitmentPlan } from '../shared/ebayFitmentPlan'
import type { EbayScheduledPublishMap } from '../shared/ebayScheduledPublish'
import type { EbayShortlistItem } from '../shared/ebayResearch'
import type { EbayTitleDecision, EbayTitleDecisionInput, EbayImageStage, EbayStageFactCard, EbayStageGroundingRequest, EbayStageModelRecommendation, EbayStageStoryboardCard, EbayStageStoryboardRequest } from '../shared/contracts'
import type { EbayTitleFactsPreview } from '../shared/contracts'
import type { WorkflowHistoryExport, WorkflowMigrationResult } from '../shared/contracts'
import type { AdvisorDesktopApi } from '../shared/advisor'
import type { DevRuleAppendResult, DevRuleDocument, DevRuleOptimizeResult, DevRuleSectionSaveResult } from '../shared/devRules'
import type { EbayListingSyncState } from '../shared/contracts'
import type { AiEmployeeAskRequest, AiEmployeeChatModelProfile, AiEmployeePickResult } from '../shared/aiEmployee'
import type { KbAgentKey, KbDocsView, KbListView, KbView } from '../shared/knowledge'
import type { GuardianRunEvent, GuardianRunLog, GuardianSkill, GuardianSkillInput, GuardianState } from '../shared/kbGuardian'
import type { ImagePackageTextExtractionRequest, ImagePackageTextExtractionResult, LinduoChatModelView, LinduoLoginStatus, LinduoMemberTierView, LinduoModelPricing, LinduoModelTierView, UserLinduoExceptionView } from '../shared/contracts'
import type { AmazonDataSourceSearchResult, AmazonListingEvidence, AmazonMarketSample, AmazonReviewEvidence, AmazonSearchIntent } from '../shared/amazonScraper'
import type { GigaPageExpiredNotice } from '../shared/gigaSession'

declare module '*.css'
declare module '*.png' {
  const src: string
  export default src
}

export interface LlmKeyStatus { id: string; configured: boolean; maskedKey: string }

declare global {
  interface Window {
    desktop: {
      platform: string
      /** Electron 32+ 移除了 File.path；取本地文件绝对路径必须走这里 */
      file: {
        getPathForFile(file: File): string
      }
      windowControls: {
        minimize(): Promise<void>
        toggleMaximize(): Promise<boolean>
        close(): Promise<void>
        isMaximized(): Promise<boolean>
        onMaximized(callback: (maximized: boolean) => void): () => void
      }
      system: {
        openVpnPanel(): Promise<void>
        openExternal(url: string): Promise<void>
        watchSkillStatus(): Promise<{ checks: Record<string, boolean>; root: string; version: string }>
        watchSkillPickVideo(): Promise<string | null>
        watchSkillAnalyze(videoPath: string): Promise<{ id:string; videoPath:string; createdAt:string; status:'COMPLETED'|'FAILED'; report:string; framePaths:string[]; error?:string }>
        watchSkillTasks(): Promise<Array<{ id:string; videoPath:string; createdAt:string; status:'COMPLETED'|'FAILED'; report:string; framePaths:string[]; error?:string }>>
        watchSkillDownloadYoutube(url:string): Promise<string>
        resource2SkillStatus(): Promise<{sourceReady:boolean;officialRuntimeReady:boolean;python311Ready:boolean;adapterReady:boolean;domains:string[];note:string}>
        resource2SkillDrafts(): Promise<Array<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}>>
        resource2SkillGenerate(taskId:string,domain:string): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}>
        resource2SkillModelSettings(): Promise<{configured:boolean;baseUrl:string}>
        resource2SkillModelSettingsSave(input:{apiKey:string;baseUrl:string}): Promise<{configured:boolean;baseUrl:string}>
        resource2SkillModelSettingsClear(): Promise<{configured:boolean}>
        resource2SkillOfficialAnalyze(input:{url:string;domain:string}): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}>
        resource2SkillTextDistill(input:{reportPath:string;domain:string;sourceUrl?:string}): Promise<{analysis:string;domain:string;sourceUrl:string;reportPath:string}>
        resource2SkillDistillWatch(input:{taskId:string;domain:string}): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string}>
        resource2SkillSave(input:{id:string;name:string;content:string}): Promise<{id:string;sourceTaskId:string;name:string;content:string;createdAt:string;updatedAt:string;filePath:string}>
      }
      serverConfig: {
        get(): Promise<string>
        set(url: string): Promise<string>
      }
      devRules: {
        read(pageKey: string, accessToken: string): Promise<DevRuleDocument>
        saveSection(pageKey: string, sectionIndex: number, heading: string, body: string, accessToken: string): Promise<DevRuleSectionSaveResult>
        append(pageKey: string, title: string, body: string, accessToken: string): Promise<DevRuleAppendResult>
        optimize(draft: string, accessToken: string): Promise<DevRuleOptimizeResult>
      }
      appInfo: {
        buildStamp(): Promise<{ version: string; builtAt: string; installedVersion: string; installedBuiltAt: string; hot: boolean } | null>
        checkUpdate(): Promise<{ current: string; latest: string; isLatest: boolean; error: string }>
        checkUpdateNow(): Promise<{ current: string; latest: string; isLatest: boolean; error: string }>
        openDownload(): Promise<boolean>
        installUpdate(): Promise<boolean>
        publicIp(): Promise<{ ip: string; country: string; org: string; isVpn: boolean } | null>
        onUpdateStatus(callback: (status: { phase: 'downloading' | 'downloaded' | 'error'; version: string; percent?: number; message?: string }) => void): () => void
      }
      llmKeys: {
        list(): Promise<LlmKeyStatus[]>
        save(id: string, value: string): Promise<{ ok: boolean; error?: string }>
        test(id: string): Promise<{ ok: boolean; latencyMs?: number; error?: string }>
        restart(): Promise<void>
      }
      linduoLogin: {
        getStatus(accessToken: string): Promise<LinduoLoginStatus>
        login(accessToken: string, username: string, password: string): Promise<{ ok: true; expiresAt: string | null }>
        logout(accessToken: string): Promise<{ ok: true }>
        listPricing(accessToken: string): Promise<{ items: LinduoModelPricing[]; refreshedAt: string | null; allStale: boolean }>
        refreshPricing(accessToken: string, credentials?: { username: string; password: string }): Promise<{ ok: boolean; count: number; refreshedAt: string; durationMs: number; fromFallback?: boolean; error?: string }>
      }
      linduoChat: {
        listChatModels(accessToken: string): Promise<LinduoChatModelView[]>
        listAllChatModels(accessToken: string): Promise<LinduoChatModelView[]>
        setChatModelEnabled(accessToken: string, id: string, enabled: boolean): Promise<LinduoChatModelView>
        listExceptions(accessToken: string): Promise<Array<UserLinduoExceptionView & { userName: string }>>
        setException(accessToken: string, userId: string, modelId: string, kind: 'GRANT' | 'REVOKE'): Promise<{ userId: string; modelId: string; kind: 'GRANT' | 'REVOKE'; grantedBy: string; grantedAt: string }>
        revokeException(accessToken: string, userId: string, modelId: string): Promise<{ ok: true }>
        listTiers(accessToken: string): Promise<LinduoModelTierView[]>
        getTierModels(accessToken: string, tierId: string): Promise<{ tier: LinduoModelTierView; models: LinduoChatModelView[] }>
        setTierModels(accessToken: string, tierId: string, modelIds: string[]): Promise<LinduoModelTierView>
        getMemberTierAndExceptions(accessToken: string, memberId: string): Promise<LinduoMemberTierView>
        setMemberTier(accessToken: string, memberId: string, tierId: string | null): Promise<LinduoMemberTierView>
        getMyTierAndExceptions(accessToken: string): Promise<LinduoMemberTierView>
        getPreferredModel(accessToken: string): Promise<{ modelId: string | null }>
        setPreferredModel(accessToken: string, modelId: string | null): Promise<{ modelId: string | null }>
      }
      kb: {
        list(): Promise<KbListView>
        createCustom(request: { name: string; description: string }): Promise<KbView>
        ensureAgent(agentKey: KbAgentKey): Promise<KbView>
        remove(kbId: string): Promise<void>
        docs(kbId: string): Promise<KbDocsView>
        upload(request: { kbId: string; filePaths: string[]; category?: string }): Promise<string[]>
        createCategory(request: { kbId: string; name: string; parent?: string }): Promise<void>
        renameCategory(request: { kbId: string; oldName: string; newName: string }): Promise<void>
        deleteCategory(request: { kbId: string; name: string }): Promise<void>
        assignDocs(request: { kbId: string; docIds: string[]; category: string | null }): Promise<void>
        parse(request: { kbId: string; docIds: string[] }): Promise<void>
        stopParse(request: { kbId: string; docIds: string[] }): Promise<void>
        deleteDocs(request: { kbId: string; docIds: string[] }): Promise<void>
      }
      kbGuardian: {
        state(): Promise<GuardianState>
        create(input: GuardianSkillInput): Promise<GuardianSkill>
        update(id: string, input: GuardianSkillInput): Promise<GuardianSkill>
        remove(id: string): Promise<void>
        runNow(id: string): Promise<{ queued: boolean; reason?: string }>
        logs(skillId?: string): Promise<GuardianRunLog[]>
        pickDir(): Promise<string | null>
        retryFailed(request: { skillId: string; logId: string }): Promise<{ retried: number; succeeded: number; skipped: number; failed: number; failures: Array<{ name: string; reason: string }> }>
        getLogDetail(logId: string): Promise<GuardianRunLog | null>
        onRunEvent(callback: (event: GuardianRunEvent) => void): () => void
      }
      aiEmployee: {
        ask(request: AiEmployeeAskRequest & { requestId?: string }): Promise<{ ok: boolean; content: string }>
        // 三件套护栏：渲染端主动取消进行中的 ask（命中主进程 activeChats 并 abort 上游 fetch）
        cancelAsk(requestId: string): Promise<boolean>
        models(position?: string): Promise<AiEmployeeChatModelProfile[]>
        pickAttachments(): Promise<AiEmployeePickResult>
        materializeMarkdownReport(content: string): Promise<{ content: string; materialized: boolean }>
        browserShow(bounds: BrowserBounds): Promise<void>
        browserHide(): Promise<void>
        browserNavigate(url: string): Promise<void>
        browserBack(): Promise<void>
        browserForward(): Promise<void>
        browserReload(): Promise<void>
        browserUrl(): Promise<string>
        extractCurrent(): Promise<{ ok: boolean; info?: Record<string, unknown>; prompt?: string; message?: string }>
        cnyUsdRate(): Promise<{ usdPerCny: number; fetchedAt: string; source: string } | null>
        amazonResolve(keyword: string): Promise<{ asin: string; title: string } | null>
                amazonMarketStats(keyword: string): Promise<AmazonMarketSample[] | null>
        amazonListingEvidence(asins: string[]): Promise<AmazonListingEvidence[]>
        amazonReviewEvidence(asins: string[]): Promise<AmazonReviewEvidence[]>
        deriveAmazonKeywords(intent: AmazonSearchIntent): Promise<string[]>
        inferEvidence(input: { intent: AmazonSearchIntent; listingEvidence: AmazonListingEvidence[]; reviewEvidence: AmazonReviewEvidence[]; sourceText: { title: string; productForm: string; useMethod: string; targetObject: string; attributes: string[]; detailText: string } }): Promise<{ differentiation: string; compliance: string; model: string; provider: string } | null>
        amazonDataSource: {
          get(): Promise<{ configured: boolean; site: string; pages: number; maxSamples: number; cacheHours: number }>
          save(input: { apiKey?: string; site: string; pages: number; maxSamples: number; cacheHours: number }): Promise<{ configured: boolean; site: string; pages: number; maxSamples: number; cacheHours: number }>
          clear(): Promise<void>
          test(): Promise<{ ok: boolean; message: string; samples?: number }>
          search(keyword: string): Promise<AmazonDataSourceSearchResult>
        }
        exportDocument(request: { title: string; roleName: string; createdAt: number; messages: Array<{ role: 'user' | 'assistant'; content: string }>; format: 'word' | 'pdf' | 'markdown' }): Promise<{ canceled: boolean; filePath?: string }>
        exportWordReport(request: { title: string; markdown: string; roleName?: string }): Promise<{ canceled: boolean; filePath?: string; byteSize?: number; error?: string }>
        sampleLibrary: {
          list(): Promise<{ ok: boolean; samples?: Array<{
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
          }>; error?: string }>
          openDocx(request: { filePath: string }): Promise<{ ok: boolean; filePath?: string; error?: string }>
        }
        sampleLibraryKb: {
          describe(): Promise<{ agentName: string; agentRole: string; kbName: string; description: string; categoryRoot: string }>
          preview(): Promise<{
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
          }>
          ingest(options?: { parse?: boolean }): Promise<{
            kbId: string
            plan: Array<{ name: string; filePath: string; category: string; meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number } }>
            uploaded: Array<{ name: string; filePath: string; category: string; meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number } }>
            skipped: Array<{ name: string; filePath: string; category: string; meta: { kind: 'sample' | 'gates' | 'traceability'; letter?: 'A' | 'B' | 'C' | 'D'; size: number } }>
            parsed: string[]
            errors: Array<{ file: string; error: string }>
            durationMs: number
          }>
          // I.2 阶段新增：守卫自动同步预置技能 IPC
          launch(): Promise<{ present: boolean; skill: GuardianSkill | null; ranNow: boolean; runNowReason?: string }>
          guardianStatus(): Promise<{ present: boolean; skill: GuardianSkill | null; state: GuardianState }>
        }
        exportListing(request: { title: string; format: 'word' | 'markdown' | 'csv'; material: string; packages: Array<{ siteLabel: string; languageCode: string; conclusion: string; content: string }> }): Promise<{ canceled: boolean; filePath?: string }>
        onBrowserUrl(callback: (url: string) => void): () => void
        onBrowserLoading(callback: (loading: boolean) => void): () => void
        // P2 阶段:订阅执行步骤事件
        onEvent(callback: (event: import('../shared/executionEvent').ExecutionEvent) => void): () => void
      }
      browser: {
        /** tabId = 调用栏目自己的页签；保活切回时带上它才拿得到自己上次看的那一枚，不带则按平台默认页签 */
        show(platform: Platform, tabId?: string | null): Promise<void>
        hide(): Promise<void>
        setModalSuppressed(token: string, suppressed: boolean): Promise<void>
        setBounds(bounds: BrowserBounds): Promise<void>
        navigate(platform: Platform, url: string): Promise<void>
        back(platform: Platform): Promise<void>
        forward(platform: Platform): Promise<void>
        reload(platform: Platform): Promise<void>
        getState(platform: Platform): Promise<BrowserState>
        activateSupply(platformCode: '1688' | 'GIGACLOUD'): Promise<SupplyActivationResult>
        /** AI采集挂载自愈：视图缺失才重激活，随后按已存凭据模拟手工登录 */
        ensureSupplyLogin(): Promise<SupplyActivationResult>
        openSupply(platformCode: '1688' | 'GIGACLOUD', url: string): Promise<string>
        openTab(platform: Platform, url: string, title?: string, group?: string): Promise<string>
        /** IE 浏览挂载自愈：无通用 web tab 则建默认 nav 站点，已有则补推 tab 快照；返回 tab id 或 null */
        ensureDefaultNav(): Promise<string | null>
        newTab(platform?: 'ie' | 'web', group?: string): Promise<string>
        switchTab(tabId: string): Promise<void>
        closeTab(tabId: string): Promise<void>
        create1688SearchUrl(keyword: string): Promise<string>
        translate(mode: BrowserTranslationMode): Promise<BrowserTranslationStatus>
        restoreTranslation(): Promise<void>
        startCollector(): Promise<BuiltInCollectorState>
        syncServerCollected(urls: string[]): Promise<void>
        collectorState(): Promise<BuiltInCollectorState>
        removeCollectorProduct(url: string): Promise<BuiltInCollectorState>
        cancelCollector(): Promise<void>
        confirmCollector(orgId: string, accessToken: string): Promise<CollectorPluginImportResult>
        startEbayPlugin(): Promise<EbayBrowserPluginState>
        ebayPluginState(): Promise<EbayBrowserPluginState>
        removeEbayPluginProduct(url:string): Promise<EbayBrowserPluginState>
        clearEbayPluginProducts(): Promise<EbayBrowserPluginState>
        stopEbayPlugin(): Promise<void>
        setEbayDeliveryCountry(country: EbayDeliveryCountry): Promise<EbayDeliveryCountryResult>
        getEbayDeliveryLanguage(): Promise<string|null>
        onTabs(callback: (tabs: BrowserTab[]) => void): () => void
        onState(callback: (state: BrowserState) => void): () => void
        /** 大健云仓站点会话失效（站点弹 Page expired）：主进程摘掉挡路模态并推送中文提示 */
        onGigaPageExpired(callback: (notice: GigaPageExpiredNotice) => void): () => void
      }
      erp: {
        injectCollector(supplier: { id: string; code: string; name: string; domains: string[] }, crawlRules: Record<string, unknown>): Promise<{ active: boolean; injectedViews: number }>
        drainOutbox(): Promise<{ active: boolean; supplierId: string; items: any[] }>
        syncStates(states: Array<{ id: string; state: string }>): Promise<void>
        collectorState(): Promise<{ active: boolean; supplier: { id: string; code: string; name: string; domains: string[] } | null }>
        stopCollector(): Promise<void>
      }
      tasks: {
        latest(): Promise<{ task: SelectionTask; products: CollectedOzonProduct[]; supplyProducts?: CollectedSupplyProduct[] } | null>
        create(task: SelectionTaskDraft): Promise<SelectionTask>
        start(taskId: string): Promise<{ task: SelectionTask; products: CollectedOzonProduct[]; supplyProducts?: CollectedSupplyProduct[] }>
        preview(taskId: string): Promise<CollectionPreviewResult>
        confirmPreview(request: CollectionPreviewConfirmRequest): Promise<{ task: SelectionTask; collected: number; selected: number }>
        onProgress(callback: (progress: TaskProgress) => void): () => void
      }
      candidates: {
        list(orgId: string, accessToken: string): Promise<SharedCandidateView>
        sync(orgId: string, accessToken: string): Promise<SharedCandidateView>
        retry(orgId: string, accessToken: string): Promise<SharedCandidateView>
        enqueue(request: { orgId: string; task: SelectionTask; products: CollectedSupplyProduct[] }, accessToken: string): Promise<SharedCandidateView>
        delete(request: CandidateUpdateRequest & { orgId: string }, accessToken: string): Promise<SharedCandidateView>
        restore(request: CandidateUpdateRequest & { orgId: string }, accessToken: string): Promise<SharedCandidateView>
        purge(request: CandidateUpdateRequest & { orgId: string }, accessToken: string): Promise<SharedCandidateView>
        reread(request: { orgId: string; platformCode: string; url: string }, accessToken: string): Promise<SharedCandidateView>
        excludedKeys(orgId: string, accessToken: string): Promise<string[]>
      }
      selections: {
        list(orgId: string, accessToken: string): Promise<SelectionCatalogItem[]>
        import(orgId: string, request: SelectionImportRequest, accessToken: string): Promise<SelectionCatalogItem>
        decide(orgId: string, id: string, decision: SelectionDecision, accessToken: string): Promise<SelectionCatalogItem>
        categorize(orgId: string, id: string, category: string, subcategory: string, tertiaryCategory: string, accessToken: string): Promise<SelectionCatalogItem>
        returnToCandidates(orgId: string, id: string, accessToken: string): Promise<void>
      }
      eliminations: {
        list(orgId: string, accessToken: string): Promise<EliminatedProductRecord[]>
        eliminate(orgId: string, input: EliminateRequest, accessToken: string): Promise<EliminatedProductRecord>
        reenable(orgId: string, id: string, accessToken: string): Promise<EliminatedProductRecord>
        delete(orgId: string, ids: string[], accessToken: string): Promise<EliminatedProductRecord[]>
        getSetting(key: string): Promise<string>
        setSetting(key: string, value: string): Promise<string>
      }
      comparisons: {
        list(orgId: string, accessToken: string): Promise<ComparisonRecordView[]>
        import(orgId: string, request: ComparisonImportRequest, accessToken: string): Promise<ComparisonRecordView>
        update(orgId: string, request: ComparisonUpdateRequest, accessToken: string): Promise<ComparisonRecordView>
        promote(orgId: string, request: ComparisonPromotionRequest, accessToken: string): Promise<ComparisonPromotionResult>
      }
      workflow: {
        counts(): Promise<WorkflowCounts>
        exportLocalHistory(): Promise<WorkflowHistoryExport>
        migrateHistory(orgId: string, accessToken: string, history: WorkflowHistoryExport, dryRun: boolean): Promise<WorkflowMigrationResult>
      }
      compliance: {
        workspace():Promise<ComplianceKnowledgeWorkspace>
        saveRule(draft:ComplianceRuleDraft):Promise<ComplianceRule>
        setRuleStatus(ruleId:string,status:ComplianceReviewStatus):Promise<ComplianceRule>
        syncRecalls(sourceId:string):Promise<{imported:number;workspace:ComplianceKnowledgeWorkspace}>
        syncSource(sourceId:string):Promise<{workspace:ComplianceKnowledgeWorkspace;imported?:number;changed?:boolean;versionsCreated?:number}>
        check(request:ComplianceCheckRequest):Promise<ComplianceCheckResult>
        latestCheck(productId:string):Promise<ComplianceCheckResult|undefined>
        reviewCheck(checkId:string,reviewedBy:string,note:string):Promise<ComplianceCheckResult>
        saveProfile(draft:ComplianceProductProfileDraft):Promise<ComplianceProductProfile>
        chooseDocument():Promise<{fileName:string;filePath:string}|undefined>
        saveDocument(draft:ComplianceDocumentDraft):Promise<ComplianceDocumentRecord>
        saveTemplate(draft:ComplianceCategoryTemplateDraft):Promise<ComplianceCategoryTemplate>
        updateTask(taskId:string,status:ComplianceTaskStatus,assignee:string,resolution:string):Promise<ComplianceTaskRecord>
        updateAlert(alertId:string,status:ComplianceAlertStatus,note:string):Promise<ComplianceAlert>
        updateEnforcementCase(caseId:string,status:ComplianceEnforcementStatus,assignee:string,resolution:string):Promise<ComplianceEnforcementCase>
        reviewSourceChange(changeId:string,decision:ComplianceSourceChangeDecision,reviewedBy:string,note:string):Promise<ComplianceSourceChangeReviewResult>
        exportPermit(permitId:string):Promise<{canceled:boolean;filePath?:string}>
        exportEvidence():Promise<{canceled:boolean;filePath?:string}>
        recheckProfiles(platform?:string,country?:string):Promise<ComplianceBatchRecheckResult>
      }
      member: {
        announce(label: string): Promise<boolean>
      }
      warehouses: {
        list(orgId: string, accessToken: string): Promise<SupplyWarehouseProduct[]>
        listDelisted(orgId: string, accessToken: string): Promise<SupplyWarehouseProduct[]>
        delistedPallet(): Promise<DelistedPalletItem[]>
        delist(orgId: string, id: string, reason: string, accessToken: string): Promise<SupplyWarehouseProduct>
        restore(orgId: string, id: string, accessToken: string): Promise<SupplyWarehouseProduct>
        setRegion(orgId: string, id: string, region: string, accessToken: string): Promise<SupplyWarehouseProduct>
        copyPallet(orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]>
        deleteProduct(id: string, accessToken: string): Promise<SupplyWarehouseProduct[]>
        returnPreferred(orgId: string, id: string, accessToken: string): Promise<SupplyWarehouseProduct>
        download(orgId: string, warehouseProductId: string, accessToken: string): Promise<SupplyProductDownload>
        downloads(accessToken?: string): Promise<SupplyProductDownload[]>
        openDownload(warehouseProductId: string): Promise<boolean>
      }
      pallet: {
        list(orgId?: string, accessToken?: string): Promise<PalletWarehouseItem[]>
        remove(ids: string[], accessToken: string): Promise<PalletWarehouseItem[]>
        coreTerms(orgId: string, warehouseProductId: string, accessToken: string): Promise<{ item: { warehouseProductId: string; coreTermZh: string; coreTermEn: string }; reason: string }>
        saveCoreTerms(orgId: string, payload: { warehouseProductId: string; coreTermZh: string; coreTermEn: string }, accessToken: string): Promise<{ warehouseProductId: string; coreTermZh: string; coreTermEn: string }>
        translateCoreTerm(zh: string): Promise<{ en: string; reason: string }>
        autoClassify(orgId: string, payload: { warehouseProductId: string; sourceCategory?: string; tree: { categories: { name: string; children: string[] }[]; tertiary: Record<string, { name: string }[]> } }, accessToken: string): Promise<{ suggestion: InboundCategorySuggestion | null; reason: string; coreTermZh: string; coreTermEn: string }>
      }
      org: {
        refreshAiSettings(accessToken: string): Promise<{ ok: boolean }>
        migrateLocalAiSettings(accessToken: string, dryRun: boolean): Promise<{ keys: string[]; masked?: Record<string, string>; ok?: boolean }>
      }
      myPallet: {
        list(accessToken?: string): Promise<PalletWarehouseItem[]>
        ids(accessToken?: string): Promise<string[]>
        add(warehouseProductIds: string[], accessToken?: string): Promise<PalletWarehouseItem[]>
        remove(warehouseProductIds: string[], accessToken?: string): Promise<PalletWarehouseItem[]>
        sendToEbay(storeId: string | undefined, warehouseProductId: string): Promise<EbayLocalProduct>
      }
      inbound: {
        list(orgId: string, accessToken: string): Promise<InboundProcessingItem[]>
        erpIntake(orgId: string, rows: InboundErpIntakeInput[], accessToken: string): Promise<InboundProcessingItem[]>
        reedit(orgId: string, id: string, snapshot: InboundSnapshot, accessToken: string): Promise<InboundProcessingItem[]>
        confirm(orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]>
        reject(orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]>
        reopen(orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]>
        return(orgId: string, warehouseProductId: string, accessToken: string): Promise<InboundProcessingItem[]>
      }
      marketplaceSelections: {
        list(marketplaceCode: MarketplacePlatformCode): Promise<MarketplaceSelectionProduct[]>
        import(marketplaceCode: MarketplacePlatformCode, supplyProductId: string): Promise<MarketplaceSelectionProduct>
      }
      marketplaceMedia: {
        list(marketplaceSelectionId: string): Promise<MarketplaceMediaAsset[]>
        save(marketplaceSelectionId: string, assetType: MarketplaceMediaAssetType, imageUrl: string, localPath?: string, selected?: boolean): Promise<MarketplaceMediaAsset>
        select(id: string): Promise<MarketplaceMediaAsset>
      }
      marketplacePublish: {
        list(marketplaceCode: MarketplacePlatformCode): Promise<MarketplacePublishDraft[]>
        create(marketplaceSelectionId: string, storeId?: string): Promise<MarketplacePublishDraft>
        update(request: MarketplacePublishDraftUpdate, action: string): Promise<MarketplacePublishDraft>
        audits(marketplaceCode: MarketplacePlatformCode): Promise<MarketplacePublishAudit[]>
      }
      ebay: {
        status():Promise<EbayConfigurationStatus>
        stores(workspace?:string):Promise<EbayStore[]>
        createStore(name:string,username:string,password:string,marketplaceId?:string,workspace?:string):Promise<EbayStore>
        removeStore(storeId:string):Promise<boolean>
        research: {
          collect(items:Array<Omit<import('../shared/ebayResearch').ResearchCollectedItem,'id'|'collectedAt'>>):Promise<import('../shared/ebayResearch').ResearchCollectedItem[]>
          collectedList():Promise<import('../shared/ebayResearch').ResearchCollectedItem[]>
        }
        shortlist: {
          add(items:Array<Omit<EbayShortlistItem,'id'|'addedAt'>>):Promise<EbayShortlistItem[]>
          remove(id:string):Promise<boolean>
          list():Promise<EbayShortlistItem[]>
        }
        authorize(storeId:string):Promise<EbayStore>
        openSellerHub(storeId:string):Promise<string>
        newBrowserTab(storeId:string):Promise<string>
        openProduct(storeId:string,url:string,title:string):Promise<string>
        ensureLogin(storeId:string):Promise<EbayLoginResult>
        importReport(storeId:string):Promise<EbayReportImportResult|null>
        listings(storeId?:string):Promise<EbayListing[]>
        localProducts(storeId?:string):Promise<EbayLocalProduct[]>
        setLocalCategory(localProductId:string, categoryId:string, categoryName:string):Promise<EbayLocalProduct>
        setLocalProductMeta(localProductId:string, meta:{titleZh?:string;titleZhAt?:string;draftQuantity?:number|null;draftQuantityAt?:string}):Promise<EbayLocalProduct>
        readDraftQuantity(storeId:string, listingId?:string, title?:string):Promise<{quantity:number|null;at:string;url:string}>
        draftQuantityBackground(storeId:string, listingId?:string, title?:string):Promise<{quantity:number|null;at:string;url:string}>
        schedulerPutConfig(storeId:string, publishMap:unknown, plan:unknown, fixedPreset:unknown):Promise<boolean>
        schedulerGetConfig(storeId:string):Promise<{publishMap:string;plan:string;fixedPreset:string}|null>
        onSchedulerChanged(callback:(payload:{storeId:string;map:EbayScheduledPublishMap})=>void):()=>void
        onSchedulerProductsChanged(callback:(payload:{storeId:string})=>void):()=>void
        setLocalPlatformCategory(localProductId:string, categoryId:string, categoryName:string):Promise<EbayLocalProduct>
        platformCategories(storeId:string, query:string):Promise<EbayPlatformCategoryOption[]>
        autoClassifyLocal(localProductId:string):Promise<{product:EbayLocalProduct;engine:'rule'|'llm'|'none';categoryId:string|null;categoryName:string;reason:string}>
        localCoreTerms(localProductId:string):Promise<{product:EbayLocalProduct;reason:string}>
        retryLocalMedia(localProductId:string):Promise<EbayLocalProduct>
        suggestResearchQuery(title:string,categoryName:string):Promise<{query:string|null;reason:string}>
        localProductSnapshots(localProductId:string):Promise<EbayLocalProductSnapshot[]>
        downloadLocalProduct(storeId:string,listingId:string):Promise<EbayLocalProduct>
        readProductByUrl(storeId:string,url:string):Promise<EbayLocalProduct>
        updateLocalProduct(localProductId:string,changes:EbayLocalProductUpdateInput):Promise<EbayLocalProduct>
        seedLocalProductFromPremium(storeId:string,draft:EbayOptimizationDraft,draftId:string):Promise<EbayLocalProduct>
        localProductMediaData(localProductId:string,mediaId:string):Promise<string>
        addLocalProductMedia(localProductId:string,input:EbayLocalProductMediaUploadInput):Promise<EbayLocalProductMedia>
        downloadLocalProductMedia(localProductId:string,urls:string[]):Promise<{media:EbayLocalProductMedia[];failures:string[]}>
        inspectLocalProductImages(localProductId:string):Promise<EbayImageVisualInspectionReport>
        inspectFinalImages(imageUrls:string[]):Promise<EbayImageInspectionReport>
        removeUnrecoverableImages(imageUrls:string[]):Promise<{drafts:number;products:number;removed:string[]}>
        localProductImageVisualReport(localProductId:string):Promise<EbayImageVisualInspectionReport|null>
        reviewLocalProductImageRule(input:EbayImageVisualReviewInput):Promise<EbayImageVisualInspectionReport>
        localProductRequirements(storeId:string,listingId:string,title:string,categoryId?:string,productId?:string):Promise<EbayLocalListingRequirements>
        localProductSpecificsSection(productId:string):Promise<{section:EbayItemSpecificsSection;sourceUrl:string;readAt:string}|null>
        categorySpecificsSection(storeId:string,categoryKey:string):Promise<{section:EbayItemSpecificsSection;sourceUrl:string;readAt:string}|null>
        businessPolicies(storeId:string,kind?:EbayBusinessPolicyKind):Promise<EbayStoreBusinessPolicy[]>
        prepareLocalProductRevision(localProductId:string):Promise<EbayLocalRevisionPreparationResult>
        fillCurrentTab(localProductId:string, mode:'auto'|'fixed', preset?:unknown):Promise<{url:string;mode:string;filledFields:string[];skippedFields:string[];warnings:string[];inferredFields:string[];filledAt:string}>
        fitmentPlan(localProductId:string):Promise<EbayFitmentPlan|null>
        applyFitment(localProductId:string,plan:EbayFitmentPlan):Promise<{status:'APPLIED'|'SKIPPED';reason:string;selectedTrims:string[];url:string;warnings?:string[]}>
        fitmentSection(localProductId:string):Promise<{plan:EbayFitmentPlan;applied:string[];sourceUrl:string;readAt:string}|null>
        saveCurrentDraft(localProductId?:string):Promise<{status:'SAVED'|'FAILED';url:string;message:string;savedAt:string;draftId:string;draftUrl:string}>
        draftRows(storeId:string):Promise<{rows:Array<{draftId:string;title:string;quantity:number|null;href:string;updatedText:string;order:number}>;pageOk:boolean;reason:string;url:string}>
        findActiveListingIdByTitle(title:string):Promise<{itemId:string;draftId?:string;url:string}>
        readCurrentDraftTitle():Promise<{title:string;url:string}>
        publishCurrentListing(localProductId?:string):Promise<{status:'PUBLISHED'|'FAILED';url:string;message:string;publishedAt:string;itemId:string}>
        readCurrentEbaySettings(storeId:string):Promise<{paymentPolicy:{current:string;options:Array<{id:string;text:string}>};shippingPolicy:{current:string;options:Array<{id:string;text:string}>};returnPolicy:{current:string;options:Array<{id:string;text:string}>};itemLocation:string;postalCode:string}>
        specificsLlmSuggestions(input:{title:string;descriptionText:string;slots:Array<{name:string;control:string;options:string[];maxLength:number}>}):Promise<Array<{name:string;value:string}>>
        removeLocalProduct(localProductId:string):Promise<boolean>
        removeLocalProductFromStage(localProductId:string):Promise<boolean>
        pushEbayCloudSession(session:{accessToken?:string;orgId?:string;scopeKey?:string;isOwner?:boolean;userId?:string}):void
        cloudSyncStatus():Promise<{online:boolean;lastSyncAt:string|null;message:string;offlineCacheMessage:string;warnings:string[]}>
        listingSyncStates(storeId:string):Promise<EbayListingSyncState[]>
        saveListingSyncState(input:{storeId:string;listingId:string;imageSimplified?:unknown;profitAssumptions?:unknown;baseUpdatedAt?:string}):Promise<EbayListingSyncState>
        migratePublished(storeId:string,localProductId:string,itemId:string):Promise<{migrated:boolean;title:string;itemId:string}>
        verifyPublishDrafts(storeId:string):Promise<import('../shared/ebayDraftDedup').EbayVerifiedPublishDraft[]>
        orphanPublishDrafts(storeId:string):Promise<import('../shared/ebayOrphanDrafts').OrphanPublishDraft[]>
        reconcilePublished(storeId:string,excludeIds?:string[]):Promise<Array<{localProductId:string;title:string;itemId:string}>>
        removeLocalListing(storeId:string,listingId:string):Promise<boolean>
        updateListingCategory(storeId:string,listingId:string,categoryId:string):Promise<EbayListing>
        syncListingDetails(storeId:string,listingId:string):Promise<EbayListing>
        marketResearch(storeId:string,listingId:string):Promise<EbayMarketResearchSnapshot|undefined>
        marketResearchHistory(storeId:string,listingId:string):Promise<EbayMarketResearchSnapshot[]>
        openMarketResearch(request:EbayMarketResearchRequest):Promise<string>
        runMarketResearch(request:EbayMarketResearchRequest):Promise<EbayMarketResearchSnapshot>
        decideMarketResearch(request:EbayMarketResearchDecisionRequest):Promise<EbayMarketResearchSnapshot>
        translateMarketResearchTerms(storeId:string,listingId:string,terms:string[]):Promise<{translations:Record<string,string>;snapshot?:EbayMarketResearchSnapshot;failed?:boolean;error?:string;unavailable?:string[]}>
        marketResearchBackfillReport():Promise<{at:string;items:Array<{listingId:string;title:string;status:'FILLED'|'SKIPPED'|'FAILED';message?:string}>}|null>
        translateMarketResearchGloss(storeId:string,listingId:string,terms:string[]):Promise<{translations:Record<string,string>;failed?:boolean;error?:string;unavailable?:string[]}>
        titleDecision(storeId:string,listingId:string):Promise<EbayTitleDecision|undefined>
        confirmTitleDecision(input:EbayTitleDecisionInput,accessToken?:string):Promise<EbayTitleDecision>
        sync(storeId:string):Promise<EbaySyncResult>
        uploadLedger(storeId:string):Promise<import('../shared/ebayLibrarySyncScope').EbayUploadLedgerRecord[]>
        scanActiveSkuMap(storeId:string):Promise<{complete:boolean;reason:string;rows:import('../shared/ebayActiveSkuScan').EbayActiveSkuRow[];expectedTotal:number|null}>
        cleanupNonAppListings(storeId:string,input:{confirmPhrase:string;expectedRemoveCount:number;activeSkuRows:Array<{listingId:string;sku:string}>;skuScanComplete:boolean}):Promise<{keepCount:number;removeCount:number;cloudDeleted:number;localDeleted:number}>
        categoryWorkspace(storeId:string):Promise<EbayCategoryWorkspace>
        syncCategories(storeId:string):Promise<EbayCategoryWorkspace>
        productSyncRuns(storeId:string):Promise<EbayProductSyncRun[]>
        pendingDirectorySync(storeId:string):Promise<EbayDirectoryProductSyncCheckpoint|undefined>
        controlDirectorySync(storeId:string,action:'PAUSE'|'RESUME'|'CANCEL'):Promise<{taskId:string;status:string}>
        onDirectorySyncProgress(callback:(progress:EbayDirectoryProductSyncProgress)=>void):()=>void
        syncDirectoryProducts(request:EbayDirectoryProductSyncRequest):Promise<EbayDirectoryProductSyncResult>
        confirmCollection(storeId:string):Promise<EbayCollectionImportResult>
        optimizeTitle(request:EbayTitleOptimizationRequest):Promise<EbayTitleOptimizationResult>
        optimizeTitleFromFacts(request:EbayTitleOptimizationRequest,accessToken?:string):Promise<EbayTitleOptimizationResult>
        titleFactsPreview(input:{storeId?:string;listingId:string},accessToken?:string):Promise<EbayTitleFactsPreview>
        titleStageDrafts(storeId:string,listingId:string):Promise<EbayTitleStageDraft[]>
        saveTitleStageDraft(input:EbayTitleStageDraftInput):Promise<EbayTitleStageDraft>
        optimizeContent(request:EbayContentOptimizationRequest,accessToken?:string):Promise<EbayContentOptimizationResult>
        contentOptimization(storeId:string,listingId:string):Promise<EbayContentOptimizationRecord|undefined>
        saveContentOptimization(input:EbayContentOptimizationRecordInput):Promise<EbayContentOptimizationRecord>
        translateContent(request:EbayContentTranslationRequest):Promise<EbayContentTranslationResult>
        exportOptimization(input:EbayOptimizationExportInput):Promise<EbayOptimizationExportResult|null>
        optimizationDrafts(storeId?:string):Promise<EbayOptimizationDraft[]>
        saveOptimizationDraft(input:EbayOptimizationDraftInput, accessToken?:string):Promise<EbayOptimizationDraft>
        validateOptimizationDraft(draftId:string):Promise<EbayPublishComplianceValidation>
        publishTasks(storeId?:string):Promise<EbayPublishTask[]>
        preparePublishTask(draftId:string):Promise<EbayPublishTask>
        generatePublishVideo(draftId:string, accessToken?:string):Promise<EbayPublishTask>
        preparePublishVideoUpload(draftId:string):Promise<EbayPublishTask>
        videoStudioConfiguration():Promise<EbayVideoStudioConfiguration>
        checkVideoStudioCapabilities():Promise<EbayVideoStudioConfiguration>
        verifyVideoStudioCapability(request:EbayVideoCapabilityVerificationRequest):Promise<EbayVideoStudioConfiguration>
        videoStudioProjects(listingId:string):Promise<EbayVideoStudioProject[]>
        confirmVideoStudioProject(listingId:string,projectId:string):Promise<EbayVideoStudioProject[]>
        pickVideoStudioImages():Promise<Array<{name:string;dataUrl:string}>>
        generateVideoStudio(request:EbayVideoStudioRequest, accessToken?:string):Promise<EbayVideoStudioProject>
        onVideoStudioProgress(callback:(progress:EbayVideoStudioProgress)=>void):()=>void
        acceptanceBatches(storeId:string):Promise<EbayAcceptanceBatch[]>
        runAcceptance(request:EbayAcceptanceRunRequest):Promise<EbayAcceptanceBatch>
      }
      image: {
        models(): Promise<ImageModelConnection>
        generate(request: ImageGenerationRequest, accessToken?: string, recoverable?: boolean): Promise<ImageGenerationResult>
        recoverAssets(urls: string[], accessToken?: string): Promise<{ items: import('../shared/contracts').ImageAssetRecoveryItem[] }>
        ground(request:EbayImageGroundingRequest):Promise<EbayImageGroundingPlan>
        extractPackageText(request:ImagePackageTextExtractionRequest):Promise<ImagePackageTextExtractionResult>
        reviewCandidate(request:EbayImageCandidateReviewRequest):Promise<EbayImageCandidateReview>
        suggestRoles(request:EbayImageRoleSuggestionRequest):Promise<EbayImageRoleSuggestionResult>
        stageGrounding(request:EbayStageGroundingRequest):Promise<EbayStageFactCard>
        marketingFacts(request:{title:string;description:string;itemSpecifics:Array<{name:string;value:string}>;listingId?:string}):Promise<EbayMarketingFacts|null>
        stageStoryboard(request:EbayStageStoryboardRequest):Promise<EbayStageStoryboardCard[]>
        stageModelRecommend(stage:EbayImageStage):Promise<EbayStageModelRecommendation>
        fingerprints(urls: string[]):Promise<Array<{ url: string; hash: string; background: 'WHITE' | 'NON_WHITE' | 'UNKNOWN' }>>
        realshift(request: RealShiftRequest): Promise<RealShiftResult>
                realshiftPreflight(): Promise<{ ok: boolean; message: string }>
        selectRealshift(reportPath: string, choice: 'original' | 'processed'): Promise<{ selectionPath: string }>
        pickRealshiftImage(): Promise<string | null>
        pickProductImages():Promise<ImportedProductSource|null>
        readProductUrl(url:string):Promise<ImportedProductSource>
        translateMarketing(request:ImageMarketingTranslationRequest):Promise<ImageMarketingTranslationResult>
      }
      advisor: AdvisorDesktopApi
      marketplace: {
        profiles(): Promise<{ platforms: MarketplacePlatformProfile[]; accounts: MarketplaceAccountProfile[] }>
        addAccount(platformCode: MarketplacePlatformCode, name: string): Promise<MarketplaceAccountProfile>
        activate(platformCode: MarketplacePlatformCode, accountId: string, strategy: NetworkStrategy): Promise<void>
        credentialStatus(accountId: string): Promise<MarketplaceCredentialStatus>
        saveCredential(input: MarketplaceCredentialInput): Promise<MarketplaceCredentialStatus>
        deleteCredential(accountId: string): Promise<MarketplaceCredentialStatus>
        openCredentialLogin(accountId: string, platformCode: string, loginUrl?: string): Promise<string>
        fillCredential(accountId: string, submit?: boolean): Promise<{ usernameFilled:boolean; passwordFilled:boolean; submitted:boolean; verificationRequired:boolean; url:string }>
      }
      articleCrawler: {
        status(): Promise<ArticleCrawlerStatus>
        start(): Promise<ArticleCrawlerStatus>
        stop(): Promise<ArticleCrawlerStatus>
        getConfig(): Promise<ArticleCrawlerConfig>
        saveConfig(input: Partial<ArticleCrawlerConfig>): Promise<ArticleCrawlerConfig>
        pickInstallPath(): Promise<string | null>
        openInstallDir(): Promise<void>
        openDataDir(): Promise<void>
        listArticles(): Promise<ArticleCrawlerSummary[]>
        extract(url: string): Promise<ArticleCrawlerSummary>
        importToKnowledge(request: { kbId?: string; filePaths: string[]; category?: string }): Promise<ArticleCrawlerImportResult>
      }
    }
  }
}

export type ArticleCrawlerServiceState = 'STOPPED' | 'STARTING' | 'RUNNING' | 'START_FAILED'

export interface ArticleCrawlerConfig {
  installPath: string
  webUiUrl: string
  dataDir: string
  autoStart: boolean
}

export interface ArticleCrawlerStatus {
  state: ArticleCrawlerServiceState
  config: ArticleCrawlerConfig
  dockerAvailable: boolean
  dockerComposeAvailable: boolean
  installPathValid: boolean
  dataDirValid: boolean
  webUiReachable: boolean
  message: string
  lastCheckedAt: string
}

export interface ArticleCrawlerSummary {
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
}

export interface ArticleCrawlerImportResult {
  kbId: string
  kbName: string
  uploaded: Array<{ fileName: string; docId: string }>
  failed: Array<{ fileName: string; error: string }>
}

declare global {
  const __BUILD_STAMP__: string
}

export {}
