export const EBAY_LIBRARY_PAGE_SIZE_OPTIONS = [50, 100, 200, 500] as const
export const DEFAULT_EBAY_LIBRARY_PAGE_SIZE = 100
export const MIN_EBAY_LIBRARY_PAGE_SIZE = 1
export const MAX_EBAY_LIBRARY_PAGE_SIZE = 1000
export const EBAY_LIBRARY_PAGE_SIZE_STORAGE_KEY = 'ebay-library-page-size:v1'

export interface EbayLibraryPageSlice<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  startIndex: number
  endIndex: number
}

export function normalizeEbayLibraryPageSize(value: unknown): number | null {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!/^\d+$/.test(trimmed)) return null
  }
  const num = typeof value === 'string' ? Number(value.trim()) : value
  if (typeof num !== 'number' || !Number.isInteger(num) || num < MIN_EBAY_LIBRARY_PAGE_SIZE || num > MAX_EBAY_LIBRARY_PAGE_SIZE) return null
  return num
}

export function readStoredEbayLibraryPageSize(raw: string | null): number {
  return normalizeEbayLibraryPageSize(raw) ?? DEFAULT_EBAY_LIBRARY_PAGE_SIZE
}

export function paginateEbayListings<T>(items: readonly T[], requestedPage: number, requestedPageSize: number): EbayLibraryPageSlice<T> {
  const list = Array.isArray(items) ? items : []
  const pageSize = normalizeEbayLibraryPageSize(requestedPageSize) ?? DEFAULT_EBAY_LIBRARY_PAGE_SIZE
  const total = list.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const requested = Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1
  const page = Math.min(Math.max(1, requested), totalPages)
  const start = (page - 1) * pageSize
  const slice = list.slice(start, start + pageSize)
  return {
    items: slice,
    page,
    pageSize,
    total,
    totalPages,
    startIndex: total ? start + 1 : 0,
    endIndex: start + slice.length
  }
}

export function parseEbayLibraryPageJump(raw: string, totalPages: number): number | null {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const page = Number(trimmed)
  const maxPage = Math.max(1, Math.floor(totalPages) || 1)
  return page >= 1 && page <= maxPage ? page : null
}

export function buildEbayLibraryPageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  const pages = Math.max(1, Math.floor(totalPages) || 1)
  const current = Math.min(Math.max(1, Math.floor(currentPage) || 1), pages)
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, 'ellipsis', pages]
  if (current >= pages - 3) return [1, 'ellipsis', pages - 4, pages - 3, pages - 2, pages - 1, pages]
  return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', pages]
}
