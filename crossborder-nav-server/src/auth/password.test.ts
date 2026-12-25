import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from './password.js'

describe('password scrypt hash', () => {
  it('hashes and verifies matching password', () => {
    const stored = hashPassword('Abcd1234!')
    expect(stored).not.toContain('Abcd1234!')
    expect(verifyPassword('Abcd1234!', stored)).toBe(true)
  })

  it('rejects wrong password and malformed hash', () => {
    const stored = hashPassword('Abcd1234!')
    expect(verifyPassword('wrong-pass', stored)).toBe(false)
    expect(verifyPassword('Abcd1234!', 'not-a-valid-hash')).toBe(false)
  })
})
