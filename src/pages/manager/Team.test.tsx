import { screen, waitFor, within } from '@testing-library/react'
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

  it('offers no link to look for people outside the team', async () => {
    await renderWithProviders(<Team />, { role: 'Manager', route: '/manager/team' })
    await waitFor(() => expect(screen.getByText('Duarte Azevedo')).toBeInTheDocument(), { timeout: 3000 })
    expect(screen.queryByRole('link', { name: 'Looking for someone else?' })).toBeNull()
  })

  it('offers no reminder to several people, only recommend and assign for the selection', async () => {
    await renderWithProviders(<Team />, { role: 'Manager', route: '/manager/team' })
    await waitFor(() => expect(screen.getByText('Duarte Azevedo')).toBeInTheDocument(), { timeout: 3000 })
    expect(screen.queryByRole('button', { name: /^Remind the \d+ fastest$/ })).toBeNull()
    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0])
    const bulk = screen.getByRole('region', { name: 'Actions for the selected people' })
    expect(within(bulk).getByText('1 person selected')).toBeInTheDocument()
    expect(within(bulk).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Recommend to selected people', 'Assign mandatory to selected people', 'Clear selection'])
  })
})
