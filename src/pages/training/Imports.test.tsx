import { fireEvent, screen, within } from '@testing-library/react'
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

  it('leads from the unresolved count to the unresolved people in Diagnostics', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: '33' }))
    expect(screen.getByRole('button', { name: 'Diagnostics 19' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByLabelText('Type')).toHaveValue('Unresolved person')
    expect(screen.getByText(/^Showing 1.6 of 6$/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Unresolved person' })).toHaveLength(6)
  })

  it('leads from the unresolved people panel to Diagnostics', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: 'IFCAM activity extract' }))
    const dialog = await screen.findByRole('dialog', { name: 'IFCAM activity extract' })
    await user.click(within(dialog).getByRole('button', { name: 'See the unresolved rows' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    await user.click(within(panel).getByRole('button', { name: 'Show them in Diagnostics' }))
    expect(screen.getByLabelText('Type')).toHaveValue('Unresolved person')
    expect(screen.getByText(/^Showing 1.6 of 6$/)).toBeInTheDocument()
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

  it('lists the chosen files and forgets them when the dialog closes', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: 'Import files' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import files' })
    expect(within(dialog).getByRole('button', { name: 'Choose files' })).toBeInTheDocument()
    expect(within(dialog).queryByRole('list', { name: 'Files to import' })).not.toBeInTheDocument()
    const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')
    if (!input) throw new Error('file input missing')
    await user.upload(input, [new File(['a'], 'Certifications.csv', { type: 'text/csv' }), new File(['b'], 'Training_Approvals.xlsx')])
    const chosen = within(dialog).getByRole('list', { name: 'Files to import' })
    expect(within(chosen).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Certifications.csv', 'Training_Approvals.xlsx'])
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Import files' }))
    const reopened = await screen.findByRole('dialog', { name: 'Import files' })
    expect(within(reopened).queryByRole('list', { name: 'Files to import' })).not.toBeInTheDocument()
  })

  it('lists files dropped on the drop zone', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    await user.click(await screen.findByRole('button', { name: 'Import files' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import files' })
    fireEvent.drop(within(dialog).getByText('Drop the files here'), { dataTransfer: { files: [new File(['a'], 'Certifications.csv')] } })
    const chosen = within(dialog).getByRole('list', { name: 'Files to import' })
    expect(within(chosen).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Certifications.csv'])
  })
})
