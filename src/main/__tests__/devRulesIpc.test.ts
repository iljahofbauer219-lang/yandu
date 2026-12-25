import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { registerDevRulesIpc } from '../ipc/devRulesIpc'
import type { DevRuleFetch } from '../services/DevRulesService'

type Handler = (event: unknown, ...args: unknown[]) => Promise<unknown>

const INITIAL_MD = [
  '# 开发规则：测试页',
  '',
  '> 固定文件头',
  '',
  '## 1. 第一章',
  '',
  '- 规则甲',
  '',
  '## 2. 第二章',
  '',
  '- 规则乙'
].join('\n')

let tempRoot: string
let rulePath: string
let handlers: Map<string, Handler>
let ownerFlag: boolean
let fetchMock: Mock<DevRuleFetch>
let modelFetchMock: Mock<DevRuleFetch>

const read = (pageKey: unknown, token: unknown) => handlers.get('dev-rules:read')!({ sender: 'test' }, pageKey, token) as Promise<{ content: string; exists: boolean; relativePath: string; pageKey: string }>
const saveSection = (pageKey: unknown, index: unknown, heading: unknown, body: unknown, token: unknown) =>
  handlers.get('dev-rules:save-section')!({ sender: 'test' }, pageKey, index, heading, body, token) as Promise<{ ok: boolean; content: string; sectionIndex: number }>
const appendRule = (pageKey: unknown, title: unknown, body: unknown, token: unknown) =>
  handlers.get('dev-rules:append')!({ sender: 'test' }, pageKey, title, body, token) as Promise<{ ok: boolean; content: string; heading: string; sectionIndex: number }>
const optimize = (draft: unknown, token: unknown) =>
  handlers.get('dev-rules:optimize')!({ sender: 'test' }, draft, token) as Promise<{ ok: boolean; content: string }>

beforeEach(() => {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yandu-dev-rules-'))
  fs.mkdirSync(path.join(tempRoot, 'docs', 'dev-rules'), { recursive: true })
  rulePath = path.join(tempRoot, 'docs', 'dev-rules', 'ebay-title.md')
  fs.writeFileSync(rulePath, INITIAL_MD, 'utf8')
  handlers = new Map()
  ownerFlag = true
  fetchMock = vi.fn<DevRuleFetch>(async () => new Response(JSON.stringify({ isOwner: ownerFlag }), { status: 200 }))
  modelFetchMock = vi.fn<DevRuleFetch>(async () => new Response(JSON.stringify({
    choices: [{ message: { content: '```\n适用场景：保存规则时\n- 必须只替换目标章节\n- 禁止改动其它章节\n```' } }]
  }), { status: 200 }))
  registerDevRulesIpc({
    handle: (channel, listener) => { handlers.set(channel, listener as Handler) },
    fetchImpl: fetchMock,
    modelFetchImpl: modelFetchMock,
    getServerUrl: () => 'https://example.test',
    getRootDir: () => tempRoot,
    deepseek: { apiKey: 'ds-test-key', baseUrl: 'https://api.deepseek.test', model: 'deepseek-v4-flash' }
  })
})

afterEach(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true })
})

