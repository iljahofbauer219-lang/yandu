import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, type ComponentProps } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import EbayImageStagePanel from '../EbayImageStagePanel'

const serverHttpMock = vi.hoisted(() => ({
  getTokens: vi.fn<() => { accessToken: string; refreshToken: string } | null>(() => null),
  refreshSession: vi.fn(async () => false)
}))
vi.mock('../../shared/serverHttp', async importOriginal => ({
  ...(await importOriginal<typeof import('../../shared/serverHttp')>()),
  getTokens: serverHttpMock.getTokens,
  refreshSession: serverHttpMock.refreshSession
}))

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const originals = ['https://original.test/hero.jpg', 'https://original.test/extra.jpg']
const oldGen = 'https://vendor.test/expired-temp.png'
const localGen = `cross-media://local/${encodeURIComponent('C:\\mock\\generated\\nano-banana-2-test.png')}`
const storedGen = 'https://114.55.149.192/ai-assets/a1/gen.png'
const storedSrc = 'https://114.55.149.192/ai-assets/a1/src.png'
const uploadFail = '图片已安全保存在本机，服务器转存失败，请稍后重试'
const key = (id = 't') => `ebay-image-simplified:v1:${id}`
const shot = { cardId: 'HERO-1', category: 'HERO', title: '主图', url: oldGen, instruction: '提示词' }

let root: Root
let host: HTMLDivElement
let recover: ReturnType<typeof vi.fn>
let generate: ReturnType<typeof vi.fn>

const props = (id = 't', extra: Partial<ComponentProps<typeof EbayImageStagePanel>> = {}): ComponentProps<typeof EbayImageStagePanel> => ({
  listingId: id, sourceImages: [...originals], sourceLabels: ['主图', '细节图'], title: '床', description: '', itemSpecifics: [],
  coreTerm: '', searchTerms: [], sourceRoles: ['HERO', 'DETAIL'], sourceChecks: [],
  imageModels: [{ id: 'm1', name: '模型', description: '' }], onAllStagesConfirmed: vi.fn(), ...extra
})
const seed = (extra: Record<string, unknown> = {}, id = 't') => localStorage.setItem(key(id), JSON.stringify({
  lane: 'simple', simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: [...originals],
  simpleDeleted: [], keptByCategory: {}, preConfirmKept: null, facts: { purchaseReason: '床', painPoints: [], scenarios: [], factsVersion: 2 },
  simpleCounts: { HERO: 0, PRODUCT: 0, PAIN_POINT: 0, SCENE: 0 }, modelId: 'm1',
  simpleTriage: { keep: [originals[0]], regen: [], checkedAt: '' }, ...extra
}))
const mount = async (extra: Partial<ComponentProps<typeof EbayImageStagePanel>> = {}) => {
  await act(async () => { root.render(<EbayImageStagePanel {...props('t', extra)} />) })
}
const state = (id = 't') => JSON.parse(localStorage.getItem(key(id))!)
const sourceCards = () => [...host.querySelectorAll('.ebay-stage-source-item')].slice(originals.length)
const buttonsIn = (scope: ParentNode) => [...scope.querySelectorAll('button')]
const clickBtn = async (text: string, scope: ParentNode = host) => {
  const btn = buttonsIn(scope).find(b => b.textContent === text)
  expect(btn, `button ${text}`).toBeTruthy()
  await act(async () => { btn!.click() })
}

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Event', 'MouseEvent', 'localStorage']) vi.stubGlobal(name, dom[name])
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  recover = vi.fn(async (urls: string[]) => ({ items: urls.map(url => ({ sourceUrl: url, url: '', status: 'PENDING', error: uploadFail })) }))
  generate = vi.fn()
  serverHttpMock.getTokens.mockReset().mockReturnValue(null)
  serverHttpMock.refreshSession.mockReset().mockResolvedValue(false)
  Object.assign(window, { desktop: { image: { recoverAssets: recover, generate, marketingFacts: () => new Promise(() => {}), fingerprints: async () => [] } } })
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals() })

