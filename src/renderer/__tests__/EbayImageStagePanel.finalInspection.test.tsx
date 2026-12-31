import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, type ComponentProps } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import EbayImageStagePanel from '../EbayImageStagePanel'
import type { EbayImageInspectionReport } from '../../shared/contracts'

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
const storedGen = 'https://114.55.149.192/ai-assets/a1/gen.png'
const key = (id = 't') => `ebay-image-simplified:v1:${id}`

let root: Root
let host: HTMLDivElement

const props = (extra: Partial<ComponentProps<typeof EbayImageStagePanel>> = {}): ComponentProps<typeof EbayImageStagePanel> => ({
  listingId: 't', sourceImages: [...originals], sourceLabels: ['主图', '细节图'], title: '床', description: '', itemSpecifics: [],
  coreTerm: '', searchTerms: [], sourceRoles: ['HERO', 'DETAIL'], sourceChecks: [],
  imageModels: [{ id: 'm1', name: '模型', description: '' }], onAllStagesConfirmed: vi.fn(), ...extra
})
const seed = (extra: Record<string, unknown> = {}) => localStorage.setItem(key(), JSON.stringify({
  lane: 'simple', simpleGenerated: [], generated: [], simpleRegen: {}, simpleOrder: [...originals],
  simpleDeleted: [], keptByCategory: {}, preConfirmKept: null, facts: { purchaseReason: '床', painPoints: [], scenarios: [], factsVersion: 2 },
  simpleCounts: { HERO: 0, PRODUCT: 0, PAIN_POINT: 0, SCENE: 0 }, modelId: 'm1',
  simpleTriage: { keep: [originals[0]], regen: [], checkedAt: '' }, ...extra
}))
const mount = async (extra: Partial<ComponentProps<typeof EbayImageStagePanel>> = {}) => {
  await act(async () => { root.render(<EbayImageStagePanel {...props(extra)} />) })
}
const state = () => JSON.parse(localStorage.getItem(key())!)
const sourceCards = () => [...host.querySelectorAll('.ebay-stage-source-item')].slice(originals.length)
const orderRows = () => [...host.querySelectorAll('.ebay-stage-order-row')]
const failRows = () => [...host.querySelectorAll('.ebay-stage-fail-row')]
const buttonsIn = (scope: ParentNode) => [...scope.querySelectorAll('button')]
const clickBtn = async (text: string, scope: ParentNode = host) => {
  const btn = buttonsIn(scope).find(b => b.textContent === text)
  expect(btn, `button ${text}`).toBeTruthy()
  await act(async () => { btn!.click() })
}
const report = (images: Array<{ url: string; status: 'PASSED' | 'REVIEW' | 'BLOCKED'; findings: string[] }>): EbayImageInspectionReport => ({
  checkedAt: '2026-12-31T12:00:00.000Z',
  images: images.map(item => ({ reachable: true, format: 'jpg', width: 1000, height: 1000, longestEdge: 1000, ...item })),
  passed: images.filter(i => i.status === 'PASSED').length,
  review: images.filter(i => i.status === 'REVIEW').length,
  blocked: images.filter(i => i.status === 'BLOCKED').length
})

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Event', 'MouseEvent', 'localStorage']) vi.stubGlobal(name, dom[name])
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  serverHttpMock.getTokens.mockReset().mockReturnValue(null)
  serverHttpMock.refreshSession.mockReset().mockResolvedValue(false)
  Object.assign(window, { desktop: { image: { recoverAssets: vi.fn(async (urls: string[]) => ({ items: urls.map(url => ({ sourceUrl: url, url, status: 'STORED' })) })), generate: vi.fn(), marketingFacts: () => new Promise(() => {}), fingerprints: async () => [] } } })
  host = document.createElement('div'); document.body.append(host); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); vi.unstubAllGlobals() })

describe('图片优化最终图集检查逐张未通过显性化', () => {
  it('BLOCKED/REVIEW 在①卡与③排序行直显徽标与中文原因，集中清单按最终图集位序列全并带处理入口', async () => {
    seed()
    await mount({ finalInspection: report([
      { url: originals[0], status: 'REVIEW', findings: ['附加文字需人工确认'] },
      { url: originals[1], status: 'BLOCKED', findings: ['主图背景非纯白', '尺寸不足 500px'] }
    ]) })

    expect(sourceCards()[1].textContent).toContain('检查未通过')
    expect(sourceCards()[1].textContent).toContain('主图背景非纯白')
    expect(sourceCards()[0].textContent).toContain('待人工确认')
    expect(orderRows()[1].textContent).toContain('检查未通过')
    expect(orderRows()[1].textContent).toContain('尺寸不足 500px')

    const list = host.querySelector('.ebay-stage-fail-list')
    expect(list).toBeTruthy()
    expect(list!.textContent).toContain('1 张未通过')
    expect(list!.textContent).toContain('1 张待人工确认')
    expect(failRows()).toHaveLength(2)
    expect(failRows()[0].textContent).toContain('1')
    expect(failRows()[0].textContent).toContain('附加文字需人工确认')
    expect(failRows()[1].textContent).toContain('2')
    expect(buttonsIn(failRows()[1]).map(b => b.textContent)).toEqual(expect.arrayContaining(['定位', '重生成这张', '沿用原图', '删除']))
  })

  it('全部 PASSED 或未提供报告时不渲染清单与检查徽标', async () => {
    seed()
    await mount({ finalInspection: report([{ url: originals[0], status: 'PASSED', findings: [] }, { url: originals[1], status: 'PASSED', findings: [] }]) })
    expect(host.querySelector('.ebay-stage-fail-list')).toBeNull()
    expect(sourceCards()[1].textContent).not.toContain('检查未通过')
    await act(async () => { root.unmount() })
    root = createRoot(host)
    seed()
    await mount()
    expect(host.querySelector('.ebay-stage-fail-list')).toBeNull()
  })

  it('清单内「沿用原图」就地消除分诊待整改，「定位」高亮对应卡片', async () => {
    seed({ simpleTriage: { keep: [], regen: [{ url: originals[1], reasons: ['非白底'] }], checkedAt: '' } })
    await mount({ finalInspection: report([{ url: originals[1], status: 'BLOCKED', findings: ['主图背景非纯白'] }]) })

    await clickBtn('定位', failRows()[0])
    expect(sourceCards()[1].classList.contains('ebay-stage-inspect-flash')).toBe(true)

    await clickBtn('沿用原图', failRows()[0])
    expect(state().simpleTriage.regen).toHaveLength(0)
    expect(state().simpleTriage.keep).toContain(originals[1])
  })

  it('重生成结果未通过时清单提供「撤销重生成」就地回退原图，不复活死链', async () => {
    seed({ simpleRegen: { [originals[1]]: { url: storedGen, model: 'm1' } }, simpleOrder: [originals[0], storedGen] })
    await mount({ finalInspection: report([{ url: storedGen, status: 'BLOCKED', findings: ['含水印边框'] }]) })

    expect(failRows()).toHaveLength(1)
    expect(buttonsIn(failRows()[0]).map(b => b.textContent)).toContain('撤销重生成')
    await clickBtn('撤销重生成', failRows()[0])
    expect(state().simpleRegen[originals[1]]).toBeUndefined()
    expect(sourceCards()[1].querySelector(`img[src="${originals[1]}"]`)).toBeTruthy()
  })

  it('App 把最终图集检查报告传入面板（接线守卫）', () => {
    const app = fs.readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
    expect(app).toContain('finalInspection={finalImageInspection}')
  })
})