import { describe, expect, it } from 'vitest'
import {
  EBAY_VERSION_CONFLICT_MESSAGE as SHARED_MESSAGE,
  computeEbayExternalStoreKey as sharedCompute,
  isEbayOptimisticConflict as sharedConflict,
  normalizeEbayLocalProductExtras as sharedExtras,
  normalizeEbayMarketplaceId as sharedMp,
  pickEbayLocalProductExtras as sharedPick,
  shouldAcceptFirstSyncSnapshot as sharedFirstSync,
  stripEbayMediaLocalPaths as sharedStrip,
  type EbayLocalProductExtrasData
} from '../ebayStoreIdentity'
import {
  EBAY_VERSION_CONFLICT_MESSAGE as SERVER_MESSAGE,
  computeEbayExternalStoreKey as serverCompute,
  isEbayOptimisticConflict as serverConflict,
  normalizeEbayLocalProductExtras as serverExtras,
  normalizeEbayMarketplaceId as serverMp,
  pickEbayLocalProductExtras as serverPick,
  shouldAcceptFirstSyncSnapshot as serverFirstSync,
  stripEbayMediaLocalPaths as serverStrip
} from '../../../server/src/modules/ebay/cloudSync.js'

// 编译期双源类型守卫：server 镜像产出的 extras 结构必须能赋给 shared 类型
const SERVER_EXTRAS_AS_SHARED: EbayLocalProductExtrasData = serverExtras({})

