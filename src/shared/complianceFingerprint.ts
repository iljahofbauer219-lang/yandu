import type { ComplianceCheckRequest } from './contracts'

function normalizedText(value: string | undefined) {
  return (value || '').replace(/\s+/g, ' ').trim()
}

// 渲染层（Chromium，zh-CN）与主进程（Node，en-US）必须算出同一指纹，故排序只能按码点、不得用 localeCompare
function compareText(left: string, right: string) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

export function complianceCheckFingerprint(request: ComplianceCheckRequest) {
  const payload = JSON.stringify({
    policyVersion: request.platform === 'EBAY' ? 'EBAY-DETAIL-PAGE-2026.07.22' : 'COMPLIANCE-V1',
    productId: request.productId,
    platform: request.platform,
    marketplaceSite: request.marketplaceSite,
    country: request.country,
    categoryId: normalizedText(request.categoryId),
    categoryName: normalizedText(request.categoryName),
    title: normalizedText(request.title),
    description: normalizedText(request.description),
    imageUrl: normalizedText(request.imageUrl),
    itemSpecifics: [...(request.itemSpecifics || [])]
      .map(item => ({ name: normalizedText(item.name), value: normalizedText(item.value) }))
      .sort((left, right) => compareText(`${left.name}\u0000${left.value}`, `${right.name}\u0000${right.value}`))
  })
  let hash = 2166136261
  for (let index = 0; index < payload.length; index += 1) {
    hash ^= payload.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return `v2-${(hash >>> 0).toString(16).padStart(8, '0')}`
}
