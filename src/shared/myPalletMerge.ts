export function planMyPalletUpload(localAddedAt: Record<string, string>, remoteIds: Iterable<string>, knownSyncedIds: Iterable<string>): string[] {
  const remote = new Set(remoteIds)
  const known = new Set(knownSyncedIds)
  return Object.keys(localAddedAt).filter(id => Boolean(id) && !remote.has(id) && !known.has(id))
}
