/**
 * 选品采集域数据层类型：移植自 src/shared/contracts.ts 选品采集段。
 * 仅保留数据层往返所需类型；浏览器采集动作、插件状态等留在客户端。
 */

import type {
  CandidateArea,
  CandidateCollectionRecord,
  CandidateCollectionRun,
  CandidateFactsPatch,
  CandidateUpdateRequest,
  CandidateWorkspace,
  CollectedOzonProduct,
  CollectedSupplyProduct,
  CollectionMethod,
  CollectionProtectionMode,
  CollectorDuplicateProduct,
  CollectorDuplicateStage,
  CollectorPluginImportResult,
  GigaReturnRateFilter,
  GigaSellerIndexFilter,
  MarketplacePlatformCode,
  NetworkStrategy,
  SelectionMode,
  SelectionRulePreset,
  SelectionTask,
  SelectionTaskDraft,
  SharedCandidateDecision,
  SharedCandidateDisposition,
  SharedCandidateImportRequest,
  SharedCandidateImportResult,
  SupplyCategoryLevel,
  SupplyPlatformCode,
  SupplySourceCategory,
  TaskStage
} from '@sourcing/candidate-domain'

export type {
  CandidateArea,
  CandidateCollectionRecord,
  CandidateCollectionRun,
  CandidateFactsPatch,
  CandidateUpdateRequest,
  CandidateWorkspace,
  CollectedOzonProduct,
  CollectedSupplyProduct,
  CollectionMethod,
  CollectionProtectionMode,
  CollectorDuplicateProduct,
  CollectorDuplicateStage,
  CollectorPluginImportResult,
  GigaReturnRateFilter,
  GigaSellerIndexFilter,
  MarketplacePlatformCode,
  NetworkStrategy,
  SelectionMode,
  SelectionRulePreset,
  SelectionTask,
  SelectionTaskDraft,
  SharedCandidateDecision,
  SharedCandidateDisposition,
  SharedCandidateImportRequest,
  SharedCandidateImportResult,
  SupplyCategoryLevel,
  SupplyPlatformCode,
  SupplySourceCategory,
  TaskStage
}

export interface MarketplacePlatformProfile {
  code: MarketplacePlatformCode
  name: string
  homeUrl: string
  defaultNetworkStrategy: NetworkStrategy
  collectorReady: boolean
}

export interface MarketplaceAccountProfile {
  id: string
  platformCode: MarketplacePlatformCode
  name: string
  networkStrategy: NetworkStrategy
  status: string
}

export interface MarketplaceProfiles {
  platforms: MarketplacePlatformProfile[]
  accounts: MarketplaceAccountProfile[]
}

export type LoginAutomationMode = 'SESSION_ONLY' | 'AUTO_FILL'

export interface MarketplaceCredentialStatus {
  accountId: string
  username: string
  passwordSaved: boolean
  mode: string
  updatedAt?: string
}

export interface MarketplaceCredentialSaveInput {
  accountId: string
  platformCode: string
  username: string
  encryptedPassword: string
  mode: string
}

// 淘汰产品收录追踪（与客户端 contracts 同构）
export type EliminatedOrigin = 'SELECTION' | 'CANDIDATE'
export type EliminatedRecordStatus = 'ACTIVE' | 'REENABLED'

export interface EliminatedProductRecord {
  id: string
  identityKey: string
  platformCode: string
  productId: string
  sourceUrl: string
  title: string
  imageUrl: string
  priceText: string
  origin: EliminatedOrigin
  originRecordId: string
  reason: string
  operator: string
  status: EliminatedRecordStatus
  eliminatedAt: string
  reenabledAt: string | null
}

export interface EliminateRequest {
  origin: EliminatedOrigin
  recordId?: string
  url?: string
  platformCode?: string
  productId?: string
  title?: string
  imageUrl?: string
  priceText?: string
  reason?: string
  operator: string
}

/** getLatestWorkspace 返回形状：最新任务及其候选（与客户端 CollectionPreviewResult 同构） */
export interface PersistedWorkspace {
  task: SelectionTask
  products: CollectedOzonProduct[]
  supplyProducts: CollectedSupplyProduct[]
}