describe('eBay 店铺稳定身份与云同步纯函数（shared 与 server 镜像防漂移）', () => {
  it('shared 与 server 镜像常量与全矩阵输出完全一致', () => {
    expect(SERVER_MESSAGE).toBe(SHARED_MESSAGE)
    expect(SERVER_MESSAGE).toBe('该商品已在另一台设备被更新，本次未覆盖对方修改；请点击「载入最新」核对后重试。')

    const mpInputs: Array<string | null | undefined> = [undefined, null, '', '  ', 'ebay_us', ' ebay_uk ']
    for (const mp of mpInputs) expect(serverMp(mp)).toBe(sharedMp(mp))
    expect(sharedMp(undefined)).toBe('EBAY_US')
    expect(sharedMp(' ebay_uk ')).toBe('EBAY_UK')

    const keyCases = [
      { loginUsername: ' Seller@Example.com ', sellerId: '12345', marketplaceId: 'ebay_us' },
      { loginUsername: '', sellerId: 'SELLER-9', marketplaceId: '' },
      { loginUsername: '   ', sellerId: '待同步', marketplaceId: 'EBAY_US' },
      { loginUsername: null, sellerId: null, marketplaceId: null },
      { loginUsername: 'a@b.com', sellerId: '待同步', marketplaceId: undefined }
    ]
    for (const input of keyCases) expect(serverCompute(input)).toBe(sharedCompute(input))
    expect(sharedCompute({ loginUsername: ' Seller@Example.com ', sellerId: '12345', marketplaceId: 'ebay_us' })).toBe('login:seller@example.com|EBAY_US')
    expect(sharedCompute({ loginUsername: '', sellerId: 'SELLER-9', marketplaceId: '' })).toBe('seller:seller-9|EBAY_US')
    expect(sharedCompute({ loginUsername: '   ', sellerId: '待同步' })).toBeNull()
    expect(sharedCompute({ loginUsername: null, sellerId: null })).toBeNull()

    const conflictPairs: Array<[string, string | null | undefined]> = [
      ['2026-12-27T10:00:00.000Z', undefined],
      ['2026-12-27T10:00:00.000Z', null],
      ['2026-12-27T10:00:00.000Z', ''],
      ['2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z'],
      ['2026-12-27T10:00:01.000Z', '2026-12-27T10:00:00.000Z'],
      ['2026-12-27T09:59:59.000Z', '2026-12-27T10:00:00.000Z'],
      ['bad-a', 'bad-b'],
      ['bad-b', 'bad-a']
    ]
    for (const [current, base] of conflictPairs) {
      expect(serverConflict(current, base)).toBe(sharedConflict(current, base))
    }
    expect(sharedConflict('2026-12-27T10:00:01.000Z', '2026-12-27T10:00:00.000Z')).toBe(true)
    expect(sharedConflict('2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z')).toBe(false)
    expect(sharedConflict('2026-12-27T10:00:00.000Z', undefined)).toBe(false)

    const firstSyncPairs: Array<[string | null | undefined, string]> = [
      [null, '2026-12-27T10:00:00.000Z'],
      [undefined, '2026-12-27T10:00:00.000Z'],
      ['2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z'],
      ['2026-12-27T10:00:01.000Z', '2026-12-27T10:00:00.000Z'],
      ['2026-12-27T09:59:59.000Z', '2026-12-27T10:00:00.000Z']
    ]
    for (const [remote, incoming] of firstSyncPairs) {
      expect(serverFirstSync(remote, incoming)).toBe(sharedFirstSync(remote, incoming))
    }
    expect(sharedFirstSync('2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z')).toBe(false)
    expect(sharedFirstSync('2026-12-27T10:00:01.000Z', '2026-12-27T10:00:00.000Z')).toBe(false)
    expect(sharedFirstSync('2026-12-27T09:59:59.000Z', '2026-12-27T10:00:00.000Z')).toBe(true)
  })

  it('stripEbayMediaLocalPaths 剥离本机路径并保留 storageKey 与原数组不变', () => {
    const media = [{ id: 'm1', localPath: '/Users/a/Pictures/a.jpg', remoteUrl: 'https://i.ebayimg.com/a.jpg', storageKey: 'org-1/ebay/a.jpg' }]
    for (const stripped of [sharedStrip(media), serverStrip(media)]) {
      expect(stripped).toHaveLength(1)
      expect(stripped[0]!.localPath).toBe('')
      expect(stripped[0]!.storageKey).toBe('org-1/ebay/a.jpg')
      expect(stripped[0]!.remoteUrl).toBe('https://i.ebayimg.com/a.jpg')
      expect(stripped).not.toBe(media)
    }
    expect(media[0]!.localPath).toBe('/Users/a/Pictures/a.jpg')
  })

  it('extras 归一与桌面口径一致（publishRef 校验、titleZh 空串转 undefined）且双源一致', () => {
    const messy = {
      platformCategoryId: '123',
      publishRef: { kind: 'unknown', id: '' },
      draftSavedAt: '',
      titleZh: '',
      draftQuantity: 5
    }
    const shared = sharedExtras(messy as never)
    const server = serverExtras(messy as never)
    expect(server).toEqual(shared)
    expect(SERVER_EXTRAS_AS_SHARED).toEqual(expect.objectContaining({ platformCategoryId: '' }))
    expect(shared.platformCategoryId).toBe('123')
    expect(shared.publishRef).toBeNull()
    expect(shared.draftSavedAt).toBeNull()
    expect(shared.titleZh).toBeUndefined()

    const goodRef = { kind: 'draft' as const, id: '', url: 'https://www.ebay.com/draft/1', at: '2026-12-27' }
    expect(sharedExtras({ publishRef: goodRef }).publishRef).toEqual(goodRef)

    const pickedShared = sharedPick({ titleZh: '中文标题', coreTermEn: 'chair', unrelated: 'x' })
    expect(serverPick({ titleZh: '中文标题', coreTermEn: 'chair', unrelated: 'x' })).toEqual(pickedShared)
    expect(pickedShared).toEqual({ titleZh: '中文标题', coreTermEn: 'chair' })
    expect(sharedExtras(pickedShared).coreTermEn).toBe('chair')
    expect(JSON.parse(JSON.stringify(serverExtras({ titleZh: '中文标题' }))).titleZh).toBe('中文标题')
  })

  it('ownerUserId 归属字段双源 normalize 与 pick 一致且默认空串', () => {
    expect(sharedExtras({}).ownerUserId).toBe('')
    expect(serverExtras({})).toEqual(sharedExtras({}))
    expect(sharedExtras({ ownerUserId: ' user-1 ' } as never).ownerUserId).toBe(' user-1 ')
    expect(serverExtras({ ownerUserId: 'user-1' })).toEqual(sharedExtras({ ownerUserId: 'user-1' }))
    expect(serverPick({ ownerUserId: 'user-1', other: 1 })).toEqual(sharedPick({ ownerUserId: 'user-1', other: 1 }))
    expect(sharedPick({ ownerUserId: 'user-1', other: 1 })).toEqual({ ownerUserId: 'user-1' })
  })
})
