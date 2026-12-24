import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ORG_AI_SETTING_KEYS } from '../aiSettingsEnv'

describe('组织级 AI 设置白名单 client/server 对账', () => {
  it('shared 与服务端 org-settings ORG_AI_SETTING_KEYS 集合一致（防漂移丢键）', () => {
    const server = readFileSync(path.resolve(process.cwd(), 'server/src/modules/org-settings/routes.ts'), 'utf8')
    const start = server.indexOf('export const ORG_AI_SETTING_KEYS = [')
    const block = server.slice(start, server.indexOf('] as const', start))
    const serverKeys = [...block.matchAll(/'([^']+)'/g)].map(m => m[1])
    expect([...ORG_AI_SETTING_KEYS].sort()).toEqual(serverKeys.sort())
  })
})