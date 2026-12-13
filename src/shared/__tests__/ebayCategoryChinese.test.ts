import { describe, expect, it } from 'vitest'
import { ebayCategoryChinese, ebayCategoryPathChinese } from '../ebayCategoryChinese'

describe('eBay 类目中文对照', () => {
  it('已知叶类目与店铺类别给出中文', () => {
    expect(ebayCategoryChinese('Liftgates')).toBe('升降尾门')
    expect(ebayCategoryChinese('Automobile parts')).toBe('汽车零件')
    expect(ebayCategoryChinese('Trailer Hitches')).toBe('拖车挂钩')
  })

  it('路径逐级对照，任一段无映射整条不显示', () => {
    expect(ebayCategoryPathChinese('eBay Motors > Parts & Accessories > Liftgates')).toBe('eBay 汽车摩托 > 零件与配件 > 升降尾门')
    expect(ebayCategoryPathChinese('Unknown Branch > Liftgates')).toBe('')
    expect(ebayCategoryChinese('Unknown Category')).toBe('')
    expect(ebayCategoryChinese('')).toBe('')
    expect(ebayCategoryPathChinese('')).toBe('')
  })

  it('不再产出「中文待核对」占位词', () => {
    expect(ebayCategoryChinese('Running Boards')).not.toContain('待核对')
    expect(ebayCategoryPathChinese('eBay Motors > Running Boards')).not.toContain('待核对')
  })
})
