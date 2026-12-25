import {
  loadSampleLibrary,
  loadSampleMarkdown,
  type SampleLetter,
  type SampleMeta
} from '../../shared/sampleLibrary'

export type SampleLibraryListItem = SampleMeta & {
  content?: string
  markdownError?: string
}

export interface SampleLibraryListPayload {
  ok: boolean
  samples: SampleLibraryListItem[]
  error?: string
}

interface SampleLibraryListDeps {
  loadLibrary?: () => SampleMeta[]
  loadMarkdown?: (letter: SampleLetter) => { ok: true; meta: SampleMeta; content: string } | { ok: false; error: string; meta: SampleMeta }
}

/**
 * 组装 `ai-sample-library:list` IPC 响应：目录解析、文件大小与 markdown 正文读取全部在主进程完成。
 * 单篇 markdown 缺失/读失败只写入该项 markdownError，不影响其余卡片；整体目录解析异常走 catch 返回 ok:false。
 */
export function buildSampleLibraryListPayload(deps?: SampleLibraryListDeps): SampleLibraryListPayload {
  const loadLibrary = deps?.loadLibrary ?? loadSampleLibrary
  const loadMarkdown = deps?.loadMarkdown ?? loadSampleMarkdown
  try {
    const lib = loadLibrary()
    return {
      ok: true,
      samples: lib.map(s => {
        const loaded = loadMarkdown(s.letter)
        return {
          ...s,
          content: loaded.ok ? loaded.content : undefined,
          markdownError: loaded.ok ? undefined : loaded.error
        }
      })
    }
  } catch (err) {
    return { ok: false, error: (err as Error).message, samples: [] }
  }
}
