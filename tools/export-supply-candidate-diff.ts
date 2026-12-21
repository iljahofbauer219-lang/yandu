/**
 * 只读候选迁移 diff：比较本地活动 SUPPLY 与服务端完整 SUPPLY，输出共有/本地独有/服务端独有/软删冲突。
 * 绝不 union 为导入计划：softDeletedConflicts 永不自动导入，localOnly 仅导出供用户确认，
 * 后续导入也必须走服务端同一幂等导入。无写库、无网络、无凭据参数。
 *
 * 用法：tsx tools/export-supply-candidate-diff.ts <local.json> <server.json>
 * 两个 JSON 均为 CollectedSupplyProduct 数组。
 */
import { readFileSync } from 'node:fs'
import { supplyCandidateIdentity } from '@sourcing/candidate-domain'
import type { CollectedSupplyProduct } from '@sourcing/candidate-domain/workspace'

export interface SupplyCandidateDiff {
  shared: string[]
  localOnly: string[]
  serverOnly: string[]
  softDeletedConflicts: string[]
}

export function buildSupplyCandidateDiff(local: CollectedSupplyProduct[], server: CollectedSupplyProduct[]): SupplyCandidateDiff {
  const serverByIdentity = new Map(server.map(item => [supplyCandidateIdentity(item), item]))
  const localIdentities = new Set(local.map(supplyCandidateIdentity))
  return {
    shared: local.filter(item => serverByIdentity.has(supplyCandidateIdentity(item)) && !serverByIdentity.get(supplyCandidateIdentity(item))?.candidateDeletedAt).map(supplyCandidateIdentity),
    localOnly: local.filter(item => !serverByIdentity.has(supplyCandidateIdentity(item))).map(supplyCandidateIdentity),
    serverOnly: server.filter(item => !localIdentities.has(supplyCandidateIdentity(item))).map(supplyCandidateIdentity),
    softDeletedConflicts: local.filter(item => Boolean(serverByIdentity.get(supplyCandidateIdentity(item))?.candidateDeletedAt)).map(supplyCandidateIdentity)
  }
}

function isMain(): boolean {
  return process.argv[1] !== undefined && import.meta.url === `file://${process.argv[1]}`
}

if (isMain()) {
  const [localPath, serverPath] = process.argv.slice(2)
  if (!localPath || !serverPath) {
    console.error('用法：tsx tools/export-supply-candidate-diff.ts <local.json> <server.json>')
    process.exit(1)
  }
  const local = JSON.parse(readFileSync(localPath, 'utf8')) as CollectedSupplyProduct[]
  const server = JSON.parse(readFileSync(serverPath, 'utf8')) as CollectedSupplyProduct[]
  console.log(JSON.stringify(buildSupplyCandidateDiff(local, server), null, 2))
}
