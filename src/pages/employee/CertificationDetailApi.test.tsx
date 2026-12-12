import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CertificationDetail from './CertificationDetail'
import Certifications from './Certifications'

const certification = {
  id: 'CRT-5',
  person: 'Adriana Esteves',
  name: 'Cloud Architect Professional',
  issuer: 'Cloud Institute',
  obtainedDate: '2026-06-01',
  expirationDate: '2029-06-01',
  roleRelevant: true,
  paid: true,
  costEur: 450,
  state: 'VALIDATED',
  evidenceReference: null,
  hasEvidenceFile: true,
  evidenceFileName: 'proof.pdf',
  renewsCertificationId: 'CRT-1',
  renewedBy: 'CRT-9',
  requestId: 'REQ-7',
  requestState: 'PENDING',
  requestStage: 'FINANCE',
  validatedOn: null,
  decidedAt: '2026-06-05T10:00:00Z',
  createdAt: '2026-06-02T10:00:00Z',
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn(async (path: string) => json(path.includes('/mine') ? { items: [certification] } : certification)))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Certification with a budget request in api mode', () => {
  it('shows the budget request and the validation separately, with both renewal links', async () => {
    await renderWithProviders(
      <Routes>
        <Route path="/employee/certifications/:certificationId" element={<CertificationDetail />} />
      </Routes>,
      { role: 'Employee', route: '/employee/certifications/CRT-5' },
    )
    const budget = (await screen.findByRole('heading', { name: 'Budget request', level: 2 }, { timeout: 3000 })).closest('section') as HTMLElement
    expect(within(budget).getByRole('link', { name: 'REQ-7' })).toHaveAttribute('href', '/employee/requests/REQ-7')
    expect(within(budget).getByText('Pending')).toBeInTheDocument()
    expect(within(budget).getByText('Finance')).toBeInTheDocument()
    expect(within(budget).queryByText('Validated')).toBeNull()
    const details = screen.getByRole('heading', { name: 'Details', level: 2 }).parentElement as HTMLElement
    expect(within(details).getByText('Validated')).toBeInTheDocument()
    expect(within(details).getByText('Validated before the application record')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Renews CRT-1' })).toHaveAttribute('href', '/employee/certifications/CRT-1')
    expect(screen.getByRole('link', { name: 'Renewed by CRT-9' })).toHaveAttribute('href', '/employee/certifications/CRT-9')
  })

  it('lists the budget request and the renewal links in the table', async () => {
    await renderWithProviders(<Certifications />, { role: 'Employee', route: '/employee/certifications' })
    const row = (await screen.findByRole('link', { name: 'REQ-7' }, { timeout: 3000 })).closest('tr') as HTMLElement
    expect(within(row).getByText('Pending · Finance')).toBeInTheDocument()
    expect(within(row).getByText('Renews CRT-1')).toBeInTheDocument()
    expect(within(row).getByText('Renewed by CRT-9')).toBeInTheDocument()
  })
})
