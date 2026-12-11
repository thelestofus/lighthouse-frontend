import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Team from './Team'

describe('Team', () => {
  it('shows the counts of the heading and filters by state chip', async () => {
    await renderWithProviders(<Team />, { role: 'Manager', route: '/manager/team' })
    await waitFor(() => expect(screen.getByText(/53 of 56 direct reports are Non-Compliant\./)).toBeInTheDocument(), { timeout: 3000 })
    expect(screen.getByText('Showing 1–10 of 56')).toBeInTheDocument()
    expect(screen.getByText('Duarte Azevedo')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^1\s*At Risk$/ }))
    expect(screen.getByText('Showing 1–1 of 1')).toBeInTheDocument()
    expect(screen.getByText('Diana Ferreira')).toBeInTheDocument()
  })

  it('sends a reminder to the selected people and shows the toast', async () => {
    await renderWithProviders(<Team />, { role: 'Manager', route: '/manager/team' })
    await waitFor(() => expect(screen.getByText('Duarte Azevedo')).toBeInTheDocument(), { timeout: 3000 })
    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0])
    expect(screen.getByText('1 person selected')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remind selected people' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Send reminder' }))
    expect(await screen.findByText('Reminder sent to Duarte Azevedo. Recorded in the audit trail.')).toBeInTheDocument()
  })
})
