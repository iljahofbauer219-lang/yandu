import { SharedCandidateApi, type SharedCandidateFetch } from './SharedCandidateApi'
import type {
  ComparisonPromotionRequest,
  ComparisonPromotionResult,
  ComparisonRecordView,
  ComparisonUpdateRequest,
  InboundConfirmResult,
  InboundProcessingItem,
  InboundSnapshot,
  SelectionCatalogItem,
  SelectionDecision,
  SelectionImportRequest,
  SupplyWarehouseProduct,
  WorkflowHistoryExport,
  WorkflowMigrationResult
} from '../../shared/contracts'

export type WorkflowFetch = SharedCandidateFetch

export interface WorkflowStore {
  readWorkflowCache(orgId: string, domain: string): { data: unknown; fetchedAt: string } | null
  writeWorkflowCache(orgId: string, domain: string, data: unknown, fetchedAt: string): void
}

interface WorkflowCoordinatorOptions {
  store: WorkflowStore
  fetch?: WorkflowFetch
  now?: () => string
}

type Domain = 'selections' | 'warehouse' | 'comparisons' | 'warehouseDelisted'

const PATH: Record<Domain, string> = {
  selections: '/api/collection/selections',
  warehouse: '/api/collection/warehouse/products',
  comparisons: '/api/collection/comparisons',
  warehouseDelisted: '/api/collection/warehouse/products/delisted'
}

export class SharedWorkflowCoordinator {
  private readonly store: WorkflowStore
  private readonly api: SharedCandidateApi
  private readonly now: () => string

  constructor(options: WorkflowCoordinatorOptions) {
    this.store = options.store
    this.api = new SharedCandidateApi(options.fetch)
    this.now = options.now ?? (() => new Date().toISOString())
  }

  private async readDomain<T>(orgId: string, accessToken: string, domain: Domain): Promise<T[]> {
    try {
      const data = await this.api.request(PATH[domain], accessToken) as T[]
      this.store.writeWorkflowCache(orgId, domain, data, this.now())
      return data
    } catch (error) {
      if ((error as { status?: unknown })?.status === 401) throw error
      const cached = this.store.readWorkflowCache(orgId, domain)
      if (cached) return cached.data as T[]
      throw error
    }
  }

  private async refresh(orgId: string, accessToken: string, ...domains: Domain[]): Promise<void> {
    for (const domain of domains) {
      try {
        const data = await this.api.request(PATH[domain], accessToken)
        this.store.writeWorkflowCache(orgId, domain, data, this.now())
      } catch { /* 刷新失败保留旧缓存，不阻断已成功的写操作 */ }
    }
  }

  listSelections(orgId: string, accessToken: string): Promise<SelectionCatalogItem[]> {
    return this.readDomain<SelectionCatalogItem>(orgId, accessToken, 'selections')
  }

  listWarehouse(orgId: string, accessToken: string): Promise<SupplyWarehouseProduct[]> {
    return this.readDomain<SupplyWarehouseProduct>(orgId, accessToken, 'warehouse')
  }

  listComparisons(orgId: string, accessToken: string): Promise<ComparisonRecordView[]> {
    return this.readDomain<ComparisonRecordView>(orgId, accessToken, 'comparisons')
  }

  async importSelection(orgId: string, accessToken: string, request: SelectionImportRequest): Promise<SelectionCatalogItem> {
    const result = await this.api.request('/api/collection/selections/import', accessToken, 'POST', request) as SelectionCatalogItem
    await this.refresh(orgId, accessToken, 'selections')
    return result
  }

  async decideSelection(orgId: string, accessToken: string, id: string, decision: SelectionDecision): Promise<SelectionCatalogItem> {
    const result = await this.api.request(`/api/collection/selections/${encodeURIComponent(id)}/decision`, accessToken, 'POST', { decision }) as SelectionCatalogItem
    await this.refresh(orgId, accessToken, 'selections', 'warehouse')
    return result
  }

