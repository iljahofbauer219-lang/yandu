import type { EbayLocalProductMedia } from './contracts'

const MAX_MEDIA_ROWS = 24

// 优品种子图只含 IMAGE 行，整份替换会把「更新快照」拉进来的视频清掉；视频按既有口径排第 2 位，图片顺延
export function mergeEbayPublishMedia(seed: EbayLocalProductMedia[], snapshot: EbayLocalProductMedia[]): EbayLocalProductMedia[] {
  const videos = snapshot.filter(item => item.mediaType === 'VIDEO')
  const images = seed.filter(item => item.mediaType !== 'VIDEO').slice(0, Math.max(0, MAX_MEDIA_ROWS - videos.length))
  const rows = [...images]
  videos.forEach((video, index) => rows.splice(index + 1, 0, video))
  return rows.slice(0, MAX_MEDIA_ROWS).map((item, sortOrder) => ({ ...item, sortOrder }))
}

/** 图片判据（格式、尺寸、单张体积）只适用于图片行：视频没有宽高、mimeType 是 video/*，混进去会把合法视频判成不合规 */
export function ebayImageRuleRows<T extends Pick<EbayLocalProductMedia, 'mediaType'>>(rows: T[]): T[] {
  return rows.filter(row => row.mediaType !== 'VIDEO')
}

const hasLocalFile = (row: EbayLocalProductMedia) => row.downloadStatus === 'DOWNLOADED' && Boolean(row.localPath)

/**
 * 保存落库合并：旧快照行只作身份底，编辑器带来的落盘状态优先。
 * 旧行整行覆盖会把刚下载好的 localPath/DOWNLOADED 抹回 FAILED，prepare 读库时清单为空 → 刊登页 0/25 且零提示。
 * 反向也不许降级：编辑器行还没下载完时，保留快照里已有的本地文件。
 */
export function mergeEbaySavedMedia(snapshot: EbayLocalProductMedia[], changes: EbayLocalProductMedia[]): EbayLocalProductMedia[] {
  const byId = new Map(snapshot.map(row => [row.id, row]))
  return changes.slice(0, MAX_MEDIA_ROWS).map((row, index) => {
    const old = byId.get(row.id)
    const merged = { ...(old || {}), ...row, sortOrder: index }
    if (old && hasLocalFile(old) && !hasLocalFile(merged)) {
      return { ...merged, localPath: old.localPath, mimeType: old.mimeType, width: old.width, height: old.height, fileSize: old.fileSize, sha256: old.sha256, downloadStatus: 'DOWNLOADED' as const }
    }
    return merged
  })
}

/** 后台下载结果回填快照：按 remoteUrl 命中即升级落盘字段，保留原 id/sortOrder/类型；失败行不降级已有本地文件。 */
export function applyEbayDownloadedMedia(snapshot: EbayLocalProductMedia[], downloaded: EbayLocalProductMedia[]): EbayLocalProductMedia[] {
  const byUrl = new Map(downloaded.filter(hasLocalFile).map(row => [row.remoteUrl, row]))
  return snapshot.map(row => {
    const hit = byUrl.get(row.remoteUrl)
    if (!hit) return row
    return { ...row, localPath: hit.localPath, mimeType: hit.mimeType, width: hit.width, height: hit.height, fileSize: hit.fileSize, sha256: hit.sha256, downloadStatus: 'DOWNLOADED' as const }
  })
}