describe('图片优化「待转存 / 重试转存」可见反馈与恢复闭环', () => {
  it('PENDING 重生成结果以 sourceUrl 作为待转存地址（绝不写入空 url），卡内直显失败原因，转存成功后替换 simpleRegen 并出图', async () => {
    seed({ simpleTriage: { keep: [], regen: [{ url: originals[1], reasons: ['非白底'] }], checkedAt: '' }, simpleRegen: {} })
    recover.mockResolvedValue({ items: [{ sourceUrl: localGen, url: '', status: 'PENDING', error: uploadFail }] })
    generate.mockResolvedValue({ imageUrls: [], taskId: 'task-p1', model: 'm1', assetRecovery: [{ sourceUrl: localGen, url: '', status: 'PENDING', error: uploadFail }] })
    await mount()

    const card = () => sourceCards()[1]
    await clickBtn('重生成这张', card())

    expect(state().simpleRegen[originals[1]].url).toBe(localGen)
    expect(state().simpleRegen[originals[1]].url).not.toBe('')
    expect(Object.keys(state().assetRecovery)).not.toContain('')
    expect(card().querySelector('.ebay-stage-recovery-reason')?.textContent || '').toContain('服务器转存失败')
    expect(recover.mock.calls.every(([urls]) => Array.isArray(urls) && urls.length > 0 && urls.every((u: string) => Boolean(u)))).toBe(true)

    recover.mockResolvedValueOnce({ items: [{ sourceUrl: localGen, url: storedGen, status: 'STORED' }] })
    await clickBtn('重试转存', card())

    expect(recover).toHaveBeenLastCalledWith([localGen], '')
    expect(state().simpleRegen[originals[1]].url).toBe(storedGen)
    expect(card().querySelector(`img[src="${storedGen}"]`)).toBeTruthy()
    expect(card().textContent).toContain('已重生成')
    expect(card().querySelector('.ebay-stage-recovery')).toBeNull()
    expect(generate).toHaveBeenCalledTimes(1)
  })

  it('存量 simpleRegen 残留 url:"" 时不向转存接口发空串、清理死占位并回退显示原图', async () => {
    seed({ simpleRegen: { [originals[1]]: { url: '' } }, assetRecovery: { '': { sourceUrl: '', url: '', status: 'PENDING', error: uploadFail } } })
    await mount()

    expect(recover.mock.calls.every(([urls]) => urls.every((u: string) => Boolean(u)))).toBe(true)
    expect(sourceCards()[1].querySelector(`img[src="${originals[1]}"]`)).toBeTruthy()
    expect(sourceCards()[1].textContent).not.toContain('待转存')
  })

  it('PENDING 卡内直接展示中文根因，转存中有明确状态，连续重试同一错误也有可见重试次数反馈', async () => {
    seed({ simpleRegen: { [originals[1]]: { url: oldGen } }, assetRecovery: { [oldGen]: { sourceUrl: oldGen, url: '', status: 'PENDING', error: uploadFail } } })
    recover.mockResolvedValue({ items: [{ sourceUrl: oldGen, url: '', status: 'PENDING', error: uploadFail }] })
    await mount()
    const card = () => sourceCards()[1]
    expect(card().querySelector('.ebay-stage-recovery-reason')?.textContent || '').toContain('服务器转存失败')

    let finish!: (value: unknown) => void
    recover.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const retryBtn = buttonsIn(card()).find(b => b.textContent === '重试转存')!
    await act(async () => { retryBtn.click() })
    expect(card().querySelector('.ebay-stage-recovery')?.textContent || '').toContain('正在转存')
    expect(buttonsIn(card()).find(b => b.textContent === '转存中…')?.disabled).toBe(true)
    expect(card().querySelector('.ebay-stage-recovery-reason')).toBeNull()

    await act(async () => { finish({ items: [{ sourceUrl: oldGen, url: '', status: 'PENDING', error: uploadFail }] }) })
    expect(card().textContent).toContain('已重试 1 次')
    expect(card().querySelector('.ebay-stage-recovery-reason')?.textContent || '').toContain('服务器转存失败')

    await clickBtn('重试转存', card())
    expect(card().textContent).toContain('已重试 2 次')
    expect(recover).toHaveBeenCalledTimes(3)
  })

  it('原图转存 STORED 后通过 onAssetsStored 回传并恢复展示，且给出可见成功反馈', async () => {
    const notify = vi.fn()
    seed({ assetRecovery: { [originals[0]]: { sourceUrl: originals[0], url: '', status: 'PENDING', error: uploadFail } } })
    recover.mockResolvedValueOnce({ items: [{ sourceUrl: originals[0], url: storedSrc, status: 'STORED' }] })
    await mount({ onAssetsStored: notify })

    const btn = buttonsIn(sourceCards()[0]).find(b => b.textContent === '重试转存')
    if (btn) await act(async () => { btn.click() })
    await act(async () => {})
    expect(notify).toHaveBeenCalledWith([{ sourceUrl: originals[0], url: storedSrc }])
    expect(host.querySelector(`img[src="${storedSrc}"]`)).toBeTruthy()
    expect(host.textContent).toContain('转存成功')
  })

  it('登录会话过期时先尝试刷新令牌重试一次；刷新失败则明确提示重新登录且不显示原始英文标记', async () => {
    seed({ assetRecovery: { [oldGen]: { sourceUrl: oldGen, url: '', status: 'PENDING', error: 'SERVER_SESSION_EXPIRED：登录会话已过期，图片已安全保存在本机，请登录后重试转存' } }, simpleRegen: { [originals[1]]: { url: oldGen } } })
    serverHttpMock.getTokens.mockReturnValue({ accessToken: 'expired-token', refreshToken: 'rt-1' })
    recover.mockResolvedValue({ items: [{ sourceUrl: oldGen, url: '', status: 'PENDING', error: 'SERVER_SESSION_EXPIRED：登录会话已过期，图片已安全保存在本机，请登录后重试转存' }] })
    await mount()
    const card = () => sourceCards()[1]
    const manualCallsBefore = recover.mock.calls.length

    await clickBtn('重试转存', card())
    expect(serverHttpMock.refreshSession).toHaveBeenCalledWith('expired-token')
    expect(card().textContent).toContain('重新登录')
    expect(card().querySelector('.ebay-stage-recovery-reason')?.textContent || '').not.toContain('SERVER_SESSION_EXPIRED：')
    expect(recover.mock.calls.length - manualCallsBefore).toBe(1)

    serverHttpMock.getTokens.mockReturnValue({ accessToken: 'fresh-token', refreshToken: 'rt-1' })
    serverHttpMock.refreshSession.mockResolvedValueOnce(true)
    recover.mockResolvedValueOnce({ items: [{ sourceUrl: oldGen, url: storedGen, status: 'STORED' }] })
    await clickBtn('重试转存', card())
    expect(recover).toHaveBeenLastCalledWith([oldGen], 'fresh-token')
    expect(card().querySelector(`img[src="${storedGen}"]`)).toBeTruthy()
  })

  it('MISSING 如实提示地址失效根因与下一步指引，提供「重新生成」与「撤销重生成」两条出路且不复活死链', async () => {
    const emitted: string[][] = []
    seed({ simpleRegen: { [originals[1]]: { url: oldGen } } })
    recover.mockResolvedValue({ items: [{ sourceUrl: oldGen, url: '', status: 'MISSING', error: '原图片地址已失效（404），本机暂无可恢复字节' }] })
    await mount({ onAllStagesConfirmed: (urls: Record<string, string[]>) => { emitted.push(Object.values(urls).flat()) } })
    const card = () => sourceCards()[1]

    expect(card().textContent).toContain('原图待恢复')
    expect(card().querySelector('.ebay-stage-recovery-reason')?.textContent || '').toContain('404')
    expect(card().querySelector('.ebay-stage-recovery-hint')?.textContent || '').toContain('重新生成')
    expect(card().querySelector('.ebay-stage-recovery-hint')?.textContent || '').toContain('撤销重生成')
    expect(emitted.flat()).not.toContain(oldGen)

    await clickBtn('撤销重生成', card())
    expect(state().simpleRegen[originals[1]]).toBeUndefined()
    expect(sourceCards()[1].querySelector(`img[src="${originals[1]}"]`)).toBeTruthy()

    seed({ simpleRegen: { [originals[1]]: { url: oldGen } } })
    await act(async () => { root.unmount() })
    root = createRoot(host)
    await mount()
    generate.mockResolvedValue({ imageUrls: [storedGen], model: 'm1', assetRecovery: [{ sourceUrl: storedGen, url: storedGen, status: 'STORED' }] })
    const regenAgain = buttonsIn(sourceCards()[1]).find(b => b.textContent === '重新生成')
    expect(regenAgain).toBeTruthy()
    await act(async () => { regenAgain!.click() })
    expect(generate).toHaveBeenCalledTimes(1)
  })
})
