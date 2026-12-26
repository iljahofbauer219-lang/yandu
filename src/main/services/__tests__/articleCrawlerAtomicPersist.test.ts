import fs, { promises as fsp } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  showOpenDialogMock: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: () => hoisted.userDataDir },
  dialog: { showOpenDialog: (opts: unknown) => hoisted.showOpenDialogMock(opts) },
  shell: { openPath: vi.fn(async () => '') }
}))

import { ArticleCrawlerService } from '../ArticleCrawlerService'

let tempRoot = ''

beforeEach(() => {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'article-crawler-test-'))
  hoisted.userDataDir = path.join(tempRoot, 'userData')
  fs.mkdirSync(hoisted.userDataDir, { recursive: true })
  hoisted.showOpenDialogMock.mockReset()
  hoisted.showOpenDialogMock.mockResolvedValue({ canceled: true, filePaths: [] })
})

afterEach(() => {
  vi.restoreAllMocks()
  if (tempRoot) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = ''
  }
})

function seedState(overrides: Record<string, unknown> = {}): string {
  const statePath = path.join(hoisted.userDataDir, 'article-crawler-state.json')
  const payload = {
    config: {
      installPath: '/seed/install',
      webUiUrl: 'http://localhost:3021',
      dataDir: '/seed/install/data',
      autoStart: false,
      ...overrides
    }
  }
  fs.writeFileSync(statePath, JSON.stringify(payload, null, 2), 'utf8')
  return statePath
}

