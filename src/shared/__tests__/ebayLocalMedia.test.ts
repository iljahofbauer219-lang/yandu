import { describe, expect, it } from 'vitest'
import { applyEbayDownloadedMedia, ebayImageRuleRows, mergeEbayPublishMedia, mergeEbaySavedMedia } from '../ebayLocalMedia'
import type { EbayLocalProductMedia } from '../contracts'

const image = (id: string, sortOrder: number, over: Partial<EbayLocalProductMedia> = {}): EbayLocalProductMedia => ({
  id, mediaType: 'IMAGE', sortOrder,
  remoteUrl: `http://114.55.149.192/ai-assets/batch/${id}.jpg`,
  localPath: `/Users/zyc/local/ai-opt/${id}.jpg`,
  mimeType: 'image/jpeg', width: 1200, height: 1200, fileSize: 100, sha256: '', downloadStatus: 'DOWNLOADED', ...over
})

const video = (id: string, over: Partial<EbayLocalProductMedia> = {}): EbayLocalProductMedia => ({
  id, mediaType: 'VIDEO', sortOrder: 1,
  remoteUrl: 'http://114.55.149.192/product-pages/VvvHDTiUXSyXlHDm/assets/v-01.mp4',
  localPath: '/Users/zyc/local/ebay-local-products/02.mp4',
  mimeType: 'video/mp4', width: 0, height: 0, fileSize: 978833, sha256: '', downloadStatus: 'DOWNLOADED', ...over
})

describe('ebayLocalMedia · 发布编辑器媒体合并', () => {
  it('优品种子图落地后仍保留快照里的视频，并排在第 2 位', () => {
    const seed = [image('i1', 0), image('i2', 1), image('i3', 2)]
    const snapshot = [image('old1', 0), video('v1'), image('old2', 2)]
    expect(mergeEbayPublishMedia(seed, snapshot).map(item => item.id)).toEqual(['i1', 'v1', 'i2', 'i3'])
  })

  it('合并结果按最终顺序重排 sortOrder', () => {
    const merged = mergeEbayPublishMedia([image('i1', 0), image('i2', 1)], [video('v1', { sortOrder: 7 })])
    expect(merged.map(item => item.sortOrder)).toEqual([0, 1, 2])
  })

  it('快照没有视频时结果与种子图一致', () => {
    const seed = [image('i1', 0), image('i2', 1)]
    expect(mergeEbayPublishMedia(seed, [image('old1', 0)])).toEqual(seed)
  })

  it('总数上限 24：视频占一格时种子图裁到 23', () => {
    const seed = Array.from({ length: 24 }, (_, index) => image(`i${index + 1}`, index))
    const merged = mergeEbayPublishMedia(seed, [video('v1')])
    expect(merged).toHaveLength(24)
    expect(merged.filter(item => item.mediaType === 'VIDEO')).toHaveLength(1)
    expect(merged[23].id).toBe('i23')
  })
})

describe('ebayLocalMedia · 图片判据只收图片行', () => {
  it('视频行不参与图片格式与体积判据', () => {
    const rows = [image('i1', 0), video('v1', { fileSize: 20 * 1024 * 1024, mimeType: 'video/mp4' })]
    expect(ebayImageRuleRows(rows)).toEqual([rows[0]])
  })

  it('下载失败的视频行也不混进图片判据', () => {
    const rows = [image('i1', 0), video('v1', { localPath: '', mimeType: '', downloadStatus: 'FAILED' })]
    expect(ebayImageRuleRows(rows).map(item => item.id)).toEqual(['i1'])
  })
})

describe('ebayLocalMedia · 保存落库不得抹掉刚下载好的本地文件', () => {
  const failed = (id: string, sortOrder: number) => image(id, sortOrder, { localPath: '', mimeType: '', width: 0, height: 0, fileSize: 0, sha256: '', downloadStatus: 'FAILED' })

  it('编辑器行已 DOWNLOADED 时压过同 id 的旧 FAILED 快照行（0/25 根因）', () => {
    const snapshot = [failed('m0', 0), failed('m1', 1)]
    const changes = [image('m0', 0), image('m1', 1)]
    const merged = mergeEbaySavedMedia(snapshot, changes)
    expect(merged.map(item => item.downloadStatus)).toEqual(['DOWNLOADED', 'DOWNLOADED'])
    expect(merged.map(item => item.localPath)).toEqual([changes[0].localPath, changes[1].localPath])
  })

  it('编辑器行仍是 FAILED 时不得把快照里已 DOWNLOADED 的行降级', () => {
    const snapshot = [image('m0', 0)]
    const merged = mergeEbaySavedMedia(snapshot, [failed('m0', 0)])
    expect(merged[0].downloadStatus).toBe('DOWNLOADED')
    expect(merged[0].localPath).toBe(snapshot[0].localPath)
  })

  it('按最终顺序重排 sortOrder 并保留旧行的身份字段', () => {
    const snapshot = [image('m0', 5), image('m1', 9)]
    const merged = mergeEbaySavedMedia(snapshot, [image('m1', 0), image('m0', 1)])
    expect(merged.map(item => item.id)).toEqual(['m1', 'm0'])
    expect(merged.map(item => item.sortOrder)).toEqual([0, 1])
  })

  it('总数上限 24，新增行（旧快照没有该 id）原样保留', () => {
    const rows = Array.from({ length: 26 }, (_, index) => image(`n${index}`, index))
    const merged = mergeEbaySavedMedia([], rows)
    expect(merged).toHaveLength(24)
    expect(merged[23].id).toBe('n23')
  })
})

describe('ebayLocalMedia · 后台下载结果回填快照', () => {
  const failed = (id: string, sortOrder: number, url: string) => image(id, sortOrder, { remoteUrl: url, localPath: '', mimeType: '', width: 0, height: 0, fileSize: 0, sha256: '', downloadStatus: 'FAILED' })

  it('按 remoteUrl 命中即升级该行，保留原 id/sortOrder/类型', () => {
    const url = 'http://114.55.149.192/product-pages/page/assets/01.jpg'
    const snapshot = [failed('keep-id', 3, url), video('v1')]
    const downloaded = [image('ai-opt-hash', 0, { remoteUrl: url })]
    const merged = applyEbayDownloadedMedia(snapshot, downloaded)
    expect(merged[0].id).toBe('keep-id')
    expect(merged[0].sortOrder).toBe(3)
    expect(merged[0].downloadStatus).toBe('DOWNLOADED')
    expect(merged[0].localPath).toBe(downloaded[0].localPath)
    expect(merged[1]).toEqual(snapshot[1])
  })

  it('下载失败行不得把快照里已 DOWNLOADED 的同址行降级', () => {
    const url = 'http://114.55.149.192/ai-assets/batch/a.jpg'
    const snapshot = [image('m0', 0, { remoteUrl: url })]
    const merged = applyEbayDownloadedMedia(snapshot, [failed('ai-opt-x', 0, url)])
    expect(merged[0].downloadStatus).toBe('DOWNLOADED')
    expect(merged[0].localPath).toBe(snapshot[0].localPath)
  })

  it('未命中的行原样保留，顺序不变', () => {
    const snapshot = [failed('m0', 0, 'http://a/0.jpg'), failed('m1', 1, 'http://a/1.jpg')]
    const merged = applyEbayDownloadedMedia(snapshot, [image('x', 0, { remoteUrl: 'http://a/1.jpg' })])
    expect(merged[0]).toEqual(snapshot[0])
    expect(merged[1].downloadStatus).toBe('DOWNLOADED')
  })
})
