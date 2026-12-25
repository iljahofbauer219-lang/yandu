/**
 * 报告样例库 Node 文件层（G 阶段新增）。
 *
 * 数据源：artifacts/online-advisor-parity/sample-{A,B,C,D}-*.md + .docx
 * 仅可在主进程或 Node/tsx 脚本中调用本文件的 IO 函数（resolveArtifactDir / loadSampleLibrary / loadSampleMarkdown）。
 * 渲染层组件只准 import 纯模块 `./sampleLibraryCore`，并通过 IPC `ai-sample-library:list` 从主进程异步取数。
 *
 * 本文件同时 `export * from './sampleLibraryCore'` 重导出全部纯类型与纯函数，
 * 保持既有主进程与 verify 脚本 `from '../shared/sampleLibrary'` 的导入契约不变。
 */

import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { SAMPLE_DEFINITIONS } from './sampleLibraryCore'
import type { SampleLetter, SampleMeta, LoadedSample, LoadError } from './sampleLibraryCore'

export * from './sampleLibraryCore'

// ── 路径解析（dev + build 兼容，仅 Node/主进程）──────────────────────

/**
 * 解析报告样例库工件目录的绝对路径。
 *
 * 优先级：
 *   1. <cwd>/artifacts/online-advisor-parity/         （开发期，Vite + Electron 同目录）
 *   2. <__dirname> 逐级上溯 artifacts/online-advisor-parity/（src/shared 或 dist/main/shared）
 *   3. <resourcesPath>/artifacts/online-advisor-parity/（Electron 打包后 extraResources）
 */
export function resolveArtifactDir(): string {
  const candidates: string[] = []

  // 1. cwd 相对
  candidates.push(resolve(process.cwd(), 'artifacts', 'online-advisor-parity'))

  // 2. 从编译/源码所在目录逐级上溯（CJS / tsx 注入 __dirname）
  const here = typeof __dirname === 'string' ? __dirname : process.cwd()
  candidates.push(resolve(here, '..', '..', 'artifacts', 'online-advisor-parity'))
  candidates.push(resolve(here, '..', '..', '..', 'artifacts', 'online-advisor-parity'))
  candidates.push(resolve(here, '..', '..', '..', '..', 'artifacts', 'online-advisor-parity'))

  // 3. Electron 打包后 resourcesPath（运行时由 Electron 注入）
  const resourcesPath = (process as { resourcesPath?: string }).resourcesPath
  if (resourcesPath) {
    candidates.push(resolve(resourcesPath, 'artifacts', 'online-advisor-parity'))
  }

  for (const c of candidates) {
    if (existsSync(c)) return c
  }
  // 返回第一个候选（即使不存在）让上层拿到稳定路径
  return candidates[0]
}

// ── 文件列表与正文读取 API（仅 Node/主进程）─────────────────────────

export function loadSampleLibrary(): SampleMeta[] {
  const artifactDir = resolveArtifactDir()
  return SAMPLE_DEFINITIONS.map(def => {
    const markdownPath = join(artifactDir, def.markdownFile)
    const docxPath = join(artifactDir, def.docxFile)
    const markdownSize = existsSync(markdownPath) ? statSync(markdownPath).size : 0
    const docxSize = existsSync(docxPath) ? statSync(docxPath).size : 0
    return {
      ...def,
      artifactDir,
      markdownPath,
      docxPath,
      markdownSize,
      docxSize
    }
  })
}

export function loadSampleMarkdown(letter: SampleLetter): LoadedSample | LoadError {
  const lib = loadSampleLibrary()
  const meta = lib.find(s => s.letter === letter)
  if (!meta) return { ok: false, error: `未知样例: ${letter}`, meta: { ...lib[0], markdownSize: 0, docxSize: 0 } }
  if (!existsSync(meta.markdownPath)) {
    return { ok: false, error: `报告 markdown 缺失: ${meta.markdownPath}`, meta }
  }
  try {
    const content = readFileSync(meta.markdownPath, 'utf-8')
    return { ok: true, meta, content }
  } catch (err) {
    return { ok: false, error: `读取失败: ${(err as Error).message}`, meta }
  }
}