describe('ArticleCrawlerService 配置原子落盘、并发串行写与 pickInstallPath 初始化', () => {
  it('writeStateFile 先写同目录临时文件再 rename 原子替换目标文件，且不留 .tmp 残留', async () => {
    const statePath = seedState()
    const origRename = fsp.rename.bind(fsp)
    const renameSpy = vi.spyOn(fsp, 'rename').mockImplementation((from, to) => origRename(from, to))

    const service = new ArticleCrawlerService()
    await service.saveConfig({ webUiUrl: 'http://localhost:3111' })

    expect(renameSpy.mock.calls.length).toBeGreaterThan(0)
    const [from, to] = renameSpy.mock.calls[renameSpy.mock.calls.length - 1] as [string, string]
    expect(to).toBe(statePath)
    expect(path.dirname(from)).toBe(path.dirname(statePath))
    expect(from.endsWith('.tmp')).toBe(true)
    expect(fs.readdirSync(hoisted.userDataDir).filter(name => name.endsWith('.tmp'))).toEqual([])
    const disk = JSON.parse(fs.readFileSync(statePath, 'utf8')) as { config: { webUiUrl: string } }
    expect(disk.config.webUiUrl).toBe('http://localhost:3111')
  })

  it('并发 saveConfig 串行落盘：先发起的慢写后完成时不得把第二次新值覆盖成旧值', async () => {
    const statePath = seedState()
    const origWriteFile = fsp.writeFile.bind(fsp)
    let writeCount = 0
    let releaseFirstWrite!: () => void
    const firstWriteGate = new Promise<void>(resolve => { releaseFirstWrite = resolve })
    let notifyFirstWriteStarted!: () => void
    const firstWriteStarted = new Promise<void>(resolve => { notifyFirstWriteStarted = resolve })

    vi.spyOn(fsp, 'writeFile').mockImplementation(async (file: unknown, data: unknown, options: unknown) => {
      if (String(file).startsWith(hoisted.userDataDir + path.sep)) {
        writeCount += 1
        if (writeCount === 1) {
          notifyFirstWriteStarted()
          await firstWriteGate
        }
      }
      return (origWriteFile as (...args: unknown[]) => Promise<unknown>)(file, data, options) as never
    })

    const service = new ArticleCrawlerService()
    const p1 = service.saveConfig({ webUiUrl: 'http://localhost:1111' })
    await firstWriteStarted
    let p2Done = false
    const p2 = service.saveConfig({ webUiUrl: 'http://localhost:2222' }).then(v => { p2Done = true; return v })

    for (let i = 0; i < 50 && !p2Done; i++) {
      await new Promise(resolve => setImmediate(resolve))
    }
    releaseFirstWrite()
    const [r1, r2] = await Promise.all([p1, p2])

    expect(r1.webUiUrl).toBe('http://localhost:1111')
    expect(r2.webUiUrl).toBe('http://localhost:2222')
    const disk = JSON.parse(fs.readFileSync(statePath, 'utf8')) as { config: { webUiUrl: string } }
    expect(disk.config.webUiUrl).toBe('http://localhost:2222')
    expect((await service.getConfig()).webUiUrl).toBe('http://localhost:2222')
  })

  it('saveConfig 落盘失败时内存保持旧生效配置且后续保存不被毒化（队列自愈）', async () => {
    seedState()
    const origWriteFile = fsp.writeFile.bind(fsp)
    let failNextWrite = false
    vi.spyOn(fsp, 'writeFile').mockImplementation(async (file: unknown, data: unknown, options: unknown) => {
      if (failNextWrite && String(file).startsWith(hoisted.userDataDir + path.sep)) {
        failNextWrite = false
        throw new Error('模拟磁盘写入失败')
      }
      return (origWriteFile as (...args: unknown[]) => Promise<unknown>)(file, data, options) as never
    })

    const service = new ArticleCrawlerService()
    await service.saveConfig({ installPath: '/initial/install' })
    failNextWrite = true
    await expect(service.saveConfig({ webUiUrl: 'http://localhost:3999' })).rejects.toThrow('模拟磁盘写入失败')

    expect((await service.getConfig()).webUiUrl).toBe('http://localhost:3021')
    expect((await service.getConfig()).installPath).toBe('/initial/install')

    const recovered = await service.saveConfig({ webUiUrl: 'http://localhost:3222' })
    expect(recovered.webUiUrl).toBe('http://localhost:3222')
    expect(recovered.installPath).toBe('/initial/install')
  })

  it('pickInstallPath 冷启动先 ensureLoaded，对话框 defaultPath 使用已存 installPath 而非默认目录', async () => {
    seedState({ installPath: '/saved/custom/install', dataDir: '/saved/custom/install/data', webUiUrl: 'http://localhost:3099', autoStart: true })
    const pickedDir = path.join(tempRoot, 'picked-install')
    hoisted.showOpenDialogMock.mockResolvedValueOnce({ canceled: false, filePaths: [pickedDir] })

    const service = new ArticleCrawlerService()
    const result = await service.pickInstallPath()

    expect(result).toBe(pickedDir)
    expect(hoisted.showOpenDialogMock).toHaveBeenCalledTimes(1)
    const opts = hoisted.showOpenDialogMock.mock.calls[0][0] as { defaultPath?: string; title?: string }
    expect(opts.defaultPath).toBe('/saved/custom/install')
    expect(opts.title).toBe('选择 NewsCrawler 安装目录')
  })

  it('兼容守卫：pickInstallPath 取消返回 null 不改已存配置，正常 saveConfig 部分更新保留未传字段与格式化 JSON', async () => {
    const statePath = seedState({ installPath: '/keep/install', dataDir: '/keep/install/data', autoStart: true })
    const service = new ArticleCrawlerService()
    await service.getConfig()

    expect(await service.pickInstallPath()).toBeNull()
    expect(hoisted.showOpenDialogMock).toHaveBeenCalledWith(expect.objectContaining({ defaultPath: '/keep/install' }))

    const updated = await service.saveConfig({ webUiUrl: 'http://localhost:3300' })
    expect(updated.installPath).toBe('/keep/install')
    expect(updated.autoStart).toBe(true)
    expect(updated.dataDir).toBe('/keep/install/data')
    expect(updated.webUiUrl).toBe('http://localhost:3300')
    expect(fs.readFileSync(statePath, 'utf8')).toBe(JSON.stringify({ config: updated }, null, 2))
  })
})
