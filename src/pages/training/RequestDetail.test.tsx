import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import RequestDetail from './RequestDetail'

function renderDetail(requestId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/training/approvals/:requestId" element={<RequestDetail />} />
    </Routes>,
    { role: 'Training', route: `/training/approvals/${requestId}` },
  )
}

describe('Training RequestDetail', () => {
  it('shows R010 and rejects it with a reason', async () => {
    const user = userEvent.setup()
    await renderDetail('R010')
    expect(await screen.findByRole('heading', { name: 'Ethique professionnelle et déontologie / Ethics and professional conduct' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('R010 · Joao Barros · 150 EUR · sent 20/11/2026')).toBeInTheDocument()
    expect(screen.getByText('You · waiting since 21/11/2026')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reject R010' }))
    await user.click(await screen.findByRole('button', { name: 'Reject request' }))
    expect(await screen.findByText('Write a reason. Joao Barros sees it.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Catalogue price 0 EUR' }))
    await user.click(screen.getByRole('button', { name: 'Reject request' }))
    expect(await screen.findByText('Rejected by Training on 10/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Reason: The course costs 0 EUR in the catalogue.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to approvals' })).toBeInTheDocument()
  })

  it('opens the evidence behind a brief value', async () => {
    const user = userEvent.setup()
    await renderDetail('R010')
    await user.click(await screen.findByRole('button', { name: '03/08/2021' }, { timeout: 3000 }))
    expect(await screen.findByText('20261118_Extract_IFCAM - Copia.csv, row 2947')).toBeInTheDocument()
  })

  it('approves a free request without sending it to Finance', async () => {
    const user = userEvent.setup()
    await renderDetail('R005')
    await user.click(await screen.findByRole('button', { name: 'Approve R005' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByText(/Finance/)).not.toBeInTheDocument()
    expect(within(dialog).getByText('Approving R005 completes it, because the course is free. Antonio Almeida sees the result.')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }))
    expect(await screen.findByText('Approved by Training on 10/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Request R005 is fully approved, because the course is free. Antonio Almeida sees the result in Lighthouse.')).toBeInTheDocument()
    expect(screen.queryByText('Waiting for Finance')).not.toBeInTheDocument()
    expect(screen.queryByText('Approved by Training, sent to Finance')).not.toBeInTheDocument()
  })

  it('does not invent justification or HR facts for requests without a record', async () => {
    await renderDetail('R005')
    expect(await screen.findByText('R005 · Antonio Almeida · 0 EUR · sent 20/11/2026', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Synthetic professional development request')).not.toBeInTheDocument()
    expect(screen.queryByText(/The request file has no cost centre/)).not.toBeInTheDocument()
    expect(screen.queryByText('Cost centre')).not.toBeInTheDocument()
  })

  it('says when the request does not exist', async () => {
    await renderDetail('R999')
    expect(await screen.findByText('Request not found', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('No request has this ID.')).toBeInTheDocument()
  })

  it('links the business unit of the request', async () => {
    await renderDetail('R010')
    expect(await screen.findByRole('link', { name: 'Business Development' }, { timeout: 3000 })).toHaveAttribute('href', '/training/business-units/Business%20Development')
  })
})
