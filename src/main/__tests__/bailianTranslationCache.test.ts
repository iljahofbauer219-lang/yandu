/**
 * 翻译缓存必须按 domain 分域：同一个词在不同商品语境下释义不同，
 * 复用旧 domain 的缓存会把别的商品释义写进当前快照。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BailianTranslationService } from '../services/BailianTranslationService'

function stubFetch(content: string) {
  const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.BAILIAN_API_KEY
})

describe('翻译服务缓存分域', () => {
  it('同一语境重复翻译命中缓存，只发一次请求', async () => {
    process.env.BAILIAN_API_KEY = 'test-key'
    const fetchMock = stubFetch('踏板')
    const service = new BailianTranslationService()
    await service.translateTexts(['board'], 'Chinese', '语境A')
    const second = await service.translateTexts(['board'], 'Chinese', '语境A')
    expect(second.get('board')).toBe('踏板')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('换了语境必须重新请求，不得复用旧释义', async () => {
    process.env.BAILIAN_API_KEY = 'test-key'
    const fetchMock = stubFetch('砧板')
    const service = new BailianTranslationService()
    await service.translateTexts(['board'], 'Chinese', '语境A')
    const other = await service.translateTexts(['board'], 'Chinese', '语境B')
    expect(other.get('board')).toBe('砧板')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
