import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  extractPayload: undefined as unknown,
  hangWhich: false,
  extraDockerPath: '',
  whichTimeoutOptions: [] as Array<number | undefined>,
  timers: [] as ReturnType<typeof setTimeout>[]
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
      if (s.endsWith('/bin/docker')) return Boolean(hoisted.extraDockerPath) && s === hoisted.extraDockerPath
      if (s.endsWith('/bin/docker-compose')) return false
      return actual.existsSync(p)
    }
  }
})

vi.mock('node:child_process', () => {
  const route = (cmd: string, args: string[], opts?: unknown): Promise<{ stdout: string; stderr: string }> => {
    const timeoutOpt = opts && typeof opts === 'object' && typeof (opts as { timeout?: unknown }).timeout === 'number'
      ? (opts as { timeout: number }).timeout
      : undefined
    if (cmd === 'which' || cmd === 'where') {
      hoisted.whichTimeoutOptions.push(timeoutOpt)
      if (hoisted.hangWhich) {
        const delayMs = timeoutOpt !== undefined ? Math.min(timeoutOpt, 20) : 10_000
        return new Promise((_resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('mock which timeout')), delayMs)
          hoisted.timers.push(timer)
        })
      }
      return Promise.reject(new Error('not found'))
    }
    if (args[0] === 'compose' && args[1] === 'version') {
      return Promise.resolve({ stdout: 'Docker Compose version v2.24.5\n', stderr: '' })
    }
    return Promise.resolve({ stdout: '', stderr: '' })
  }
  const execFile = vi.fn() as unknown as Record<string | symbol, unknown>
  execFile[Symbol.for('nodejs.util.promisify.custom')] = route
  return { execFile, spawn: vi.fn() }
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
  hoisted.extractPayload = undefined
  hoisted.hangWhich = false
  hoisted.extraDockerPath = ''
  hoisted.whichTimeoutOptions = []
  hoisted.timers = []
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => hoisted.extractPayload
  }) as unknown as Response))
})

afterEach(() => {
  for (const timer of hoisted.timers.splice(0)) clearTimeout(timer)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  if (tempRoot) {
    fs.rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = ''
  }
})

