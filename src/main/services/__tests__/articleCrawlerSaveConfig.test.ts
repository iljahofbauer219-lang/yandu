import fs, { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: ''
}))

vi.mock('electron', () => ({
  app: { getPath: () => hoisted.userDataDir },
  dialog: { showOpenDialog: vi.fn(async () => ({ canceled: true, filePaths: [] })) },
  shell: { openPath: vi.fn(async () => '') }
}))

import { ArticleCrawlerService } from '../ArticleCrawlerService'

let tempRoot = ''
let readFileSpy: ReturnType<typeof vi.spyOn> | null = null

beforeEach(() => {
  hoisted.userDataDir = ''
})

afterEach(() => {
  if (readFileSpy) {
    readFileSpy.mockRestore()
    readFileSpy = null
  }
  if (tempRoot) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = ''
  }
})

function setupUserData(stateConfig?: Record<string, unknown>): { statePath: string; oldRaw: string } {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'article-crawler-test-'))
  hoisted.userDataDir = path.join(tempRoot, 'userData')
  fs.mkdirSync(hoisted.userDataDir, { recursive: true })
  const statePath = path.join(hoisted.userDataDir, 'article-crawler-state.json')
  const oldRaw = JSON.stringify({
    config: stateConfig ?? {
      installPath: '/old/install',
      webUiUrl: 'http://localhost:3021',
      dataDir: '/old/install/data',
      autoStart: false
    }
  })
  fs.writeFileSync(statePath, oldRaw, 'utf8')
  return { statePath, oldRaw }
}

describe('ArticleCrawlerService 配置并发初始化与 saveConfig dataDir 联动 trim', () => {
  it('启动慢 load 与 saveConfig 并发时复用同一进行中的读盘，旧快照晚到不回滚新保存的内存配置', async () => {
    const { statePath, oldRaw } = setupUserData()
    const origReadFile = fsp.readFile.bind(fsp)
    let releaseFirstRead!: () => void
    const firstReadGate = new Promise<void>(resolve => { releaseFirstRead = resolve })
    let stateReadCount = 0

    readFileSpy = vi.spyOn(fsp, 'readFile').mockImplementation(async (file: unknown, options: unknown) => {
      if (String(file) === statePath) {
        stateReadCount += 1
        if (stateReadCount === 1) {
          await firstReadGate
          return oldRaw as never
        }
      }
      return (origReadFile as (...args: unknown[]) => Promise<unknown>)(file, options) as never
    })

    const service = new ArticleCrawlerService()
    const firstLoad = service.load()
    let saveSettled = false
    const saveP = service.saveConfig({ installPath: '/new/install', webUiUrl: 'http://localhost:3055' }).then(
      () => { saveSettled = true },
      () => { saveSettled = true }
    )

    for (let i = 0; i < 100 && !saveSettled; i++) {
      await new Promise(resolve => setImmediate(resolve))
    }
    releaseFirstRead()
    await firstLoad
    await saveP

    const mem = await service.getConfig()
    const persisted = JSON.parse(fs.readFileSync(statePath, 'utf8')) as { config: { webUiUrl: string; installPath: string } }
    expect(mem.webUiUrl).toBe('http://localhost:3055')
    expect(mem.installPath).toBe('/new/install')
    expect(persisted.config.webUiUrl).toBe('http://localhost:3055')
    expect(persisted.config.installPath).toBe('/new/install')
    expect(stateReadCount).toBe(1)
  })

  it('saveConfig 的 dataDir 联动使用 trim 后非空 installPath，纯空白 installPath 回退旧值且不污染 dataDir', async () => {
    setupUserData()
    const service = new ArticleCrawlerService()
    await service.saveConfig({ installPath: '/orig/install', dataDir: '/orig/install/data', webUiUrl: 'http://localhost:3021', autoStart: false })

    const r1 = await service.saveConfig({ installPath: '  /new/install  ' })
    expect(r1.installPath).toBe('/new/install')
    expect(r1.dataDir).toBe(path.join('/new/install', 'data'))

    const r2 = await service.saveConfig({ installPath: '   ' })
    expect(r2.installPath).toBe('/new/install')
    expect(r2.dataDir).toBe(path.join('/new/install', 'data'))
  })

  it('兼容守卫：显式 dataDir 优先且 trim、空串 installPath 回退旧值、普通 installPath 正常联动默认 dataDir', async () => {
    setupUserData()
    const service = new ArticleCrawlerService()
    await service.saveConfig({ installPath: '/orig/install', dataDir: '/orig/install/data', webUiUrl: 'http://localhost:3021', autoStart: false })

    const custom = await service.saveConfig({ installPath: '  /custom/install  ', dataDir: '  /custom/data  ' })
    expect(custom.installPath).toBe('/custom/install')
    expect(custom.dataDir).toBe('/custom/data')

    const emptyInstall = await service.saveConfig({ installPath: '' })
    expect(emptyInstall.installPath).toBe('/custom/install')
    expect(emptyInstall.dataDir).toBe('/custom/data')

    const plain = await service.saveConfig({ installPath: '/plain/dir' })
    expect(plain.installPath).toBe('/plain/dir')
    expect(plain.dataDir).toBe(path.join('/plain/dir', 'data'))
  })
})
