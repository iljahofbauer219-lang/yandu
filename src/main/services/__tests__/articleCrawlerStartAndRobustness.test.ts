import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  execFileCalls: [] as Array<{ cmd: string; args: string[] }>,
  spawnCalls: [] as Array<{ cmd: string; args: string[] }>,
  closeCodes: [] as number[],
  gateClose: false,
  pendingReleases: [] as Array<() => void>,
  listMock: vi.fn(),
  uploadDocsMock: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: () => hoisted.userDataDir },
  dialog: { showOpenDialog: vi.fn(async () => ({ canceled: true, filePaths: [] })) },
  shell: { openPath: vi.fn(async () => '') }
}))

vi.mock('../MaxkbKnowledgeService.js', () => ({
  MaxkbKnowledgeService: class {
    list(...args: unknown[]) { return hoisted.listMock(...args) }
    uploadDocs(...args: unknown[]) { return hoisted.uploadDocsMock(...args) }
  }
}))

vi.mock('node:fs', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs')>()
  return {
    ...actual,
    existsSync: (p: fs.PathLike) => {
      const s = String(p)
      if (s === '/fake/bin/docker' || s === '/fake/bin/docker-compose') return true
      if (s.endsWith('/bin/docker') || s.endsWith('/bin/docker-compose')) return false
      return actual.existsSync(p)
    }
  }
})

vi.mock('node:child_process', () => {
  const route = async (cmd: string, args: string[]): Promise<{ stdout: string; stderr: string }> => {
    hoisted.execFileCalls.push({ cmd, args })
    if (cmd === 'which' || cmd === 'where') {
      if (args[0] === 'docker') return { stdout: '/fake/bin/docker\n', stderr: '' }
      if (args[0] === 'docker-compose') throw new Error('not found')
    }
    if (args[0] === 'compose' && args[1] === 'version') {
      return { stdout: 'Docker Compose version v2.24.5\n', stderr: '' }
    }
    return { stdout: '', stderr: '' }
  }
  const execFile = vi.fn() as unknown as Record<string | symbol, unknown> & ReturnType<typeof vi.fn>
  execFile[Symbol.for('nodejs.util.promisify.custom')] = route
  return {
    execFile,
    spawn: vi.fn((cmd: string, args: string[]) => {
      hoisted.spawnCalls.push({ cmd, args })
      const proc = new EventEmitter() as EventEmitter & { stderr: EventEmitter; kill: (sig: string) => void }
      proc.stderr = new EventEmitter()
      proc.kill = () => undefined
      const finish = () => {
        const code = hoisted.closeCodes.length ? hoisted.closeCodes.shift()! : 0
        proc.emit('close', code)
      }
      if (hoisted.gateClose) hoisted.pendingReleases.push(finish)
      else setImmediate(finish)
      return proc
    })
  }
})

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
  fs.writeFileSync(path.join(installDir, 'docker-compose.yml'), 'services: {}\n', 'utf8')
  const service = new ArticleCrawlerService()
  await service.saveConfig({ installPath: installDir, dataDir, webUiUrl: 'http://localhost:3021', autoStart: false })
  return service
}

beforeEach(() => {
  hoisted.userDataDir = ''
  hoisted.execFileCalls = []
  hoisted.spawnCalls = []
  hoisted.closeCodes = []
  hoisted.gateClose = false
  hoisted.pendingReleases = []
  hoisted.listMock.mockReset()
  hoisted.uploadDocsMock.mockReset()
  vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200 }) as Response))
})

afterEach(() => {
  hoisted.gateClose = false
  for (const release of hoisted.pendingReleases.splice(0)) release()
  vi.unstubAllGlobals()
  if (tempRoot) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = ''
  }
})

