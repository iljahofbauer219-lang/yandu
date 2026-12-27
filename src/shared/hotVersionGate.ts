export interface HotVersionGateResult {
  allowed: boolean
  reason: string
}

interface ParsedVersion {
  nums: [number, number, number]
  pre: string
}

function parseVersion(value: unknown): ParsedVersion | null {
  if (typeof value !== 'string') return null
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(value.trim().replace(/^v/i, ''))
  if (!m) return null
  return { nums: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ?? '' }
}

function compareVersion(a: ParsedVersion, b: ParsedVersion): number {
  for (let i = 0; i < 3; i++) {
    if (a.nums[i] !== b.nums[i]) return a.nums[i] < b.nums[i] ? -1 : 1
  }
  if (a.pre === b.pre) return 0
  if (!a.pre) return 1
  if (!b.pre) return -1
  return a.pre < b.pre ? -1 : 1
}

export function resolveHotVersionGate(hotVersion: unknown, installedVersion: unknown): HotVersionGateResult {
  const hot = parseVersion(hotVersion)
  if (!hot) return { allowed: false, reason: '外置热更版本戳缺失或非法，拒绝加载并回退内置构建' }
  const base = parseVersion(installedVersion)
  if (!base) return { allowed: true, reason: '' }
  if (compareVersion(hot, base) < 0) {
    return {
      allowed: false,
      reason: `外置热更版本 v${String(hotVersion).trim().replace(/^v/i, '')} 低于安装基线 v${String(installedVersion).trim().replace(/^v/i, '')}，忽略热更并回退内置构建`
    }
  }
  return { allowed: true, reason: '' }
}
