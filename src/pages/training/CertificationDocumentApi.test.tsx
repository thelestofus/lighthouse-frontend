import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { ApiCertification } from '../../services/types/learning-api'
import CertificationReview from './CertificationReview'

const certification: ApiCertification = {
  id: 'CRT-9',
  personId: 'p-9',
  person: 'Adriana Esteves',
  name: 'ISTQB Foundation',
  issuer: 'ISTQB',
  obtainedDate: '2024-02-03',
  expirationDate: '2027-02-03',
  roleRelevant: true,
  paid: false,
  costEur: 0,
  state: 'PENDING_VALIDATION',
  evidenceReference: 'istqb.pdf',
  hasEvidenceFile: true,
  evidenceFileName: 'istqb.pdf',
  evidenceContentType: 'application/pdf',
  renewsCertificationId: null,
  decidedAt: null,
  decisionComment: null,
  createdAt: '2026-12-01T10:00:00Z',
  version: 1,
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function stubFetch(reading: () => Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => (path.includes('/document-reading') ? reading() : json(certification))),
  )
}

async function renderReview() {
  await renderWithProviders(
    <Routes>
      <Route path="/training/certifications/:certificationId" element={<CertificationReview />} />
    </Routes>,
    { role: 'Training', route: '/training/certifications/CRT-9' },
  )
}

beforeEach(() => vi.stubEnv('VITE_DATA_SOURCE', 'api'))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Certification review reading the evidence with AI', () => {
  it('compares the registered details with what was read on the document', async () => {
    stubFetch(() => json({ name: 'istqb  foundation', issuer: 'ISTQB', person: 'Adriana Esteves', obtained: '2024-02-03', expires: '2027-03-02' }))
    await renderReview()
    const section = (await screen.findByRole('heading', { name: 'Registered details and the document' }, { timeout: 3000 })).closest('section') as HTMLElement
    expect(within(section).getByText('Read by AI, to check')).toBeInTheDocument()
    expect(await within(section).findByText('4 of 5 fields on the document match the registration. Check the others before validating. Role relevance is a Training decision when validating.')).toBeInTheDocument()
    expect(within(section).getAllByText('Match')).toHaveLength(4)
    expect(within(section).getByText('Failed')).toBeInTheDocument()
  })

  it('marks fields the document does not show', async () => {
    stubFetch(() => json({ name: 'ISTQB Foundation', issuer: 'ISTQB', person: null, obtained: '2024-02-03', expires: '2027-02-03' }))
    await renderReview()
    const section = (await screen.findByRole('heading', { name: 'Registered details and the document' }, { timeout: 3000 })).closest('section') as HTMLElement
    expect(await within(section).findByText('Not found')).toBeInTheDocument()
    expect(within(section).getAllByText('Not on the document')).toHaveLength(2)
  })

  it('hides the comparison when the document cannot be read', async () => {
    stubFetch(() => json({ title: 'Unavailable' }, 503))
    await renderReview()
    expect(await screen.findByRole('heading', { name: 'Evidence' }, { timeout: 3000 })).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull(), { timeout: 3000 })
    expect(screen.queryByRole('heading', { name: 'Registered details and the document' })).toBeNull()
  })

  it('links the person to their page', async () => {
    stubFetch(() => json({ name: 'ISTQB Foundation', issuer: 'ISTQB', person: 'Adriana Esteves', obtained: '2024-02-03', expires: '2027-02-03' }))
    await renderReview()
    expect(await screen.findByRole('link', { name: 'Adriana Esteves' }, { timeout: 3000 })).toHaveAttribute('href', '/training/people/p-9')
  })
})
