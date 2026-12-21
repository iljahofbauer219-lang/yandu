export type SupplyPlatformCode = '1688' | 'TAOBAO' | 'TMALL' | 'JD' | 'PINDUODUO' | 'DOUYIN' | 'XIAOHONGSHU' | 'KUAISHOU' | 'GIGACLOUD' | 'YIWUGO' | 'CUSTOM'
export type SelectionMode = 'FORWARD_SUPPLY' | 'REVERSE_MARKET'
export type CollectionMethod = 'KEYWORD' | 'PRODUCT_URL' | 'CATEGORY_URL'
export type MarketplacePlatformCode = 'OZON' | 'AMAZON' | 'EBAY' | 'ALIEXPRESS' | 'TEMU'
export type NetworkStrategy = 'LOCAL_DIRECT' | 'SYSTEM' | 'PROXY_PROFILE'
export type SelectionRulePreset = 'BALANCED' | 'QUALITY_FIRST' | 'SALES_FIRST' | 'SUPPLY_FIRST' | 'LOW_RISK'
export type CollectionProtectionMode = 'CAUTIOUS' | 'STANDARD' | 'FAST'
export type GigaSellerIndexFilter = 'ANY' | 'NEW' | 'GE90' | 'GE80' | 'GE70' | 'GE60' | 'LT60'
export type GigaReturnRateFilter = 'ANY' | 'LOW' | 'MEDIUM' | 'HIGH'
export type CandidateArea = 'SUPPLY' | 'MARKET'
export type TaskStage = 'CREATED' | 'PREVIEW_RUNNING' | 'PREVIEW_READY' | 'CONFIRM_RUNNING' | 'OZON_LIST_PENDING' | 'OZON_LIST_RUNNING' | 'OZON_LIST_COMPLETED' | 'SUPPLY_LIST_RUNNING' | 'SUPPLY_LIST_COMPLETED' | 'PAUSED' | 'FAILED'

export interface SelectionTaskDraft {
  selectionMode: SelectionMode
  marketplacePlatform: MarketplacePlatformCode
  marketplaceAccountId: string
  networkStrategy: NetworkStrategy
  selectionRulePreset: SelectionRulePreset
  minimumSelectionScore: number
  selectionDimensions: string[]
  requiredSupplierBadges: string[]
  maxCategoryTopRank: number
  minimumReturnRate: number
  minimumNetworkSales: number
  minimumServiceRating: number
  collectionMethod: CollectionMethod
  sourceUrl: string
  maxPages: number
  supplyPlatforms: SupplyPlatformCode[]
  sourcePlatform?: string
  targetPlatform?: string
  maxMoq: number
  minSupplierYears: number
  onlyVerifiedSupplier: boolean
  gigaSellerIndexFilter: GigaSellerIndexFilter
  gigaReturnRateFilter: GigaReturnRateFilter
  name: string
  ozonUrl: string
  keyword: string
  targetQuantity: number
  minPrice: number
  maxPrice: number
  minRating: number
  minReviews: number
  maxProducts: number
  collectionProtectionEnabled: boolean
  collectionProtectionMode: CollectionProtectionMode
  collectionBatchSize: number
  collectionRestMinSeconds: number
  collectionRestMaxSeconds: number
  collectionMaxRunMinutes: number
  collectionAutoPause: boolean
  exchangeRate: number
  targetMargin: number
}

export interface SelectionTask extends SelectionTaskDraft {
  id: string
  stage: TaskStage
  createdAt: string
}

export interface CollectedOzonProduct {
  productId: string
  url: string
  title: string
  priceText: string
  originalPriceText: string
  imageUrl: string
  brand: string
  attributeCount: number | null
  candidateDeletedAt?: string
}

export interface SupplyCategoryLevel {
  id: string
  name: string
}

export interface SupplySourceCategory {
  platformCode: 'GIGACLOUD'
  catalogVersion: string
  level1?: SupplyCategoryLevel
  level2?: SupplyCategoryLevel
  level3?: SupplyCategoryLevel
  pathIds: string[]
  pathNames: string[]
  capturedFrom: 'PRODUCT_URL' | 'BREADCRUMB' | 'PAGE_CONTEXT'
  status: 'EXACT' | 'PARTIAL' | 'NEEDS_REVIEW'
  capturedAt: string
}

