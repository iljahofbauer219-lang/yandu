import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  extractPayload: undefined as unknown,
  spawnProcs: [] as Array<EventEmitter & { stderr: EventEmitter; kill: (sig: string) => void }>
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
    if (cmd === 'which' || cmd === 'where') {
      if (args[0] === 'docker') return { stdout: '/fake/bin/docker\n', stderr: '' }
      throw new Error('not found')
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
    spawn: vi.fn(() => {
      const proc = new EventEmitter() as EventEmitter & { stderr: EventEmitter; kill: (sig: string) => void }
      proc.stderr = new EventEmitter()
      proc.kill = () => undefined
      hoisted.spawnProcs.push(proc)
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

async function waitForSpawnCount(count: number): Promise<void> {
  for (let i = 0; i < 100 && hoisted.spawnProcs.length < count; i++) {
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

beforeEach(() => {
  hoisted.userDataDir = ''
  hoisted.extractPayload = undefined
  hoisted.spawnProcs = []
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => hoisted.extractPayload
  }) as unknown as Response))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  if (tempRoot) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = ''
  }
})

describe('ArticleCrawlerService stderr 流式 UTF-8 解码与 markdown 非字符串兜底', () => {
  it('start() stderr 中文字符跨 chunk 字节边界切分时不产生 U+FFFD 乱码，退出码非零报错尾部完整保留中文', async () => {
    const service = await createService()
    const p = service.start()
    await waitForSpawnCount(1)
    expect(hoisted.spawnProcs).toHaveLength(1)

    const text = '错误：镜像拉取失败，磁盘空间不足'
    const bytes = Buffer.from(text, 'utf8')
    const charIndex = text.indexOf('盘')
    const splitAt = Buffer.byteLength(text.slice(0, charIndex), 'utf8') + 1
    hoisted.spawnProcs[0].stderr.emit('data', bytes.subarray(0, splitAt))
    hoisted.spawnProcs[0].stderr.emit('data', bytes.subarray(splitAt))
    hoisted.spawnProcs[0].emit('close', 1)

    let caught: unknown
    try {
      await p
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(Error)
    const message = (caught as Error).message
    expect(message).not.toContain('�')
    expect(message).toBe(`docker compose up -d 退出码 1：${text}`)
  })

  it('start() stderr 超长输出后非零退出仍精确截取尾部 500 字符原文案（兼容不变量）', async () => {
    const service = await createService()
    const p = service.start()
    await waitForSpawnCount(1)
    const tailLine = '尾部真实错误：端口被占用'
    const fullStderr = `${'x'.repeat(120_000)}\n${tailLine}`

    hoisted.spawnProcs[0].stderr.emit('data', Buffer.from(fullStderr, 'utf8'))
    hoisted.spawnProcs[0].emit('close', 7)

    await expect(p).rejects.toThrow(new Error(`docker compose up -d 退出码 7：${fullStderr.slice(-500)}`).message)
  })

  it('extractByUrl 后端 markdown 为非字符串真值（对象/数字）时回退 JSON 序列化字符串，落盘与回读一致且 charCount 为数值', async () => {
    const service = await createService()
    const jsonBody = { title: '非字符串markdown', platform: 'wechat', meta_info: { author_name: '作者A' } }
    hoisted.extractPayload = { markdown: { text: 'raw object' }, json: jsonBody }

    const first = await service.extractByUrl('https://example.com/md-obj')
    expect(typeof first.content).toBe('string')
    expect(first.content).toBe(JSON.stringify(jsonBody, null, 2))
    expect(typeof first.charCount).toBe('number')
    expect(first.charCount).toBe(first.content.length)
    expect(fs.readFileSync(first.filePath, 'utf8')).not.toContain('[object Object]')

    const second = await service.extractByUrl('https://example.com/md-num')
    expect(typeof second.content).toBe('string')
    expect(second.content).toBe(JSON.stringify(jsonBody, null, 2))
    expect(second.charCount).toBe(second.content.length)

    const list = await service.listArticles()
    const readBack = list.find(item => item.filePath === first.filePath)
    expect(readBack).toBeDefined()
    expect(readBack!.content).toBe(first.content)
    expect(readBack!.charCount).toBe(first.charCount)
  })

  it('兼容守卫：正常字符串 markdown 落盘回读一致，短 stderr 非零退出报错文案逐字不变', async () => {
    const service = await createService()
    const markdown = '# 标题\n\n正文内容\n'
    hoisted.extractPayload = {
      markdown,
      json: { title: '标题', platform: 'zhihu', news_url: 'https://example.com/n', meta_info: {} }
    }
    const article = await service.extractByUrl('https://example.com/normal')
    expect(article.content).toBe(markdown)
    expect(article.charCount).toBe(markdown.length)
    const readBack = (await service.listArticles()).find(item => item.filePath === article.filePath)
    expect(readBack?.content).toBe(markdown)
    expect(readBack?.charCount).toBe(markdown.length)

    const p = service.start()
    await waitForSpawnCount(1)
    hoisted.spawnProcs[0].stderr.emit('data', Buffer.from('compose up failed detail', 'utf8'))
    hoisted.spawnProcs[0].emit('close', 2)
    await expect(p).rejects.toThrow('docker compose up -d 退出码 2：compose up failed detail')
  })
})
