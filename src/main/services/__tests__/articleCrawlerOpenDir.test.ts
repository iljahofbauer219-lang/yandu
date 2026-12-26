import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  openPathMock: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: () => hoisted.userDataDir },
  dialog: { showOpenDialog: vi.fn(async () => ({ canceled: true, filePaths: [] })) },
  shell: { openPath: (target: string) => hoisted.openPathMock(target) }
}))

import { ArticleCrawlerService } from '../ArticleCrawlerService'

let tempRoot = ''
let installDir = ''
let dataDir = ''

async function createService(): Promise<ArticleCrawlerService> {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'article-crawler-test-'))
  hoisted.userDataDir = path.join(tempRoot, 'userData')
  installDir = path.join(tempRoot, 'NewsCrawler')
  dataDir = path.join(tempRoot, 'data')
  fs.mkdirSync(hoisted.userDataDir, { recursive: true })
  fs.mkdirSync(installDir, { recursive: true })
  fs.mkdirSync(dataDir, { recursive: true })
  const service = new ArticleCrawlerService()
  await service.saveConfig({ installPath: installDir, webUiUrl: 'http://localhost:3021', dataDir, autoStart: false })
  return service
}

describe('ArticleCrawlerService 打开目录异步等待与失败透传', () => {
  beforeEach(() => {
    hoisted.userDataDir = ''
    hoisted.openPathMock.mockReset()
  })

  afterEach(() => {
    if (tempRoot) {
      fs.rmSync(tempRoot, { recursive: true, force: true })
      tempRoot = ''
    }
  })

  it('shell.openPath 返回非空错误串时 reject 该原因，且 Promise 必须等 openPath settle 后才 resolve', async () => {
    const service = await createService()

    hoisted.openPathMock.mockResolvedValueOnce('')
    await expect(service.openInstallDir()).resolves.toBeUndefined()
    expect(hoisted.openPathMock).toHaveBeenCalledWith(installDir)

    let resolveOpen!: (value: string) => void
    hoisted.openPathMock.mockImplementationOnce(() => new Promise<string>(resolve => { resolveOpen = resolve }))
    let settled = false
    const pendingOpen = service.openDataDir().then(
      () => { settled = true },
      () => { settled = true }
    )
    for (let i = 0; i < 5; i++) await Promise.resolve()
    const settledBeforeOpenPathDone = settled
    resolveOpen('')
    await pendingOpen
    expect(hoisted.openPathMock).toHaveBeenCalledWith(dataDir)
    expect(settledBeforeOpenPathDone).toBe(false)

    hoisted.openPathMock.mockResolvedValueOnce('系统错误：无法打开安装目录')
    await expect(service.openInstallDir()).rejects.toThrow('系统错误：无法打开安装目录')

    hoisted.openPathMock.mockResolvedValueOnce('Finder 无法打开数据目录')
    await expect(service.openDataDir()).rejects.toThrow('Finder 无法打开数据目录')
  })

  it('目录不存在时保留既有中文抛错且不调用 openPath；openPath 返回空串时正常 resolve', async () => {
    const service = await createService()
    const missingInstall = path.join(tempRoot, 'missing-install')
    const missingData = path.join(tempRoot, 'missing-data')
    await service.saveConfig({ installPath: missingInstall, dataDir: missingData, webUiUrl: 'http://localhost:3021', autoStart: false })

    await expect(service.openInstallDir()).rejects.toThrow(`安装目录不存在：${missingInstall}`)
    await expect(service.openDataDir()).rejects.toThrow(`数据目录不存在：${missingData}`)
    expect(hoisted.openPathMock).not.toHaveBeenCalled()

    fs.mkdirSync(missingInstall, { recursive: true })
    fs.mkdirSync(missingData, { recursive: true })
    hoisted.openPathMock.mockResolvedValue('')
    await expect(service.openInstallDir()).resolves.toBeUndefined()
    await expect(service.openDataDir()).resolves.toBeUndefined()
    expect(hoisted.openPathMock).toHaveBeenNthCalledWith(1, missingInstall)
    expect(hoisted.openPathMock).toHaveBeenNthCalledWith(2, missingData)
  })
})
