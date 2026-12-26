import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type ComposeEnvMode = 'v2' | 'v1' | 'neither'

const hoisted = vi.hoisted(() => ({
  mode: 'v2' as ComposeEnvMode,
  userDataDir: '',
  execFileCalls: [] as Array<{ cmd: string; args: string[] }>,
  spawnCalls: [] as Array<{ cmd: string; args: string[] }>
}))

vi.mock('electron', () => ({
  app: { getPath: () => hoisted.userDataDir },
  dialog: { showOpenDialog: vi.fn(async () => ({ canceled: true, filePaths: [] })) },
  shell: { openPath: vi.fn(async () => '') }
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
      if (args[0] === 'docker-compose') {
        if (hoisted.mode === 'v1') return { stdout: '/fake/bin/docker-compose\n', stderr: '' }
        throw new Error('not found')
      }
    }

    if (args[0] === 'compose' && args[1] === 'version') {
      if (hoisted.mode === 'v2') return { stdout: 'Docker Compose version v2.24.5\n', stderr: '' }
      throw new Error('docker: unknown command: docker compose')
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
      setImmediate(() => proc.emit('close', 0))
      return proc
    })
  }
})

import { ArticleCrawlerService } from '../ArticleCrawlerService'

let tempRoot = ''

async function createService(): Promise<ArticleCrawlerService> {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'article-crawler-test-'))
  hoisted.userDataDir = path.join(tempRoot, 'userData')
  fs.mkdirSync(hoisted.userDataDir, { recursive: true })
  const installDir = path.join(tempRoot, 'NewsCrawler')
  fs.mkdirSync(installDir, { recursive: true })
  fs.writeFileSync(path.join(installDir, 'docker-compose.yml'), 'services: {}\n', 'utf8')
  const service = new ArticleCrawlerService()
  await service.saveConfig({ installPath: installDir, webUiUrl: 'http://localhost:3021', autoStart: false })
  return service
}

describe('ArticleCrawlerService Compose v1/v2 参数分流', () => {
  beforeEach(() => {
    hoisted.mode = 'v2'
    hoisted.userDataDir = ''
    hoisted.execFileCalls = []
    hoisted.spawnCalls = []
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200 }) as Response))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    if (tempRoot) {
      fs.rmSync(tempRoot, { recursive: true, force: true })
      tempRoot = ''
    }
  })

  it('回退 v1 docker-compose 时 start() 传 [\'up\', \'-d\'] 不带 compose 子命令', async () => {
    hoisted.mode = 'v1'
    const service = await createService()
    await service.start()
    expect(hoisted.spawnCalls).toHaveLength(1)
    expect(hoisted.spawnCalls[0].cmd).toBe('/fake/bin/docker-compose')
    expect(hoisted.spawnCalls[0].args).toEqual(['up', '-d'])
  })

  it('回退 v1 docker-compose 时 stop() 传 [\'down\'] 不带 compose 子命令', async () => {
    hoisted.mode = 'v1'
    const service = await createService()
    await service.stop()
    const downCalls = hoisted.execFileCalls.filter(c => c.cmd === '/fake/bin/docker-compose' && c.args.includes('down'))
    expect(downCalls).toHaveLength(1)
    expect(downCalls[0].args).toEqual(['down'])
  })

  it('v1 docker-compose 可用时 status().dockerComposeAvailable 为 true', async () => {
    hoisted.mode = 'v1'
    const service = await createService()
    const status = await service.status()
    expect(status.dockerComposeAvailable).toBe(true)
  })

  it('Compose v2 docker 可用时 start()/stop() 仍传 [\'compose\', \'up\', \'-d\'] 与 [\'compose\', \'down\']', async () => {
    hoisted.mode = 'v2'
    const service = await createService()
    await service.start()
    expect(hoisted.spawnCalls).toHaveLength(1)
    expect(hoisted.spawnCalls[0].cmd).toBe('/fake/bin/docker')
    expect(hoisted.spawnCalls[0].args).toEqual(['compose', 'up', '-d'])

    await service.stop()
    const downCalls = hoisted.execFileCalls.filter(c => c.cmd === '/fake/bin/docker' && c.args.includes('down'))
    expect(downCalls).toHaveLength(1)
    expect(downCalls[0].args).toEqual(['compose', 'down'])
  })

  it('v2 与 v1 都不可用时 start() 仍按原门禁抛「未检测到 docker compose 子命令」且不 spawn', async () => {
    hoisted.mode = 'neither'
    const service = await createService()
    await expect(service.start()).rejects.toThrow('未检测到 docker compose 子命令')
    expect(hoisted.spawnCalls).toHaveLength(0)
  })
})
