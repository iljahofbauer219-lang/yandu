import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EBAY_LIBRARY_PAGE_SIZE,
  EBAY_LIBRARY_PAGE_SIZE_OPTIONS,
  buildEbayLibraryPageNumbers,
  normalizeEbayLibraryPageSize,
  paginateEbayListings,
  parseEbayLibraryPageJump,
  readStoredEbayLibraryPageSize
} from '../ebayLibraryPagination'

describe('线上产品分页纯函数', () => {
  it('默认每页 100 条，5113 条分 52 页且首尾页切片与序号范围正确', () => {
    const rows = Array.from({ length: 5113 }, (_, i) => i + 1)
    expect(DEFAULT_EBAY_LIBRARY_PAGE_SIZE).toBe(100)
    expect(EBAY_LIBRARY_PAGE_SIZE_OPTIONS).toEqual([50, 100, 200, 500])

    const first = paginateEbayListings(rows, 1, 100)
    expect(first.totalPages).toBe(52)
    expect(first.items).toHaveLength(100)
    expect(first.items[0]).toBe(1)
    expect(first.startIndex).toBe(1)
    expect(first.endIndex).toBe(100)

    const second = paginateEbayListings(rows, 2, 100)
    expect(second.items[0]).toBe(101)
    expect(second.startIndex).toBe(101)
    expect(second.endIndex).toBe(200)

    const last = paginateEbayListings(rows, 52, 100)
    expect(last.items).toHaveLength(13)
    expect(last.items[0]).toBe(5101)
    expect(last.startIndex).toBe(5101)
    expect(last.endIndex).toBe(5113)

    expect(paginateEbayListings(rows, 99, 100).page).toBe(52)
    expect(paginateEbayListings(rows, 0, 100).page).toBe(1)
  })

  it('每页条数校验只接受 1~1000 整数，记忆值非法时回退 100', () => {
    expect(normalizeEbayLibraryPageSize(250)).toBe(250)
    expect(normalizeEbayLibraryPageSize(' 250 ')).toBe(250)
    for (const bad of [0, -1, 1001, 1.5, NaN, 'abc', '10.5', '', null, undefined, {}]) {
      expect(normalizeEbayLibraryPageSize(bad)).toBeNull()
    }
    expect(readStoredEbayLibraryPageSize('200')).toBe(200)
    expect(readStoredEbayLibraryPageSize('0')).toBe(100)
    expect(readStoredEbayLibraryPageSize('99999')).toBe(100)
    expect(readStoredEbayLibraryPageSize(null)).toBe(100)
    expect(paginateEbayListings([1, 2, 3], 1, 0).pageSize).toBe(100)
  })

  it('空结果页码收敛为 1、起止序号均为 0', () => {
    const empty = paginateEbayListings([], 8, 100)
    expect(empty).toMatchObject({ items: [], page: 1, total: 0, totalPages: 1, startIndex: 0, endIndex: 0 })
  })

  it('跳页输入严格校验 1~总页数整数', () => {
    expect(parseEbayLibraryPageJump('34', 34)).toBe(34)
    expect(parseEbayLibraryPageJump(' 3 ', 34)).toBe(3)
    expect(parseEbayLibraryPageJump('35', 34)).toBeNull()
    expect(parseEbayLibraryPageJump('0', 34)).toBeNull()
    expect(parseEbayLibraryPageJump('', 34)).toBeNull()
    expect(parseEbayLibraryPageJump('1.5', 34)).toBeNull()
    expect(parseEbayLibraryPageJump('abc', 34)).toBeNull()
  })

  it('页码窗口首尾保留并在中间以省略号折叠', () => {
    expect(buildEbayLibraryPageNumbers(1, 1)).toEqual([1])
    expect(buildEbayLibraryPageNumbers(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(buildEbayLibraryPageNumbers(1, 52)).toEqual([1, 2, 3, 4, 5, 'ellipsis', 52])
    expect(buildEbayLibraryPageNumbers(26, 52)).toEqual([1, 'ellipsis', 25, 26, 27, 'ellipsis', 52])
    expect(buildEbayLibraryPageNumbers(50, 52)).toEqual([1, 'ellipsis', 48, 49, 50, 51, 52])
  })
})
