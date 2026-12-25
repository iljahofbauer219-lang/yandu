import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { registerDevRulesIpc } from '../ipc/devRulesIpc'
import type { DevRuleFetch } from '../services/DevRulesService'

type Handler = (event: unknown, ...args: unknown[]) => Promise<unknown>

let tempRoot: string
let handlers: Map<string, Handler>
let ownerFlag: boolean
let fetchMock: Mock<DevRuleFetch>

const read = (pageKey: unknown, token: unknown) => handlers.get('dev-rules:read')!({ sender: 'test' }, pageKey, token) as Promise<{ content: string; exists: boolean; relativePath: string; pageKey: string }>
const write = (pageKey: unknown, content: unknown, token: unknown) => handlers.get('dev-rules:write')!({ sender: 'test' }, pageKey, content, token) as Promise<{ ok: boolean; content: string }>

beforeEach(() => {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yandu-dev-rules-'))
  fs.mkdirSync(path.join(tempRoot, 'docs', 'dev-rules'), { recursive: true })
  fs.writeFileSync(path.join(tempRoot, 'docs', 'dev-rules', 'ebay-title.md'), '# 初始标题规则\n', 'utf8')
  handlers = new Map()
  ownerFlag = true
  fetchMock = vi.fn<DevRuleFetch>(async () => new Response(JSON.stringify({ isOwner: ownerFlag }), { status: 200 }))
  registerDevRulesIpc({
    handle: (channel, listener) => { handlers.set(channel, listener as Handler) },
    fetchImpl: fetchMock,
    getServerUrl: () => 'https://example.test',
    getRootDir: () => tempRoot
  })
})

afterEach(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true })
})

describe('dev-rules IPC 主帐号强校验与文件读写', () => {
  it('注册 dev-rules:read 与 dev-rules:write 两个通道', () => {
    expect([...handlers.keys()].sort()).toEqual(['dev-rules:read', 'dev-rules:write'])
  })

  it('主帐号读取已有规则文件，内容来自 docs/dev-rules/ebay-title.md', async () => {
    const result = await read('ebay-title', 'owner-token')
    expect(result.content).toBe('# 初始标题规则\n')
    expect(result.exists).toBe(true)
    expect(result.relativePath).toBe('docs/dev-rules/ebay-title.md')
    expect(fetchMock).toHaveBeenCalledWith('https://example.test/api/auth/me', expect.objectContaining({ headers: { authorization: 'Bearer owner-token' } }))
  })

  it('主帐号修改保存后落盘并可重新读回', async () => {
    const saved = await write('ebay-title', '# 修改后规则\n- 新门禁\n', 'owner-token')
    expect(saved.ok).toBe(true)
    expect(fs.readFileSync(path.join(tempRoot, 'docs/dev-rules/ebay-title.md'), 'utf8')).toBe('# 修改后规则\n- 新门禁\n')
    const again = await read('ebay-title', 'owner-token')
    expect(again.content).toContain('新门禁')
  })

  it('非主帐号读取和写入均被拒绝，且文件未被改动或创建', async () => {
    ownerFlag = false
    await expect(read('ebay-title', 'member-token')).rejects.toThrow(/主帐号/)
    await expect(write('ebay-title', '恶意覆盖', 'member-token')).rejects.toThrow(/主帐号/)
    await expect(write('new-page', '新建文件', 'member-token')).rejects.toThrow()
    expect(fs.readFileSync(path.join(tempRoot, 'docs/dev-rules/ebay-title.md'), 'utf8')).toBe('# 初始标题规则\n')
    expect(fs.existsSync(path.join(tempRoot, 'docs/dev-rules/new-page.md'))).toBe(false)
  })

  it('缺失 token、401 未授权、网络异常一律拒绝，不触碰文件', async () => {
    await expect(read('ebay-title', '')).rejects.toThrow()
    expect(fetchMock).not.toHaveBeenCalled()

    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 401 }))
    await expect(read('ebay-title', 'expired-token')).rejects.toThrow()

    fetchMock.mockRejectedValueOnce(new Error('offline'))
    await expect(write('ebay-title', 'x', 'owner-token')).rejects.toThrow()
    expect(fs.readFileSync(path.join(tempRoot, 'docs/dev-rules/ebay-title.md'), 'utf8')).toBe('# 初始标题规则\n')
  })

  it('未注册 pageKey 与路径穿越全部拒绝，仓库目录外文件不受影响', async () => {
    fs.writeFileSync(path.join(tempRoot, 'secret.txt'), 'KEEP', 'utf8')
    for (const badKey of ['../../secret', '../secret', 'docs/dev-rules/ebay-title', 'unknown-key', 'EBAY_TITLE']) {
      await expect(read(badKey, 'owner-token')).rejects.toThrow()
      await expect(write(badKey, 'BAD', 'owner-token')).rejects.toThrow()
    }
    expect(fs.readFileSync(path.join(tempRoot, 'secret.txt'), 'utf8')).toBe('KEEP')
  })

  it('仓库根目录找不到时拒绝读写并给出中文说明', async () => {
    registerDevRulesIpc({
      handle: (channel, listener) => { handlers.set(channel, listener as Handler) },
      fetchImpl: fetchMock,
      getServerUrl: () => 'https://example.test',
      getRootDir: () => null
    })
    await expect(read('ebay-title', 'owner-token')).rejects.toThrow(/仓库目录/)
  })

  it('内容非字符串或超长时拒绝保存', async () => {
    await expect(write('ebay-title', { bad: 1 }, 'owner-token')).rejects.toThrow()
    await expect(write('ebay-title', 'a'.repeat(200_001), 'owner-token')).rejects.toThrow()
  })
})
