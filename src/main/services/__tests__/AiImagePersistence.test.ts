import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EbayOptimizationDraftInput, ImageGenerationRequest } from '../../../shared/contracts'

const recovery = vi.hoisted(() => ({ run: vi.fn() }))
vi.mock('../AiAssetRehostService', () => ({
  AiAssetAuthError: class extends Error {},
  recoverGeneratedMediaUrls: recovery.run
}))
import { generatePersistedImage, savePersistedOptimizationDraft } from '../AiImagePersistence'

const serverUrl = 'https://assets.example.test'
const source = 'https://provider.example.test/image.png'
const permanent = `${serverUrl}/ai-assets/asset/01.png`
const request: ImageGenerationRequest = { model: 'wan2.7-image-pro', prompt: 'test', size: '1K', count: 1 }
const draft = { imageUrl: source, imageUrls: [source], listing: { imageUrl: source, imageUrls: [source] } } as EbayOptimizationDraftInput
beforeEach(() => vi.resetAllMocks())

describe('AI image persistence boundaries', () => {
  it('rejects missing session before invoking a paid model', async () => {
    const generate = vi.fn()
    await expect(generatePersistedImage(request, { serverUrl, accessToken: '' }, generate, true)).rejects.toThrow('SERVER_SESSION_EXPIRED')
    expect(generate).not.toHaveBeenCalled()
  })
  it('returns pending recovery separately without calling the model again or claiming a usable image', async () => {
    const generate = vi.fn().mockResolvedValue({ taskId: 'task-1', imageUrls: [source] })
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: source, status: 'PENDING', error: '上传失败，本地副本已保留' }] })
    const result = await generatePersistedImage(request, { serverUrl, accessToken: 'token' }, generate, true)
    expect(result.imageUrls).toEqual([])
    expect(result.assetRecovery?.[0].status).toBe('PENDING')
    expect(generate).toHaveBeenCalledTimes(1)
    expect(recovery.run).toHaveBeenCalledWith(expect.objectContaining({ taskId: 'task-1', urls: [source] }))
  })
  it('keeps older callers strict on upload failure', async () => {
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: source, status: 'MISSING', error: '原图待恢复' }] })
    await expect(generatePersistedImage(request, { serverUrl, accessToken: 'token' }, async () => ({ taskId: 't', imageUrls: [source] }))).rejects.toThrow('原图待恢复')
  })
  it('does not write any draft when a final image remains unpersisted', async () => {
    const save = vi.fn()
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: source, status: 'PENDING', error: '待转存' }] })
    await expect(savePersistedOptimizationDraft(draft, { serverUrl, accessToken: 'token' }, save)).rejects.toThrow('待转存')
    expect(save).not.toHaveBeenCalled()
    expect(draft.imageUrl).toBe(source)
  })
  it('drops an unrecoverable gallery-only image with a full Chinese warning instead of blocking the save', async () => {
    const save = vi.fn(input => input)
    const original = `${serverUrl}/product-pages/page/assets/01.jpg`
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: '', status: 'MISSING', error: '原图片地址已失效（403），本机暂无可恢复字节' }] })
    const result = await savePersistedOptimizationDraft({ ...draft, imageUrl: original, imageUrls: [original] }, { serverUrl, accessToken: 'token' }, save)
    expect(save).toHaveBeenCalledTimes(1)
    expect(result.imageUrl).toBe(original)
    expect(result.imageUrls).toEqual([original])
    expect(result.listing.imageUrls).toEqual([])
    expect(result.listing.imageUrl).toBe(original)
    expect(result.aiAssetRehostWarnings).toHaveLength(1)
    expect(result.aiAssetRehostWarnings[0]).toContain('已从本次保存的图集中移除')
    expect(result.aiAssetRehostWarnings[0]).toContain('原图片地址已失效（403），本机暂无可恢复字节')
  })
  it('keeps a surviving gallery image as the listing main image when the dead one was first', async () => {
    const save = vi.fn(input => input)
    const alive = `${serverUrl}/product-pages/page/assets/02.jpg`
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: '', status: 'MISSING', error: '原图片地址已失效（403）' }] })
    const result = await savePersistedOptimizationDraft({ ...draft, imageUrl: alive, imageUrls: [alive], listing: { imageUrl: source, imageUrls: [source, alive] } as never }, { serverUrl, accessToken: 'token' }, save)
    expect(result.listing.imageUrls).toEqual([alive])
    expect(result.listing.imageUrl).toBe(alive)
  })
  it('still refuses to save when an image of the final set cannot be persisted', async () => {
    const save = vi.fn()
    const original = `${serverUrl}/product-pages/page/assets/01.jpg`
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: '', status: 'MISSING', error: '原图待恢复' }] })
    await expect(savePersistedOptimizationDraft({ ...draft, imageUrl: original, imageUrls: [original, source] }, { serverUrl, accessToken: 'token' }, save)).rejects.toThrow('原图待恢复')
    expect(save).not.toHaveBeenCalled()
  })
  it('replaces final and embedded listing references together, retaining other data', async () => {
    const save = vi.fn(input => input)
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: permanent, status: 'STORED' }] })
    const result = await savePersistedOptimizationDraft({ ...draft, description: 'Keep my edit', aiAssetRehostWarnings: ['old error'] }, { serverUrl, accessToken: 'token' }, save)
    expect(result.imageUrls).toEqual([permanent])
    expect(result.listing.imageUrls).toEqual([permanent])
    expect(result.imageUrl).toBe(permanent)
    expect(result.description).toBe('Keep my edit')
    expect(result.aiAssetRehostWarnings).toEqual([])
  })
  it('verifies existing permanent AI URLs before accepting a final draft', async () => {
    const save = vi.fn()
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: permanent, url: '', status: 'MISSING', error: '服务器图片已丢失' }] })
    await expect(savePersistedOptimizationDraft({ ...draft, imageUrl: permanent, imageUrls: [permanent] }, { serverUrl, accessToken: 'token' }, save)).rejects.toThrow('服务器图片已丢失')
    expect(recovery.run).toHaveBeenCalledWith(expect.objectContaining({ urls: [permanent, source], verifyStored: true }))
    expect(save).not.toHaveBeenCalled()
  })
  it('preserves own product-page originals without a session: 自有服务器原图无需转存，不该被登录会话卡住', async () => {
    const url = `${serverUrl}/product-pages/page/assets/01.jpg`
    const save = vi.fn(input => input)
    const own = { ...draft, imageUrl: url, imageUrls: [url], listing: { ...draft.listing, imageUrl: url, imageUrls: [url] } }
    await savePersistedOptimizationDraft(own, { serverUrl, accessToken: '' }, save)
    expect(recovery.run).not.toHaveBeenCalled()
    expect(save).toHaveBeenCalledTimes(1)
  })
  it('requires a session only when some image really has to be rehosted', async () => {
    const save = vi.fn(input => input)
    await expect(savePersistedOptimizationDraft(draft, { serverUrl, accessToken: '' }, save)).rejects.toThrow('SERVER_SESSION_EXPIRED')
    expect(save).not.toHaveBeenCalled()
  })
  it('rejects a lookalike host even with a session', async () => {
    const url = `${serverUrl}/product-pages/page/assets/01.jpg`
    const save = vi.fn(input => input)
    const own = { ...draft, imageUrl: url, imageUrls: [url], listing: { ...draft.listing, imageUrl: url, imageUrls: [url] } }
    recovery.run.mockResolvedValue({ items: [{ sourceUrl: source, url: source, status: 'PENDING', error: '待转存' }] })
    await expect(savePersistedOptimizationDraft({ ...own, imageUrl: 'https://assets.example.test.evil.test/product-pages/x.jpg' }, { serverUrl, accessToken: 'token' }, save)).rejects.toThrow()
    expect(save).not.toHaveBeenCalled()
  })
})
