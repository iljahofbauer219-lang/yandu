export function versionBaselineSuffix(version: string, installedVersion: unknown): string {
  if (typeof installedVersion !== 'string' || !installedVersion.trim()) return ''
  const normalize = (v: string) => v.trim().replace(/^v/i, '')
  if (normalize(version) === normalize(installedVersion)) return ''
  return `（基线v${normalize(installedVersion)}）`
}
