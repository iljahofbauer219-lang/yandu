export function toggleListPageKeys<K>(current: Iterable<K>, pageKeys: readonly K[], checked: boolean): Set<K> {
  const next = new Set(current)
  for (const key of pageKeys) {
    if (checked) next.add(key)
    else next.delete(key)
  }
  return next
}

export function toggleListKey<K>(current: Iterable<K>, key: K, checked: boolean): Set<K> {
  const next = new Set(current)
  if (checked) next.add(key)
  else next.delete(key)
  return next
}

export function areAllListKeysSelected<K>(current: ReadonlySet<K>, pageKeys: readonly K[]): boolean {
  return pageKeys.length > 0 && pageKeys.every(key => current.has(key))
}
