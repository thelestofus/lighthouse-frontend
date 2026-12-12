import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiLearningRequest } from '../../services/types/learning-api'
import { renderWithProviders } from '../../test/render'
import ApprovalDetail from './ApprovalDetail'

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
  stage: 'MANAGER',
  version: 0,
  waitingSince: '2026-12-12T00:14:41Z',
  closedOn: null,
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'now', actor: null, date: null },
    { role: 'TRAINING', status: 'locked', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [],
}

const team = { manager: 'Adriana Ramos', referenceDate: '2026-12-12', summary: { totalOverdueHours: 0, obligationsWithoutDuration: 0 }, rows: [] }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

let release: () => void
let posts: RequestInit[]
let current: ApiLearningRequest
let decisionStatus: number

const page = (
  <Routes>
    <Route path="/manager/approvals/:requestId" element={<ApprovalDetail />} />
  </Routes>
)

beforeEach(() => {
  posts = []
  decisionStatus = 200
  current = request
  vi.resetModules()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        posts.push(init)
        await new Promise<void>((resolve) => {
          release = resolve
        })
        if (decisionStatus === 409) current = { ...request, version: 1, stage: 'TRAINING' }
        return json(decisionStatus === 200 ? current : { title: 'Conflict', status: decisionStatus }, decisionStatus)
      }
      return json(path.includes('/api/compliance/team') ? team : current)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Manager decisions in api mode', () => {
  it('disables the confirm button while saving and sends the approval once', async () => {
    const user = userEvent.setup()
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/REQ-1' })
    await user.click(await screen.findByRole('button', { name: 'Approve' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByRole('textbox'), 'Fits the plan')
    const confirm = within(dialog).getByRole('button', { name: 'Approve request' })
    await user.click(confirm)
    await waitFor(() => expect(confirm).toBeDisabled())
    await user.click(confirm)
    release()
    expect(await screen.findByText('You approved on', { exact: false })).toBeInTheDocument()
    expect(posts).toHaveLength(1)
    expect(JSON.parse(String(posts[0].body))).toEqual({ decision: 'APPROVE', comment: 'Fits the plan', expectedStage: 'MANAGER', expectedVersion: 0 })
    expect((posts[0].headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[\w-]{8,64}$/)
  })

  it('sends the rejection with its reason', async () => {
    const user = userEvent.setup()
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/REQ-1' })
    await user.click(await screen.findByRole('button', { name: 'Reject' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByRole('textbox'), 'Not now')
    await user.click(within(dialog).getByRole('button', { name: 'Reject request' }))
    release()
    expect(await screen.findByText('You rejected on', { exact: false })).toBeInTheDocument()
    expect(JSON.parse(String(posts[0].body))).toEqual({ decision: 'REJECT', comment: 'Not now', expectedStage: 'MANAGER', expectedVersion: 0 })
  })

  it('keeps the modal open with the changed text on a 409 and hides the actions after the reload', async () => {
    decisionStatus = 409
    const user = userEvent.setup()
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/REQ-1' })
    await user.click(await screen.findByRole('button', { name: 'Approve' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Approve request' }))
    release()
    expect(await within(dialog).findByText('The request changed while you were reading it. The page now shows its current state. Review it and decide again.')).toBeInTheDocument()
    expect(screen.queryByText('You approved on', { exact: false })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument())
  })
})
