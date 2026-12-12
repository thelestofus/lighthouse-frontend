import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const MIN_KEY = 8
const MAX_KEY = 64
const MAX_SIZE = 100
const STAGES = ['MANAGER', 'TRAINING', 'FINANCE'] as const
const ROLE_STAGE: Record<string, Stage> = { manager: 'MANAGER', training: 'TRAINING', finance: 'FINANCE' }
const DEFAULT_ROLE = 'finance'

export type Stage = (typeof STAGES)[number]

export interface Decision {
  sequence: number
  role: Stage
  outcome: 'APPROVE' | 'REJECT'
  decider: string | null
  comment: string | null
  date: string
}

export interface Step {
  role: Stage
  status: string
  actor: string | null
  date: string | null
}

export interface LearningRequest {
  id: string
  personId: string
  person: string
  businessUnit: string
  courseId: string | null
  course: string | null
  certificationId?: string
  certificationName?: string
  provider: string
  durationHours: number | null
  costEur: number
  currency: string
  paid: boolean
  sent: string
  justification: string
  state: 'PENDING' | 'APPROVED' | 'REJECTED'
  stage: Stage | null
  version: number
  waitingSince: string | null
  closedOn: string | null
  manager: string | null
  steps: Step[]
  decisions: Decision[]
}

export type NewRequest = Omit<LearningRequest, 'steps'>

interface DecisionCommand {
  decision: 'APPROVE' | 'REJECT'
  comment: string
  expectedStage: string
  expectedVersion: number
}

function stepsOf(request: NewRequest): Step[] {
  const roles = request.paid ? STAGES : STAGES.slice(0, 2)
  const rejector = request.decisions.find((decision) => decision.outcome === 'REJECT')?.role
  return roles.map((role) => {
    const decision = request.decisions.find((item) => item.role === role)
    if (rejector === role) return { role, status: 'no', actor: decision?.decider ?? null, date: decision?.date ?? null }
    if (rejector && roles.indexOf(role) > roles.indexOf(rejector)) return { role, status: 'skip', actor: null, date: null }
    if (decision) return { role, status: 'done', actor: decision.decider, date: decision.date }
    return { role, status: request.stage === role ? 'now' : 'locked', actor: null, date: null }
  })
}

export function withSteps(request: NewRequest): LearningRequest {
  return { ...request, steps: stepsOf(request) }
}

function roleOf(request: MockRequest): string {
  const referer = String(request.headers.referer ?? '')
  const fromReferer = Object.keys(ROLE_STAGE).find((role) => referer.includes(`/${role}/`))
  return request.roles?.[0] ?? fromReferer ?? DEFAULT_ROLE
}

function stageOf(request: MockRequest): Stage {
  return ROLE_STAGE[roleOf(request)] ?? 'FINANCE'
}

function decidedAt(item: LearningRequest, stage: Stage): boolean {
  return item.decisions.some((decision) => decision.role === stage)
}

function visibleTo(item: LearningRequest, stage: Stage): boolean {
  if (stage === 'MANAGER') return true
  if (stage === 'TRAINING') return item.stage !== 'MANAGER'
  return item.paid && (item.stage === 'FINANCE' || decidedAt(item, 'FINANCE'))
}

function page(items: LearningRequest[], request: MockRequest): MockReply {
  const size = Math.min(Math.max(Number(request.url.searchParams.get('size') ?? 20), 1), MAX_SIZE)
  const index = Math.max(Number(request.url.searchParams.get('page') ?? 0), 0)
  return { status: 200, body: { items: items.slice(index * size, (index + 1) * size), page: index, size, totalItems: items.length, totalPages: Math.ceil(items.length / size) } }
}

function parseDecision(body: Buffer): DecisionCommand | null {
  try {
    const value: unknown = JSON.parse(body.toString('utf8'))
    if (typeof value !== 'object' || value === null) return null
    const { decision, comment, expectedStage, expectedVersion } = value as Record<string, unknown>
    if (decision !== 'APPROVE' && decision !== 'REJECT') return null
    if (typeof expectedStage !== 'string' || typeof expectedVersion !== 'number') return null
    const text = typeof comment === 'string' ? comment.trim() : ''
    if (decision === 'REJECT' && text === '') return null
    return { decision, comment: text, expectedStage, expectedVersion }
  } catch {
    return null
  }
}

function nextStage(current: LearningRequest, stage: Stage): Stage | null {
  if (stage === 'MANAGER') return 'TRAINING'
  return stage === 'TRAINING' && current.paid ? 'FINANCE' : null
}

function apply(current: LearningRequest, stage: Stage, command: DecisionCommand): LearningRequest {
  const date = new Date().toISOString()
  const next = command.decision === 'APPROVE' ? nextStage(current, stage) : null
  current.decisions.push({ sequence: current.decisions.length + 1, role: stage, outcome: command.decision, decider: null, comment: command.comment || null, date })
  current.version += 1
  current.state = command.decision === 'REJECT' ? 'REJECTED' : next ? 'PENDING' : 'APPROVED'
  current.stage = next
  current.waitingSince = next ? date : null
  current.closedOn = next ? null : date
  current.steps = stepsOf(current)
  return current
}

export function createLearningRoutes(seed: LearningRequest[]): MockRoute[] {
  const requests = seed
  const replies = new Map<string, MockReply>()
  const find = (id: string, stage: Stage) => requests.find((item) => item.id === id && visibleTo(item, stage))

  const approvals = (request: MockRequest): MockReply => {
    const state = request.url.searchParams.get('state')
    const stage = stageOf(request)
    if (state !== 'pending' && state !== 'decided') return { status: 400, body: 'The state must be pending or decided.' }
    return page(requests.filter((item) => (state === 'pending' ? item.state === 'PENDING' && item.stage === stage : decidedAt(item, stage))), request)
  }

  const decide = (request: MockRequest): MockReply => {
    const key = request.headers['idempotency-key']
    if (typeof key !== 'string' || key.length < MIN_KEY || key.length > MAX_KEY) return { status: 400, body: 'The Idempotency-Key header must have 8 to 64 characters.' }
    const replay = replies.get(key)
    if (replay) return replay
    const command = parseDecision(request.body)
    if (!command) return { status: 400, body: 'The decision is invalid.' }
    const stage = stageOf(request)
    const current = find(request.params.id ?? '', stage)
    if (!current) return { status: 404, body: 'Request not found.' }
    const reply: MockReply =
      current.state !== 'PENDING' || current.stage !== command.expectedStage || current.stage !== stage || current.version !== command.expectedVersion
        ? { status: 409, body: current }
        : { status: 200, body: apply(current, stage, command) }
    replies.set(key, reply)
    return reply
  }

  const read = (request: MockRequest): MockReply => {
    const current = find(request.params.id ?? '', stageOf(request))
    return current ? { status: 200, body: current } : { status: 404, body: 'Request not found.' }
  }

  const roles = Object.keys(ROLE_STAGE)
  return [
    { method: 'GET', pattern: '/api/learning/approvals', roles, handle: approvals },
    { method: 'GET', pattern: '/api/learning/requests/:id', roles, handle: read },
    { method: 'POST', pattern: '/api/learning/requests/:id/decisions', roles, handle: decide },
  ]
}
