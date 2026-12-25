import { describe, expect, it } from 'vitest'
import { loadConfig } from './config.js'
import { PHONE_REGEX } from './rbac/permissions.js'

describe('loadConfig', () => {
  it('applies default host and port', () => {
    const cfg = loadConfig({ DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db', JWT_SECRET: '0123456789abcdef' })
    expect(cfg.PORT).toBe(8790)
    expect(cfg.HOST).toBe('127.0.0.1')
  })

  it('rejects short JWT secret', () => {
    expect(() => loadConfig({ DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db', JWT_SECRET: 'short' })).toThrow()
  })

  it('phone regex only accepts 11-digit mainland mobile numbers', () => {
    expect(PHONE_REGEX.test('13800138000')).toBe(true)
    expect(PHONE_REGEX.test('23800138000')).toBe(false)
    expect(PHONE_REGEX.test('1380013800')).toBe(false)
    expect(PHONE_REGEX.test('138001380001')).toBe(false)
  })
})
