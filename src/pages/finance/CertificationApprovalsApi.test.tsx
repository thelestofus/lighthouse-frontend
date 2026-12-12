import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { approvalsPage, certificationRequest } from '../../test/certificationRequest'
import { renderWithProviders } from '../../test/render'
import Approvals from './Approvals'
import RequestDetail from './RequestDetail'

const request = certificationRequest('FINANCE')

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => (path.includes('/api/learning/approvals') ? json(approvalsPage(request, new URL(path, 'http://x').searchParams.get('state'))) : json(request))),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Finance approvals of a certification request', () => {
  it('lists the certification as plain text with the unchanged amount', async () => {
    await renderWithProviders(<Approvals />, { role: 'Finance', route: '/finance/approvals' })
    const cell = await screen.findByText('Certification: Cloud Architect Professional', undefined, { timeout: 3000 })
    expect(screen.queryByRole('link', { name: 'Certification: Cloud Architect Professional' })).toBeNull()
    expect(within(cell.closest('tr') as HTMLElement).getByText(/450/)).toBeInTheDocument()
  })

  it('shows the certification in the detail header', async () => {
    await renderWithProviders(
      <Routes>
        <Route path="/finance/approvals/:requestId" element={<RequestDetail />} />
      </Routes>,
      { role: 'Finance', route: '/finance/approvals/REQ-CERT1' },
    )
    expect(await screen.findByRole('heading', { name: 'Certification: Cloud Architect Professional', level: 1 }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })
})
