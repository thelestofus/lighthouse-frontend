import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { decideFinanceRequest } from './finance-decision'
import { getFinanceApprovals } from './finance-approvals'
import { getFinanceRequestDetail } from './finance-request-detail'
import type { ApiLearningRequest } from './types/learning-api'

function request(overrides: Partial<ApiLearningRequest> = {}): ApiLearningRequest {
  return {
    id: 'REQ-1',
    personId: 'p1',
    person: 'Ana Costa',
    businessUnit: 'LCL',
    courseId: 'SMOKE-PAID',
    course: 'Paid course',
    provider: 'IFCAM',
    durationHours: 3,
    costEur: 150,
    currency: 'EUR',
    paid: true,
    sent: '2026-12-01',
    justification: 'Needed',
    state: 'PENDING',
    stage: 'FINANCE',
    version: 3,
    waitingSince: '2026-12-05T10:00:00Z',
    closedOn: null,
    manager: 'Rui',
    steps: [
      { role: 'MANAGER', status: 'done', actor: null, date: '2026-12-02T00:00:00Z' },
      { role: 'TRAINING', status: 'done', actor: null, date: '2026-12-04T00:00:00Z' },
      { role: 'FINANCE', status: 'now', actor: null, date: null },
    ],
    decisions: [
      { sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: null, comment: null, date: '2026-12-02T00:00:00Z' },
      { sequence: 2, role: 'TRAINING', outcome: 'APPROVE', decider: null, comment: null, date: '2026-12-04T00:00:00Z' },
    ],
    ...overrides,
  }
}

function page(items: ApiLearningRequest[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

const approved = request({
  id: 'REQ-2',
  state: 'APPROVED',
  stage: null,
  version: 4,
  waitingSince: null,
  closedOn: '2026-12-07',
  decisions: [
    { sequence: 2, role: 'TRAINING', outcome: 'APPROVE', decider: null, comment: null, date: '2026-12-04T00:00:00Z' },
    { sequence: 3, role: 'FINANCE', outcome: 'APPROVE', decider: null, comment: null, date: '2026-12-07T00:00:00Z' },
  ],
})
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((input) => {
    const url = String(input)
    if (url.includes('state=pending')) return Promise.resolve(json(page([request()])))
    if (url.includes('state=decided')) return Promise.resolve(json(page([approved])))
    if (url.endsWith('/requests/REQ-1')) return Promise.resolve(json(request()))
    return Promise.resolve(json({ status: 404 }, 404))
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('finance services in api mode', () => {
  it('maps pending and decided requests to rows, inbox and decided totals', async () => {
    const data = await getFinanceApprovals()
    expect(data.inbox).toEqual({ waitingForFinance: 1, paidWithTraining: null, paidWithManagers: null })
    expect(data.pending[0]).toEqual({ id: 'REQ-1', person: 'Ana Costa', businessUnit: 'LCL', course: 'Paid course', certification: null, cost: { amount: 150, currency: 'EUR' }, reachedFinance: '2026-12-05', decided: null, decision: 'Pending' })
    expect(data.rows[0]).toMatchObject({ id: 'REQ-2', reachedFinance: '2026-12-04', decided: '2026-12-07', decision: 'Approved' })
    expect(data.decidedApproved).toBe(1)
    expect(data.decidedDates).toEqual(['2026-12-07'])
  })

  it('maps a pending request to a detail with the decision target and no catalogue evidence', async () => {
    const view = await getFinanceRequestDetail('REQ-1')
    expect(view?.target).toEqual({ stage: 'FINANCE', version: 3 })
    expect(view?.detail).toMatchObject({ catalogueCost: null, priceEvidence: null, costCentre: null })
    expect(view?.detail?.steps.map((step) => [step.role, step.status, step.date])).toEqual([
      ['Manager', 'done', '2026-12-02'],
      ['Training', 'done', '2026-12-04'],
      ['Finance', 'now', null],
    ])
  })

  it('gives no target to a decided request and null to an unknown one', async () => {
    fetchMock.mockImplementationOnce(() => Promise.resolve(json(approved)))
    expect((await getFinanceRequestDetail('REQ-2'))?.target).toBeNull()
    expect(await getFinanceRequestDetail('REQ-404')).toBeNull()
  })

  it('posts the decision with the stage, the version and the idempotency key', async () => {
    fetchMock.mockResolvedValueOnce(json(approved))
    await decideFinanceRequest({ requestId: 'REQ-1', decision: 'REJECT', comment: 'Over budget', target: { stage: 'FINANCE', version: 3 }, idempotencyKey: 'key-12345' })
    const [path, init] = fetchMock.mock.calls[0]
    expect(path).toBe('/api/learning/requests/REQ-1/decisions')
    expect(init?.method).toBe('POST')
    expect(new Headers(init?.headers).get('Idempotency-Key')).toBe('key-12345')
    expect(JSON.parse(String(init?.body))).toEqual({ decision: 'REJECT', comment: 'Over budget', expectedStage: 'FINANCE', expectedVersion: 3 })
  })
})

describe('finance decisions in fixtures mode', () => {
  it('resolves without calling the network', async () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'fixtures')
    await decideFinanceRequest({ requestId: 'R006', decision: 'APPROVE', comment: '', target: { stage: 'FINANCE', version: 1 }, idempotencyKey: 'key-12345' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
