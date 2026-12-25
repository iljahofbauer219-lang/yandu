export interface RateLimiterOptions {
  windowMs: number
  max: number
}

export interface RateLimitResult {
  allowed: boolean
  retryAfterSec: number
}

export interface RateLimiter {
  check(key: string, now?: number): RateLimitResult
  hit(key: string, now?: number): void
  reset(key: string): void
}

export function createRateLimiter(opts: RateLimiterOptions): RateLimiter {
  const buckets = new Map<string, number[]>()
  const { windowMs, max } = opts

  const activeTimestamps = (key: string, now: number): number[] => {
    const list = buckets.get(key)
    if (!list) return []
    const cutoff = now - windowMs
    const active = list.filter((t) => t > cutoff)
    if (active.length === 0) buckets.delete(key)
    else if (active.length !== list.length) buckets.set(key, active)
    return active
  }

  const prune = (now: number) => {
    const cutoff = now - windowMs
    for (const [key, list] of buckets) {
      if (list[list.length - 1] <= cutoff) buckets.delete(key)
    }
  }

  return {
    check(key, now = Date.now()) {
      const active = activeTimestamps(key, now)
      if (active.length >= max) {
        const retryAfterSec = Math.max(1, Math.ceil((active[0] + windowMs - now) / 1000))
        return { allowed: false, retryAfterSec }
      }
      return { allowed: true, retryAfterSec: 0 }
    },
    hit(key, now = Date.now()) {
      if (buckets.size > 2000) prune(now)
      const active = activeTimestamps(key, now)
      if (active.length >= max) return
      active.push(now)
      buckets.set(key, active)
    },
    reset(key) {
      buckets.delete(key)
    },
  }
}
