import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './api'
import { getRequestDetail } from './request-detail'
import { getRequests, sendRequest } from './requests'

const pending = {
  id: 'REQ-1',
  person: 'Adriana Esteves',
  courseId: 'C1',
  course: 'Course one',
  costEur: 100,
  paid: true,
  sent: '2026-12-12',
  justification: 'I need it',
  state: 'PENDING',
  stage: 'TRAINING',
  waitingSince: '2026-12-12T10:00:00Z',
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'done', actor: 'Adriana Ramos', date: '2026-12-12T09:00:00Z' },
    { role: 'TRAINING', status: 'now', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: 'Adriana Ramos', comment: null, date: '2026-12-12T09:00:00Z' }],
}

const rejected = {
  ...pending,
  id: 'REQ-2',
  paid: false,
  costEur: 0,
  state: 'REJECTED',
  stage: null,
  steps: [
    { role: 'MANAGER', status: 'rejected', actor: 'Adriana Ramos', date: '2026-12-12T09:00:00Z' },
    { role: 'TRAINING', status: 'skip', actor: null, date: null },
    { role: 'FINANCE', status: 'skip', actor: null, date: null },
  ],
  decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'REJECT', decider: 'Adriana Ramos', comment: 'no', date: '2026-12-12T09:00:00Z' }],
}

const imported = {
  ...pending,
  id: 'REQ-4',
  steps: [
    { role: 'MANAGER', status: 'done', actor: null, date: '2026-11-21T00:00:00Z' },
    { role: 'TRAINING', status: 'now', actor: null, date: null },
    { role: 'FINANCE', status: 'skip', actor: null, date: null },
  ],
  decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: null, comment: null, date: '2026-11-21T00:00:00Z' }],
}

function json(body: unknown, status = 200): Response {
  const type = status === 200 ? 'application/json' : 'application/problem+json'
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}

function route(path: string): Response {
  if (path === '/api/compliance/me/obligations') return json({ todo: [{ id: 'C2', due: '2026-12-01', state: 'Non-Compliant' }], completed: [] })
  if (path.startsWith('/api/learning/assignments/mine?')) return json({ items: [], totalPages: 0 })
  if (path.startsWith('/api/learning/requests/mine')) return json({ items: [pending, rejected], totalPages: 1 })
  if (path === '/api/learning/requests/REQ-1') return json(pending)
  if (path === '/api/learning/requests/REQ-4') return json(imported)
  if (path.startsWith('/api/learning/requests/')) return json({ title: 'Not Found', status: 404 }, 404)
  if (path.includes('page=0')) return json({ items: [{ id: 'C1', title: 'Course one', costEur: 100, provider: 'x' }], totalPages: 2 })
  return json({ items: [{ id: 'C2', title: 'Course two', costEur: 0 }], totalPages: 2 })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string) => Promise.resolve(route(path))))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('requests in api mode', () => {
  it('maps the list and the catalogue options', async () => {
    const data = await getRequests()
    expect(data.requests[0]).toMatchObject({ id: 'REQ-1', sentOn: '2026-12-12', currentStep: 'Training', afterApprover: 'Adriana Ramos', state: 'Pending', statusLabel: 'Waiting for Training', managerDecidedOn: '2026-12-12' })
    expect(data.requests[0].costCentre).toBeUndefined()
    expect(data.requests[1]).toMatchObject({ state: 'Rejected', statusLabel: 'Rejected by the Manager', currentStep: null })
    expect(data.newRequest).toEqual({ askCostDetails: false, courses: [{ id: 'C1', title: 'Course one', costEur: 100 }] })
  })

  it('composes the history from the decisions, newest first', async () => {
    const detail = await getRequestDetail('REQ-1')
    expect(detail?.history.map((event) => event.what)).toEqual(['Waiting for Training to decide', 'Approved by the Manager', 'Request sent to {0}'])
    expect(detail?.history[2].whatValue).toBe('Adriana Ramos')
    expect(detail?.cancellation).toBeNull()
    expect(detail?.attachmentPreset).toBeNull()
    expect(detail?.trainingOwner).toBeNull()
  })

  it('names the role when an imported decision has no decider', async () => {
    const detail = await getRequestDetail('REQ-4')
    expect(detail?.history.map((event) => [event.actor, event.what])).toEqual([
      ['Training', 'Waiting for Training to decide'],
      ['Manager', 'Approved by the Manager'],
      ['Adriana Esteves', 'Request sent to {0}'],
    ])
  })

  it('returns null for a request that is not found', async () => {
    expect(await getRequestDetail('REQ-X')).toBeNull()
  })

  it('posts the request with the idempotency key', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({ id: 'REQ-3' })))
    vi.stubGlobal('fetch', fetchMock)
    await sendRequest({ courseId: 'C1', justification: 'I need it' }, 'key-12345')
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe('/api/learning/requests')
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({ 'Idempotency-Key': 'key-12345' })
    expect(init.body).toBe('{"courseId":"C1","justification":"I need it"}')
  })

  it('raises the conflict of a course that is not available', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ title: 'Conflict', status: 409 }, 409))))
    await expect(sendRequest({ courseId: 'C9', justification: 'I need it' }, 'key-12345')).rejects.toMatchObject({ kind: 'conflict' })
    await expect(sendRequest({ courseId: 'C9', justification: 'I need it' }, 'key-12345')).rejects.toBeInstanceOf(ApiError)
  })
})
