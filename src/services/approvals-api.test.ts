import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { getApprovalDetail } from './approval-detail'
import { approvalRowFromApi } from './approvals-api'
import { getApprovals } from './approvals'
import { decideFinanceRequest } from './finance-decision'
import type { ApiLearningRequest } from './types/learning-api'

function request(overrides: Partial<ApiLearningRequest> = {}): ApiLearningRequest {
  return {
    id: 'REQ-1',
    personId: 'person-1',
    person: 'Adriana Esteves',
    businessUnit: 'LCL',
    courseId: 'SMOKE-PAID',
    course: 'Smoke paid course',
    provider: 'Smoke',
    durationHours: 2,
    costEur: 100,
    currency: 'EUR',
    paid: true,
    sent: '2026-12-10',
    justification: 'smoke paid request',
    state: 'PENDING',
    stage: 'MANAGER',
    version: 0,
    waitingSince: '2026-12-11T10:00:00Z',
    closedOn: null,
    manager: 'Adriana Ramos',
    steps: [
      { role: 'MANAGER', status: 'now', actor: null, date: null },
      { role: 'TRAINING', status: 'locked', actor: null, date: null },
      { role: 'FINANCE', status: 'locked', actor: null, date: null },
    ],
    decisions: [],
    ...overrides,
  }
}

const approvedByManager = request({
  id: 'REQ-2',
  personId: 'person-2',
  stage: 'TRAINING',
  version: 1,
  waitingSince: '2026-12-12T09:00:00Z',
  steps: [
    { role: 'MANAGER', status: 'done', actor: 'Adriana Ramos', date: '2026-12-12T09:00:00Z' },
    { role: 'TRAINING', status: 'now', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: 'Adriana Ramos', comment: null, date: '2026-12-12T09:00:00Z' }],
})

const rejectedByManager = request({
  id: 'REQ-3',
  state: 'REJECTED',
  stage: null,
  version: 1,
  waitingSince: null,
  closedOn: '2026-12-12T09:00:00Z',
  decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'REJECT', decider: 'Adriana Ramos', comment: 'No', date: '2026-12-12T09:00:00Z' }],
})

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

function page(items: ApiLearningRequest[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

const team = {
  manager: 'Adriana Ramos',
  referenceDate: '2026-12-12',
  summary: { totalOverdueHours: 3, obligationsWithoutDuration: 0 },
  rows: [{ id: 'person-1', name: 'Adriana Esteves', jobTitle: 'Analyst', businessUnit: 'LCL', employeeType: 'Internal', overdueCount: 1, overdueHours: 3, missingDurations: 0, oldestOverdue: '2026-01-01', nextDue: null, state: 'Non-Compliant' }],
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((input) => {
    const url = String(input)
    if (url.includes('state=pending')) return Promise.resolve(json(page([request()])))
    if (url.includes('state=decided')) return Promise.resolve(json(page([approvedByManager, rejectedByManager])))
    if (url.includes('/api/compliance/team')) return Promise.resolve(json(team))
    if (url.endsWith('/requests/REQ-1')) return Promise.resolve(json(request()))
    if (url.endsWith('/requests/REQ-2')) return Promise.resolve(json(approvedByManager))
    return Promise.resolve(json({ status: 404 }, 404))
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('approvalRowFromApi', () => {
  it('maps a request waiting for the manager with the days since it reached the stage', () => {
    expect(approvalRowFromApi(request(), '2026-12-14')).toEqual({
      id: 'REQ-1',
      type: 'Course',
      person: 'Adriana Esteves',
      subject: 'Smoke paid course',
      certification: null,
      provider: 'Smoke',
      durationHours: 2,
      renews: null,
      cost: { amount: 100, currency: 'EUR' },
      sent: '2026-12-10',
      state: 'Pending',
      status: 'Waiting for you',
      bucket: 'wait',
      waitingDays: 3,
      lastDecision: null,
      document: null,
    })
  })

  it('maps a request past the manager step with the manager decision', () => {
    expect(approvalRowFromApi(approvedByManager, '2026-12-14')).toMatchObject({ state: 'Pending', status: 'Waiting for Training', bucket: 'done', waitingDays: null, lastDecision: { by: 'Manager', outcome: 'approved', date: '2026-12-12' } })
    expect(approvalRowFromApi(rejectedByManager, '2026-12-14')).toMatchObject({ state: 'Rejected', status: 'Rejected by Manager', bucket: 'done', lastDecision: { by: 'Manager', outcome: 'rejected', date: '2026-12-12' } })
  })
})

describe('manager approvals in api mode', () => {
  it('lists the pending and decided requests with the heading counts', async () => {
    const approvals = await getApprovals()
    expect(approvals.rows.map((row) => row.id)).toEqual(['REQ-1', 'REQ-2', 'REQ-3'])
    expect(approvals).toMatchObject({ manager: 'Adriana Ramos', waiting: 1, decided: 2, oldestWaitingSince: '2026-12-10' })
    expect(fetchMock.mock.calls.map(([path]) => String(path))).toEqual(['/api/learning/approvals?state=pending&page=0&size=100', '/api/learning/approvals?state=decided&page=0&size=100'])
  })

  it('opens a pending request with the decision target, the requester and no invented brief', async () => {
    const view = await getApprovalDetail('REQ-1')
    expect(view).toMatchObject({ reachesFinance: true, target: { stage: 'MANAGER', version: 0 }, requester: { name: 'Adriana Esteves' }, decisions: [] })
    expect(view?.detail).toMatchObject({ requestId: 'REQ-1', courseId: 'SMOKE-PAID', catalogueCost: null, costCentre: null, brief: null, evidence: null, rejectReasons: [], approver: 'Adriana Ramos', waitingSince: '2026-12-11', justification: { text: 'smoke paid request', writtenOn: '2026-12-10' } })
    expect(view?.steps?.map((step) => [step.role, step.status])).toEqual([['Manager', 'now'], ['Training', 'locked'], ['Finance', 'locked']])
  })

  it('gives no target to a request that left the manager stage and null to an unknown one', async () => {
    const view = await getApprovalDetail('REQ-2')
    expect(view?.target).toBeNull()
    expect(view?.requester).toBeNull()
    expect(view?.decisions).toEqual([{ by: 'Manager', outcome: 'approved', date: '2026-12-12' }])
    expect(await getApprovalDetail('REQ-404')).toBeNull()
  })

  it('posts the manager decision with the stage, the version and the idempotency key', async () => {
    fetchMock.mockResolvedValueOnce(json(approvedByManager))
    await decideFinanceRequest({ requestId: 'REQ-1', decision: 'APPROVE', comment: 'Fits', target: { stage: 'MANAGER', version: 0 }, idempotencyKey: 'key-12345' })
    const [path, init] = fetchMock.mock.calls[0]
    expect(path).toBe('/api/learning/requests/REQ-1/decisions')
    expect(new Headers(init?.headers).get('Idempotency-Key')).toBe('key-12345')
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'APPROVE', comment: 'Fits', expectedStage: 'MANAGER', expectedVersion: 0 })
  })
})
