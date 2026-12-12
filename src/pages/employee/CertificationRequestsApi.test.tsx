import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import RequestDetail from './RequestDetail'
import Requests from './Requests'

const request = {
  id: 'REQ-CERT1',
  person: 'Adriana Esteves',
  courseId: null,
  course: null,
  certificationId: 'CRT-77',
  certificationName: 'Cloud Architect Professional',
  costEur: 450,
  paid: true,
  sent: '2026-12-10',
  justification: 'Needed for the new platform role',
  state: 'PENDING',
  stage: 'MANAGER',
  waitingSince: '2026-12-11T09:00:00Z',
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'now', actor: null, date: null },
    { role: 'TRAINING', status: 'locked', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [],
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path.includes('/requests/mine')) return json({ items: [request], page: 0, size: 100, totalItems: 1, totalPages: 1 })
      if (path.includes('/api/compliance/me/obligations')) return json({ todo: [], completed: [], evidence: [] })
      if (path.includes('/assignments/mine')) return json({ items: [], page: 0, size: 100, totalItems: 0, totalPages: 1 })
      if (path.includes('/catalog')) return json({ items: [], page: 0, size: 100, totalItems: 0, totalPages: 1 })
      return json(request)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Employee requests for a certification', () => {
  it('shows the certification name in the card and in the table', async () => {
    await renderWithProviders(<Requests />, { role: 'Employee', route: '/employee/requests' })
    const table = await screen.findByRole('table', { name: 'Your requests' }, { timeout: 3000 })
    expect(within(table).getByRole('link', { name: 'Certification: Cloud Architect Professional' })).toHaveAttribute('href', '/employee/requests/REQ-CERT1')
    expect(screen.getAllByText('Certification: Cloud Architect Professional')).toHaveLength(2)
  })

  it('shows the certification name in the detail with a link to the certificate', async () => {
    await renderWithProviders(
      <Routes>
        <Route path="/employee/requests/:requestId" element={<RequestDetail />} />
      </Routes>,
      { role: 'Employee', route: '/employee/requests/REQ-CERT1' },
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Certification: Cloud Architect Professional' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Certification: Cloud Architect Professional' })).toHaveAttribute('href', '/employee/certifications/CRT-77')
  })
})
