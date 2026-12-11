import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Approvals from './Approvals'

describe('Training Approvals', () => {
  it('shows the waiting requests first and switches to all requests', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Approvals />, { role: 'Training', route: '/training/approvals' })
    expect(await screen.findByRole('heading', { name: 'Approvals' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('20 requests wait for Training since 21/11/2026. The 10 paid ones then go to Finance.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Waiting for Training/ })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: /All requests/ })).toHaveTextContent('100')
    expect(screen.getByText('Showing 1–10 of 20')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Review R010' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /All requests/ }))
    expect(screen.getByText('Showing 1–10 of 100')).toBeInTheDocument()
    const first = screen.getAllByRole('row')[1]
    expect(first && within(first).getByText('R001')).toBeInTheDocument()
    expect(first && within(first).getByText('Closed 22/11/2026')).toBeInTheDocument()
  })
})
