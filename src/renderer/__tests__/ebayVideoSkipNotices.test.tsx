import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, type ComponentProps } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import EbayVideoStudio from '../EbayVideoStudio'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
let root: Root
let host: HTMLDivElement

const configuration = {
  connected: false,
  model: '',
  message: '请配置 ARK_API_KEY 和 ARK_VIDEO_MODEL',
  videoModels: [],
  textModels: [],
  voiceProviders: [],
  checkStatus: 'FAILED',
  checkMessage: '未配置',
  checkedAt: ''
} as const

const props = (overrides: Partial<ComponentProps<typeof EbayVideoStudio>> = {}): ComponentProps<typeof EbayVideoStudio> => ({
  listingId: 'L1',
  title: 'Product',
  description: 'Description',
  chineseDescription: '',
  imageUrls: ['https://assets.test/1.jpg'],
  storyboard: [],
  imagesReady: false,
  originalVideoUrls: [],
  canBackfillVideos: true,
  ...overrides
})

const mount = async (overrides: Partial<ComponentProps<typeof EbayVideoStudio>> = {}) => {
  await act(async () => { root.render(<EbayVideoStudio {...props(overrides)} />) })
}

const click = async (label: string) => {
  const button = [...host.querySelectorAll('button')].find(item => item.textContent?.includes(label))
  expect(button, label).toBeTruthy()
  await act(async () => { button!.click() })
}

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  for (const name of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'localStorage']) vi.stubGlobal(name, dom[name])
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  Object.assign(window, {
    desktop: {
      ebay: {
        videoStudioConfiguration: vi.fn(async () => configuration),
        videoStudioProjects: vi.fn(async () => []),
        onVideoStudioProgress: vi.fn(() => () => {})
      },
      system: { openExternal: vi.fn(async () => {}) }
    }
  })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

describe('视频来源模式的真实提示渲染', () => {
  it('默认不制作视频时三类无关提示均不出现', async () => {
    await mount()
    expect(host.textContent).toContain('已跳过视频制作')
    expect(host.textContent).not.toContain('服务器产品页暂无视频块')
    expect(host.textContent).not.toContain('请先在03图片优化中确认最终图片并通过检查')
    expect(host.textContent).not.toContain('请配置 ARK_API_KEY 和 ARK_VIDEO_MODEL')
  })

  it('切到生成新视频后三类既有提示恢复', async () => {
    await mount()
    await click('生成新视频')
    expect(host.textContent).toContain('服务器产品页暂无视频块')
    expect(host.textContent).toContain('请先在03图片优化中确认最终图片并通过检查')
    expect(host.textContent).toContain('请配置 ARK_API_KEY 和 ARK_VIDEO_MODEL')
  })

  it('使用原视频时图片检查和方舟配置提示保持原逻辑', async () => {
    await mount({ originalVideoUrls: ['https://assets.test/original.mp4'], canBackfillVideos: false })
    expect(host.textContent).toContain('原产品视频预览')
    expect(host.textContent).toContain('请先在03图片优化中确认最终图片并通过检查')
    expect(host.textContent).toContain('请配置 ARK_API_KEY 和 ARK_VIDEO_MODEL')
    await click('不制作视频')
    expect(host.textContent).not.toContain('请先在03图片优化中确认最终图片并通过检查')
    expect(host.textContent).not.toContain('请配置 ARK_API_KEY 和 ARK_VIDEO_MODEL')
  })
})
