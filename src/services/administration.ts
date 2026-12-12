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
  sections?: Record<string, string>
}

export interface PromptSection {
  key: string
  title: string
  condition: string
  defaultText: string
}

export interface PromptSectionMeta {
  key: string
  title: string
  condition: string
}

export interface PromptRevision {
  revision: number
  parts: Record<string, string>
  publishedBy: string
  publishedAt: string
}

export interface PromptEditor {
  sections: PromptSectionMeta[]
  revisions: PromptRevision[]
}

export type RouteTier = 'light' | 'standard' | 'deep'

export interface ModelRoute {
  tier: RouteTier
  model: string
  effort: string
}

export interface UsageTotals {
  questions: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  costUsd: number | null
  medianDurationMs: number | null
  p95DurationMs: number | null
  cacheHitRate: number | null
}

export interface UsageGroup {
  key: string | null
  questions: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  costUsd: number | null
}

export interface UsageDay {
  date: string
  questions: number
  inputTokens: number
  outputTokens: number
  costUsd: number | null
}

export interface UsageQuestion {
  askedAt: string
  role: string
  tier: string | null
  model: string | null
  questionPreview: string
  inputTokens: number | null
  outputTokens: number | null
  costUsd: number | null
}

export interface FeedbackCounts {
  answered: number
  up: number
  down: number
  failed: number
}

export interface FeedbackVersion extends FeedbackCounts {
  role: string
  promptRevision: number | null
  policyRevision: number | null
}

export interface FeedbackItem {
  askedAt: string
  role: string
  tier: string | null
  model: string | null
  promptRevision: number | null
  policyRevision: number | null
  outcome: string
  verdict: 'up' | 'down' | null
  reason: string | null
  questionPreview: string
  answerPreview: string | null
}

export interface FeedbackReport {
  from: string
  to: string
  totals: FeedbackCounts
  byVersion: FeedbackVersion[]
  items: FeedbackItem[]
}

export interface UsageReport {
  from: string
  to: string
  pricesConfigured: string[]
  totals: UsageTotals
  byModel: UsageGroup[]
  byTier: UsageGroup[]
  byRole: UsageGroup[]
  daily: UsageDay[]
  topQuestions: UsageQuestion[]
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

export function promptSections() {
  return apiJson<PromptSection[]>(`${BASE}/ai/prompt-sections`)
}

export function promptEditor() {
  return apiJson<PromptEditor>(`${BASE}/ai/prompt`)
}

export function publishPrompt(revision: number, parts: Record<string, string>) {
  return apiJson<PromptEditor>(`${BASE}/ai/prompt`, send('PUT', { revision, parts }))
}

export function modelRoutes() {
  return apiJson<ModelRoute[]>(`${BASE}/ai/routes`)
}

export function aiUsage(from: string, to: string) {
  return apiJson<UsageReport>(`${BASE}/ai/usage?${new URLSearchParams({ from, to })}`)
}

export function aiFeedback(from: string, to: string) {
  return apiJson<FeedbackReport>(`${BASE}/ai/feedback?${new URLSearchParams({ from, to })}`)
}

export function adminError(error: unknown) {
  return error instanceof ApiError && error.detail ? error.detail : 'Could not complete the request.'
}
