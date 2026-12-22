import { describe, expect, it } from 'vitest'
import { supplyRegionOptions } from '../supplyWarehouseRegion'

describe('地区货盘选项', () => {
  it('保留历史地区且标准选项不重复', () => {
    expect(supplyRegionOptions('欧洲货盘')).toEqual(['美国货盘', '欧洲货盘'])
    expect(supplyRegionOptions('美国货盘')).toEqual(['美国货盘'])
  })

  it('历史地区原样保留首尾空格以匹配 select 当前值', () => {
    expect(supplyRegionOptions(' 欧洲货盘 ')).toEqual(['美国货盘', ' 欧洲货盘 '])
  })

  it('未选择地区时不制造空白选项', () => {
    expect(supplyRegionOptions('')).toEqual(['美国货盘'])
    expect(supplyRegionOptions('  ')).toEqual(['美国货盘'])
  })

  it('服务端仓库无 region 字段（undefined/null）时不崩溃，回落标准选项', () => {
    expect(supplyRegionOptions(undefined)).toEqual(['美国货盘'])
    expect(supplyRegionOptions(null)).toEqual(['美国货盘'])
  })
})
