import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { sweepTestTempDirs, testTempDirFamilies } from './tempDirSweep'

const repoRoot = process.cwd()

const listTestFiles = (directory: string): string[] => {
  const files: string[] = []
  const walk = (current: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.test\.tsx?$/.test(entry.name)) files.push(full)
    }
  }
  walk(directory)
  return files
}

// yd-report.md 这类是断言里的临时文件路径，不是目录，按扩展名排除
const looksLikeFilePath = (value: string): boolean => /\.[A-Za-z0-9]{1,5}$/.test(value)

describe('测试临时目录清扫', () => {
  it('测试文件里出现的每个临时目录前缀都被清扫清单覆盖（新增前缀漏登记即失败）', () => {
    const sources = ['src', 'server/src'].flatMap(root => listTestFiles(path.join(repoRoot, root)))
    expect(sources.length).toBeGreaterThan(50)

    const uncovered: string[] = []
    for (const file of sources) {
      const source = fs.readFileSync(file, 'utf8')
      for (const match of source.matchAll(/os\.tmpdir\(\)\s*,\s*['"`]([^'"`$]+)/g)) {
        const prefix = match[1]
        if (looksLikeFilePath(prefix)) continue
        if (!testTempDirFamilies.some(family => prefix.startsWith(family))) {
          uncovered.push(`${path.relative(repoRoot, file)} → ${prefix}`)
        }
      }
    }
    expect(uncovered).toEqual([])
  })

  it('Chromium 自己的 BlobRegistryFiles 不在清扫清单里', () => {
    expect(testTempDirFamilies.some(family => 'BlobRegistryFiles-abc123'.startsWith(family))).toBe(false)
  })

  it('清扫只删清单内的目录，连带删净子文件，清单外的一律不动', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-temp-sweep-'))
    fs.mkdirSync(path.join(root, 'appdb-some-test-aaa', 'nested'), { recursive: true })
    fs.writeFileSync(path.join(root, 'appdb-some-test-aaa', 'nested', 'data.db'), 'x')
    fs.mkdirSync(path.join(root, 'ebay-media-bbb'))
    fs.mkdirSync(path.join(root, 'BlobRegistryFiles-ccc'))
    fs.mkdirSync(path.join(root, 'unrelated-ddd'))

    const { removed } = sweepTestTempDirs(root)

    expect(removed.sort()).toEqual(['appdb-some-test-aaa', 'ebay-media-bbb'])
    expect(fs.existsSync(path.join(root, 'appdb-some-test-aaa'))).toBe(false)
    expect(fs.existsSync(path.join(root, 'ebay-media-bbb'))).toBe(false)
    expect(fs.existsSync(path.join(root, 'BlobRegistryFiles-ccc'))).toBe(true)
    expect(fs.existsSync(path.join(root, 'unrelated-ddd'))).toBe(true)

    fs.rmSync(root, { recursive: true, force: true })
  })
})
