import { createHash } from 'node:crypto'
import type { SharedCandidateImportRequest } from './types'

export { candidateUrlKey, supplyCandidateIdentity } from './candidateKeys'

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => [key, canonical(item)]))
  }
  return value
}

export function fingerprintSharedCandidateImport(request: SharedCandidateImportRequest): string {
  return createHash('sha256').update(JSON.stringify(canonical(request))).digest('hex')
}
