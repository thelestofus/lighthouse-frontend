import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import ApprovalDetail from './ApprovalDetail'

const page = (
  <Routes>
    <Route path="/manager/approvals/:requestId" element={<ApprovalDetail />} />
  </Routes>
)

describe('ApprovalDetail', () => {
  it('rejects only with a reason and then shows the decision', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/R088' })
    await waitFor(() => expect(screen.getByText('R088 · Vasco Henriques · 150 EUR · sent 20/11/2026')).toBeInTheDocument(), { timeout: 3000 })
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Reject request' }))
    expect(await screen.findByText('Write a reason. Vasco Henriques sees it.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'The course is free in the catalogue.' }))
    await userEvent.click(screen.getByRole('button', { name: 'Reject request' }))
    expect(await screen.findByText('You rejected on 10/12/2026')).toBeInTheDocument()
    expect(screen.getByText('R088 rejected. Vasco Henriques is notified.')).toBeInTheDocument()
  })

  it('shows only the list data for a request without detail record', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/R005' })
    expect(await screen.findByText('No further details are available for this request.', undefined, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
  })

  it('explains why a pending request without a brief cannot be decided here', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/R101' })
    expect(await screen.findByText('The decision is not available for this request: its approval brief is not in the demo data.', undefined, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
  })
})
