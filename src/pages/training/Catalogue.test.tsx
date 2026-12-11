import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Catalogue from './Catalogue'

async function renderCatalogue() {
  await renderWithProviders(<Catalogue />, { role: 'Training', route: '/training/catalogue' })
  await screen.findByRole('heading', { level: 1, name: 'Catalogue' })
}

describe('Training catalogue', () => {
  it('states the catalogue health and shows the first ten courses', async () => {
    await renderCatalogue()
    expect(screen.getByText(/385 courses, all active\./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '286' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 385')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit SI MOOC SECURITY - PASS' })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(11)
  })

  it('filters the table to the courses without duration from the panel', async () => {
    const user = userEvent.setup()
    await renderCatalogue()
    await user.click(screen.getByRole('button', { name: '286' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByRole('heading', { name: 'Courses without duration' })).toBeInTheDocument()
    expect(within(panel).getByText('286 courses')).toBeInTheDocument()
    await user.click(within(panel).getByRole('button', { name: 'Show these courses' }))
    expect(await screen.findByText('Showing 1–10 of 286')).toBeInTheDocument()
  })

  it('searches without accents and changes the page size', async () => {
    const user = userEvent.setup()
    await renderCatalogue()
    await user.type(screen.getByRole('combobox', { name: 'Search by title or ID' }), 'reglement general')
    expect(await screen.findByRole('link', { name: 'Règlement général de protection des données (RGPD)' })).toBeInTheDocument()
    await user.clear(screen.getByRole('combobox', { name: 'Search by title or ID' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '25')
    expect(await screen.findByText('Showing 1–25 of 385')).toBeInTheDocument()
  })
})
