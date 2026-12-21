export function supplyCandidateIdentity(product: {
  platformCode: string
  productId: string
  url: string
}): string {
  const id = product.productId.trim()
  return id
    ? `${product.platformCode}:${id}`
    : `${product.platformCode}:URL:${product.url}`
}

export function candidateUrlKey(product: {
  platformCode: string
  url: string
}): string {
  return `${product.platformCode}:${product.url}`
}
