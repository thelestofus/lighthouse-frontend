import { describe, expect, it } from 'vitest'
import { temporaryPassword } from './temporaryPassword'

describe('temporaryPassword', () => {
  it('returns four groups of four unambiguous characters with lower, upper and digit', () => {
    const password = temporaryPassword()
    expect(password).toMatch(/^[a-km-np-zA-HJ-NP-Z2-9]{4}(-[a-km-np-zA-HJ-NP-Z2-9]{4}){3}$/)
    expect(password).toMatch(/[a-z]/)
    expect(password).toMatch(/[A-Z]/)
    expect(password).toMatch(/[2-9]/)
  })

  it('draws again until every character class is present', () => {
    const draws = [new Uint32Array(16).fill(0), Uint32Array.from({ length: 16 }, (_, index) => [0, 23, 47][index % 3])]
    let call = 0
    const password = temporaryPassword((values) => { values.set(draws[call++]); return values })
    expect(call).toBe(2)
    expect(password).toBe('aA2a-A2aA-2aA2-aA2a')
  })
})
