import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { withSteps } from './learning-requests.ts'
import type { Decision, LearningRequest, NewRequest, Stage } from './learning-requests.ts'

const FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'training')
const ROLES = ['training']
const KEY_PATTERN = /^[\w-]{8,64}$/
const MAX_PAGE_SIZE = 100

interface RequestRecord {
  id: string
  person: string
  businessUnit: string
  course: string
  courseId: string
  costEur: number
  sent: string
  waitingSince: string | null
  closedOn: string | null
  status: string
}

interface MockCertification {
  id: string
  personId: string
  person: string
  name: string
  issuer: string
  obtainedDate: string
  expirationDate: string
  roleRelevant: boolean
  paid: boolean
  costEur: number
  state: 'PENDING_VALIDATION' | 'VALIDATED' | 'REJECTED' | 'EXPIRED'
  evidenceReference: string
  hasEvidenceFile: boolean
  evidenceFileName: string | null
  evidenceContentType: string | null
  renewsCertificationId: string | null
  renewedBy: null
  requestId: null
  requestState: null
  requestStage: null
  validatedOn: null
  decidedAt: string | null
  decisionComment: string | null
  createdAt: string
  version: number
}

interface CertificateRecord {
  id: string
  person: string
  certificate: string
  issuer: string
  obtained: string
  expires: string
  roleRelevant: boolean
  validation: 'Validated' | 'Pending'
}

interface State {
  certifications: MockCertification[]
  replays: Map<string, MockReply>
}

function readFixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8')) as T
}

function stageOf(status: string): Stage | null {
  return (['MANAGER', 'TRAINING', 'FINANCE'] as const).find((stage) => status.endsWith(stage[0] + stage.slice(1).toLowerCase())) ?? null
}

function requestFrom(record: RequestRecord, index: number, justification: string): NewRequest {
  const stage = stageOf(record.status)
  const rejected = record.status.startsWith('Rejected')
  const waiting = record.status.startsWith('Waiting')
  const date = `${record.waitingSince ?? record.closedOn ?? record.sent}T09:00:00Z`
  const decisions: Decision[] = []
  if (waiting && stage !== 'MANAGER') decisions.push({ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: 'Adriana Ramos', comment: null, date })
  if (!waiting && !rejected) decisions.push({ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: 'Adriana Ramos', comment: null, date })
  if (!waiting && !rejected) decisions.push({ sequence: 2, role: 'TRAINING', outcome: 'APPROVE', decider: 'Pedro Almeida Luar', comment: null, date })
  if (rejected) {
    decisions.push({ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: 'Adriana Ramos', comment: null, date })
    decisions.push({ sequence: 2, role: 'TRAINING', outcome: 'REJECT', decider: 'Pedro Almeida Luar', comment: 'Synthetic rejection', date })
  }
  return {
    id: record.id,
    personId: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    person: record.person,
    businessUnit: record.businessUnit,
    courseId: record.courseId,
    course: record.course,
    provider: 'Synthetic',
    durationHours: null,
    costEur: record.costEur,
    currency: 'EUR',
    paid: record.costEur > 0,
    sent: record.sent,
    justification,
    state: waiting ? 'PENDING' : rejected ? 'REJECTED' : 'APPROVED',
    stage: waiting ? stage : null,
    version: decisions.length,
    waitingSince: record.waitingSince ? `${record.waitingSince}T09:00:00Z` : null,
    closedOn: record.closedOn ? `${record.closedOn}T09:00:00Z` : null,
    manager: 'Adriana Ramos',
    decisions,
  }
}

function certificationFrom(record: CertificateRecord, index: number): MockCertification {
  const validated = record.validation === 'Validated'
  return {
    id: record.id,
    personId: `00000000-0000-4000-9000-${String(index).padStart(12, '0')}`,
    person: record.person,
    name: record.certificate,
    issuer: record.issuer,
    obtainedDate: record.obtained,
    expirationDate: record.expires,
    roleRelevant: record.roleRelevant,
    paid: false,
    costEur: 0,
    state: validated ? 'VALIDATED' : 'PENDING_VALIDATION',
    evidenceReference: `evidence://synthetic/${record.id}`,
    hasEvidenceFile: false,
    evidenceFileName: null,
    evidenceContentType: null,
    renewsCertificationId: null,
    renewedBy: null,
    requestId: null,
    requestState: null,
    requestStage: null,
    validatedOn: null,
    decidedAt: validated ? '2026-12-01T09:00:00Z' : null,
    decisionComment: null,
    createdAt: '2026-11-20T09:00:00Z',
    version: validated ? 1 : 0,
  }
}

