import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { OPERATION_CODES, OPERATION_LABELS, isOperationCode } from '../operationPermissions'

describe('操作码清单与服务端对账', () => {
  it('shared OPERATION_CODES 与服务端 OPERATION_PERMISSIONS 集合一致（防漂移）', () => {
    const server = readFileSync(path.resolve(process.cwd(), 'server/src/modules/rbac/permissions.ts'), 'utf8')
    const block = server.slice(server.indexOf('const OPERATION_PERMISSIONS = ['), server.indexOf('] as const', server.indexOf('const OPERATION_PERMISSIONS = [')))
    const serverCodes = [...block.matchAll(/'([^']+)'/g)].map(m => m[1])
    expect([...OPERATION_CODES].sort()).toEqual(serverCodes.sort())
  })

  it('每个操作码都有中文标签', () => {
    for (const code of OPERATION_CODES) expect(OPERATION_LABELS[code]).toBeTruthy()
  })

  it('isOperationCode 判别正确', () => {
    expect(isOperationCode('erp.warehouse.edit')).toBe(true)
    expect(isOperationCode('menu.hq')).toBe(false)
  })
})