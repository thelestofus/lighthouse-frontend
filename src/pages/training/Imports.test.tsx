import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Imports from './Imports'

describe('Imports', () => {
  it('states the file counts and lists the first page of files and diagnostics', async () => {
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    expect(await screen.findByRole('heading', { level: 1, name: '15 files loaded, 33 rows need a person' })).toBeInTheDocument()
    expect(screen.getByText(/^Showing 1.8 of 15$/)).toBeInTheDocument()
    expect(screen.getByText('3,837')).toBeInTheDocument()
    expect(screen.getByText('0 new, 3,870 skipped')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Diagnostics 19' }))
    expect(await screen.findByText(/^Showing 1.8 of 19$/)).toBeInTheDocument()
  })

  it('opens a file and leads to the unresolved people panel', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: 'IFCAM activity extract' }))
    const dialog = await screen.findByRole('dialog', { name: 'IFCAM activity extract' })
    expect(within(dialog).getByText('33 unmatched rows')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'See the unresolved rows' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByRole('heading', { name: 'Unresolved people' })).toBeInTheDocument()
    expect(within(panel).getByText('33 rows')).toBeInTheDocument()
  })

  it('opens a diagnostic with its rule and next step', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: 'Diagnostics 19' }))
    await user.click((await screen.findAllByRole('button', { name: 'Ambiguous number' }))[0])
    const dialog = await screen.findByRole('dialog', { name: 'Ambiguous number' })
    expect(within(dialog).getByText('Rule applied')).toBeInTheDocument()
    expect(within(dialog).getByText('Time spent (min): 1,249')).toBeInTheDocument()
  })

  it('finishes an import without adding rows', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: 'Import files' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import files' })
    await user.click(within(dialog).getByRole('button', { name: 'Start import' }))
    expect(within(dialog).getByText('Import finished')).toBeInTheDocument()
    expect(within(dialog).getByText(/Nothing new was added/)).toBeInTheDocument()
  })
})
