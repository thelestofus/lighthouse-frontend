import { apiJson, ApiError } from './api'
import { ROLES } from './session'

const BASE = '/api/learning/admin'
export const businessRoles = ROLES.filter(role => role !== 'Admin')

export interface Account {
  id: string
  username: string
  email: string
  enabled: boolean
  roles: string[]
  self: boolean
}

export interface RolePolicy {
  enabled: boolean
  skills: string[]
  model: string
  prompt: string
  tools: string[]
}

export interface PolicyEditor {
  skills: string[]
  models: string[]
  tools: string[]
  revisions: { revision: number; publishedBy: string; publishedAt: string; policy: RolePolicy }[]
}

function send(method: string, value: unknown) {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }
}

export function accounts(search: string, offset: number) {
  const params = new URLSearchParams({ search, offset: String(offset) })
  return apiJson<{ users: Account[]; hasNext: boolean }>(`${BASE}/users?${params}`)
}

export function changeAccount(id: string, role: string, enabled: boolean) {
  return apiJson<Account>(`${BASE}/users/${encodeURIComponent(id)}`, send('PUT', { role, enabled }))
}

export function createAccount(form: FormData) {
  return apiJson<Account>(`${BASE}/users`, send('POST', Object.fromEntries(form)))
}

export function policyFor(role: string) {
  return apiJson<PolicyEditor>(`${BASE}/ai/${encodeURIComponent(role)}`)
}

export function publishPolicy(role: string, revision: number, policy: RolePolicy) {
  return apiJson<PolicyEditor>(`${BASE}/ai/${encodeURIComponent(role)}`, send('PUT', { revision, policy }))
}

export function adminError(error: unknown) {
  return error instanceof ApiError && error.detail ? error.detail : 'Could not complete the request.'
}
