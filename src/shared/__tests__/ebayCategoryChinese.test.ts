import { describe, expect, it } from 'vitest'
import { ebayCategoryChinese, ebayCategoryPathChinese } from '../ebayCategoryChinese'

describe('eBay 类目中文对照', () => {
  it('已知叶类目与店铺类别给出中文', () => {
    expect(ebayCategoryChinese('Liftgates')).toBe('升降尾门')
    expect(ebayCategoryChinese('Automobile parts')).toBe('汽车零件')
    expect(ebayCategoryChinese('Trailer Hitches')).toBe('拖车挂钩')
  })

  it('路径逐级对照，未知段标待核对不臆造', () => {
    expect(ebayCategoryPathChinese('eBay Motors > Parts & Accessories > Liftgates')).toBe('eBay 汽车摩托 > 零件与配件 > 升降尾门')
    expect(ebayCategoryPathChinese('Unknown Branch > Liftgates')).toBe('中文待核对 > 升降尾门')
    expect(ebayCategoryChinese('Unknown Category')).toBe('中文待核对')
    expect(ebayCategoryChinese('')).toBe('')
  })
})