describe('ArticleCrawlerService start 并发去重与列表/上传边界健壮性', () => {
  it('并发 start() 复用同一进行中任务只 spawn 一次 compose up，settle 清空后仍可再次启动', async () => {
    const service = await createService()
    hoisted.gateClose = true

    const p1 = service.start()
    const p2 = service.start()
    for (let i = 0; i < 60; i++) await new Promise(resolve => setImmediate(resolve))
    const inFlightSpawnCount = hoisted.spawnCalls.length

    hoisted.gateClose = false
    for (const release of hoisted.pendingReleases.splice(0)) release()
    const [r1, r2] = await Promise.all([p1, p2])

    expect(inFlightSpawnCount).toBe(1)
    expect(r1.state).toBe('RUNNING')
    expect(r2.state).toBe('RUNNING')
    expect(hoisted.spawnCalls).toHaveLength(1)
    expect(hoisted.spawnCalls[0].args).toEqual(['compose', 'up', '-d'])

    await service.start()
    expect(hoisted.spawnCalls).toHaveLength(2)
  })

  it('importToKnowledge 遇非 Error 字符串 reject 计入原字符串、空值兜底非空失败文案，不产出 undefined error', async () => {
    const service = await createService()
    const aPath = path.join(dataDir, 'a.md')
    const bPath = path.join(dataDir, 'b.md')
    fs.writeFileSync(aPath, '正文A\n', 'utf8')
    fs.writeFileSync(bPath, '正文B\n', 'utf8')
    hoisted.listMock.mockResolvedValue({
      agents: [{ key: 'ops', name: '运维', kb: { id: 'kb-ops', name: '运维知识库' } }],
      customs: []
    })
    hoisted.uploadDocsMock.mockRejectedValueOnce('网关连接被重置').mockRejectedValueOnce(undefined)

    const result = await service.importToKnowledge({ kbId: 'kb-ops', filePaths: [aPath, bPath], category: 'crawler' })

    expect(result.failed).toEqual([
      { fileName: 'a.md', error: '网关连接被重置' },
      { fileName: 'b.md', error: '上传失败' }
    ])
    expect(result.uploaded).toEqual([])
  })

  it('listArticles 对 .MD/.JSON 大写扩展名按无后缀文件名回退标题，小写扩展名行为不变', async () => {
    const service = await createService()
    fs.writeFileSync(path.join(dataDir, 'BLOG.MD'), '无标题正文\n', 'utf8')
    fs.writeFileSync(path.join(dataDir, 'DATA.JSON'), JSON.stringify({ texts: ['json 正文'] }), 'utf8')
    fs.writeFileSync(path.join(dataDir, 'lower.md'), '小写正文\n', 'utf8')
    fs.writeFileSync(path.join(dataDir, 'lower.json'), JSON.stringify({ texts: ['小写 json'] }), 'utf8')

    const articles = await service.listArticles()
    const titleByFile = new Map(articles.map(a => [a.fileName, a.title]))

    expect(titleByFile.get('BLOG.MD')).toBe('BLOG')
    expect(titleByFile.get('DATA.JSON')).toBe('DATA')
    expect(titleByFile.get('lower.md')).toBe('lower')
    expect(titleByFile.get('lower.json')).toBe('lower')
  })

  it('兼容守卫：start() 前置缺 compose 文件与退出码非零原文案保留，失败后重试可成功且 status 语义不变', async () => {
    const service = await createService()
    fs.rmSync(path.join(installDir, 'docker-compose.yml'))
    await expect(service.start()).rejects.toThrow(`未找到 docker-compose.yml：${installDir}`)
    expect(hoisted.spawnCalls).toHaveLength(0)

    fs.writeFileSync(path.join(installDir, 'docker-compose.yml'), 'services: {}\n', 'utf8')
    hoisted.closeCodes.push(7, 0)
    await expect(service.start()).rejects.toThrow('docker compose up -d 退出码 7：')

    const ok = await service.start()
    expect(ok.state).toBe('RUNNING')
    expect(ok.dockerComposeAvailable).toBe(true)
    expect(hoisted.spawnCalls).toHaveLength(2)
  })
})
