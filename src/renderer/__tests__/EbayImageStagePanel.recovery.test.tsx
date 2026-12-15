import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, type ComponentProps } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import EbayImageStagePanel from '../EbayImageStagePanel'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const old = 'https://vendor.test/expired.png'
const stored = 'https://assets.test/product-pages/recovered.png'
const originals = ['https://original.test/a.jpg', 'https://original.test/b.jpg']
const key = (id = 'a') => `ebay-image-simplified:v1:${id}`
const image = { cardId: 'HERO-1', category: 'HERO', title: '主图', url: old, instruction: '原提示词' }
const missing = { sourceUrl: old, url: old, status: 'MISSING' }
const recovered = { sourceUrl: old, url: stored, status: 'STORED' }
let root: Root
let host: HTMLDivElement
let recover: ReturnType<typeof vi.fn>
let generate: ReturnType<typeof vi.fn>
let emit: ReturnType<typeof vi.fn<(images: Record<string, string[]>) => void>>
const props = (id = 'a'): ComponentProps<typeof EbayImageStagePanel> => ({
  listingId: id, sourceImages: [...originals, old], sourceLabels: [], title: '床', description: '', itemSpecifics: [],
  coreTerm: '', searchTerms: [], sourceRoles: ['HERO', 'DETAIL', 'HERO'], sourceChecks: [],
  imageModels: [{ id: 'm1', name: '模型', description: '' }], onAllStagesConfirmed: emit
})
const seed = (extra = {}, id = 'a') => localStorage.setItem(key(id), JSON.stringify({
  lane: 'simple', simpleGenerated: [image], generated: [image], simpleRegen: { [originals[1]]: { url: old } },
  simpleOrder: [originals[0], old], simpleDeleted: [], keptByCategory: { HERO: [old, originals[0]] },
  preConfirmKept: { HERO: [old] }, simpleTriage: { keep: originals, regen: [], checkedAt: '' }, ...extra
}))
const mount = async (id = 'a') => { await act(async () => { root.render(<EbayImageStagePanel {...props(id)} />) }) }
const click = async (text: string, scope: ParentNode = host) => {
  const button = [...scope.querySelectorAll('button')].find(b => b.textContent === text)
  expect(button, text).toBeTruthy()
  await act(async () => { button!.click() })
}
const state = (id = 'a') => JSON.parse(localStorage.getItem(key(id))!)
const rows = () => [...host.querySelectorAll('.ebay-stage-order-row')]
const latestUrls = () => Object.values(emit.mock.calls.at(-1)?.[0] || {}).flat()

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Event', 'MouseEvent', 'localStorage']) vi.stubGlobal(name, dom[name])
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  recover = vi.fn(async () => ({ items: [missing] }))
  generate = vi.fn()
  // IPC is the only mocked business boundary; facts remains pending to avoid unrelated model work.
  Object.assign(window, { desktop: { image: { recoverAssets: recover, generate, marketingFacts: () => new Promise(() => {}), fingerprints: async () => [] } } })
  emit = vi.fn()
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals() })

