import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiCertification, ApiLearningRequest } from '../../services/types/learning-api'
import { renderWithProviders } from '../../test/render'
import CertificationReview from './CertificationReview'
import RequestDetail from './RequestDetail'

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
  waitingSince: '2026-12-12T00:14:41Z',
  closedOn: null,
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'done', actor: 'Adriana Ramos', date: '2026-12-12T00:14:41Z' },
    { role: 'TRAINING', status: 'now', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [],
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
  createdAt: '2026-12-12T00:19:41Z',
  version: 0,
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

let release: () => void
let posts: RequestInit[]
let current: { request: ApiLearningRequest; certification: ApiCertification }
let decisionStatus: number

beforeEach(() => {
  posts = []
  decisionStatus = 200
  current = { request, certification }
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
        return json({ title: 'Conflict', status: decisionStatus }, decisionStatus)
      }
      return json(path.includes('/certifications/') ? current.certification : current.request)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Training request decisions in api mode', () => {
  it('disables the confirm button while saving and sends the decision once', async () => {
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/approvals/:requestId" element={<RequestDetail />} />
      </Routes>,
      { role: 'Training', route: '/training/approvals/REQ-1' },
    )
    await user.click(await screen.findByRole('button', { name: 'Approve REQ-1' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Approve and send to Finance' })
    await user.click(confirm)
    await waitFor(() => expect(confirm).toBeDisabled())
    await user.click(confirm)
    release()
    expect(await screen.findByText('Approved by Training on', { exact: false })).toBeInTheDocument()
    expect(posts).toHaveLength(1)
    expect(JSON.parse(String(posts[0].body))).toEqual({ decision: 'APPROVE', comment: '', expectedStage: 'TRAINING', expectedVersion: 1 })
    expect((posts[0].headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[\w-]{8,64}$/)
  })

  it('keeps the modal open with the changed text on a 409 and reloads the record', async () => {
    decisionStatus = 409
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/approvals/:requestId" element={<RequestDetail />} />
      </Routes>,
      { role: 'Training', route: '/training/approvals/REQ-1' },
    )
    await user.click(await screen.findByRole('button', { name: 'Approve REQ-1' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Approve and send to Finance' }))
    release()
    expect(await within(dialog).findByText('The request changed while you were reading it. The page now shows its current state. Review it and decide again.')).toBeInTheDocument()
    expect(screen.queryByText('Approved by Training on', { exact: false })).not.toBeInTheDocument()
  })
})

describe('Certification decisions in api mode', () => {
  it('validates once with the version and shows the result', async () => {
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/certifications/:certificationId" element={<CertificationReview />} />
      </Routes>,
      { role: 'Training', route: '/training/certifications/CERT060' },
    )
    await user.click(await screen.findByRole('button', { name: 'Validate' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Validate' })
    await user.click(confirm)
    await waitFor(() => expect(confirm).toBeDisabled())
    release()
    expect(await within(dialog).findByText('Validated as not role relevant. It does not count in compliance.')).toBeInTheDocument()
    expect(posts).toHaveLength(1)
    expect(JSON.parse(String(posts[0].body))).toEqual({ decision: 'VALIDATE', comment: '', expectedVersion: 0 })
  })

  it('shows the changed text on a 409 and stays in the modal', async () => {
    decisionStatus = 409
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/certifications/:certificationId" element={<CertificationReview />} />
      </Routes>,
      { role: 'Training', route: '/training/certifications/CERT060' },
    )
    await user.click(await screen.findByRole('button', { name: 'Validate' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Validate' }))
    release()
    expect(await within(dialog).findByText('The certificate changed while you were reading it. The page now shows its current state. Review it and decide again.')).toBeInTheDocument()
  })
})
