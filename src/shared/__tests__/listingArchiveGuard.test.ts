import { describe, expect, it } from 'vitest'
import * as archiveModule from '../listingArchive'
import type { ListingBatchRecord } from '../listingArchive'

const checkBatch = (value: unknown): boolean => {
  const fn = (archiveModule as unknown as Record<string, unknown>).isListingBatchRecord
  expect(typeof fn, 'listingArchive 应导出 isListingBatchRecord 类型守卫').toBe('function')
  return (fn as (input: unknown) => boolean)(value)
}

const makeTask = (overrides: Record<string, unknown> = {}) => ({
  id: 't-1',
  siteId: 'amazon-us',
  siteLabel: 'Amazon 美国',
  languageCode: 'en-US',
  status: 'done',
  content: '可直接发布\n一、标题',
  ...overrides
})

const makeBatch = (overrides: Record<string, unknown> = {}): ListingBatchRecord => ({
  id: 'batch-1',
  createdAt: 1767225600000,
  material: '商品名称：收纳盒；品牌：Test',
  siteIds: ['amazon-us'],
  langCodes: ['en-US'],
  tasks: [makeTask()],
  ...overrides
} as ListingBatchRecord)

describe('isListingBatchRecord 归档批次结构守卫', () => {
  it('放行结构完整的批次（含各合法状态与可选 error），且 normalizeBatchForRestore 语义不变', () => {
    const statuses = ['pending', 'running', 'done', 'failed', 'interrupted']
    for (const status of statuses) {
      const batch = makeBatch({
        tasks: [makeTask({ status }), makeTask({ id: 't-2', status: 'failed', error: '超时' }), makeTask({ id: 't-3', status: 'failed', error: null })]
      })
      expect(checkBatch(batch)).toBe(true)
    }
    const restored = archiveModule.normalizeBatchForRestore(makeBatch({
      tasks: [makeTask({ status: 'pending' }), makeTask({ id: 't-2', status: 'running' }), makeTask({ id: 't-3', status: 'done' })]
    }))
    expect(restored.tasks.map(t => t.status)).toEqual(['interrupted', 'interrupted', 'done'])
  })

  it('拒绝非对象、数组、null 及缺关键字段的批次', () => {
    expect(checkBatch(null)).toBe(false)
    expect(checkBatch(undefined)).toBe(false)
    expect(checkBatch('batch')).toBe(false)
    expect(checkBatch(42)).toBe(false)
    expect(checkBatch([])).toBe(false)
    expect(checkBatch({})).toBe(false)
    expect(checkBatch({ id: 'x', material: 'a' })).toBe(false)
  })

  it('拒绝批次 id/createdAt/material/siteIds/langCodes 类型非法（防 .slice/.trim/.includes 崩溃）', () => {
    expect(checkBatch(makeBatch({ id: '' }))).toBe(false)
    expect(checkBatch(makeBatch({ id: 123 }))).toBe(false)
    expect(checkBatch(makeBatch({ createdAt: Number.NaN }))).toBe(false)
    expect(checkBatch(makeBatch({ createdAt: Number.POSITIVE_INFINITY }))).toBe(false)
    expect(checkBatch(makeBatch({ createdAt: '1767225600000' }))).toBe(false)
    expect(checkBatch(makeBatch({ material: 123 }))).toBe(false)
    expect(checkBatch(makeBatch({ material: null }))).toBe(false)
    expect(checkBatch(makeBatch({ material: undefined }))).toBe(false)
    expect(checkBatch(makeBatch({ siteIds: 'amazon-us' }))).toBe(false)
    expect(checkBatch(makeBatch({ siteIds: [1] }))).toBe(false)
    expect(checkBatch(makeBatch({ siteIds: undefined }))).toBe(false)
    expect(checkBatch(makeBatch({ langCodes: 'en-US' }))).toBe(false)
    expect(checkBatch(makeBatch({ langCodes: [{}] }))).toBe(false)
  })

  it('拒绝 tasks 非数组或内部含残缺任务（防 .map/.match/baseLanguageCode 与 React 渲染对象崩溃）', () => {
    expect(checkBatch(makeBatch({ tasks: undefined }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: {} }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: 'tasks' }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [null] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: ['task'] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ id: undefined })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ siteId: 1 })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ siteLabel: { text: 'Amazon' } })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ languageCode: 123 })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ content: undefined })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ content: null })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ status: 'unknown' })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ status: undefined })] }))).toBe(false)
    expect(checkBatch(makeBatch({ tasks: [makeTask({ status: 'failed', error: { message: 'boom' } })] }))).toBe(false)
  })
})
