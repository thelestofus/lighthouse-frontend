import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { approvalsPage, certificationRequest } from '../../test/certificationRequest'
import { renderWithProviders } from '../../test/render'
import Approvals from './Approvals'
import ApprovalDetail from './ApprovalDetail'

const request = certificationRequest('MANAGER')
const team = { manager: 'Adriana Ramos', referenceDate: '2026-12-12', summary: { totalOverdueHours: 0, obligationsWithoutDuration: 0 }, rows: [] }

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path.includes('/api/compliance/team')) return json(team)
      if (path.includes('/api/learning/approvals')) return json(approvalsPage(request, new URL(path, 'http://x').searchParams.get('state')))
      return json(request)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Manager approvals of a certification request', () => {
  it('lists the certification instead of a course, with the unchanged amount', async () => {
    await renderWithProviders(<Approvals />, { role: 'Manager', route: '/manager/approvals' })
    const row = (await screen.findByText('Certification: Cloud Architect Professional', undefined, { timeout: 3000 })).closest('tr') as HTMLElement
    expect(within(row).getByText('REQ-CERT1')).toBeInTheDocument()
    expect(within(row).getByText(/450/)).toBeInTheDocument()
    expect(within(row).getByText('Waiting for you')).toBeInTheDocument()
  })

  it('shows the certification in the detail header and facts', async () => {
    await renderWithProviders(
      <Routes>
        <Route path="/manager/approvals/:requestId" element={<ApprovalDetail />} />
      </Routes>,
      { role: 'Manager', route: '/manager/approvals/REQ-CERT1' },
    )
    expect(await screen.findByRole('heading', { name: 'Certification: Cloud Architect Professional', level: 1 }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('CRT-77 · Cloud Architect Professional')).toBeInTheDocument()
    expect(screen.queryByText('Course')).toBeNull()
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })
})
