import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { reminderProposal } from './reminders.ts'

const MAX_QUESTION = 2000
const SLOW_MS = 4000
const BUSY_RETRY_SECONDS = 5

const ROLES = ['employee', 'manager', 'training', 'finance']

const ANSWERS: Record<string, string> = {
  employee: 'You have 3 overdue trainings.\nThe three shortest ones take 1 h 05 min together.',
  manager: '3 of your direct reports have courses due by 2026-12-18.\nGoncalo Gomes, Raquel Esteves and Leonor Iglesias each have 2 open courses.',
  training: '7 requests are waiting for Training.\nThe oldest one has waited since 2026-12-01.',
  finance: '2 paid requests are waiting for Finance.\nBoth reached Finance after Training approved them.',
}

function questionOf(body: Buffer): string | null {
  try {
    const value: unknown = JSON.parse(body.toString('utf8'))
    if (typeof value !== 'object' || value === null || !('question' in value) || typeof value.question !== 'string') return null
    const question = value.question.trim()
    return question.length > 0 && question.length <= MAX_QUESTION ? question : null
  } catch {
    return null
  }
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function answerOf(role: string, question: string): unknown {
  const body = {
    investigationId: crypto.randomUUID(),
    mode: 'deterministic',
    answer: ANSWERS[role],
    evidence: [{ label: 'Obligations on the reference date', view: 'obligations', rowIds: ['row-1'], sourceRefs: ['HR_Extract.csv:12'] }],
    dataAsOf: '2026-12-10T00:00:00Z',
    toolCalls: [],
    usage: null,
  }
  return role === 'manager' && /remind/i.test(question) ? { ...body, proposal: reminderProposal() } : body
}

function routeOf(role: string): MockRoute {
  const handle = async (request: MockRequest): Promise<MockReply> => {
    const question = questionOf(request.body)
    if (!question) return { status: 400, body: 'The question is invalid.' }
    if (/\bbusy\b/i.test(question)) return { status: 429, body: 'The assistant is busy. Try again later.', headers: { 'Retry-After': String(BUSY_RETRY_SECONDS) } }
    if (/\bunavailable\b/i.test(question)) return { status: 503, body: 'The assistant is not available right now.' }
    if (/\bslow\b/i.test(question)) await pause(SLOW_MS)
    return { status: 200, body: answerOf(role, question) }
  }
  return { method: 'POST', pattern: '/api/learning/assistant/questions', roles: [role], handle }
}

export const assistantRoutes: MockRoute[] = ROLES.map(routeOf)