export type SelectionDecision = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface SelectionCatalogItem {
  id: string
  taskId: string
  sourceArea: CandidateArea
  sourceUrl: string
  productId: string
  platformCode: string
  title: string
  imageUrl: string
  priceText: string
  score: number
  category: string
  subcategory: string
  tertiaryCategory: string
  decision: SelectionDecision
  reason: string
  recommendation: string
  riskFlags: string[]
  comparisonId?: string
  supplierUrl?: string
  landedCostCny?: number
  estimatedProfitCny?: number
  estimatedMargin?: number
  collectedAt?: string
  collectedBy?: string
  sourceFacts?: Partial<CollectedSupplyProduct>
  updatedAt: string
}

export type SupplyWarehouseCode = '1688' | 'GIGACLOUD'

export interface SupplyWarehouseProduct {
  id: string
  warehouseCode: SupplyWarehouseCode
  selectionId: string
  sourceUrl: string
  productId: string
  title: string
  imageUrl: string
  priceText: string
  supplierName: string
  category: string
  subcategory: string
  tertiaryCategory: string
  status: 'ACTIVE' | 'ARCHIVED' | 'DELISTED'
  region?: string
  delistedReason?: string
  delistedAt?: string | null
  collectedAt?: string
  collectedBy?: string
  sourceFacts?: Record<string, unknown>
  shippingFeeText?: string
  gigaIndex?: number | null
  gigaIndexText?: string
  sellableInventory?: number | null
  salesText?: string
  updatedAt: string
}

export interface MarketplaceSelectionProduct {
  id: string
  marketplaceCode: MarketplacePlatformCode
  supplyProductId: string
  warehouseCode: SupplyWarehouseCode
  sourceUrl: string
  productId: string
  title: string
  imageUrl: string
  priceText: string
  category: string
  status: 'SELECTED' | 'READY' | 'REJECTED'
  mediaStatus: 'PENDING' | 'PROCESSING' | 'READY'
  updatedAt: string
}

export type MarketplaceMediaAssetType = 'ORIGINAL' | 'AI_GENERATED' | 'REALSHIFT'

export interface MarketplaceMediaAsset {
  id: string
  marketplaceSelectionId: string
  marketplaceCode: MarketplacePlatformCode
  assetType: MarketplaceMediaAssetType
  imageUrl: string
  localPath: string
  selected: boolean
  createdAt: string
}

export type MarketplacePublishStatus = 'DRAFT' | 'VALIDATED' | 'SELLER_DRAFT' | 'REVIEW' | 'PUBLISHED' | 'FAILED'

export interface MarketplacePublishDraft {
  id: string
  marketplaceCode: MarketplacePlatformCode
  marketplaceSelectionId: string
  platformSku: string
  title: string
  imageUrl: string
  priceText: string
  storeId: string
  status: MarketplacePublishStatus
  checks: string[]
  error?: string
  platformProductId?: string
  updatedAt: string
}

export interface MarketplacePublishDraftUpdate {
  id: string
  storeId?: string
  status?: MarketplacePublishStatus
  checks?: string[]
  error?: string
}

export interface MarketplacePublishAudit {
  id: string
  marketplaceCode: MarketplacePlatformCode
  draftId?: string
  action: string
  detail: string
  createdAt: string
}

export interface SelectionImportRequest {
  sourceArea: CandidateArea
  product: CollectedOzonProduct | CollectedSupplyProduct
  category: string
  subcategory: string
  tertiaryCategory?: string
  comparison?: ComparisonRecordView
}

export type ComparisonDecision = 'PENDING' | 'REVIEW' | 'RECOMMENDED' | 'REJECTED' | 'FAILED'

export interface ComparisonSupplierMatch {
  url: string
  productId: string
  title: string
  imageUrl: string
  supplierName: string
  price: number
  priceText: string
  moq: number
  matchScore: number
  supplyScore: number
  recommendation: string
  riskFlags: string[]
  binding: 'NONE' | 'PRIMARY' | 'BACKUP'
}

export interface ComparisonCostSettings {
  exchangeRate: number
  commissionRate: number
  domesticShipping: number
  packagingCost: number
  internationalLogistics: number
  fulfillmentCost: number
  advertisingRate: number
  returnLossRate: number
  taxRate: number
  otherCost: number
}

