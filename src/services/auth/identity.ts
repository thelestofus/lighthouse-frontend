import type { Role } from '../session'

const ROLE_BY_CLAIM: Readonly<Record<string, Role>> = {
  employee: 'Employee',
  manager: 'Manager',
  training: 'Training',
  finance: 'Finance',
  admin: 'Admin',
}

export const LOGIN_HINT: Readonly<Record<Role, string>> = {
  Employee: 'adriana.esteves',
  Manager: 'adriana.ramos',
  Training: 'pedro.almeida.training',
  Finance: 'pedro.almeida.finance',
  Admin: 'lighthouse.local.admin',
}

export interface TokenClaims {
  email?: string
  realm_access?: { roles?: string[] }
}

export interface Identity {
  role: Role
  person: string
}

export function roleFromClaims(claims: TokenClaims): Role | null {
  const matches = (claims.realm_access?.roles ?? []).filter((name) => Object.hasOwn(ROLE_BY_CLAIM, name))
  const unique = [...new Set(matches)]
  return unique.length === 1 ? ROLE_BY_CLAIM[unique[0]] : null
}

export function personFromEmail(email: string | undefined): string {
  const local = (email ?? '').split('@')[0]
  return local
    .split('.')
    .filter((part) => part.length > 0 && !/^\d+$/.test(part))
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ')
}

export function identityFromClaims(claims: TokenClaims): Identity | null {
  const role = roleFromClaims(claims)
  return role ? { role, person: personFromEmail(claims.email) } : null
}
