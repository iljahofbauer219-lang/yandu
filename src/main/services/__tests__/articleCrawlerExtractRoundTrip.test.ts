import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
  fetchMock: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getPath: () => hoisted.userDataDir },
  dialog: { showOpenDialog: vi.fn(async () => ({ canceled: true, filePaths: [] })) },
  shell: { openPath: vi.fn(async () => '') }
}))

import { ArticleCrawlerService } from '../ArticleCrawlerService'

let tempRoot = ''
let dataDir = ''

function mockExtractResponse(payload: unknown) {
  hoisted.fetchMock.mockImplementation(async () => ({
    ok: true,
    status: 200,
    json: async () => payload
  }) as unknown as Response)
}

async function createService(): Promise<ArticleCrawlerService> {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'article-crawler-test-'))
  hoisted.userDataDir = path.join(tempRoot, 'userData')
  dataDir = path.join(tempRoot, 'data')
  fs.mkdirSync(hoisted.userDataDir, { recursive: true })
  fs.mkdirSync(dataDir, { recursive: true })
  const service = new ArticleCrawlerService()
  await service.saveConfig({ installPath: path.join(tempRoot, 'NewsCrawler'), webUiUrl: 'http://localhost:3021', dataDir, autoStart: false })
  return service
}

describe('ArticleCrawlerService extractByUrl 落盘回读与路径安全', () => {
  beforeEach(() => {
    hoisted.userDataDir = ''
    hoisted.fetchMock = vi.fn()
    vi.stubGlobal('fetch', hoisted.fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    if (tempRoot) {
      fs.rmSync(tempRoot, { recursive: true, force: true })
      tempRoot = ''
    }
  })

  it('标题/作者/URL 含双引号、反斜杠、多行与 --- 且 platform 含分隔符时：落盘合法单行 YAML 且 listArticles 回读元数据与正文逐字完整', async () => {
    const service = await createService()
    const markdown = '# 正文标题\n\n正文段落一\n---\n正文后半段\n'
    mockExtractResponse({
      markdown,
      json: {
        title: '第一行 "引号" \\ 反斜杠\n---\n第二行',
        platform: 'foo/bar:baz',
        news_url: 'https://example.com/a?x="1"',
        meta_info: { author_name: '张 "三"\n李', publish_time: '2026-12-26 10:00:00' }
      }
    })

    const article = await service.extractByUrl('https://example.com/src')
    expect(article.title).toBe('第一行 "引号" \\ 反斜杠\n---\n第二行')
    expect(article.platform).toBe('foo/bar:baz')
    expect(article.content).toBe(markdown)

    const rawOnDisk = await fs.promises.readFile(article.filePath, 'utf8')
    expect(rawOnDisk).toContain('\\"引号\\"')
    expect(path.resolve(article.filePath).startsWith(path.resolve(dataDir) + path.sep)).toBe(true)
    expect(path.basename(path.dirname(article.filePath))).toBe('foo_bar_baz')
    expect(article.fileName).not.toContain('\n')

    const list = await service.listArticles()
    const readBack = list.find(item => item.filePath === article.filePath)
    expect(readBack).toBeDefined()
    expect(readBack!.title).toBe('第一行 "引号" \\ 反斜杠 --- 第二行')
    expect(readBack!.platform).toBe('foo/bar:baz')
    expect(readBack!.url).toBe('https://example.com/a?x="1"')
    expect(readBack!.author).toBe('张 "三" 李')
    expect(readBack!.publishTime).toBe('2026-12-26 10:00:00')
    expect(readBack!.content).toBe(markdown)
    expect(readBack!.charCount).toBe(markdown.length)
  })

  it('platform 为 .. 或目录名与文件名候选为点段时不越出 dataDir、不报 EISDIR，返回的 platform 仍保留后端原值', async () => {
    const service = await createService()
    mockExtractResponse({
      markdown: '正文 A',
      json: { title: '目录逃逸测试', platform: '..', meta_info: {} }
    })
    const escaped = await service.extractByUrl('https://example.com/1')
    expect(path.resolve(escaped.filePath).startsWith(path.resolve(dataDir) + path.sep)).toBe(true)
    expect(path.basename(path.dirname(escaped.filePath))).toBe('unknown')
    expect(escaped.platform).toBe('..')

    mockExtractResponse({
      markdown: '正文 B',
      json: { title: '..', platform: 'safe', meta_info: {} }
    })
    let dotArticle: Awaited<ReturnType<ArticleCrawlerService['extractByUrl']>> | undefined
    let dotErr: unknown
    try {
      dotArticle = await service.extractByUrl('https://example.com/2')
    } catch (err) {
      dotErr = err
    }
    expect(dotErr).toBeUndefined()
    expect(dotArticle!.fileName).toMatch(/^\d+\.md$/)
    expect(path.resolve(dotArticle!.filePath).startsWith(path.resolve(dataDir) + path.sep)).toBe(true)

    const list = await service.listArticles()
    const items = list.filter(item => item.filePath === escaped.filePath || item.filePath === dotArticle!.filePath)
    expect(items).toHaveLength(2)
    const byPath = new Map(items.map(i => [i.filePath, i]))
    expect(byPath.get(escaped.filePath)?.platform).toBe('..')
    expect(byPath.get(dotArticle!.filePath)?.title).toBe('..')
  })

  it('兼容回归：既有未做反斜杠转义的普通 front matter（含 Windows 单反斜杠路径与常规标题）读取不变', async () => {
    const service = await createService()
    const legacyDir = path.join(dataDir, 'legacy')
    fs.mkdirSync(legacyDir, { recursive: true })
    const legacyFile = path.join(legacyDir, 'old.md')
    fs.writeFileSync(legacyFile, [
      '---',
      'title: "路径 C:\\Users\\demo 普通标题"',
      'platform: "legacy"',
      'url: "https://example.com/old"',
      'author: "O\'Brien"',
      'publish_time: "2026-12-20 08:00:00"',
      '---',
      '旧正文内容',
      ''
    ].join('\n'), 'utf8')

    const list = await service.listArticles()
    expect(list).toHaveLength(1)
    expect(list[0].title).toBe('路径 C:\\Users\\demo 普通标题')
    expect(list[0].platform).toBe('legacy')
    expect(list[0].url).toBe('https://example.com/old')
    expect(list[0].author).toBe("O'Brien")
    expect(list[0].publishTime).toBe('2026-12-20 08:00:00')
    expect(list[0].content).toBe('旧正文内容\n')
  })
})
