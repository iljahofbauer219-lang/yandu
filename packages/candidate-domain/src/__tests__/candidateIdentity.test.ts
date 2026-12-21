import { describe, expect, it } from 'vitest'
import { candidateUrlKey, fingerprintSharedCandidateImport, supplyCandidateIdentity } from '../candidateIdentity'
import type { CollectedSupplyProduct, SelectionTask } from '../types'

describe('共享候选身份', () => {
  it('优先平台商品 ID，无 ID 时使用完整 URL', () => {
    expect(supplyCandidateIdentity({ platformCode: 'GIGACLOUD', productId: ' 1272235 ', url: 'https://a/1' })).toBe('GIGACLOUD:1272235')
    expect(supplyCandidateIdentity({ platformCode: 'GIGACLOUD', productId: '', url: 'https://a/1' })).toBe('GIGACLOUD:URL:https://a/1')
    expect(candidateUrlKey({ platformCode: 'GIGACLOUD', url: 'https://a/1' })).toBe('GIGACLOUD:https://a/1')
  })

  it('指纹忽略对象键顺序，但包含 operationId 与完整商品内容', () => {
    const task = { id: 'task-1', supplyPlatforms: ['GIGACLOUD'] } as SelectionTask
    const product = { platformCode: 'GIGACLOUD', productId: '1', url: 'https://a/1', title: '甲' } as CollectedSupplyProduct
    const left = fingerprintSharedCandidateImport({ operationId: 'op-1', task, products: [product] })
    const right = fingerprintSharedCandidateImport({ products: [{ url: 'https://a/1', title: '甲', productId: '1', platformCode: 'GIGACLOUD' } as CollectedSupplyProduct], task: { supplyPlatforms: ['GIGACLOUD'], id: 'task-1' } as SelectionTask, operationId: 'op-1' })
    expect(left).toBe(right)
    expect(left).toMatch(/^[a-f0-9]{64}$/)
    expect(fingerprintSharedCandidateImport({ operationId: 'op-2', task, products: [product] })).not.toBe(left)
  })
})
