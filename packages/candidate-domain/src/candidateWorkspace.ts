import { candidateUrlKey } from './candidateKeys'
import type { CandidateWorkspace, CollectedSupplyProduct, SharedCandidateOutboxItem, SharedCandidateSyncState, SharedCandidateView } from './types'

export function mergeSharedCandidateWorkspace(
  local: CandidateWorkspace,
  shared: CandidateWorkspace | null,
  outbox: SharedCandidateOutboxItem[],
  orgId: string,
  sync: SharedCandidateSyncState
): SharedCandidateView {
  const byUrl = new Map<string, CollectedSupplyProduct>()
  for (const product of shared?.supplyProducts ?? []) byUrl.set(candidateUrlKey(product), product)
  for (const item of outbox) {
    if (item.orgId !== orgId) continue
    for (const product of item.products) {
      const key = candidateUrlKey(product)
      if (!byUrl.has(key)) byUrl.set(key, { ...product, selected: false, candidateDeletedAt: undefined })
    }
  }
  const localMarketRuns = local.runs.filter(item => item.candidateArea === 'MARKET')
  const localMarketRecords = local.records.filter(item => item.candidateArea === 'MARKET')
  return {
    orgId,
    sync,
    products: local.products,
    supplyProducts: [...byUrl.values()],
    runs: [...(shared?.runs ?? []).filter(item => item.candidateArea === 'SUPPLY'), ...localMarketRuns],
    records: [...(shared?.records ?? []).filter(item => item.candidateArea === 'SUPPLY'), ...localMarketRecords]
  }
}

export function sharedCollectedUrls(view: SharedCandidateView, platformCode?: string): string[] {
  return [...new Set(view.supplyProducts
    .filter(item => item.url && (!platformCode || item.platformCode === platformCode))
    .map(item => item.url))]
}