export function trainingRequestSeed(): LearningRequest[] {
  const approvals = readFixture<{ requests: RequestRecord[] }>('training-approvals.json')
  const extras = readFixture<{ records: Record<string, { justification: string }> }>('training-request-detail.json').records
  return approvals.requests.map((record, index) => withSteps(requestFrom(record, index, extras[record.id]?.justification ?? 'Synthetic professional development request')))
}

function initialState(): State {
  const queue = readFixture<{ certificates: CertificateRecord[] }>('certification-queue.json')
  return {
    certifications: queue.certificates.map(certificationFrom),
    replays: new Map(),
  }
}

let state = initialState()

export function resetCertificationState(): void {
  state = initialState()
}

function now(): string {
  return new Date().toISOString()
}

function pageOf<T>(items: T[], url: URL): MockReply {
  const page = Number(url.searchParams.get('page') ?? 0)
  const size = Number(url.searchParams.get('size') ?? 20)
  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) return { status: 400, body: 'The request is invalid.' }
  return { status: 200, body: { items: items.slice(page * size, (page + 1) * size), page, size, totalItems: items.length, totalPages: Math.ceil(items.length / size) } }
}

function parseBody(request: MockRequest): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(request.body.toString('utf8'))
    return typeof value === 'object' && value !== null ? { ...value } : null
  } catch {
    return null
  }
}

function idempotencyKey(request: MockRequest): string | null {
  const value = request.headers['idempotency-key']
  const key = Array.isArray(value) ? value[0] : value
  return key !== undefined && KEY_PATTERN.test(key) ? key : null
}

function withReplay(request: MockRequest, apply: (body: Record<string, unknown>) => MockReply): MockReply {
  const key = idempotencyKey(request)
  const body = parseBody(request)
  if (key === null || body === null) return { status: 400, body: 'The request is invalid.' }
  const replayId = `${request.url.pathname}|${key}`
  const replay = state.replays.get(replayId)
  if (replay) return replay
  const reply = apply(body)
  if (reply.status < 400) state.replays.set(replayId, reply)
  return reply
}

function certificationsList(request: MockRequest): MockReply {
  const wanted = request.url.searchParams.get('state')
  return pageOf(state.certifications.filter((item) => wanted === null || item.state === wanted), request.url)
}

function readCertification(request: MockRequest): MockReply {
  const found = state.certifications.find((item) => item.id === request.params.id)
  return found ? { status: 200, body: found } : { status: 404, body: 'Certification not found.' }
}

function applyCertificationDecision(target: MockCertification, body: Record<string, unknown>): MockReply {
  if (target.state !== 'PENDING_VALIDATION' || target.version !== body.expectedVersion) return { status: 409, body: 'The certification changed since it was displayed.' }
  if (body.decision !== 'VALIDATE' && body.decision !== 'REJECT') return { status: 400, body: 'The request is invalid.' }
  const comment = typeof body.comment === 'string' && body.comment.trim() !== '' ? body.comment : null
  if (body.decision === 'REJECT' && comment === null) return { status: 400, body: 'A reason is required to reject.' }
  target.state = body.decision === 'VALIDATE' ? 'VALIDATED' : 'REJECTED'
  target.decisionComment = comment
  target.decidedAt = now()
  target.version += 1
  return { status: 200, body: target }
}

function decideCertification(request: MockRequest): MockReply {
  const target = state.certifications.find((item) => item.id === request.params.id)
  if (!target) return { status: 404, body: 'Certification not found.' }
  return withReplay(request, (body) => applyCertificationDecision(target, body))
}

function evidence(request: MockRequest): MockReply {
  const found = state.certifications.find((item) => item.id === request.params.id)
  return { status: 404, body: found ? 'This certification has no evidence file.' : 'Certification not found.' }
}

export const trainingAdminRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/learning/certifications', roles: ROLES, handle: certificationsList },
  { method: 'GET', pattern: '/api/learning/certifications/:id', roles: ROLES, handle: readCertification },
  { method: 'POST', pattern: '/api/learning/certifications/:id/decisions', roles: ROLES, handle: decideCertification },
  { method: 'GET', pattern: '/api/learning/certifications/:id/evidence', roles: ROLES, handle: evidence },
]
