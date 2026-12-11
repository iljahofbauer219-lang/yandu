import type { EbayOptimizationDraftInput, ImageGenerationRequest, ImageGenerationResult } from '../../shared/contracts'
import { AiAssetAuthError, recoverGeneratedMediaUrls } from './AiAssetRehostService'

type Session = { serverUrl: string; accessToken: string }

export async function generatePersistedImage(request: ImageGenerationRequest, session: Session, generate: (request: ImageGenerationRequest) => Promise<ImageGenerationResult>, recoverable = false): Promise<ImageGenerationResult> {
  if (!session.accessToken) throw new AiAssetAuthError('SERVER_SESSION_EXPIRED：请先登录，再生成图片')
  const result = await generate(request)
  const { items } = await recoverGeneratedMediaUrls({ ...session, urls: result.imageUrls, taskId: result.taskId })
  const pending = items.filter(item => item.status !== 'STORED')
  const notice = pending.map((item, index) => `第 ${index + 1} 项：${item.error || '待转存，请重试转存，无需重新生成'}`).join('；')
  if (pending.length && !recoverable) throw new Error(notice)
  return {
    ...result,
    imageUrls: items.filter(item => item.status === 'STORED').map(item => item.url),
    assetRecovery: items,
    notice: [result.notice, notice].filter(Boolean).join('；') || undefined
  }
}

export async function savePersistedOptimizationDraft<T>(input: EbayOptimizationDraftInput, session: Session, save: (input: EbayOptimizationDraftInput) => T): Promise<T> {
  let root: URL
  try { root = new URL(session.serverUrl) } catch { throw new Error(`服务器地址无效，无法保存图片：${session.serverUrl || '未配置服务器地址'}`) }
  const ownAsset = (value: string) => {
    try {
      const url = new URL(value)
      return url.origin === root.origin && (url.pathname.startsWith('/ai-assets/') || url.pathname.startsWith('/product-pages/'))
    } catch { return false }
  }
  const ownOriginal = (value: string) => {
    try {
      const url = new URL(value)
      return url.origin === root.origin && url.pathname.startsWith('/product-pages/')
    } catch { return false }
  }
  const finalUrls = [...new Set([input.imageUrl, ...(input.imageUrls || [])].filter(Boolean))]
  const galleryUrls = [...new Set([input.listing.imageUrl, ...(input.listing.imageUrls || [])].filter(Boolean))]
  const targets = [...new Set([...finalUrls, ...galleryUrls])].filter(url => !ownOriginal(url))
  // 只有确实要把图转存到自有服务器时才需要登录会话：图已是自有服务器原图时无需转存，不该被会话卡住
  if (targets.length && !session.accessToken) throw new AiAssetAuthError('SERVER_SESSION_EXPIRED：请先登录，再保存图片')
  const { items } = targets.length ? await recoverGeneratedMediaUrls({ ...session, urls: targets, verifyStored: true }) : { items: [] }
  const persisted = (url: string) => ownOriginal(url) || items.some(item => item.sourceUrl === url && item.status === 'STORED' && ownAsset(item.url))
  const reason = (url: string) => items.find(item => item.sourceUrl === url)?.error || '待转存，请在图片优化中重试转存'
  const describe = (urls: string[]) => urls.map((url, index) => `第 ${index + 1} 项：${reason(url)}`).join('；')
  // 最终图集必须全部转存成功；仅出现在原图图集里的失效图不再阻断整单保存
  const finalFailures = finalUrls.filter(url => !persisted(url))
  if (finalFailures.length) throw new Error(`图片尚未全部保存到服务器，原草稿未修改：${describe(finalFailures)}`)
  const dropped = galleryUrls.filter(url => !finalUrls.includes(url) && !persisted(url))
  const map = new Map(items.map(item => [item.sourceUrl, item.url]))
  const replace = (url: string) => map.get(url) || url
  const keep = (url: string) => (dropped.includes(url) ? '' : replace(url))
  const listingImageUrls = (input.listing.imageUrls || []).map(keep).filter(Boolean)
  const listingImageUrl = keep(input.listing.imageUrl) || listingImageUrls[0] || replace(input.imageUrl) || ''
  return save({
    ...input,
    imageUrl: replace(input.imageUrl),
    imageUrls: input.imageUrls?.map(replace),
    listing: { ...input.listing, imageUrl: listingImageUrl, imageUrls: listingImageUrls },
    aiAssetRehostWarnings: dropped.length ? [`图集中有 ${dropped.length} 张原图地址已失效且本机无法恢复，已从本次保存的图集中移除：${describe(dropped)}`] : []
  })
}
