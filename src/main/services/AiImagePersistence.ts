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
  if (!session.accessToken) throw new AiAssetAuthError('SERVER_SESSION_EXPIRED：请先登录，再保存图片')
  const root = new URL(session.serverUrl)
  const ownAsset = (value: string) => {
    try {
      const url = new URL(value)
      return url.origin === root.origin && (url.pathname.startsWith('/ai-assets/') || url.pathname.startsWith('/product-pages/'))
    } catch { return false }
  }
  const urls = [...new Set([input.imageUrl, ...(input.imageUrls || []), input.listing.imageUrl, ...(input.listing.imageUrls || [])].filter(Boolean))]
  const targets = urls.filter(url => !(ownAsset(url) && new URL(url).pathname.startsWith('/product-pages/')))
  const { items } = targets.length ? await recoverGeneratedMediaUrls({ ...session, urls: targets, verifyStored: true }) : { items: [] }
  const failures = targets.filter(url => !items.some(item => item.sourceUrl === url && item.status === 'STORED' && ownAsset(item.url)))
  if (failures.length) throw new Error(`图片尚未全部保存到服务器，原草稿未修改：${failures.map((url, index) => `第 ${index + 1} 项：${items.find(item => item.sourceUrl === url)?.error || '待转存，请在图片优化中重试转存'}`).join('；')}`)
  const map = new Map(items.map(item => [item.sourceUrl, item.url]))
  const replace = (url: string) => map.get(url) || url
  return save({
    ...input,
    imageUrl: replace(input.imageUrl),
    imageUrls: input.imageUrls?.map(replace),
    listing: { ...input.listing, imageUrl: replace(input.listing.imageUrl), imageUrls: input.listing.imageUrls?.map(replace) },
    aiAssetRehostWarnings: []
  })
}