  async categorizeSelection(orgId: string, accessToken: string, id: string, category: string, subcategory: string, tertiaryCategory: string): Promise<SelectionCatalogItem> {
    const result = await this.api.request(`/api/collection/selections/${encodeURIComponent(id)}/category`, accessToken, 'POST', { category, subcategory, tertiaryCategory }) as SelectionCatalogItem
    await this.refresh(orgId, accessToken, 'selections')
    return result
  }

  async returnSelection(orgId: string, accessToken: string, id: string): Promise<void> {
    await this.api.request(`/api/collection/selections/${encodeURIComponent(id)}`, accessToken, 'DELETE')
    await this.refresh(orgId, accessToken, 'selections', 'warehouse')
  }

  async importComparison(orgId: string, accessToken: string, product: unknown): Promise<ComparisonRecordView> {
    const result = await this.api.request('/api/collection/comparisons/import', accessToken, 'POST', { product }) as ComparisonRecordView
    await this.refresh(orgId, accessToken, 'comparisons')
    return result
  }

  async updateComparison(orgId: string, accessToken: string, request: ComparisonUpdateRequest): Promise<ComparisonRecordView> {
    const result = await this.api.request('/api/collection/comparisons/update', accessToken, 'POST', request) as ComparisonRecordView
    await this.refresh(orgId, accessToken, 'comparisons')
    return result
  }

  async promoteComparison(orgId: string, accessToken: string, request: ComparisonPromotionRequest): Promise<ComparisonPromotionResult> {
    const result = await this.api.request('/api/collection/comparisons/promote', accessToken, 'POST', request) as ComparisonPromotionResult
    await this.refresh(orgId, accessToken, 'comparisons', 'selections', 'warehouse')
    return result
  }

  /** 候选排除身份集：组织级 SUPPLY 优选（任意决策）＋入库（ACTIVE），按 平台:URL，全组织一致 */
  async excludedSupplyKeys(orgId: string, accessToken: string): Promise<Set<string>> {
    const [selections, warehouse] = await Promise.all([
      this.listSelections(orgId, accessToken),
      this.listWarehouse(orgId, accessToken)
    ])
    const keys = new Set<string>()
    for (const item of selections) {
      if (item.sourceArea === 'SUPPLY' && item.sourceUrl) keys.add(`${item.platformCode}:${item.sourceUrl}`)
    }
    for (const item of warehouse) {
      if (item.sourceUrl) keys.add(`${item.warehouseCode}:${item.sourceUrl}`)
    }
    return keys
  }

  /** 历史工作流合并迁移：dryRun=true 仅取只读 diff 供确认框预览；dryRun=false 服务端先写成功后刷新优选/入库缓存。 */
  async migrateHistory(orgId: string, accessToken: string, history: WorkflowHistoryExport, dryRun: boolean): Promise<WorkflowMigrationResult> {
    const result = await this.api.request('/api/collection/workflow/migrate-history', accessToken, 'POST', { ...history, dryRun }) as WorkflowMigrationResult
    if (!dryRun) await this.refresh(orgId, accessToken, 'selections', 'warehouse')
    return result
  }

  listDelistedWarehouse(orgId: string, accessToken: string): Promise<SupplyWarehouseProduct[]> {
    return this.readDomain<SupplyWarehouseProduct>(orgId, accessToken, 'warehouseDelisted')
  }

