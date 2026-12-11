import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Catalogue from './Catalogue'

const LOAD = { timeout: 3000 }

describe('Catalogue', () => {
  it('shows the first page of the catalogue with the pager', async () => {
    await renderWithProviders(<Catalogue />, { role: 'Employee' })
    expect(await screen.findByRole('heading', { name: 'Catalogue', level: 1 }, LOAD)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '385 courses', level: 2 })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12)
    expect(screen.getByText('Showing 1–12 of 385')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /30 Practical AI Tips/ })).toHaveAttribute('href', '/employee/catalogue/C00064')
  })

  it('narrows the list by search and lets the employee pick a suggestion', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee' })
    const search = await screen.findByRole('combobox', { name: 'Search the catalogue' }, LOAD)
    await user.type(search, 'agentic')
    const options = within(screen.getByRole('listbox', { name: 'Matching course titles' })).getAllByRole('option')
    expect(options.length).toBeGreaterThan(0)
    await user.click(within(options[0]!).getByRole('button'))
    expect(screen.getByRole('heading', { name: '1 course matches', level: 2 })).toBeInTheDocument()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('goes to the next page and shows the empty state when nothing matches', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee' })
    await user.click(await screen.findByRole('button', { name: 'Next page' }, LOAD))
    expect(screen.getByText('Showing 13–24 of 385')).toBeInTheDocument()
    await user.type(screen.getByRole('combobox', { name: 'Search the catalogue' }), 'zzzzqqq')
    expect(screen.getByText('No course matches')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
    expect(screen.getByText('Showing 1–12 of 385')).toBeInTheDocument()
  })
})
