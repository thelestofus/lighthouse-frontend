import sessions from './fixtures/sessions.json'

export const ROLES = ['Employee', 'Manager', 'Training', 'Finance', 'Admin'] as const

export type Role = (typeof ROLES)[number]

export interface DemoSession {
  role: Role
  person: string
  directReports?: number
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

export const DEMO_SESSIONS: readonly DemoSession[] = sessions.filter((s): s is DemoSession => isRole(s.role))

export function demoSession(role: Role): DemoSession {
  const found = DEMO_SESSIONS.find((s) => s.role === role)
  if (!found) throw new Error(`No demo session for ${role}`)
  return found
}
