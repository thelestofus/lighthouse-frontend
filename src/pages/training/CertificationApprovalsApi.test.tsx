import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { approvalsPage, certificationRequest } from '../../test/certificationRequest'
import { renderWithProviders } from '../../test/render'
import Approvals from './Approvals'
import RequestDetail from './RequestDetail'

const request = certificationRequest('TRAINING')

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

describe('Training approvals of a certification request', () => {
  it('lists a link to the certification instead of the course', async () => {
    await renderWithProviders(<Approvals />, { role: 'Training', route: '/training/approvals' })
    const link = await screen.findByRole('link', { name: 'Certification: Cloud Architect Professional' }, { timeout: 3000 })
    expect(link).toHaveAttribute('href', '/training/certifications/CRT-77')
    expect(within(link.closest('tr') as HTMLElement).getByText(/450/)).toBeInTheDocument()
  })

  it('shows the certification in the detail header and links to it', async () => {
    await renderWithProviders(
      <Routes>
        <Route path="/training/approvals/:requestId" element={<RequestDetail />} />
      </Routes>,
      { role: 'Training', route: '/training/approvals/REQ-CERT1' },
    )
    expect(await screen.findByRole('heading', { name: 'Certification: Cloud Architect Professional', level: 1 }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Certification: Cloud Architect Professional' })).toHaveAttribute('href', '/training/certifications/CRT-77')
  })

  it('links the business unit of the request', async () => {
    await renderWithProviders(
      <Routes>
        <Route path="/training/approvals/:requestId" element={<RequestDetail />} />
      </Routes>,
      { role: 'Training', route: '/training/approvals/REQ-CERT1' },
    )
    expect(await screen.findByRole('link', { name: 'LCL' }, { timeout: 3000 })).toHaveAttribute('href', '/training/business-units/LCL')
  })
})
