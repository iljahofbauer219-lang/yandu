import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 采集候选计数口径统一：页头总数、「候选商品」chip、「当前显示」chip 与流程页签徽标
 * 同取过滤后的可见候选数（visibleCandidateCount），徽标零值隐藏与优选产品/正式入库同范式。
 */
const read = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), 'utf8')
const app = read('src/renderer/App.tsx')

describe('采集候选计数口径统一', () => {
  it('可见候选数单一真值表达式', () => {
    expect(app).toContain("const visibleCandidateCount = candidateArea==='SUPPLY'?visibleSupplyCandidates.length:visibleMarketCandidates.length")
  })

  it('页头总数、候选商品chip、当前显示chip 同取可见候选数', () => {
    expect(app).toContain('<em>{visibleCandidateCount}</em>')
    expect(app).toContain('候选商品 <b>{visibleCandidateCount}</b>')
    expect(app).toContain('当前显示 <b>{visibleCandidateCount}</b>')
    expect(app).not.toContain('候选商品 <b>{candidatePlatformOptions')
  })

  it('流程页签「采集候选」带徽标，零值隐藏与蓝色徽标同范式', () => {
    expect(app).toContain('<span>采集候选</span>{visibleCandidateCount>0&&<em>{visibleCandidateCount}</em>}</button>')
    expect(app).toContain('<span>优选产品</span>{activeSelectionItems.length>0&&<em>{activeSelectionItems.length}</em>}')
    expect(app).toContain('<span>正式入库</span>{warehouseCount(activeWarehouse)>0&&<em>{warehouseCount(activeWarehouse)}</em>}')
  })
})