describe('ArticleCrawlerService 后端响应字段/配置损坏类型与 which 超时兜底', () => {
  it('extractByUrl 后端 json 字段为非字符串（数字 publish_time/author_name/title/platform/news_url）时不抛 TypeError，正常落盘且字段为字符串', async () => {
    const service = await createService()
    const markdown = '# 正文\n数字时间戳与非字符串字段'
    hoisted.extractPayload = {
      markdown,
      json: {
        title: 20261226,
        platform: 8888,
        news_url: 12345,
        meta_info: { author_name: 456, publish_time: 1767225600 }
      }
    }
    const sourceUrl = 'https://example.com/num-fields'

    let article: Awaited<ReturnType<ArticleCrawlerService['extractByUrl']>> | undefined
    let caught: unknown
    try {
      article = await service.extractByUrl(sourceUrl)
    } catch (err) {
      caught = err
    }

    expect(caught).toBeUndefined()
    expect(article).toBeDefined()
    expect(article!.title).toBe(sourceUrl)
    expect(article!.platform).toBe('unknown')
    expect(article!.url).toBe(sourceUrl)
    expect(article!.author).toBe('')
    expect(article!.publishTime).toBe('')
    expect(article!.content).toBe(markdown)
    expect(article!.charCount).toBe(markdown.length)
    expect(path.resolve(article!.filePath).startsWith(path.resolve(dataDir) + path.sep)).toBe(true)
    expect(fs.existsSync(article!.filePath)).toBe(true)

    const list = await service.listArticles()
    const readBack = list.find(item => item.filePath === article!.filePath)
    expect(readBack).toBeDefined()
    expect(readBack!.content).toBe(markdown)
  })

  it('extractByUrl 后端响应体为 null（非对象）时不抛裸属性访问 TypeError，按空数据回退落盘', async () => {
    const service = await createService()
    hoisted.extractPayload = null
    const sourceUrl = 'https://example.com/null-payload'

    let article: Awaited<ReturnType<ArticleCrawlerService['extractByUrl']>> | undefined
    let caught: unknown
    try {
      article = await service.extractByUrl(sourceUrl)
    } catch (err) {
      caught = err
    }

    expect(caught).toBeUndefined()
    expect(article).toBeDefined()
    expect(article!.title).toBe(sourceUrl)
    expect(article!.platform).toBe('unknown')
    expect(article!.url).toBe(sourceUrl)
    expect(article!.content).toBe(JSON.stringify({}, null, 2))
    expect(article!.charCount).toBe(article!.content.length)
    expect(fs.existsSync(article!.filePath)).toBe(true)
  })

  it('readStateFile 配置字段类型部分损坏时只保留合法类型字段并回退默认，不污染 status() 与 getConfig()', async () => {
    await createService()
    const statePath = path.join(hoisted.userDataDir, 'article-crawler-state.json')
    fs.writeFileSync(statePath, JSON.stringify({
      config: {
        installPath: 123,
        webUiUrl: 'http://localhost:3099',
        dataDir: false,
        autoStart: 'yes'
      }
    }), 'utf8')
    const service = new ArticleCrawlerService()

    let st: Awaited<ReturnType<ArticleCrawlerService['status']>> | undefined
    let caught: unknown
    try {
      st = await service.status()
    } catch (err) {
      caught = err
    }

    expect(caught).toBeUndefined()
    const defaultInstall = path.join(os.homedir(), 'NewsCrawler')
    expect(st!.config.installPath).toBe(defaultInstall)
    expect(st!.config.dataDir).toBe(path.join(defaultInstall, 'data'))
    expect(st!.config.autoStart).toBe(false)
    expect(st!.config.webUiUrl).toBe('http://localhost:3099')
    expect(typeof st!.message).toBe('string')
    const cfg = await service.getConfig()
    expect(Object.keys(cfg).sort()).toEqual(['autoStart', 'dataDir', 'installPath', 'webUiUrl'])
  })

  it('readStateFile 的 config 为非对象字符串时不把字符索引垃圾键并入内存配置', async () => {
    await createService()
    const statePath = path.join(hoisted.userDataDir, 'article-crawler-state.json')
    fs.writeFileSync(statePath, JSON.stringify({ config: 'broken-config' }), 'utf8')
    const service = new ArticleCrawlerService()

    await service.load()
    const cfg = await service.getConfig()

    expect(Object.keys(cfg).sort()).toEqual(['autoStart', 'dataDir', 'installPath', 'webUiUrl'])
    expect(cfg.installPath).toBe(path.join(os.homedir(), 'NewsCrawler'))
  })

  it('resolveCommand 的 which 查询挂起时以超时中止并回退 knownExtraBinDirs，status() 不无限挂起', async () => {
    const service = await createService()
    hoisted.hangWhich = true
    hoisted.extraDockerPath = '/opt/homebrew/bin/docker'

    const raced = await Promise.race([
      service.status(),
      new Promise<'WHICH_HUNG_SENTINEL'>(resolve => setTimeout(() => resolve('WHICH_HUNG_SENTINEL'), 200))
    ])

    expect(raced).not.toBe('WHICH_HUNG_SENTINEL')
    const st = raced as Awaited<ReturnType<ArticleCrawlerService['status']>>
    expect(st.dockerAvailable).toBe(true)
    expect(st.dockerComposeAvailable).toBe(true)
    expect(hoisted.whichTimeoutOptions.length).toBeGreaterThan(0)
    expect(hoisted.whichTimeoutOptions.every(t => t === 5000)).toBe(true)
  })

  it('兼容守卫：全字符串正常 extractByUrl 响应落盘字段与回读不变，正常 saveConfig 配置回读不变', async () => {
    const service = await createService()
    const markdown = '# 正常标题\n\n正文内容\n'
    hoisted.extractPayload = {
      markdown,
      json: {
        title: '正常标题 "引号"',
        platform: 'wechat',
        news_url: 'https://example.com/normal',
        meta_info: { author_name: '张三', publish_time: '2026-12-26 09:00:00' }
      }
    }

    const article = await service.extractByUrl('https://example.com/src')
    expect(article.title).toBe('正常标题 "引号"')
    expect(article.platform).toBe('wechat')
    expect(article.url).toBe('https://example.com/normal')
    expect(article.author).toBe('张三')
    expect(article.publishTime).toBe('2026-12-26 09:00:00')
    expect(article.content).toBe(markdown)
    expect(article.charCount).toBe(markdown.length)

    const list = await service.listArticles()
    const readBack = list.find(item => item.filePath === article.filePath)
    expect(readBack?.title).toBe('正常标题 "引号"')
    expect(readBack?.content).toBe(markdown)
    expect((await service.getConfig()).webUiUrl).toBe('http://localhost:3021')
  })
})
