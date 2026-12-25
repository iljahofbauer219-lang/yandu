import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import SampleLibrary from '../SampleLibrary'
import type { SampleDecision, SampleLetter, SampleMeta } from '../../shared/sampleLibraryCore'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)

const DECISIONS: Record<SampleLetter, SampleDecision> = {
  A: '✅ 建议入场',
  B: '⚠️ 有条件谨慎入场',
  C: '❌ 不建议入场',
  D: '❓ 数据不足，不能判定'
}

const buildContent = (letter: SampleLetter) => [
  `# 样例 ${letter} 报告标题`,
  '',
  ...['第一部分', '第二部分', '第三部分', '第四部分', '第五部分', '第六部分'].flatMap(part => [`## ${part}`, '', `正文 ${letter} ${part}`, '']),
  `系统入场结论 = ${DECISIONS[letter]}，报告最终结论 = ${DECISIONS[letter]}。`,
  '',
  '## 附录',
  '',
  '- 证据 [来源](https://example.com)',
  ''
].join('\n')

const buildItem = (letter: SampleLetter) => {
  const meta: SampleMeta = {
    letter,
    decision: DECISIONS[letter],
    title: `商品${letter}`,
    subtitle: `${DECISIONS[letter]} · 副标题`,
    reason: `原因${letter}`,
    keyMetrics: { baseMargin: 39.3, downsideProfit: 8.57, directCount: 15, coveragePercent: 100 },
    markdownFile: `sample-${letter}.md`,
    docxFile: `sample-${letter}.docx`,
    artifactDir: '/repo/artifacts/online-advisor-parity',
    markdownPath: `/repo/artifacts/online-advisor-parity/sample-${letter}.md`,
    docxPath: `/repo/artifacts/online-advisor-parity/sample-${letter}.docx`,
    markdownSize: 12000,
    docxSize: 20000,
    failedGates: []
  }
  return { ...meta, content: buildContent(letter) }
}

const flush = async () => {
  await act(async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() })
}

let host: HTMLDivElement
let root: Root
let listMock: ReturnType<typeof vi.fn>
let ingestMock: ReturnType<typeof vi.fn>
let previewMock: ReturnType<typeof vi.fn>
let launchMock: ReturnType<typeof vi.fn>
let openDocxMock: ReturnType<typeof vi.fn>

