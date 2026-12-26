import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  closeCodes: [] as number[],
  deferClose: false,
  pendingFinishes: [] as Array<() => void>,
  spawnOptions: [] as Array<Record<string, unknown>>,
  stdoutStreams: [] as PassThrough[],
  probeInFlight: 0,
  maxProbeInFlight: 0,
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
    if (cmd === 'which' || cmd === 'where') {
      if (args[0] === 'docker') return { stdout: '/fake/bin/docker\n', stderr: '' }
      throw new Error('not found')
    }
    if (args[0] === 'compose' && args[1] === 'version') {
      hoisted.probeInFlight += 1
      hoisted.maxProbeInFlight = Math.max(hoisted.maxProbeInFlight, hoisted.probeInFlight)
      await new Promise(resolve => setTimeout(resolve, 50))
      hoisted.probeInFlight -= 1
      return { stdout: 'Docker Compose version v2.24.5\n', stderr: '' }
    }
    return { stdout: '', stderr: '' }
  }
  const execFile = vi.fn() as unknown as Record<string | symbol, unknown> & ReturnType<typeof vi.fn>
  execFile[Symbol.for('nodejs.util.promisify.custom')] = route
  return {
    execFile,
    spawn: vi.fn((cmd: string, args: string[], options: Record<string, unknown>) => {
      hoisted.spawnOptions.push(options)
      const proc = new EventEmitter() as EventEmitter & { stderr: EventEmitter; stdout: PassThrough; kill: (sig: string) => void }
      proc.stderr = new EventEmitter()
      proc.stdout = new PassThrough()
      hoisted.stdoutStreams.push(proc.stdout)
      proc.kill = () => undefined
      const finish = () => {
        const code = hoisted.closeCodes.length ? hoisted.closeCodes.shift()! : 0
        proc.emit('close', code)
      }
      if (hoisted.deferClose) hoisted.pendingFinishes.push(finish)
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
  hoisted.closeCodes = []
  hoisted.deferClose = false
  hoisted.pendingFinishes = []
  hoisted.spawnOptions = []
  hoisted.stdoutStreams = []
  hoisted.probeInFlight = 0
  hoisted.maxProbeInFlight = 0
  hoisted.listMock.mockReset()
  hoisted.uploadDocsMock.mockReset()
})

afterEach(() => {
  hoisted.deferClose = false
  for (const finish of hoisted.pendingFinishes.splice(0)) finish()
  for (const stream of hoisted.stdoutStreams) stream.destroy()
  hoisted.stdoutStreams = []
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  if (tempRoot) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = ''
  }
})

describe('ArticleCrawlerService stdout 排空、异常路径项兜底与 status 并行探测', () => {
  it('start() 保持 stdio pipe 但消费子进程 stdout，大量 stdout 输出排空不积压不阻塞 close', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200 }) as Response))
    const service = await createService()
    hoisted.deferClose = true

    const p = service.start()
    for (let i = 0; i < 200 && hoisted.pendingFinishes.length === 0; i++) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    expect(hoisted.stdoutStreams).toHaveLength(1)
    const stdout = hoisted.stdoutStreams[0]
    for (let i = 0; i < 16; i++) stdout.write(Buffer.alloc(4096, 0x78))

    hoisted.deferClose = false
    for (const finish of hoisted.pendingFinishes.splice(0)) finish()
    const st = await p
    await new Promise(resolve => setImmediate(resolve))

    expect(hoisted.spawnOptions[0]?.stdio).toBe('pipe')
    expect(st.state).toBe('RUNNING')
    expect(stdout.readableLength).toBe(0)
  })

  it('importToKnowledge 混入非字符串 filePath 元素时不触发 catch 内二次 TypeError，继续处理后续文件', async () => {
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((cb: (...args: unknown[]) => void, _ms?: number, ...args: unknown[]) => {
      cb(...args)
      return 0 as unknown as ReturnType<typeof setTimeout>
    }) as typeof setTimeout)

    const service = await createService()
    const aPath = path.join(dataDir, 'a.md')
    const bPath = path.join(dataDir, 'b.md')
    fs.writeFileSync(aPath, 'A\n', 'utf8')
    fs.writeFileSync(bPath, 'B\n', 'utf8')
    hoisted.listMock.mockResolvedValue({
      agents: [{ key: 'ops', name: '运维', kb: { id: 'kb-ops', name: '运维库' } }],
      customs: []
    })
    hoisted.uploadDocsMock.mockImplementation(async (_kbId: string, paths: unknown[]) => {
      if (typeof paths[0] !== 'string') throw new Error('模拟非字符串路径失败')
      return paths[0] === aPath ? ['doc-a'] : ['doc-b']
    })

    let caught: unknown
    let result: Awaited<ReturnType<ArticleCrawlerService['importToKnowledge']>> | undefined
    try {
      result = await service.importToKnowledge({ kbId: 'kb-ops', filePaths: [aPath, 123 as unknown as string, bPath] })
    } catch (err) {
      caught = err
    }

    expect(caught).toBeUndefined()
    expect(result!.uploaded).toEqual([
      { fileName: 'a.md', docId: 'doc-a' },
      { fileName: 'b.md', docId: 'doc-b' }
    ])
    expect(result!.failed).toEqual([{ fileName: '123', error: '文件路径无效' }])
    expect(hoisted.uploadDocsMock).toHaveBeenCalledTimes(2)
  })

  it('status() 单次调用内部并行发起 compose 与 Web UI 探测，不串行等待叠加、不缓存结果', async () => {
    const fetchMock = vi.fn(async () => {
      hoisted.probeInFlight += 1
      hoisted.maxProbeInFlight = Math.max(hoisted.maxProbeInFlight, hoisted.probeInFlight)
      await new Promise(resolve => setTimeout(resolve, 50))
      hoisted.probeInFlight -= 1
      return { status: 200 } as Response
    })
    vi.stubGlobal('fetch', fetchMock)
    const service = await createService()

    const st = await service.status()

    expect(st.state).toBe('RUNNING')
    expect(st.dockerAvailable).toBe(true)
    expect(st.dockerComposeAvailable).toBe(true)
    expect(st.webUiReachable).toBe(true)
    expect(st.message).toBe('NewsCrawler Web UI 已在 http://localhost:3021 响应')
    expect(hoisted.maxProbeInFlight).toBeGreaterThanOrEqual(2)
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(1)
  })

  it('兼容守卫：start 非零退出原文案与 stdio/spawn 参数保持且失败后可重试，status 离线文案不变', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200 }) as Response))
    const service = await createService()
    hoisted.closeCodes.push(7, 0)

    await expect(service.start()).rejects.toThrow('docker compose up -d 退出码 7：')
    const ok = await service.start()

    expect(hoisted.spawnOptions).toHaveLength(2)
    expect(hoisted.spawnOptions[0].stdio).toBe('pipe')
    expect(hoisted.spawnOptions[0].cwd).toBe(installDir)
    expect(ok.state).toBe('RUNNING')
    expect(ok.dockerComposeAvailable).toBe(true)
  })
})
