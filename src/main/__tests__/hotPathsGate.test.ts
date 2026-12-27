import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hotEnabled, hotFile } from '../hotPaths'

describe('hotPaths 低版本热更门控', () => {
  let dir: string
  const savedHotDir = process.env.YANDU_HOT_DIR
  const savedBaseline = process.env.YANDU_INSTALLED_VERSION

  beforeEach(() => {
    dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'yandu-boot-hot-gate-')))
    process.env.YANDU_HOT_DIR = dir
    process.env.YANDU_INSTALLED_VERSION = '1.0.42'
    fs.mkdirSync(path.join(dir, 'main-dist', 'main'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'renderer'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'main-dist', 'main', 'main.js'), 'module.exports = {}')
    fs.writeFileSync(path.join(dir, 'renderer', 'index.html'), '<html></html>')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (savedHotDir === undefined) delete process.env.YANDU_HOT_DIR
    else process.env.YANDU_HOT_DIR = savedHotDir
    if (savedBaseline === undefined) delete process.env.YANDU_INSTALLED_VERSION
    else process.env.YANDU_INSTALLED_VERSION = savedBaseline
    fs.rmSync(dir, { recursive: true, force: true })
  })

  const writeHotVersion = (version: string) => {
    fs.writeFileSync(path.join(dir, 'version.json'), JSON.stringify({ version, builtAt: '2026-12-26T00:00:00.000Z' }))
  }

  it('热更 1.0.41 低于基线 1.0.42 时，主进程/preload/渲染层 hotFile 全部返回 null 并打原因日志', () => {
    writeHotVersion('1.0.41')
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})
    expect(hotEnabled()).toBe(false)
    expect(hotFile('main-dist', 'main', 'main.js')).toBeNull()
    expect(hotFile('main-dist', 'preload', 'preload.js')).toBeNull()
    expect(hotFile('renderer', 'index.html')).toBeNull()
    const logged = spy.mock.calls.map(c => String(c[0])).join('\n')
    expect(logged).toContain('[hot]')
    expect(logged).toContain('1.0.41')
    expect(logged).toContain('1.0.42')
  })

  it('热更 1.0.42 等于基线时正常返回文件路径', () => {
    writeHotVersion('1.0.42')
    expect(hotEnabled()).toBe(true)
    expect(hotFile('main-dist', 'main', 'main.js')).toBe(path.join(dir, 'main-dist', 'main', 'main.js'))
    expect(hotFile('renderer', 'index.html')).toBe(path.join(dir, 'renderer', 'index.html'))
  })

  it('热更 1.0.43 高于基线时正常返回文件路径', () => {
    writeHotVersion('1.0.43')
    expect(hotEnabled()).toBe(true)
    expect(hotFile('renderer', 'index.html')).toBe(path.join(dir, 'renderer', 'index.html'))
  })

  it('disabled 标记优先于版本门控', () => {
    writeHotVersion('1.0.43')
    fs.writeFileSync(path.join(dir, 'disabled'), 'test')
    expect(hotEnabled()).toBe(false)
  })

  it('version.json 缺失或损坏时拒绝加载残缺热更', () => {
    expect(hotEnabled()).toBe(false)
    fs.writeFileSync(path.join(dir, 'version.json'), '{broken json')
    expect(hotEnabled()).toBe(false)
  })
})