export interface ComparisonRecordView {
  id: string
  taskId: string
  marketProduct: CollectedOzonProduct
  suppliers: ComparisonSupplierMatch[]
  decision: ComparisonDecision
  sellingPriceRub: number
  sellingPriceCny: number
  purchasePriceCny: number
  landedCostCny: number
  estimatedProfitCny: number
  estimatedMargin: number
  settings: ComparisonCostSettings
  selectionDecision?: SelectionDecision
  warehouseProductId?: string
  updatedAt: string
}

export interface ComparisonImportRequest {
  product: CollectedOzonProduct
}

export interface ComparisonUpdateRequest {
  id: string
  decision?: ComparisonDecision
  supplierUrl?: string
  binding?: 'NONE' | 'PRIMARY' | 'BACKUP'
  purchasePriceCny?: number
  settings?: ComparisonCostSettings
}

export interface ComparisonPromotionRequest {
  id: string
  category: string
  subcategory: string
  tertiaryCategory: string
}

export interface ComparisonPromotionResult {
  comparison: ComparisonRecordView
  selection: SelectionCatalogItem
  warehouseProduct: SupplyWarehouseProduct
}

export interface WorkflowCounts {
  collected: number
  compared: number
  selected: number
  stocked: number
  listed: number
  purchasing: number
  reconciled: number
}

/** 历史工作流合并迁移：客户端登录时一次性把本机历史优选/入库保真合并进组织共享真值。
 *  输入为客户端原始记录的扁平对象（zod .passthrough() 保留全部字段），服务端整对象存 payload 保真。 */
export interface WorkflowHistorySelection {
  id: string
  taskId: string
  sourceUrl: string
  decision: SelectionDecision
  reason?: string
  comparisonId?: string | null
  updatedAt: string
  sourceArea?: CandidateArea
  platformCode?: string
  productId?: string
  title?: string
  collectedAt?: string
  collectedBy?: string
}

export interface WorkflowHistoryWarehouse {
  id: string
  warehouseCode: string
  selectionId?: string | null
  sourceUrl: string
  status: string
  updatedAt: string
  productId?: string
  title?: string
  imageUrl?: string
  priceText?: string
  supplierName?: string
  category?: string
  subcategory?: string
  tertiaryCategory?: string
  region?: string
  delistedReason?: string
  delistedAt?: string | null
  collectedAt?: string
  collectedBy?: string
  createdAt?: string
}

export interface WorkflowHistoryElimination {
  id?: string
  identityKey?: string
  platformCode: string
  productId?: string
  sourceUrl: string
  title?: string
  imageUrl?: string
  priceText?: string
  origin: 'SELECTION' | 'CANDIDATE'
  originRecordId?: string
  reason?: string
  operator?: string
  status: 'ACTIVE' | 'REENABLED'
  eliminatedAt: string
  reenabledAt?: string | null
}

export interface WorkflowMigrationResult {
  dryRun: boolean
  selToCreate: number
  selSkipped: number
  whToCreate: number
  whSkipped: number
  selCreated: number
  whCreated: number
  inboundToCreate: number
  inboundSkipped: number
  inboundCreated: number
  elimToCreate?: number
  elimSkipped?: number
  elimCreated?: number
}

/** 入库队列组织共享视图（服务端真值；客户端 SQLite 仅作缓存） */
export interface InboundQueueItemView {
  id: string
  origin: string
  sourceId: string
  selectionId: string
  warehouseProductId: string | null
  region: string
  status: string
  snapshot: Record<string, unknown>
  createdAt: string
  updatedAt: string
  confirmedAt: string | null
}

/** 队列入库行（ERP intake／抄送货盘／退回共用）：按 origin+sourceId 幂等 */
export interface InboundQueueIntakeRow {
  id?: string
  origin: string
  sourceId: string
  selectionId?: string
  warehouseProductId?: string | null
  region?: string
  snapshot: Record<string, unknown>
  resetConfirmed?: boolean
}

/** 登录自动迁移的队列存量行（全保真：含状态/时间戳） */
export interface InboundQueueMigrationRow extends InboundQueueIntakeRow {
  status?: string
  createdAt?: string
  updatedAt?: string
  confirmedAt?: string | null
}
