import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Approvals from './Approvals'

describe('Approvals', () => {
  it('opens on the requests that wait for the manager and switches tabs', async () => {
    await renderWithProviders(<Approvals />, { role: 'Manager', route: '/manager/approvals' })
    await waitFor(() => expect(screen.getByText(/2 requests wait for you, the oldest since 20\/11\/2026\. 7 more/)).toBeInTheDocument(), { timeout: 3000 })
    expect(screen.getByText('Showing 1–2 of 2')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^Decided/ }))
    expect(screen.getByText('Showing 1–7 of 7')).toBeInTheDocument()
    expect(screen.getAllByText('Manager approved 21/11/2026')[0]).toBeInTheDocument()
  })

  it('opens the quote attached to R088', async () => {
    await renderWithProviders(<Approvals />, { role: 'Manager', route: '/manager/approvals' })
    await waitFor(() => expect(screen.getByRole('button', { name: 'View quote-R088.pdf' })).toBeInTheDocument(), { timeout: 3000 })
    await userEvent.click(screen.getByRole('button', { name: 'View quote-R088.pdf' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('requested by')).toBeInTheDocument()
    expect(within(dialog).getByText('150 EUR')).toBeInTheDocument()
  })
})