describe('AI asset recovery in the real panel', () => {
  it('verifies legacy URLs, keeps unavailable cards visible without images or fake success, and retries storage only', async () => {
    seed(); await mount()
    expect(recover).toHaveBeenCalledWith([old], '')
    expect(host.textContent).toContain('原图待恢复')
    expect(host.querySelector(`img[src="${old}"]`)).toBeNull()
    expect(host.textContent).not.toContain('已出 1 张')
    expect(latestUrls()).not.toContain(old)
    expect(state().keptByCategory.HERO).toContain(old)
    expect(rows().some(row => row.querySelector('.ebay-stage-order-tags')?.textContent?.includes('重试转存'))).toBe(true)
    await click('重试转存')
    expect(recover).toHaveBeenCalledTimes(2)
    expect(generate).not.toHaveBeenCalled()
  })

  it('replaces every reference using latest sorting and drafts, then survives reload', async () => {
    seed({ simpleRegen: {}, simpleOrder: [originals[0], old, originals[1]], simpleDeleted: [old] })
    await mount()
    let finish!: (value: unknown) => void
    recover.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    await click('重试转存')
    await click('前移', rows()[1])
    await act(async () => { finish({ items: [recovered] }) })
    const saved = state()
    expect(saved.simpleOrder).toEqual([originals[1], originals[0]])
    expect(saved.simpleDeleted).toEqual([stored])
    expect(saved.generated[0].url).toBe(stored)
    expect(saved.simpleGenerated[0].url).toBe(stored)
    expect(saved.keptByCategory.HERO).toEqual([stored, originals[0]])
    expect(saved.preConfirmKept.HERO).toEqual([stored])
    expect(latestUrls()).toEqual(expect.arrayContaining(originals))
    await act(async () => root.unmount()); root = createRoot(host)
    recover.mockResolvedValue({ items: [{ sourceUrl: stored, url: stored, status: 'STORED' }] })
    await mount()
    expect(state().simpleDeleted).toEqual([stored])
    expect(state().simpleOrder).toEqual([originals[1], originals[0]])
  })

  it('keeps a pending slot in its manually moved position while preserving live draft choices', async () => {
    seed({ simpleRegen: {}, simpleOrder: [originals[0], old, originals[1]] })
    await mount()
    let finish!: (value: unknown) => void
    recover.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    await click('重试转存')
    await click('前移', rows()[1])
    await act(async () => host.querySelectorAll<HTMLInputElement>('input[name="image-output-mode"]')[1].click())
    await act(async () => { finish({ items: [recovered] }) })
    expect(state().simpleOrder).toEqual([stored, ...originals])
    expect(state().mode).toBe('TEXT_COMBO')
    expect(state().preConfirmKept.HERO).toEqual([stored])
    expect(latestUrls()).toEqual(expect.arrayContaining([stored, ...originals]))
    expect(rows()[0].querySelector('img')?.getAttribute('src')).toBe(stored)
  })

  it('reloads a missing status without flashing a broken image and retries network failure without generation', async () => {
    seed(); await mount()
    expect(state().assetRecovery[old].status).toBe('MISSING')
    await act(async () => root.unmount()); root = createRoot(host)
    recover.mockRejectedValue(new Error('offline'))
    await mount()
    expect(host.textContent).toContain('原图待恢复')
    expect(host.querySelector(`img[src="${old}"]`)).toBeNull()
    expect(state().assetRecovery[old].status).toBe('MISSING')
    expect(generate).not.toHaveBeenCalled()
  })

  it('updates regenerated source entries and never reintroduces a legacy URL from sourceImages', async () => {
    seed(); recover.mockResolvedValue({ items: [recovered] }); await mount()
    expect(state().simpleRegen[originals[1]].url).toBe(stored)
    expect(latestUrls()).not.toContain(old)
    expect(latestUrls()).toContain(originals[0])
    expect(rows()).toHaveLength(2)
  })

  it('ignores recovery completion after listing switch or unmount', async () => {
    seed(); seed({ simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: originals, keptByCategory: {} }, 'b')
    let finish!: (value: unknown) => void
    recover.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    await mount(); await mount('b')
    const a = localStorage.getItem(key()); const b = localStorage.getItem(key('b'))
    await act(async () => { finish({ items: [recovered] }) })
    expect(localStorage.getItem(key())).toBe(a)
    expect(localStorage.getItem(key('b'))).toBe(b)
    expect(host.querySelector(`img[src="${stored}"]`)).toBeNull()
    await mount(); const pending = finish
    await act(async () => root.unmount()); root = createRoot(host)
    const saved = localStorage.getItem(key())
    await act(async () => { pending({ items: [recovered] }) })
    expect(localStorage.getItem(key())).toBe(saved)
  })

  it('keeps pending generation outputs, requests permanent storage and never falls back to another model', async () => {
    seed({ simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: originals,
      facts: { purchaseReason: '床', painPoints: [], scenarios: [], factsVersion: 2 },
      simpleCounts: { HERO: 1, PRODUCT: 0, PAIN_POINT: 0, SCENE: 0 } })
    generate.mockResolvedValue({ imageUrls: [], taskId: 'task-1', model: 'm1', assetRecovery: [{ ...missing, status: 'PENDING', error: '上传失败' }] })
    recover.mockResolvedValue({ items: [{ ...missing, status: 'PENDING' }] })
    await mount()
    const button = [...host.querySelectorAll('button')].find(b => b.textContent?.startsWith('生成多生图片'))!
    await act(async () => button.click())
    expect(generate).toHaveBeenCalledTimes(1)
    expect(generate.mock.calls[0][2]).toBe(true)
    expect(recover).toHaveBeenCalledWith([old], '')
    expect(state().simpleGenerated[0].url).toBe(old)
    expect(host.textContent).toContain('待转存')
    expect(host.textContent).not.toContain('已出 1 张')
    expect(latestUrls()).not.toContain(old)
    await click('重试转存')
    expect(generate).toHaveBeenCalledTimes(1)
  })

  it('does not launch queued generation or write late results after switching listings', async () => {
    seed({ simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: originals,
      facts: { purchaseReason: '床', painPoints: [], scenarios: [], factsVersion: 2 },
      simpleCounts: { HERO: 3, PRODUCT: 0, PAIN_POINT: 0, SCENE: 0 } })
    seed({ simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: originals }, 'b')
    const finish: Array<(value: unknown) => void> = []
    generate.mockImplementation(() => new Promise(resolve => finish.push(resolve)))
    await mount()
    const button = [...host.querySelectorAll('button')].find(b => b.textContent?.startsWith('生成多生图片'))!
    await act(async () => button.click())
    expect(generate).toHaveBeenCalledTimes(2)
    await mount('b')
    const a = localStorage.getItem(key()); const b = localStorage.getItem(key('b'))
    await act(async () => { finish.forEach(resolve => resolve({ imageUrls: [stored], model: 'm1' })) })
    expect(generate).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem(key())).toBe(a)
    expect(localStorage.getItem(key('b'))).toBe(b)
  })

  it('keeps model-lane adoption history but excludes unavailable images from every emission', async () => {
    seed({ lane: 'model' }); await mount()
    expect(host.querySelector<HTMLButtonElement>('.ebay-stage-gen-adopt')?.disabled).toBe(true)
    expect(host.textContent).not.toContain('✓ 已采纳')
    expect(latestUrls()).toEqual([originals[0]])
    expect(state().keptByCategory.HERO).toContain(old)
    recover.mockResolvedValue({ items: [recovered] })
    await click('重试转存')
    expect(latestUrls()).toEqual([stored, originals[0]])
    expect(host.textContent).toContain('✓ 已采纳')
  })

  it('confirm refills a category whose kept reference is missing using the usable generated image', async () => {
    const fresh = 'https://assets.test/ai-assets/fresh/01.png'
    seed({ keptByCategory: { HERO: [originals[0]], PRODUCT: [originals[1]], PAIN_POINT: [originals[0]], SCENE: [old] },
      simpleGenerated: [{ ...image, category: 'SCENE', url: fresh }], generated: [], simpleRegen: {},
      simpleOrder: [originals[0], originals[1], fresh], preConfirmKept: null, assetRecovery: { [old]: missing, [fresh]: { sourceUrl: fresh, url: fresh, status: 'STORED' } } })
    recover.mockResolvedValue({ items: [{ sourceUrl: fresh, url: fresh, status: 'STORED' }] })
    await mount()
    await click('确认所有最终图片')
    const emitted = emit.mock.calls.at(-1)?.[0] || {}
    expect(emitted.SCENE).toEqual([fresh])
    expect(Object.keys(emitted).sort()).toEqual(['HERO', 'PAIN_POINT', 'PRODUCT', 'SCENE'])
  })

  it('keeps confirmed four-category adoption across remount instead of downgrading to order merge', async () => {
    const fresh = 'https://assets.test/ai-assets/fresh/01.png'
    seed({ keptByCategory: { HERO: [originals[0]], PRODUCT: [originals[1]], PAIN_POINT: [originals[0]], SCENE: [old] },
      simpleGenerated: [{ ...image, category: 'SCENE', url: fresh }], generated: [], simpleRegen: {},
      simpleOrder: [originals[0], originals[1], fresh], preConfirmKept: null, assetRecovery: { [old]: missing, [fresh]: { sourceUrl: fresh, url: fresh, status: 'STORED' } } })
    recover.mockResolvedValue({ items: [{ sourceUrl: fresh, url: fresh, status: 'STORED' }] })
    await mount()
    await click('确认所有最终图片')
    await act(async () => root.unmount()); root = createRoot(host)
    await mount()
    const emitted = emit.mock.calls.at(-1)?.[0] || {}
    expect(Object.keys(emitted).sort()).toEqual(['HERO', 'PAIN_POINT', 'PRODUCT', 'SCENE'])
  })

  it('turns a stored image load failure into recoverable state and persists it', async () => {
    seed(); recover.mockResolvedValue({ items: [recovered] }); await mount()
    const img = host.querySelector(`img[src="${stored}"]`)!
    expect(img).toBeTruthy()
    await act(async () => { img.dispatchEvent(new Event('error')) })
    expect(host.querySelector(`img[src="${stored}"]`)).toBeNull()
    expect(host.textContent).toContain('原图待恢复')
    expect(latestUrls()).not.toContain(stored)
    expect(state().assetRecovery[stored].status).toBe('MISSING')
  })

  /**
   * 用户口径（2026-12-15 截图红框）：同一张原图在上方「02 选择原图」正常显示，下方「① 产品原图」却是「待转存」。
   * 根因＝原图转存成功后记录里换了地址，usable 判「地址不同＝不可用」，而原图列表由 App 持有、面板从不回写，
   * 于是这张图被永久打成占位，点「重试转存」也只会写回同一条记录。修复后：转存成功即视为可用并显示转存后的地址。
   */
  it('keeps a source image usable once its stored copy is recorded and shows the stored address', async () => {
    const source = 'https://original.test/c.jpg'
    const copy = 'https://assets.test/ai-assets/copy/01.jpg'
    const id = 'c'
    localStorage.setItem(key(id), JSON.stringify({
      lane: 'model', simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: [], simpleDeleted: [],
      keptByCategory: { HERO: [source] }, preConfirmKept: null,
      assetRecovery: { [source]: { sourceUrl: source, url: copy, status: 'STORED' }, [copy]: { sourceUrl: copy, url: copy, status: 'STORED' } }
    }))
    await act(async () => { root.render(<EbayImageStagePanel {...props(id)} sourceImages={[source]} sourceLabels={['细节']} sourceRoles={['DETAIL']} />) })
    const item = host.querySelector('.ebay-stage-source-item')!
    expect(item.querySelector('img')?.getAttribute('src')).toBe(copy)
    expect(item.className).toContain('selected')
    expect(host.textContent).not.toContain('待转存')
    expect([...item.querySelectorAll('button')].some(button => button.textContent === '重试转存')).toBe(false)
    expect(latestUrls()).toEqual([copy])
  })

  it('never revives a source URL whose stored record points at a generated image', async () => {
    const source = 'https://original.test/d.jpg'
    const generatedUrl = 'https://assets.test/ai-assets/gen/01.png'
    const id = 'd'
    localStorage.setItem(key(id), JSON.stringify({
      lane: 'model', simpleGenerated: [], generated: [{ ...image, url: generatedUrl }], simpleRegen: {}, simpleOrder: [], simpleDeleted: [],
      keptByCategory: { HERO: [generatedUrl] }, preConfirmKept: null,
      assetRecovery: { [source]: { sourceUrl: source, url: generatedUrl, status: 'STORED' }, [generatedUrl]: { sourceUrl: generatedUrl, url: generatedUrl, status: 'STORED' } }
    }))
    recover.mockResolvedValue({ items: [{ sourceUrl: generatedUrl, url: generatedUrl, status: 'STORED' }] })
    await act(async () => { root.render(<EbayImageStagePanel {...props(id)} sourceImages={[source]} sourceLabels={['细节']} sourceRoles={['DETAIL']} />) })
    const item = host.querySelector('.ebay-stage-source-item')!
    expect(item.querySelector('img')).toBeNull()
    expect(item.querySelector('.ebay-stage-placeholder')).toBeTruthy()
    expect(latestUrls()).not.toContain(source)
  })

  /**
   * 方案 B（用户 2026-12-15 追加）：面板回写不了 props.sourceImages，原图地址只能由持有方自己换。
   * 面板只需把「原图 → 转存后地址」如实回传；生成图、地址没变的、以及记录指向生成图的转存结果一律不回传，
   * 否则 App 会把生成图当成原图、或把原图换成已被生成图取代的地址。
   */
  it('hands stored source addresses back to the owner and never reports generated images', async () => {
    const notify = vi.fn()
    seed({ simpleGenerated: [], generated: [], simpleRegen: {}, assetRecovery: { [old]: missing } })
    recover.mockResolvedValue({ items: [recovered] })
    await act(async () => { root.render(<EbayImageStagePanel {...props()} onAssetsStored={notify} />) })
    await click('重试转存')
    expect(notify).toHaveBeenCalledTimes(1)
    expect(notify).toHaveBeenCalledWith([{ sourceUrl: old, url: stored }])
  })

  it('never reports a stored record that points at a generated image', async () => {
    const notify = vi.fn()
    const generatedUrl = 'https://assets.test/ai-assets/gen/01.png'
    seed({
      simpleGenerated: [{ ...image, url: generatedUrl }], generated: [], simpleRegen: {},
      assetRecovery: { [old]: { sourceUrl: old, url: generatedUrl, status: 'MISSING' } }
    })
    recover.mockResolvedValue({ items: [{ sourceUrl: old, url: generatedUrl, status: 'STORED' }] })
    await act(async () => { root.render(<EbayImageStagePanel {...props()} onAssetsStored={notify} />) })
    await click('重试转存')
    expect(notify).not.toHaveBeenCalled()
    expect(host.querySelector(`img[src="${old}"]`)).toBeNull()
  })

  it('never reports a source image whose stored address is unchanged', async () => {
    const notify = vi.fn()
    seed({ simpleGenerated: [], generated: [], simpleRegen: {}, assetRecovery: { [old]: missing } })
    recover.mockResolvedValue({ items: [{ sourceUrl: old, url: old, status: 'STORED' }] })
    await act(async () => { root.render(<EbayImageStagePanel {...props()} onAssetsStored={notify} />) })
    await click('重试转存')
    expect(notify).not.toHaveBeenCalled()
  })

  /**
   * 方案 B 配套：持有方把原图地址换成转存地址后，面板收到的原图清单不再有旧地址。
   * 面板自有的原图分诊结论（待整改/沿用）也是按地址存的，清单一变就会被「不在原图清单里」的裁剪
   * 当成过期条目删掉，待整改会静默变成沿用并混进最终图集；按转存记录搬到新地址才算保住结论。
   */
  it('keeps the triage verdict when the owner swaps a source address to its stored copy', async () => {
    const source = 'https://original.test/e.jpg'
    const copy = 'https://assets.test/ai-assets/copy/02.jpg'
    const id = 'e'
    localStorage.setItem(key(id), JSON.stringify({
      lane: 'simple', simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: [source], simpleDeleted: [],
      keptByCategory: {}, preConfirmKept: null,
      simpleTriage: { keep: [], regen: [{ url: source, reasons: ['主图非白底'] }], checkedAt: '' },
      assetRecovery: { [source]: { sourceUrl: source, url: source, status: 'MISSING' } }
    }))
    recover.mockResolvedValue({ items: [{ sourceUrl: source, url: copy, status: 'STORED' }] })
    const render = async (images: string[]) => {
      await act(async () => { root.render(<EbayImageStagePanel {...props(id)} sourceImages={images} sourceLabels={['主图']} sourceRoles={['HERO']} />) })
    }
    await render([source])
    await click('重试转存')
    // 持有方回写后的效果：原图清单换成转存地址
    await render([copy])
    expect(state(id).simpleTriage.regen).toEqual([{ url: copy, reasons: ['主图非白底'] }])
    expect([...host.querySelectorAll('.ebay-stage-simple-chip')].some(chip => chip.textContent === '待整改')).toBe(true)
    expect([...host.querySelectorAll('.ebay-stage-simple-chip')].some(chip => chip.textContent === '沿用')).toBe(false)
  })
})
