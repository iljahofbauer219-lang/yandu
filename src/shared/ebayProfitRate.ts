export function resolveUnsavedEbayExchangeRate(liveCnyPerUsd: unknown, fallback: number): number {
  const live = Number(liveCnyPerUsd)
  return Number.isFinite(live) && live > 0 ? live : fallback
}
