import { describe, expect, it } from 'vitest'
import { identityFromClaims, personFromEmail, roleFromClaims } from './identity'

describe('roleFromClaims', () => {
  it('maps exactly one application role and ignores technical roles', () => {
    const claims = { realm_access: { roles: ['offline_access', 'manager', 'uma_authorization'] } }
    expect(roleFromClaims(claims)).toBe('Manager')
  })

  it('requires an exclusive admin role', () => {
    expect(roleFromClaims({ realm_access: { roles: ['admin', 'offline_access'] } })).toBe('Admin')
    expect(roleFromClaims({ realm_access: { roles: ['training', 'admin'] } })).toBeNull()
  })

  it('returns null when there is no application role', () => {
    expect(roleFromClaims({ realm_access: { roles: ['offline_access'] } })).toBeNull()
    expect(roleFromClaims({})).toBeNull()
  })

  it('returns null when several application roles are present', () => {
    expect(roleFromClaims({ realm_access: { roles: ['employee', 'finance'] } })).toBeNull()
  })

  it('does not treat inherited object keys as roles', () => {
    expect(roleFromClaims({ realm_access: { roles: ['constructor', 'toString'] } })).toBeNull()
  })
})

describe('personFromEmail', () => {
  it('capitalizes words and drops numeric parts', () => {
    expect(personFromEmail('adriana.esteves.00279@example.invalid')).toBe('Adriana Esteves')
    expect(personFromEmail('pedro.almeida.luar.00030@example.invalid')).toBe('Pedro Almeida Luar')
  })

  it('returns an empty name without email', () => {
    expect(personFromEmail(undefined)).toBe('')
  })
})

describe('identityFromClaims', () => {
  it('combines role and person', () => {
    const claims = { email: 'adriana.ramos.01875@example.invalid', realm_access: { roles: ['manager'] } }
    expect(identityFromClaims(claims)).toEqual({ role: 'Manager', person: 'Adriana Ramos' })
  })

  it('is null without a valid role', () => {
    expect(identityFromClaims({ email: 'a.b@example.invalid' })).toBeNull()
  })
})