const mount = async () => {
  await act(async () => { root.render(<SampleLibrary onBackToHub={() => undefined} />) })
}

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage']) {
    vi.stubGlobal(name, dom[name])
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  listMock = vi.fn(async () => ({ ok: true, samples: (['A', 'B', 'C', 'D'] as SampleLetter[]).map(buildItem) }))
  ingestMock = vi.fn()
  previewMock = vi.fn()
  launchMock = vi.fn()
  openDocxMock = vi.fn()
  Object.assign(window, {
    desktop: {
      aiEmployee: {
        sampleLibrary: { list: listMock, openDocx: openDocxMock },
        sampleLibraryKb: {
          describe: async () => ({ agentName: '选品分析师', kbName: '选品分析师知识库', categoryRoot: '报告样例库' }),
          guardianStatus: async () => ({ present: false }),
          ingest: ingestMock,
          preview: previewMock,
          launch: launchMock
        }
      }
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

describe('SampleLibrary 渲染层主进程 IPC 异步加载（不直调 Node fs/process）', () => {
  it('首帧不抛错、显示加载中，经 ai-sample-library:list 异步渲染 4 卡与正文且不自动触发入库/守卫/openDocx', async () => {
    let resolveList!: (value: { ok: boolean; samples: ReturnType<typeof buildItem>[] }) => void
    listMock.mockReturnValueOnce(new Promise(resolve => { resolveList = resolve }))
    await mount()
    expect(host.textContent).toContain('报告样例库')
    expect(host.textContent).toContain('加载中…')
    expect(listMock).toHaveBeenCalledTimes(1)
    await act(async () => {
      resolveList({ ok: true, samples: (['A', 'B', 'C', 'D'] as SampleLetter[]).map(buildItem) })
    })
    await flush()

    expect(listMock).toHaveBeenCalledTimes(1)
    expect(host.querySelectorAll('.sample-library-card')).toHaveLength(4)
    expect(host.textContent).not.toContain('加载中…')
    expect(host.querySelector('.sample-library-markdown')?.textContent).toContain('样例 A 报告标题')
    expect(host.textContent).toContain('✅ 决策可追溯：')
    expect(host.querySelector('.sample-library-footer')?.textContent).toContain('4/4 markdown 存在')

    const cards = host.querySelectorAll<HTMLButtonElement>('.sample-library-card')
    await act(async () => { cards[1].click() })
    expect(host.querySelector('.sample-library-markdown')?.textContent).toContain('样例 B 报告标题')

    expect(ingestMock).not.toHaveBeenCalled()
    expect(previewMock).not.toHaveBeenCalled()
    expect(launchMock).not.toHaveBeenCalled()
    expect(openDocxMock).not.toHaveBeenCalled()
  })

  it('list IPC reject 时 .catch 收尾 loading 并显示「加载失败：…」，可点击重试恢复', async () => {
    listMock.mockRejectedValueOnce(new Error('IPC ai-sample-library:list 通道异常'))
    await mount()
    await flush()

    expect(host.textContent).not.toContain('加载中…')
    expect(host.textContent).toContain('加载失败：IPC ai-sample-library:list 通道异常')

    const retryBtn = [...host.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent === '重新加载样例')
    expect(retryBtn).toBeTruthy()
    await act(async () => { retryBtn!.click() })
    await flush()

    expect(listMock).toHaveBeenCalledTimes(2)
    expect(host.querySelectorAll('.sample-library-card')).toHaveLength(4)
    expect(host.querySelector('.sample-library-markdown')?.textContent).toContain('样例 A 报告标题')
  })

  it('preload 未注入 sampleLibrary.list 桥时显示错误文案而不抛异常白屏', async () => {
    ;(window as unknown as { desktop: { aiEmployee: Record<string, unknown> } }).desktop.aiEmployee.sampleLibrary = {}
    await mount()
    await flush()

    expect(host.textContent).toContain('报告样例库')
    expect(host.textContent).not.toContain('加载中…')
    expect(host.textContent).toContain('加载失败：')
    expect(host.textContent).toContain('sampleLibrary.list')
  })

  it('单篇 markdown 缺失（markdownError）时该样例显示「加载失败：报告 markdown 缺失…」且其余样例仍可切换', async () => {
    listMock.mockResolvedValueOnce({
      ok: true,
      samples: (['A', 'B', 'C', 'D'] as SampleLetter[]).map(l => {
        const item = buildItem(l)
        return l === 'A'
          ? { ...item, content: undefined, markdownError: `报告 markdown 缺失: ${item.markdownPath}` }
          : item
      })
    })
    await mount()
    await flush()

    expect(host.querySelectorAll('.sample-library-card')).toHaveLength(4)
    expect(host.textContent).toContain('加载失败：报告 markdown 缺失:')

    const cards = host.querySelectorAll<HTMLButtonElement>('.sample-library-card')
    await act(async () => { cards[1].click() })
    expect(host.querySelector('.sample-library-markdown')?.textContent).toContain('样例 B 报告标题')
  })

  it('源码与打包门禁：渲染层不 import node:fs 版 sampleLibrary、不碰 process.cwd，builder extraResources 带 artifacts', () => {
    const read = (rel: string) => readFileSync(path.resolve(__dirname, rel), 'utf8')
    const component = read('../SampleLibrary.tsx')
    expect(component).toContain("from '../shared/sampleLibraryCore'")
    expect(component).not.toContain("from '../shared/sampleLibrary'")
    expect(component).not.toContain('loadSampleLibrary')
    expect(component).not.toContain('loadSampleMarkdown')
    expect(component).not.toContain('process.cwd()')
    expect(component).not.toContain('process.resourcesPath')
    expect(component).not.toContain('__dirname')

    const coreSource = read('../../shared/sampleLibraryCore.ts')
    expect(coreSource).not.toContain('node:fs')
    expect(coreSource).not.toContain('node:path')
    expect(coreSource).not.toContain('process.cwd()')

    const mainSource = read('../../main/main.ts')
    expect(mainSource).toContain('buildSampleLibraryListPayload')
    expect(mainSource).toContain("'ai-sample-library:list'")
    expect(mainSource).toContain("'ai-sample-library:open-docx'")

    const yml = read('../../../electron-builder.yml')
    const extraResourceBlock = /extraResources:\n([\s\S]*?)(?=\n\n|\n[a-zA-Z])/g
    const blocks = [...yml.matchAll(extraResourceBlock)].map(m => m[1]).join('\n')
    expect(blocks.match(/from: artifacts\/online-advisor-parity/g)?.length).toBeGreaterThanOrEqual(2)

    const ruleDoc = read('../../../docs/dev-rules/advisor-sample-library.md')
    expect(ruleDoc).toContain('sampleLibraryCore.ts')
    expect(ruleDoc).toContain('buildSampleLibraryListPayload')
    expect(ruleDoc).not.toContain('当前运行时必现崩溃')
    const agentsRow = read('../../../AGENTS.md').split('\n').find(line => line.startsWith('| `advisor-sample-library` |'))
    expect(agentsRow).toBeDefined()
    expect(agentsRow).toContain("page='ai-sample-library'")
    expect(agentsRow).not.toContain('首帧崩溃待修')
  })
})