describe('dev-rules IPC 主帐号强校验、单节读写、追加与输入优化', () => {
  it('注册 read / save-section / append / optimize 四个通道（不再暴露整篇覆盖写）', () => {
    expect([...handlers.keys()].sort()).toEqual(['dev-rules:append', 'dev-rules:optimize', 'dev-rules:read', 'dev-rules:save-section'])
  })

  it('主帐号读取文件，随后单节保存只改目标章节且其它内容与磁盘原文逐字一致', async () => {
    const doc = await read('ebay-title', 'owner-token')
    expect(doc.content).toBe(INITIAL_MD)
    const saved = await saveSection('ebay-title', 0, '1. 第一章', '- 规则甲（改）\n- 新增乙', 'owner-token')
    expect(saved.ok).toBe(true)
    const onDisk = fs.readFileSync(rulePath, 'utf8')
    expect(onDisk).toBe(saved.content)
    expect(onDisk.slice(0, onDisk.indexOf('## 1.'))).toBe(INITIAL_MD.slice(0, INITIAL_MD.indexOf('## 1.')))
    expect(onDisk.slice(onDisk.indexOf('## 2.'))).toBe(INITIAL_MD.slice(INITIAL_MD.indexOf('## 2.')))
    expect(onDisk).toContain('- 规则甲（改）')
    expect(onDisk).not.toContain('规则乙（改）')
  })

  it('主帐号追加新规则：自动续编号写进文件末尾并可读回', async () => {
    const appended = await appendRule('ebay-title', '发布后核对', '发布完成后必须回读线上标题。', 'owner-token')
    expect(appended.heading).toBe('3. 发布后核对')
    expect(appended.sectionIndex).toBe(2)
    const again = await read('ebay-title', 'owner-token')
    expect(again.content).toContain('## 3. 发布后核对\n\n发布完成后必须回读线上标题。')
    expect(again.content.startsWith(INITIAL_MD)).toBe(true)
  })

  it('输入优化走 DeepSeek 并剥离代码围栏、按精简规则指令风格组织', async () => {
    const result = await optimize('以后保存规则别动别的段落', 'owner-token')
    expect(result.ok).toBe(true)
    expect(result.content).toBe('适用场景：保存规则时\n- 必须只替换目标章节\n- 禁止改动其它章节')
    expect(modelFetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = modelFetchMock.mock.calls[0]
    expect(url).toBe('https://api.deepseek.test/chat/completions')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer ds-test-key')
    const body = JSON.parse(String(init?.body)) as { model: string; messages: Array<{ role: string; content: string }> }
    expect(body.model).toBe('deepseek-v4-flash')
    expect(body.messages[1].content).toBe('以后保存规则别动别的段落')
    expect(body.messages[0].content).toContain('规则')
    expect(body.messages[0].content).toContain('不得')
  })

  it('成员号直调 save-section / append / optimize 全部被拒，且不触发任何模型请求或文件改动', async () => {
    ownerFlag = false
    await expect(saveSection('ebay-title', 0, '1. 第一章', 'HACK', 'member-token')).rejects.toThrow(/主帐号/)
    await expect(appendRule('ebay-title', 'x', 'HACK', 'member-token')).rejects.toThrow(/主帐号/)
    await expect(optimize('帮我优化规则', 'member-token')).rejects.toThrow(/主帐号/)
    expect(modelFetchMock).not.toHaveBeenCalled()
    expect(fs.readFileSync(rulePath, 'utf8')).toBe(INITIAL_MD)
  })

  it('输入优化对空草稿、缺 Key、HTTP 402、网络异常给中文错误且不写文件', async () => {
    await expect(optimize('   ', 'owner-token')).rejects.toThrow(/草稿|内容/)
    expect(modelFetchMock).not.toHaveBeenCalled()

    registerDevRulesIpc({
      handle: (channel, listener) => { handlers.set(channel, listener as Handler) },
      fetchImpl: fetchMock,
      modelFetchImpl: modelFetchMock,
      getServerUrl: () => 'https://example.test',
      getRootDir: () => tempRoot,
      deepseek: { apiKey: '', baseUrl: 'https://api.deepseek.test' }
    })
    await expect(optimize('草稿', 'owner-token')).rejects.toThrow(/DeepSeek/)
    expect(modelFetchMock).not.toHaveBeenCalled()

    registerDevRulesIpc({
      handle: (channel, listener) => { handlers.set(channel, listener as Handler) },
      fetchImpl: fetchMock,
      modelFetchImpl: modelFetchMock,
      getServerUrl: () => 'https://example.test',
      getRootDir: () => tempRoot,
      deepseek: { apiKey: 'ds-test-key', baseUrl: 'https://api.deepseek.test' }
    })
    modelFetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'insufficient balance' } }), { status: 402 }))
    await expect(optimize('草稿', 'owner-token')).rejects.toThrow(/余额不足/)

    modelFetchMock.mockRejectedValueOnce(new Error('offline'))
    await expect(optimize('草稿', 'owner-token')).rejects.toThrow(/网络|连接/)
    expect(fs.readFileSync(rulePath, 'utf8')).toBe(INITIAL_MD)
  })

  it('路径穿越、非法下标、超长内容一律拒绝，仓库目录外文件不受影响', async () => {
    fs.writeFileSync(path.join(tempRoot, 'secret.txt'), 'KEEP', 'utf8')
    for (const badKey of ['../../secret', '../secret', 'unknown-key']) {
      await expect(saveSection(badKey, 0, 'h', 'b', 'owner-token')).rejects.toThrow()
      await expect(appendRule(badKey, 't', 'b', 'owner-token')).rejects.toThrow()
    }
    await expect(saveSection('ebay-title', 99, 'h', 'b', 'owner-token')).rejects.toThrow()
    await expect(saveSection('ebay-title', 0, 'h', 'a'.repeat(200_001), 'owner-token')).rejects.toThrow()
    expect(fs.readFileSync(path.join(tempRoot, 'secret.txt'), 'utf8')).toBe('KEEP')
    expect(fs.readFileSync(rulePath, 'utf8')).toBe(INITIAL_MD)
  })

  it('仓库根目录找不到时拒绝读写并给出中文说明', async () => {
    registerDevRulesIpc({
      handle: (channel, listener) => { handlers.set(channel, listener as Handler) },
      fetchImpl: fetchMock,
      getServerUrl: () => 'https://example.test',
      getRootDir: () => null
    })
    await expect(read('ebay-title', 'owner-token')).rejects.toThrow(/仓库目录/)
    await expect(saveSection('ebay-title', 0, 'h', 'b', 'owner-token')).rejects.toThrow(/仓库目录/)
  })
})
