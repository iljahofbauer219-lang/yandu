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
  return {
    ...meta,
    content: `# 样例 ${letter}\n\n## 一、正文\n\n系统入场结论 = ${DECISIONS[letter]}，报告最终结论 = ${DECISIONS[letter]}。\n\n## 附录\n\n- 证据\n`
  }
}

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
  })
}

let host: HTMLDivElement
let root: Root
let ingestMock: ReturnType<typeof vi.fn>
let previewMock: ReturnType<typeof vi.fn>
let launchMock: ReturnType<typeof vi.fn>

const mount = async () => {
  await act(async () => { root.render(<SampleLibrary onBackToHub={() => undefined} />) })
  await flush()
}

const ingestBtn = () => host.querySelector('.sample-library-ingest-btn') as HTMLButtonElement
const resultEl = () => host.querySelector('.sample-library-ingest-result') as HTMLDivElement | null

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  dom.innerWidth = 1440
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
    vi.stubGlobal(name, (dom as unknown as Record<string, unknown>)[name])
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  ingestMock = vi.fn()
  previewMock = vi.fn(async () => ({ kb: { name: '选品分析师知识库' }, summary: { categoryRoot: '报告样例库' } }))
  launchMock = vi.fn()
  Object.assign(window, {
    desktop: {
      aiEmployee: {
        sampleLibrary: {
          list: vi.fn(async () => ({ ok: true, samples: (['A', 'B', 'C', 'D'] as SampleLetter[]).map(buildItem) })),
          openDocx: vi.fn(async () => ({}))
        },
        sampleLibraryKb: {
          describe: vi.fn(async () => ({ agentName: '选品分析师', kbName: '选品分析师知识库', categoryRoot: '报告样例库' })),
          guardianStatus: vi.fn(async () => ({ present: false })),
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
  await act(async () => { root.unmount() })
  host.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('SampleLibrary 一键入库部分失败不得谎报全成功（advisor-sample-library L57 硬门禁）', () => {
  it('errors=2 时渲染警告态部分失败横幅（warn + role=alert），不显示「✅ 入库完成」，明示已上传文件保留未回滚', async () => {
    ingestMock.mockResolvedValueOnce({
      uploaded: ['doc-a'], skipped: ['doc-b'], parsed: ['doc-a'],
      errors: [{ file: 'sample-C.md', error: '上传超时' }, { file: 'sample-D.md', error: '网络断开' }],
      durationMs: 1234
    })
    await mount()
    await act(async () => { ingestBtn().click() })
    await flush()

    const el = resultEl()
    expect(el).not.toBeNull()
    expect(el!.textContent).not.toContain('✅ 入库完成')
    expect(el!.textContent).toContain('部分失败')
    expect(el!.textContent).toContain('未自动回滚')
    expect(el!.textContent).toContain('MaxKB')
    expect(el!.textContent).toContain('1234ms')
    expect(el!.textContent).toContain('选品分析师知识库')
    expect(el!.classList.contains('warn')).toBe(true)
    expect(el!.classList.contains('ok')).toBe(false)
    expect(el!.getAttribute('role')).toBe('alert')
  })

  it('errors=0 全部成功时保持原「✅ 入库完成」ok 状态与计数文案不变', async () => {
    ingestMock.mockResolvedValueOnce({
      uploaded: ['doc-a', 'doc-b'], skipped: [], parsed: ['doc-a', 'doc-b'], errors: [], durationMs: 500
    })
    await mount()
    await act(async () => { ingestBtn().click() })
    await flush()

    const el = resultEl()
    expect(el).not.toBeNull()
    expect(el!.classList.contains('ok')).toBe(true)
    expect(el!.getAttribute('role')).toBe('status')
    expect(el!.textContent).toContain('✅ 入库完成')
    expect(el!.textContent).toContain('上传 2')
    expect(el!.textContent).toContain('错误 0')
    expect(el!.textContent).toContain('500ms')
    expect(el!.textContent).toContain('选品分析师知识库')
    expect(el!.textContent).not.toContain('部分失败')
  })

  it('部分失败后重试全成功恢复 ✅；全部失败（uploaded=0、errors=6）同样绝不显示成功态', async () => {
    ingestMock
      .mockResolvedValueOnce({
        uploaded: ['doc-a'], skipped: [], parsed: ['doc-a'],
        errors: [{ file: 'sample-B.md', error: '分类补齐失败' }], durationMs: 300
      })
      .mockResolvedValueOnce({
        uploaded: [], skipped: ['doc-a'], parsed: [], errors: [], durationMs: 120
      })
      .mockResolvedValueOnce({
        uploaded: [], skipped: [], parsed: [],
        errors: Array.from({ length: 6 }, (_, i) => ({ file: `f-${i}.md`, error: '网络异常' })), durationMs: 900
      })
    await mount()

    await act(async () => { ingestBtn().click() })
    await flush()
    expect(resultEl()!.textContent).not.toContain('✅ 入库完成')
    expect(resultEl()!.classList.contains('warn')).toBe(true)

    await act(async () => { ingestBtn().click() })
    await flush()
    expect(resultEl()!.classList.contains('ok')).toBe(true)
    expect(resultEl()!.textContent).toContain('✅ 入库完成')
    expect(resultEl()!.textContent).not.toContain('部分失败')

    await act(async () => { ingestBtn().click() })
    await flush()
    expect(resultEl()!.textContent).not.toContain('✅ 入库完成')
    expect(resultEl()!.classList.contains('warn')).toBe(true)
    expect(resultEl()!.textContent).toContain('部分失败')
    expect(resultEl()!.textContent).toContain('6')
  })

  it('硬门禁回归：挂载不自动入库/启动守卫，preview/ingest 期间按钮禁用防连点，整体抛错走 err alert 原文案', async () => {
    await mount()
    expect(previewMock).not.toHaveBeenCalled()
    expect(ingestMock).not.toHaveBeenCalled()
    expect(launchMock).not.toHaveBeenCalled()

    let resolvePreview!: (v: unknown) => void
    previewMock.mockReturnValueOnce(new Promise(resolve => { resolvePreview = resolve }))
    await act(async () => { ingestBtn().click(); await Promise.resolve() })
    expect(ingestBtn().disabled).toBe(true)
    expect(ingestBtn().textContent).toContain('预览中')
    await act(async () => { ingestBtn().click() })
    expect(previewMock).toHaveBeenCalledTimes(1)

    let rejectIngest!: (e: Error) => void
    ingestMock.mockReturnValueOnce(new Promise((_, reject) => { rejectIngest = reject }))
    await act(async () => { resolvePreview({ kb: { name: '选品分析师知识库' }, summary: { categoryRoot: '报告样例库' } }); await Promise.resolve() })
    await flush()
    expect(ingestBtn().disabled).toBe(true)
    expect(ingestBtn().textContent).toContain('入库中')

    await act(async () => { rejectIngest(new Error('MaxKB 连接超时')) })
    await flush()
    const el = resultEl()
    expect(el).not.toBeNull()
    expect(el!.classList.contains('err')).toBe(true)
    expect(el!.getAttribute('role')).toBe('alert')
    expect(el!.textContent).toContain('⚠️ 入库失败：MaxKB 连接超时')
    expect(ingestBtn().disabled).toBe(false)
  })
})
