import { readFile as readFileAsync } from 'node:fs/promises'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildSelectionReportCollaborationPrompt } from '../../shared/selectionReportWorkflow'
import { buildSampleLibraryPromptSection, getSampleLibrarySyncSnapshot } from '../../shared/sampleLibraryPrompt'

vi.mock('node:fs', () => {
  const blocked = () => { throw new Error('node:fs externalized for browser renderer') }
  return { existsSync: blocked, readFileSync: blocked, statSync: blocked }
})

const sharedDir = path.resolve(__dirname, '../../shared')

async function resolveSharedFile(fromFile: string, spec: string): Promise<string | null> {
  if (!spec.startsWith('.')) return null
  const base = path.resolve(path.dirname(fromFile), spec)
  for (const cand of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]) {
    try {
      await readFileAsync(cand, 'utf8')
      return cand
    } catch {
      // try next candidate
    }
  }
  return null
}

async function collectStaticDeps(entry: string): Promise<Map<string, string>> {
  const seen = new Map<string, string>()
  const queue = [entry]
  while (queue.length) {
    const file = queue.shift()!
    if (seen.has(file)) continue
    const src = await readFileAsync(file, 'utf8')
    seen.set(file, src)
    const clean = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of clean.matchAll(/(?:import|export)\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/g)) {
      const dep = await resolveSharedFile(file, m[1])
      if (dep && dep.startsWith(sharedDir)) queue.push(dep)
    }
  }
  return seen
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('选品报告协同提示词浏览器渲染层安全（不触 node:fs / process.cwd）', () => {
  it('打包渲染层无 process.cwd 且 node:fs 外置时 buildSelectionReportCollaborationPrompt 正常产出完整提示词', () => {
    vi.spyOn(process, 'cwd').mockImplementation(() => { throw new ReferenceError('process is not defined') })

    const prompt = buildSelectionReportCollaborationPrompt('测试事实包XYZ', 'Amazon美国站')
    expect(prompt).toContain('【选品调研员 + 选品分析师（Amazon-Skills）协同任务】')
    expect(prompt).toContain('报告样例库决策矩阵')
    expect(prompt).toContain('报告样例库 few-shot 注入')
    expect(prompt).toContain('【报告样例库对齐段结束】')
    expect(prompt).toContain('【系统事实包】')
    expect(prompt.trimEnd().endsWith('测试事实包XYZ')).toBe(true)
    expect(prompt).toContain('| 样例 A | ✅ 建议入场 | 毛利 39.3% / 悲观 $8.57 / DIRECT 15 | （无） |')
    expect(prompt).toContain('| 样例 B | ⚠️ 有条件谨慎入场 | 毛利 35.2% / 悲观 $7.91 / DIRECT 15 |')
    expect(prompt).toContain('| 样例 C | ❌ 不建议入场 | 毛利 -17.6% / 悲观 $-8.00 / DIRECT 15 |')
    expect(prompt).toContain('| 样例 D | ❓ 数据不足，不能判定 | 毛利 数据不足 / 悲观 数据不足 / DIRECT ? |')
    expect(prompt).toContain('样例 A · ✅ 建议入场')
    expect(prompt).toContain('样例 D · ❓ 数据不足，不能判定')

    const section = buildSampleLibraryPromptSection()
    expect(prompt).toContain(section)
    const snapshot = getSampleLibrarySyncSnapshot()
    expect(snapshot.lib).toHaveLength(4)
    expect(snapshot.decisionKeywords).toHaveLength(4)
    expect(Object.keys(snapshot.failedGates)).toHaveLength(4)
  })

  it('selectionReportWorkflow 与 sampleLibraryPrompt 静态依赖闭包不引入 Node fs/path 或 sampleLibrary IO 层', async () => {
    const deps = await collectStaticDeps(path.join(sharedDir, 'selectionReportWorkflow.ts'))
    const offenders: string[] = []
    for (const [file, src] of deps) {
      const clean = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
      if (/from\s+['"](?:node:)?(fs|path|child_process)['"]/.test(clean) || /process\.(cwd|resourcesPath)\s*\(/.test(clean)) {
        offenders.push(`${path.basename(file)}: node-builtin/process`)
      }
      if (/from\s+['"]\.\/sampleLibrary['"]/.test(clean)) {
        offenders.push(`${path.basename(file)}: imports sampleLibrary IO`)
      }
    }
    expect(offenders).toEqual([])
    expect([...deps.keys()].map(f => path.basename(f))).toContain('sampleLibraryPrompt.ts')
  })

  it('sampleLibraryPrompt 源码仅从 sampleLibraryCore 取样例定义，AIEmployee 保留阶段 2 协同 prompt 调用', async () => {
    const promptSrc = await readFileAsync(path.join(sharedDir, 'sampleLibraryPrompt.ts'), 'utf8')
    expect(promptSrc).toContain("from './sampleLibraryCore'")
    expect(promptSrc).not.toContain("from './sampleLibrary'")
    expect(promptSrc).not.toContain('loadSampleLibrary(')
    const lineCount = promptSrc.split('\n').length
    expect(lineCount).toBeGreaterThanOrEqual(250)

    const aiEmployeeSrc = await readFileAsync(path.resolve(__dirname, '../AIEmployee.tsx'), 'utf8')
    expect(aiEmployeeSrc).toContain("import { buildSelectionReportCollaborationPrompt } from '../shared/selectionReportWorkflow'")
    expect(aiEmployeeSrc).toContain("extracted && position === '选品调研员'\n      ? buildSelectionReportCollaborationPrompt(factPackage, targetPlatform)")
  })
})
