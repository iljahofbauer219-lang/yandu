/**
 * 组织级密钥继承守卫：服务构造后 process.env 才被 applyOrgAiSettings 写入（成员机登录晚于构造），
 * 所有 env 键控 AI 服务必须懒读 env（同 BailianImageService 口径），构造参数仅作本机兜底。
 * 根治成员机「未配置 DeepSeek API Key，暂时无法生成 eBay 标题」等静态快照缺陷。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EbayOptimizationService } from '../EbayOptimizationService'
import { DeepSeekCommandService } from '../DeepSeekCommandService'
import { VolcImageService } from '../VolcImageService'
import { OpenAIImageService } from '../OpenAIImageService'
import { EbayImageComplianceVisionService } from '../EbayImageComplianceVisionService'
import { EbayImageGroundingService } from '../EbayImageGroundingService'
import { LinduoImageService } from '../LinduoImageService'
import { createLinduoNoChannelCache } from '../../../shared/linduoImageFallback'
import type { EbayLocalProductMedia } from '../../../shared/contracts'

vi.mock('electron', () => ({
  session: { fromPartition: () => ({ setProxy: async () => undefined, fetch: async () => new Response('{}') }) }
}))

const ENV_KEYS = [
  'DEEPSEEK_API_KEY', 'DEEPSEEK_BASE_URL', 'DEEPSEEK_MODEL',
  'ARK_API_KEY', 'ARK_BASE_URL',
  'OPENAI_IMAGE_API_KEY', 'IMAGE_PROXY_URL',
  'BAILIAN_API_KEY', 'BAILIAN_BASE_URL', 'BAILIAN_VISION_MODEL', 'BAILIAN_IMAGE_GROUNDING_MODEL',
  'LINDUO_API_KEY', 'LINDUO_BASE_URL'
] as const

const saved: Record<string, string | undefined> = {}
beforeEach(() => {
  for (const key of ENV_KEYS) { saved[key] = process.env[key]; delete process.env[key] }
})
afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key]
    else process.env[key] = saved[key]
  }
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const chatReply = (content: string) => ({
  ok: true, status: 200,
  json: async () => ({ choices: [{ message: { content } }] })
})

describe('组织 env 后置应用时 AI 服务懒读继承', () => {
  it('EbayOptimizationService：构造后写入 DEEPSEEK_* 即生效，标题归类不再报未配置', async () => {
    const spy = vi.fn(async () => chatReply('{"categoryId":"42289","reason":"类目路径匹配商品标题"}'))
    vi.stubGlobal('fetch', spy)
    const service = new EbayOptimizationService('', '', '')
    process.env.DEEPSEEK_API_KEY = 'sk-org'
    process.env.DEEPSEEK_BASE_URL = 'https://org.deepseek.test'
    process.env.DEEPSEEK_MODEL = 'deepseek-org-model'
    const result = await service.classifyCategory({ title: '3 Piece Patio Set', sourceCategory: '家居', nodes: [{ categoryId: '42289', path: 'Home & Garden > Outdoor' }] })
    expect(result.categoryId).toBe('42289')
    expect(spy).toHaveBeenCalledTimes(1)
    const [url, init] = spy.mock.calls[0] as unknown as [string, RequestInit]
    expect(String(url)).toContain('org.deepseek.test')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-org')
    expect(JSON.parse(String(init.body)).model).toBe('deepseek-org-model')
  })

  it('EbayOptimizationService：env 缺失时构造兜底仍可用，env 优先于兜底', async () => {
    const spy = vi.fn(async () => chatReply('{"categoryId":"42289","reason":"ok"}'))
    vi.stubGlobal('fetch', spy)
    const service = new EbayOptimizationService('sk-local', 'https://local.deepseek.test', 'deepseek-local')
    const input = { title: 'T', sourceCategory: '家居', nodes: [{ categoryId: '42289', path: 'Home & Garden > Outdoor' }] }
    await service.classifyCategory(input)
    expect((spy.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toMatchObject({ Authorization: 'Bearer sk-local' })
    process.env.DEEPSEEK_API_KEY = 'sk-org'
    await service.classifyCategory(input)
    expect((spy.mock.calls[1] as unknown as [string, RequestInit])[1].headers).toMatchObject({ Authorization: 'Bearer sk-org' })
  })

  it('DeepSeekCommandService：构造后写入 DEEPSEEK_API_KEY 即 enabled', () => {
    const service = new DeepSeekCommandService('')
    expect(service.enabled).toBe(false)
    process.env.DEEPSEEK_API_KEY = 'sk-org'
    expect(service.enabled).toBe(true)
  })

  it('VolcImageService：构造后写入 ARK_API_KEY/ARK_BASE_URL 即 connected', async () => {
    const service = new VolcImageService('', '')
    expect((await service.connection()).connected).toBe(false)
    process.env.ARK_API_KEY = 'ark-org'
    process.env.ARK_BASE_URL = 'https://org.ark.test/api/v3'
    const connection = await service.connection()
    expect(connection.connected).toBe(true)
  })

  it('OpenAIImageService：构造后写入 OPENAI_IMAGE_API_KEY/IMAGE_PROXY_URL 即 connected', async () => {
    const service = new OpenAIImageService('', '')
    expect((await service.connection()).connected).toBe(false)
    process.env.OPENAI_IMAGE_API_KEY = 'openai-org'
    process.env.IMAGE_PROXY_URL = 'http://127.0.0.1:7890'
    const connection = await service.connection()
    expect(connection.connected).toBe(true)
    expect(connection.message).toContain('127.0.0.1:7890')
  })

  it('EbayImageComplianceVisionService：构造后写入 BAILIAN_API_KEY 即越过未配置闸门', async () => {
    const spy = vi.fn(async () => chatReply('{"images":[]}'))
    vi.stubGlobal('fetch', spy)
    const service = new EbayImageComplianceVisionService('', '', '')
    const media = [{ downloadStatus: 'DOWNLOADED', sortOrder: 0, remoteUrl: 'https://img.test/a.jpg', localPath: '', fileSize: 0, mimeType: 'image/jpeg' }] as unknown as EbayLocalProductMedia[]
    const before = await service.inspect('T', media)
    expect(before.message).toContain('未配置百炼视觉模型')
    process.env.BAILIAN_API_KEY = 'bailian-org'
    process.env.BAILIAN_BASE_URL = 'https://org.bailian.test/v1'
    const after = await service.inspect('T', media)
    expect(after.message).not.toContain('未配置百炼视觉模型')
    expect(spy).toHaveBeenCalledTimes(1)
    const [url, init] = spy.mock.calls[0] as unknown as [string, RequestInit]
    expect(String(url)).toContain('org.bailian.test')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer bailian-org')
  })

  it('EbayImageGroundingService：构造后写入 BAILIAN_API_KEY 即越过未配置闸门', async () => {
    const spy = vi.fn(async () => chatReply('{"purchaseReason":"理由","painPoints":["痛点"],"scenarios":["场景"],"features":["特点"]}'))
    vi.stubGlobal('fetch', spy)
    const service = new EbayImageGroundingService('', '', '')
    const request = { title: 'T', description: '', itemSpecifics: [] }
    expect(await service.marketingFacts(request)).toBeNull()
    expect(spy).not.toHaveBeenCalled()
    process.env.BAILIAN_API_KEY = 'bailian-org'
    await service.marketingFacts(request)
    expect(spy).toHaveBeenCalledTimes(1)
    expect((spy.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toMatchObject({ Authorization: 'Bearer bailian-org' })
  })

  it('LinduoImageService：构造后写入 LINDUO_API_KEY 即 connected', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 })))
    const service = new LinduoImageService('', '', createLinduoNoChannelCache())
    expect((await service.connection()).connected).toBe(false)
    process.env.LINDUO_API_KEY = 'linduo-org'
    expect((await service.connection()).connected).toBe(true)
  })
})