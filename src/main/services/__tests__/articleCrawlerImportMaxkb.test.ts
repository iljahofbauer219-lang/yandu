import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  userDataDir: '',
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

import { ArticleCrawlerService } from '../ArticleCrawlerService'

let tempRoot = ''
let dataDir = ''
let setTimeoutSpy: ReturnType<typeof vi.spyOn>

async function createService(files: string[]): Promise<string[]> {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'article-crawler-test-'))
  hoisted.userDataDir = path.join(tempRoot, 'userData')
  dataDir = path.join(tempRoot, 'data')
  fs.mkdirSync(hoisted.userDataDir, { recursive: true })
  fs.mkdirSync(dataDir, { recursive: true })
  const filePaths = files.map(name => {
    const full = path.join(dataDir, name)
    fs.writeFileSync(full, `正文：${name}\n`, 'utf8')
    return full
  })
  const service = new ArticleCrawlerService()
  await service.saveConfig({ installPath: tempRoot, dataDir, webUiUrl: 'http://localhost:3021', autoStart: false })
  return filePaths
}

function mockOpsKb(): void {
  hoisted.listMock.mockResolvedValue({
    agents: [{ key: 'ops', name: '运维', kb: { id: 'kb-ops', name: '运维知识库' } }],
    customs: []
  })
}

describe('ArticleCrawlerService importToKnowledge 空 docId 失败计入', () => {
  beforeEach(() => {
    hoisted.userDataDir = ''
    hoisted.listMock.mockReset()
    hoisted.uploadDocsMock.mockReset()
    setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((cb: (...args: unknown[]) => void, _ms?: number, ...args: unknown[]) => {
      cb(...args)
      return 0 as unknown as ReturnType<typeof setTimeout>
    }) as typeof setTimeout)
  })

  afterEach(() => {
    setTimeoutSpy.mockRestore()
    if (tempRoot) {
      fs.rmSync(tempRoot, { recursive: true, force: true })
      tempRoot = ''
    }
  })

  it('uploadDocs 返回空 docId 数组时计入 failed（上传未返回文档 ID）且不 sleep，成功多 docId 照常计入 uploaded 并 sleep 2s', async () => {
    const [aPath, bPath] = await createService(['a.md', 'b.md'])
    mockOpsKb()
    hoisted.uploadDocsMock.mockResolvedValueOnce([]).mockResolvedValueOnce(['doc-1', 'doc-2'])

    const service = new ArticleCrawlerService()
    const result = await service.importToKnowledge({ kbId: 'kb-ops', filePaths: [aPath, bPath], category: 'crawler' })

    expect(result.failed).toEqual([{ fileName: 'a.md', error: '上传未返回文档 ID' }])
    expect(result.uploaded).toEqual([
      { fileName: 'b.md', docId: 'doc-1' },
      { fileName: 'b.md', docId: 'doc-2' }
    ])
    expect(result.kbId).toBe('kb-ops')
    expect(result.kbName).toBe('运维知识库')
    expect(setTimeoutSpy.mock.calls.filter((c: unknown[]) => c[1] === 2000)).toHaveLength(1)
  })

  it('批量全部返回空 docId 时全部计入 failed 且均不 sleep', async () => {
    const [aPath, bPath] = await createService(['a.md', 'b.md'])
    mockOpsKb()
    hoisted.uploadDocsMock.mockResolvedValue([])

    const service = new ArticleCrawlerService()
    const result = await service.importToKnowledge({ kbId: 'kb-ops', filePaths: [aPath, bPath] })

    expect(result.uploaded).toEqual([])
    expect(result.failed).toEqual([
      { fileName: 'a.md', error: '上传未返回文档 ID' },
      { fileName: 'b.md', error: '上传未返回文档 ID' }
    ])
    expect(setTimeoutSpy.mock.calls.filter((c: unknown[]) => c[1] === 2000)).toHaveLength(0)
  })

  it('兼容守卫：kbId 找不到走默认链、uploadDocs 抛错计 failed 不 sleep、非空成功保持 2s sleep 位置', async () => {
    const [okPath, errPath, ok2Path] = await createService(['ok.md', 'err.md', 'ok2.md'])
    mockOpsKb()
    hoisted.uploadDocsMock
      .mockResolvedValueOnce(['doc-ok'])
      .mockRejectedValueOnce(new Error('MaxKB admin 服务响应异常（HTTP 500）'))
      .mockResolvedValueOnce(['doc-ok2'])

    const service = new ArticleCrawlerService()
    const result = await service.importToKnowledge({ kbId: 'kb-missing', filePaths: [okPath, errPath, ok2Path], category: 'news' })

    expect(result.kbId).toBe('kb-ops')
    expect(result.kbName).toBe('运维知识库')
    expect(result.uploaded).toEqual([
      { fileName: 'ok.md', docId: 'doc-ok' },
      { fileName: 'ok2.md', docId: 'doc-ok2' }
    ])
    expect(result.failed).toEqual([
      { fileName: 'err.md', error: 'MaxKB admin 服务响应异常（HTTP 500）' }
    ])
    expect(hoisted.uploadDocsMock).toHaveBeenNthCalledWith(1, 'kb-ops', [okPath], 'news')
    expect(setTimeoutSpy.mock.calls.filter((c: unknown[]) => c[1] === 2000)).toHaveLength(2)
  })
})
