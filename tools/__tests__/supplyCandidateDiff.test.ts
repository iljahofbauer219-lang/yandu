import { describe, expect, it } from 'vitest'
import type { CollectedSupplyProduct } from '@sourcing/candidate-domain/workspace'
import { buildSupplyCandidateDiff } from '../export-supply-candidate-diff'

const makeProducts = (ids: string[], deletedIds: string[] = []) => ids.map(productId => ({
  platformCode: 'GIGACLOUD', productId, url: `https://a/${productId}`,
  candidateDeletedAt: deletedIds.includes(productId) ? '2026-12-20T00:00:00Z' : undefined
}) as CollectedSupplyProduct)

describe('只读候选迁移 diff', () => {
  it('区分本地独有、服务端软删冲突和双方共有，绝不 union 为导入计划', () => {
    const local = makeProducts(['1', '2', '4'])
    const server = [...makeProducts(['1', '3']), ...makeProducts(['4'], ['4'])]
    expect(buildSupplyCandidateDiff(local, server)).toEqual({
      shared: ['GIGACLOUD:1'], localOnly: ['GIGACLOUD:2'], serverOnly: ['GIGACLOUD:3'],
      softDeletedConflicts: ['GIGACLOUD:4']
    })
  })

  it('第一阶段已有 14 条不会再次进入 localOnly', () => {
    const stage1Fourteen = makeProducts(Array.from({ length: 14 }, (_, index) => `stage1-${index}`))
    const sameFourteenOnServer = makeProducts(Array.from({ length: 14 }, (_, index) => `stage1-${index}`))
    const diff = buildSupplyCandidateDiff(stage1Fourteen, sameFourteenOnServer)
    expect(diff.localOnly).toEqual([])
    expect(diff.shared).toHaveLength(14)
  })

  it('身份按平台与商品ID，缺ID回退URL', () => {
    const local = [{ platformCode: '1688', productId: '', url: 'https://x/1' } as CollectedSupplyProduct]
    const server = [{ platformCode: '1688', productId: '', url: 'https://x/1' } as CollectedSupplyProduct]
    expect(buildSupplyCandidateDiff(local, server).shared).toEqual(['1688:URL:https://x/1'])
  })
})
