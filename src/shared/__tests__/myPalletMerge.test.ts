import { describe, expect, it } from 'vitest'
import { planMyPalletUpload } from '../myPalletMerge'

describe('planMyPalletUpload 我的货盘三方对账补传清单', () => {
  it('首同步 knownSynced 为空时补传本地未上云的存量，跳过服务端已有项', () => {
    expect(planMyPalletUpload({ a: '1', b: '2', c: '3' }, ['c'], [])).toEqual(['a', 'b'])
  })

  it('上次已同步快照内的商品在服务端消失时不补传（他机已删，本地随删防复活）', () => {
    expect(planMyPalletUpload({ a: '1', b: '2' }, ['b'], ['a', 'b'])).toEqual([])
  })

  it('离线期间新加入且未进过快照的商品联网后补传；空 id 忽略', () => {
    expect(planMyPalletUpload({ a: '1', c: '3', '': '4' }, [], ['a'])).toEqual(['c'])
  })
})
