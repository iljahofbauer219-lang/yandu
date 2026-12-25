import { describe, expect, it } from 'vitest'
import { buildSampleLibraryListPayload } from '../sampleLibraryList'
import { loadSampleLibrary } from '../../../shared/sampleLibrary'

describe('主进程报告样例库列表 IPC 载荷（ai-sample-library:list）', () => {
  it('默认从 artifacts 读取 4 个样例完整元数据与 markdown 正文', () => {
    const result = buildSampleLibraryListPayload()
    expect(result.ok).toBe(true)
    expect(result.samples).toHaveLength(4)
    expect(result.samples.map(s => s.letter)).toEqual(['A', 'B', 'C', 'D'])
    for (const s of result.samples) {
      expect(s.artifactDir).toBeTruthy()
      expect(s.markdownPath.endsWith(s.markdownFile)).toBe(true)
      expect(s.docxPath.endsWith(s.docxFile)).toBe(true)
      expect(s.markdownSize).toBeGreaterThan(5000)
      expect(s.docxSize).toBeGreaterThan(5000)
      expect(s.markdownError).toBeUndefined()
      expect(typeof s.content).toBe('string')
      expect(s.content!.length).toBeGreaterThan(5000)
    }
  })

  it('单个样例 markdown 缺失时保留全部卡片元数据并返回 markdownError，不影响其它样例正文', () => {
    const lib = loadSampleLibrary()
    const result = buildSampleLibraryListPayload({
      loadLibrary: () => lib,
      loadMarkdown: letter => letter === 'B'
        ? { ok: false, error: `报告 markdown 缺失: ${lib[1].markdownPath}`, meta: lib[1] }
        : { ok: true, meta: lib.find(s => s.letter === letter)!, content: `# 样例 ${letter}\n正文` }
    })
    expect(result.ok).toBe(true)
    expect(result.samples).toHaveLength(4)
    const b = result.samples.find(s => s.letter === 'B')!
    expect(b.content).toBeUndefined()
    expect(b.markdownError).toBe(`报告 markdown 缺失: ${lib[1].markdownPath}`)
    expect(b.markdownPath).toBe(lib[1].markdownPath)
    for (const s of result.samples.filter(s => s.letter !== 'B')) {
      expect(s.content).toContain(`# 样例 ${s.letter}`)
      expect(s.markdownError).toBeUndefined()
    }
  })

  it('目录解析或读取抛异常时不向外 throw，返回 ok:false 与稳定 error 文案', () => {
    const result = buildSampleLibraryListPayload({
      loadLibrary: () => { throw new Error('ENOENT: 目录不可读') }
    })
    expect(result).toEqual({ ok: false, error: 'ENOENT: 目录不可读', samples: [] })
  })
})
