import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import RequestDetail from './RequestDetail'

async function renderRequest(id: string) {
  await renderWithProviders(
    <Routes>
      <Route path="/finance/approvals/:requestId" element={<RequestDetail />} />
    </Routes>,
    { role: 'Finance', route: `/finance/approvals/${id}` },
  )
}

describe('Finance request detail', () => {
  it('shows the decided request with its steps, cost and budget line', async () => {
    await renderRequest('R006')
    expect(await screen.findByRole('heading', { level: 1, name: 'SI MOOC SECURITY - PASS' })).toBeInTheDocument()
    expect(screen.getByText('R006 · Hugo Almeida · 150 EUR · approved by Finance on 23/11/2026')).toBeInTheDocument()
    expect(screen.getByText('Approved by the Manager')).toBeInTheDocument()
    expect(screen.getByText('The request file has no cost centre.')).toBeInTheDocument()
    expect(screen.getByText('1 h 08 min')).toBeInTheDocument()
  })

  it('opens the catalogue price evidence', async () => {
    const user = userEvent.setup()
    await renderRequest('R006')
    await user.click(await screen.findByRole('button', { name: '0 EUR' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByText('CostEUR of C00006 in the catalogue. Request R006 asks 150 EUR.')).toBeInTheDocument()
    expect(within(panel).getByText(/Training_Catalogue\.csv, row 7, C00006/)).toBeInTheDocument()
  })

  it('says so when Finance never decided the request', async () => {
    await renderRequest('R999')
    expect(await screen.findByText('Request not found')).toBeInTheDocument()
  })
})
