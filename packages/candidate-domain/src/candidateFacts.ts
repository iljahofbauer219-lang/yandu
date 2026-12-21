const CATEGORY_RANK: Record<string, number> = { EXACT: 2, PARTIAL: 1, NEEDS_REVIEW: 0 }

function categoryRank(value: unknown): number {
  if (!value || typeof value !== 'object') return -1
  const status = String((value as { status?: unknown }).status ?? '')
  return CATEGORY_RANK[status] ?? -1
}

export function mergeCandidateFacts(oldFacts: Record<string, unknown>, next: Record<string, unknown>): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...oldFacts }
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined || value === null || value === '') continue
    if (key === 'sourceCategory' && categoryRank(value) < categoryRank(merged.sourceCategory)) continue
    merged[key] = value
  }
  return merged
}

export function deriveSupplyCandidateFacts<T extends Record<string, any>>(product: T): T {
  const hasGigaIndex = product.gigaIndex !== null && product.gigaIndex !== undefined
  const score = hasGigaIndex ? Math.max(0, Math.min(100, Math.round(product.gigaIndex))) : 0
  return {
    ...product,
    supplierBadges: hasGigaIndex ? ['GIGA_INDEX'] : [],
    score,
    grade: hasGigaIndex ? (score >= 80 ? 'A' : score >= 65 ? 'B' : 'C') : 'REJECTED',
    dataCompleteness: Math.round([product.imageUrl, product.priceText, product.shippingFeeText, product.sellableInventory !== null && product.sellableInventory !== undefined, hasGigaIndex, product.sourceCategory?.pathIds?.length].filter(Boolean).length / 6 * 100),
    recommendation: hasGigaIndex ? `GIGA Index ${product.gigaIndex} · 候选重读` : product.gigaIndexText ? `GIGA Index ${product.gigaIndexText} · 非数值不评分` : 'GIGA Index待补采，暂不评分',
    riskFlags: [!product.priceText ? '价格待补采' : '', !product.supplierName ? '供应商待补采' : '', product.sourceCategory?.status !== 'EXACT' ? '类目待核实' : ''].filter(Boolean)
  }
}