export interface CollectedSupplyProduct {
  platformCode: string
  productId: string
  url: string
  title: string
  imageUrl: string
  priceText: string
  salesText: string
  shippingFeeText?: string
  sellableInventory?: number | null
  gigaIndex?: number | null
  gigaIndexText?: string
  collectedAt?: string
  collectedBy?: string
  addedAt?: string
  promotionText?: string
  supplierName: string
  supplierBadges: string[]
  categoryTopRank: number | null
  returnRate: number | null
  networkSalesCount: number | null
  serviceRating: number | null
  serviceDetails: Record<string, number>
  dataCompleteness: number
  score: number
  grade: 'A' | 'B' | 'C' | 'REJECTED'
  dimensionScores: Record<string, number>
  recommendation: string
  riskFlags: string[]
  selected: boolean
  sourceCategory?: SupplySourceCategory
  candidateDeletedAt?: string
}

export interface CandidateCollectionRun {
  id: string
  taskId: string
  candidateArea: CandidateArea
  platformCode: string
  collectionMethod: CollectionMethod
  sourceEntry: string
  requestedCount: number
  collectedCount: number
  newCount: number
  updatedCount: number
  selectedCount: number
  status: string
  startedAt: string
  completedAt: string
}

export interface CandidateCollectionRecord {
  candidateArea: CandidateArea
  candidateKey: string
  collectionRunId: string
  platformCode: string
  collectionMethod: CollectionMethod
  sourceEntry: string
  sourceRank: number
  collectedAt: string
}

export type CandidateFactsPatch = Partial<Pick<CollectedSupplyProduct,
  | 'title'
  | 'imageUrl'
  | 'priceText'
  | 'shippingFeeText'
  | 'sellableInventory'
  | 'gigaIndex'
  | 'gigaIndexText'
  | 'supplierName'
  | 'sourceCategory'
>>

export interface CandidateWorkspace {
  products: CollectedOzonProduct[]
  supplyProducts: CollectedSupplyProduct[]
  runs: CandidateCollectionRun[]
  records: CandidateCollectionRecord[]
}

export interface CandidateUpdateRequest {
  candidateArea: CandidateArea
  candidateKeys: string[]
}

export type CollectorDuplicateStage = 'CANDIDATE' | 'SELECTION' | 'WAREHOUSE' | 'HISTORY' | 'ELIMINATED'

export interface CollectorDuplicateProduct {
  platformCode: string
  productId: string
  title: string
  stage: CollectorDuplicateStage
  message: string
}

export interface CollectorPluginImportResult {
  imported: number
  updated: number
  total: number
  blocked: number
  duplicates: CollectorDuplicateProduct[]
  mapped?: CollectedSupplyProduct[]
}

export interface SharedCandidateImportRequest {
  operationId?: string
  task: SelectionTask
  products: CollectedSupplyProduct[]
}

export type SharedCandidateDisposition = 'INSERTED' | 'ACTIVE_CANDIDATE' | 'SELECTION' | 'WAREHOUSE' | 'HISTORY' | 'ELIMINATED' | 'BATCH_DUPLICATE'

export interface SharedCandidateDecision {
  operationId: string
  candidateKey: string
  identityKey: string
  disposition: SharedCandidateDisposition
  message: string
}

export interface SharedCandidateImportResult extends CollectorPluginImportResult {
  decisions: SharedCandidateDecision[]
  workspace: CandidateWorkspace
}

export interface SharedCandidateOutboxItem {
  id: string
  orgId: string
  task: SelectionTask
  products: CollectedSupplyProduct[]
  requestFingerprint: string
  status: 'PENDING' | 'RETRY' | 'BLOCKED'
  attemptCount: number
  lastError: string
  createdAt: string
  updatedAt: string
}

export type SharedCandidateSyncStatus = 'SYNCED' | 'PENDING' | 'RETRY' | 'BLOCKED' | 'OFFLINE_CACHE' | 'UNAVAILABLE' | 'SIGNED_OUT'

export interface SharedCandidateSyncState {
  status: SharedCandidateSyncStatus
  pendingCount: number
  lastSyncedAt: string | null
  message: string
}

export interface SharedCandidateView extends CandidateWorkspace {
  orgId: string
  sync: SharedCandidateSyncState
}