  async getWarehouseProduct(orgId: string, accessToken: string, id: string): Promise<SupplyWarehouseProduct> {
    return await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}`, accessToken) as SupplyWarehouseProduct
  }

  /** 入库变更服务端先写：成功后刷新组织缓存，保证读共享/写共享一致。 */
  async setWarehouseRegion(orgId: string, accessToken: string, id: string, region: string): Promise<SupplyWarehouseProduct> {
    const result = await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}/region`, accessToken, 'POST', { region }) as SupplyWarehouseProduct
    await this.refresh(orgId, accessToken, 'warehouse')
    return result
  }

  async delistWarehouse(orgId: string, accessToken: string, id: string, reason: string): Promise<SupplyWarehouseProduct> {
    const result = await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}/delist`, accessToken, 'POST', { reason }) as SupplyWarehouseProduct
    await this.refresh(orgId, accessToken, 'warehouse', 'warehouseDelisted')
    return result
  }

  async restoreWarehouse(orgId: string, accessToken: string, id: string): Promise<SupplyWarehouseProduct> {
    const result = await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}/restore`, accessToken, 'POST', {}) as SupplyWarehouseProduct
    await this.refresh(orgId, accessToken, 'warehouse', 'warehouseDelisted')
    return result
  }

  async returnWarehouseToPreferred(orgId: string, accessToken: string, id: string): Promise<SupplyWarehouseProduct> {
    const result = await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}/return-preferred`, accessToken, 'POST', {}) as SupplyWarehouseProduct
    await this.refresh(orgId, accessToken, 'warehouse', 'selections')
    return result
  }

  /** 核心商品词服务端共享读写（全组织一致，不按机器隔离）。 */
  async getWarehouseCoreTerms(orgId: string, accessToken: string, id: string): Promise<{ coreTermZh: string; coreTermEn: string }> {
    return await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}/core-terms`, accessToken) as { coreTermZh: string; coreTermEn: string }
  }

  async setWarehouseCoreTerms(orgId: string, accessToken: string, id: string, coreTermZh: string, coreTermEn: string): Promise<{ coreTermZh: string; coreTermEn: string }> {
    return await this.api.request(`/api/collection/warehouse/products/${encodeURIComponent(id)}/core-terms`, accessToken, 'PUT', { coreTermZh, coreTermEn }) as { coreTermZh: string; coreTermEn: string }
  }

  // ---------------------------------------------------------------- 入库队列（服务端组织共享真值；本地 SQLite 仅缓存）

  async listInbound(orgId: string, accessToken: string): Promise<InboundProcessingItem[]> {
    return await this.api.request('/api/collection/inbound', accessToken) as InboundProcessingItem[]
  }

  async intakeInbound(orgId: string, accessToken: string, rows: Array<{ id?: string; origin: string; sourceId: string; selectionId?: string; warehouseProductId?: string | null; region?: string; snapshot: unknown; resetConfirmed?: boolean }>): Promise<InboundProcessingItem[]> {
    return await this.api.request('/api/collection/inbound/intake', accessToken, 'POST', { rows }) as InboundProcessingItem[]
  }

  async reeditInbound(orgId: string, accessToken: string, id: string, snapshot: InboundSnapshot): Promise<InboundProcessingItem[]> {
    return await this.api.request(`/api/collection/inbound/${encodeURIComponent(id)}/reedit`, accessToken, 'POST', { snapshot }) as InboundProcessingItem[]
  }

  async confirmInbound(orgId: string, accessToken: string, id: string): Promise<InboundConfirmResult> {
    const result = await this.api.request(`/api/collection/inbound/${encodeURIComponent(id)}/confirm`, accessToken, 'POST', {}) as InboundConfirmResult
    await this.refresh(orgId, accessToken, 'warehouse')
    return result
  }

  async rejectInbound(orgId: string, accessToken: string, id: string): Promise<InboundProcessingItem[]> {
    return await this.api.request(`/api/collection/inbound/${encodeURIComponent(id)}/reject`, accessToken, 'POST', {}) as InboundProcessingItem[]
  }

  async reopenInbound(orgId: string, accessToken: string, id: string): Promise<InboundProcessingItem[]> {
    return await this.api.request(`/api/collection/inbound/${encodeURIComponent(id)}/reopen`, accessToken, 'POST', {}) as InboundProcessingItem[]
  }

  async returnInbound(orgId: string, accessToken: string, warehouseProductId: string): Promise<InboundConfirmResult> {
    const result = await this.api.request('/api/collection/inbound/return', accessToken, 'POST', { warehouseProductId }) as InboundConfirmResult
    await this.refresh(orgId, accessToken, 'warehouse')
    return result
  }
}
