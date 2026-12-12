import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiCertification, ApiLearningRequest } from './types/learning-api'

const request: ApiLearningRequest = {
  id: 'REQ-1',
  personId: 'p1',
  person: 'Adriana Esteves',
  businessUnit: 'LCL',
  courseId: 'SMOKE-PAID',
  course: 'Smoke paid course',
  provider: 'Smoke',
  durationHours: 2,
  costEur: 100,
  currency: 'EUR',
  paid: true,
  sent: '2026-12-12',
  justification: 'smoke paid request',
  state: 'PENDING',
  stage: 'TRAINING',
  version: 1,
  waitingSince: '2026-12-12T00:14:41.531259Z',
  closedOn: null,
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'done', actor: 'Adriana Ramos', date: '2026-12-12T00:14:41.531259Z' },
    { role: 'TRAINING', status: 'now', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: 'Adriana Ramos', comment: 'ok', date: '2026-12-12T00:14:41.531259Z' }],
}

const rejected: ApiLearningRequest = {
  ...request,
  id: 'REQ-2',
  state: 'REJECTED',
  stage: null,
  version: 3,
  closedOn: '2026-12-13T10:00:00Z',
  decisions: [...request.decisions, { sequence: 2, role: 'TRAINING', outcome: 'REJECT', decider: 'Pedro', comment: 'no', date: '2026-12-13T10:00:00Z' }],
}

const certification: ApiCertification = {
  id: 'CERT060',
  personId: 'p2',
  person: 'Sofia Faria',
  name: 'Synthetic Professional Certificate',
  issuer: 'Example Institute',
  obtainedDate: '2026-01-10',
  expirationDate: '2027-12-31',
  roleRelevant: false,
  paid: false,
  costEur: 0,
  state: 'PENDING_VALIDATION',
  evidenceReference: 'evidence://synthetic/CERT060',
  hasEvidenceFile: false,
  evidenceFileName: null,
  evidenceContentType: null,
  renewsCertificationId: null,
  decidedAt: null,
  decisionComment: null,
  createdAt: '2026-12-12T00:19:41.381836Z',
  version: 0,
}

function page(items: unknown[]): Response {
  return new Response(JSON.stringify({ items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

function route(path: string): Response {
  if (path.startsWith('/api/learning/approvals?state=pending')) return page([request])
  if (path.startsWith('/api/learning/approvals?state=decided')) return page([rejected])
  if (path.endsWith('/decisions')) return json({})
  if (path.startsWith('/api/learning/requests/REQ-1')) return json(request)
  if (path.startsWith('/api/learning/requests/')) return json({ status: 404 }, 404)
  if (path.startsWith('/api/learning/certifications?state=PENDING_VALIDATION')) return page([certification])
  if (path.startsWith('/api/learning/certifications?state=VALIDATED')) return page([{ ...certification, id: 'CERT001', state: 'VALIDATED' }, { ...certification, id: 'CERT002', state: 'EXPIRED' }])
  if (path === '/api/learning/certifications/CERT060') return json(certification)
  return json({ status: 404 }, 404)
}

let calls: [string, RequestInit | undefined][]

beforeEach(() => {
  calls = []
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string, init?: RequestInit) => {
      calls.push([path, init])
      return Promise.resolve(route(path))
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('training approvals in api mode', () => {
  it('maps pending and decided requests to approval rows', async () => {
    const { getTrainingApprovals } = await import('./training-approvals')
    const data = await getTrainingApprovals()
    expect(calls.map(([path]) => path)).toEqual(['/api/learning/approvals?state=pending&page=0&size=100', '/api/learning/approvals?state=decided&page=0&size=100'])
    expect(data.rows.map((row) => [row.id, row.status, row.waitingSince, row.closedOn, row.decidable])).toEqual([
      ['REQ-1', 'Waiting for Training', '2026-12-12', null, true],
      ['REQ-2', 'Rejected by Training', '2026-12-12', '2026-12-13', false],
    ])
    expect(data.waitingCount).toBe(1)
    expect(data.waitingPaidCount).toBe(1)
  })

  it('maps a request to its detail with the decision target', async () => {
    const { getTrainingRequestDetail } = await import('./training-request-detail')
    const detail = await getTrainingRequestDetail('REQ-1')
    expect(detail?.target).toEqual({ stage: 'TRAINING', version: 1 })
    expect(detail?.justification).toBe('smoke paid request')
    expect(detail?.durationHours).toBe(2)
    expect(detail?.manager).toBe('Adriana Ramos')
    expect(detail?.decisions).toEqual([{ role: 'Manager', outcome: 'Approved', date: '2026-12-12' }])
    expect(detail?.steps.map((step) => [step.role, step.status, step.date])).toEqual([
      ['Manager', 'done', '2026-12-12'],
      ['Training', 'now', '2026-12-12'],
      ['Finance', 'locked', null],
    ])
  })

  it('answers null for a request Training cannot see', async () => {
    const { getTrainingRequestDetail } = await import('./training-request-detail')
    expect(await getTrainingRequestDetail('REQ-9')).toBeNull()
  })

  it('posts the decision with the idempotency key, stage and version', async () => {
    const { decideFinanceRequest } = await import('./finance-decision')
    await decideFinanceRequest({ requestId: 'REQ-1', decision: 'REJECT', comment: 'no', target: { stage: 'TRAINING', version: 1 }, idempotencyKey: 'key-0000-0001' })
    const [path, init] = calls[0]
    expect(path).toBe('/api/learning/requests/REQ-1/decisions')
    expect(init?.method).toBe('POST')
    expect((init?.headers as Record<string, string>)['Idempotency-Key']).toBe('key-0000-0001')
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'REJECT', comment: 'no', expectedStage: 'TRAINING', expectedVersion: 1 })
  })
})

describe('certifications in api mode', () => {
  it('maps pending and validated certifications and counts expired as validated', async () => {
    const { getCertificationQueue } = await import('./certification-queue')
    const queue = await getCertificationQueue()
    expect(queue.rows.map((row) => [row.id, row.validation, row.expires])).toEqual([
      ['CERT060', 'Pending', '2027-12-31'],
      ['CERT001', 'Validated', '2027-12-31'],
      ['CERT002', 'Validated', '2027-12-31'],
    ])
    expect(queue.windowDays).toBe(60)
    expect(queue.counts).toMatchObject({ pending: 1, validated: 2, all: 3 })
  })

  it('maps a certification to the review with its version and registration date', async () => {
    const { getCertificationReview } = await import('./certification-review')
    const review = await getCertificationReview('CERT060')
    expect(review).toMatchObject({ version: 0, hasRecord: true, registeredOn: '2026-12-12', decidedOn: null, evidenceReference: 'evidence://synthetic/CERT060', checks: null, impact: null })
    expect(review?.certificate).toMatchObject({ person: 'Sofia Faria', certificate: 'Synthetic Professional Certificate', validation: 'Pending' })
    expect(await getCertificationReview('CERT999')).toBeNull()
  })

  it('posts the certification decision without a stage', async () => {
    const { decideCertification } = await import('./certification-decision')
    await decideCertification({ certificationId: 'CERT060', decision: 'VALIDATE', comment: '', expectedVersion: 0, idempotencyKey: 'key-0000-0002' })
    const [path, init] = calls[0]
    expect(path).toBe('/api/learning/certifications/CERT060/decisions')
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'VALIDATE', comment: '', expectedVersion: 0 })
  })
})
