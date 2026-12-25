import { describe, expect, it } from 'vitest'
import { createRateLimiter } from './rateLimit.js'

describe('createRateLimiter (sliding window)', () => {
  it('check does not record hits; hit consumes quota up to max', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 3 })
    for (let i = 0; i < 10; i++) {
      expect(limiter.check('k', 1_000).allowed).toBe(true)
    }
    for (let i = 0; i < 3; i++) limiter.hit('k', 1_000)
    const blocked = limiter.check('k', 2_000)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSec).toBe(59)
  })

  it('rejected hits do not extend lockout and window slides by oldest timestamp', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 })
    limiter.hit('k', 0)
    limiter.hit('k', 10_000)
    expect(limiter.check('k', 20_000)).toEqual({ allowed: false, retryAfterSec: 40 })
    limiter.hit('k', 25_000)
    limiter.hit('k', 50_000)
    expect(limiter.check('k', 59_999).allowed).toBe(false)
    expect(limiter.check('k', 59_999).retryAfterSec).toBe(1)

    expect(limiter.check('k', 60_000).allowed).toBe(true)
    limiter.hit('k', 60_000)
    expect(limiter.check('k', 60_001)).toEqual({ allowed: false, retryAfterSec: 10 })
  })

  it('reset clears only the target key and keys are isolated', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 1 })
    limiter.hit('a', 0)
    limiter.hit('b', 0)
    expect(limiter.check('a', 1).allowed).toBe(false)
    expect(limiter.check('b', 1).allowed).toBe(false)
    limiter.reset('a')
    expect(limiter.check('a', 2).allowed).toBe(true)
    expect(limiter.check('b', 2).allowed).toBe(false)
    limiter.reset('nonexistent')
    expect(limiter.check('b', 2).retryAfterSec).toBe(60)
  })

  it('lazily prunes expired keys so memory stays bounded without timers', () => {
    const limiter = createRateLimiter({ windowMs: 1_000, max: 1 })
    for (let i = 0; i < 5_000; i++) {
      limiter.hit(`key-${i}`, i * 10)
    }
    expect(limiter.check('key-0', 100_000).allowed).toBe(true)
    limiter.hit('fresh', 100_000)
    expect(limiter.check('fresh', 100_001).allowed).toBe(false)
  })
})
