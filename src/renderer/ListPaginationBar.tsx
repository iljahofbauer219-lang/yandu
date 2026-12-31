import { useCallback, useEffect, useState, type RefObject } from 'react'
import {
  DEFAULT_EBAY_LIBRARY_PAGE_SIZE,
  EBAY_LIBRARY_PAGE_SIZE_OPTIONS,
  MAX_EBAY_LIBRARY_PAGE_SIZE,
  MIN_EBAY_LIBRARY_PAGE_SIZE,
  buildEbayLibraryPageNumbers,
  normalizeEbayLibraryPageSize,
  paginateEbayListings,
  parseEbayLibraryPageJump,
  readStoredEbayLibraryPageSize,
  type EbayLibraryPageSlice
} from '../shared/ebayLibraryPagination'

export function listPageSizeStorageKey(listKey: string): string {
  return `list-page-size:v1:${listKey}`
}

export function useListPagination(storageKey: string, resetDeps: readonly unknown[] = []) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState<number>(() => {
    try { return readStoredEbayLibraryPageSize(window.localStorage.getItem(storageKey)) } catch { return DEFAULT_EBAY_LIBRARY_PAGE_SIZE }
  })
  useEffect(() => {
    let stored = DEFAULT_EBAY_LIBRARY_PAGE_SIZE
    try { stored = readStoredEbayLibraryPageSize(window.localStorage.getItem(storageKey)) } catch { /* 本地存储不可用时回退默认 100 */ }
    setPageSizeState(stored)
  }, [storageKey])
  useEffect(() => { setPage(1) }, resetDeps)
  useEffect(() => { setPage(1) }, [pageSize])
  const paginate = useCallback(<T,>(items: readonly T[]): EbayLibraryPageSlice<T> => paginateEbayListings(items, page, pageSize), [page, pageSize])
  const setPageSize = useCallback((next: number) => {
    setPageSizeState(next)
    try { window.localStorage.setItem(storageKey, String(next)) } catch { /* 本地存储不可用时仅本次会话生效 */ }
  }, [storageKey])
  return { page, pageSize, setPage, setPageSize, paginate }
}

export interface ListPaginationBarProps {
  slice: Pick<EbayLibraryPageSlice<unknown>, 'page' | 'pageSize' | 'total' | 'totalPages'>
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  ariaLabel?: string
  scrollTargetRef?: RefObject<HTMLElement | null> | null
}

export default function ListPaginationBar({ slice, onPageChange, onPageSizeChange, ariaLabel = '商品列表分页', scrollTargetRef }: ListPaginationBarProps) {
  const [pageJumpInput, setPageJumpInput] = useState('')
  const [customPageSizeInput, setCustomPageSizeInput] = useState('')
  const [hint, setHint] = useState('')
  const { page, pageSize, total, totalPages } = slice
  const isPresetPageSize = (EBAY_LIBRARY_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)

  const goToPage = (nextPage: number) => {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), totalPages)
    onPageChange(target)
    setPageJumpInput('')
    setHint('')
    const el = scrollTargetRef?.current
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const submitPageJump = () => {
    const target = parseEbayLibraryPageJump(pageJumpInput, totalPages)
    if (target === null) {
      setHint(`请输入 1 到 ${totalPages} 之间的页码，当前仍在第 ${page} 页`)
      setPageJumpInput('')
      return
    }
    goToPage(target)
  }

  const applyPageSize = (raw: unknown) => {
    const next = normalizeEbayLibraryPageSize(raw)
    if (next === null) {
      setHint(`每页条数须为 ${MIN_EBAY_LIBRARY_PAGE_SIZE}～${MAX_EBAY_LIBRARY_PAGE_SIZE} 之间的整数，已保持当前每页 ${pageSize} 条`)
      setCustomPageSizeInput('')
      return
    }
    onPageSizeChange(next)
    setCustomPageSizeInput('')
    setHint('')
  }

  return (
    <nav className="list-pagination" aria-label={ariaLabel}>
      <span className="list-pagination-total">共 {total} 条 / 共 {totalPages} 页</span>
      <button type="button" className="list-pagination-page-step" aria-label="上一页" title="上一页" disabled={page <= 1} onClick={() => goToPage(page - 1)}>‹</button>
      {buildEbayLibraryPageNumbers(page, totalPages).map((entry, index) => entry === 'ellipsis'
        ? <span key={`ellipsis-${index}`} className="list-pagination-page-ellipsis">…</span>
        : <button key={entry} type="button" className={`list-pagination-page-number${entry === page ? ' active' : ''}`} aria-current={entry === page ? 'page' : undefined} onClick={() => goToPage(entry)}>{entry}</button>)}
      <button type="button" className="list-pagination-page-step" aria-label="下一页" title="下一页" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>›</button>
      <span className="list-pagination-page-jump">到 <input value={pageJumpInput} inputMode="numeric" placeholder={String(page)} aria-label="跳转页码" onChange={event => setPageJumpInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') submitPageJump() }} /> 页 <button type="button" onClick={submitPageJump}>确定</button></span>
      <span className="list-pagination-page-size">每页 <select value={pageSize} aria-label="每页展示条数" onChange={event => applyPageSize(Number(event.target.value))}>{EBAY_LIBRARY_PAGE_SIZE_OPTIONS.map(size => <option key={size} value={size}>{size}</option>)}{!isPresetPageSize && <option value={pageSize}>{pageSize}</option>}</select> 条 <input className="list-pagination-custom-size" value={customPageSizeInput} inputMode="numeric" placeholder="自定义" aria-label="自定义每页条数" onChange={event => setCustomPageSizeInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') applyPageSize(customPageSizeInput) }} /><button type="button" onClick={() => applyPageSize(customPageSizeInput)}>设置</button></span>
      {hint && <span className="list-pagination-hint" role="alert"><span>{hint}</span><button type="button" onClick={() => { setHint(''); setPageJumpInput(''); setCustomPageSizeInput('') }}>知道了</button></span>}
    </nav>
  )
}
