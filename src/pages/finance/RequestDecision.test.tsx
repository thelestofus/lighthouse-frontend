import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { renderWithProviders } from '../../test/render'
import type { ApiLearningRequest } from '../../services/types/learning-api'
import RequestDetail from './RequestDetail'

const pending: ApiLearningRequest = {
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
  manager: null,
  steps: [
    { role: 'MANAGER', status: 'done', actor: null, date: '2026-12-02T00:00:00Z' },
    { role: 'TRAINING', status: 'done', actor: null, date: '2026-12-04T00:00:00Z' },
    { role: 'FINANCE', status: 'now', actor: null, date: null },
  ],
  decisions: [],
}
const approved: ApiLearningRequest = { ...pending, state: 'APPROVED', stage: null, version: 4, waitingSince: null, closedOn: '2026-12-07' }
const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json', ...headers } })
}

async function renderPending() {
  await renderWithProviders(
    <Routes>
      <Route path="/finance/approvals/:requestId" element={<RequestDetail />} />
    </Routes>,
    { role: 'Finance', route: '/finance/approvals/REQ-1' },
  )
  return userEvent.setup()
}

function postCalls() {
  return fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('Finance decision on a waiting request', () => {
  it('disables the confirm button while the decision is sent and shows the result', async () => {
    let finish: (response: Response) => void = () => undefined
    fetchMock.mockImplementation((_, init) => (init?.method === 'POST' ? new Promise<Response>((resolve) => (finish = resolve)) : Promise.resolve(json(postCalls().length > 0 ? approved : pending))))
    const user = await renderPending()
    await user.click(await screen.findByRole('button', { name: 'Approve' }))
    const confirm = await screen.findByRole('button', { name: 'Approve request' })
    await user.click(confirm)
    await waitFor(() => expect(confirm).toBeDisabled())
    await user.click(confirm)
    expect(postCalls()).toHaveLength(1)
    await act(async () => finish(json(approved)))
    expect(await screen.findByText('REQ-1 approved. Ana Costa is notified.')).toBeInTheDocument()
    expect(new Headers(postCalls()[0][1]?.headers).get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument())
  })

  it('keeps the modal open on 409, reloads the request and explains the change', async () => {
    let reads = 0
    fetchMock.mockImplementation((_, init) => {
      if (init?.method === 'POST') return Promise.resolve(json({ title: 'Conflict', status: 409 }, 409))
      reads += 1
      return Promise.resolve(json(reads === 1 ? pending : approved))
    })
    const user = await renderPending()
    await user.click(await screen.findByRole('button', { name: 'Approve' }))
    await user.click(await screen.findByRole('button', { name: 'Approve request' }))
    expect(await screen.findByText(/The request changed while you were reading it/)).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Approve REQ-1?' })).toBeInTheDocument()
    await waitFor(() => expect(reads).toBe(2))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Approve request' })).toBeDisabled())
  })

  it('asks for a reason before rejecting and sends it', async () => {
    fetchMock.mockImplementation((_, init) => Promise.resolve(init?.method === 'POST' ? json({ ...approved, state: 'REJECTED' }) : json(pending)))
    const user = await renderPending()
    await user.click(await screen.findByRole('button', { name: 'Reject' }))
    await user.click(await screen.findByRole('button', { name: 'Reject request' }))
    expect(await screen.findByText('Write a reason. Ana Costa sees it.')).toBeInTheDocument()
    expect(postCalls()).toHaveLength(0)
    await user.type(screen.getByRole('textbox', { name: 'Reason' }), 'Over budget')
    await user.click(screen.getByRole('button', { name: 'Reject request' }))
    await waitFor(() => expect(postCalls()).toHaveLength(1))
    expect(JSON.parse(String(postCalls()[0][1]?.body))).toMatchObject({ decision: 'REJECT', comment: 'Over budget', expectedStage: 'FINANCE', expectedVersion: 3 })
  })

  it('waits for Retry-After on 429 and reuses the key on the retry', async () => {
    let attempts = 0
    fetchMock.mockImplementation((_, init) => {
      if (init?.method !== 'POST') return Promise.resolve(json(pending))
      attempts += 1
      return Promise.resolve(attempts === 1 ? json({ title: 'Too Many Requests', status: 429 }, 429, { 'Retry-After': '1' }) : json(approved))
    })
    const user = await renderPending()
    await user.click(await screen.findByRole('button', { name: 'Approve' }))
    await user.click(await screen.findByRole('button', { name: 'Approve request' }))
    expect(await screen.findByText('Too many attempts. You can try again in 1 seconds.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve request' })).toBeDisabled()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Approve request' })).toBeEnabled(), { timeout: 2500 })
    await user.click(screen.getByRole('button', { name: 'Approve request' }))
    await waitFor(() => expect(postCalls()).toHaveLength(2))
    expect(new Headers(postCalls()[1][1]?.headers).get('Idempotency-Key')).toBe(new Headers(postCalls()[0][1]?.headers).get('Idempotency-Key'))
  })
})
