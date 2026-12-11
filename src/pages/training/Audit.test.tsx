import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Audit from './Audit'

describe('Audit', () => {
  it('lists the newest entries first with their actors and changes', async () => {
    await renderWithProviders(<Audit />, { role: 'Training', route: '/training/audit' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Audit trail' })).toBeInTheDocument()
    const rows = screen.getAllByRole('row')
    expect(within(rows[1]).getByText('11/12/2026 10:42')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Adriana Ramos')).toBeInTheDocument()
    expect(within(rows[1]).getByText('8 direct reports')).toBeInTheDocument()
    expect(screen.getByText(/^Showing 1.10 of 30$/)).toBeInTheDocument()
  })

  it('opens an entry with the before and after values', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Audit />, { role: 'Training', route: '/training/audit' })
    await user.click(await screen.findByRole('button', { name: 'Reminder sent to the team' }))
    const dialog = await screen.findByRole('dialog', { name: 'Reminder sent to the team' })
    expect(within(dialog).getByText('Before')).toBeInTheDocument()
    expect(within(dialog).getByText('Recorded with the person who acted.')).toBeInTheDocument()
  })

  it('exports the filtered entries as CSV', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Audit />, { role: 'Training', route: '/training/audit' })
    await user.selectOptions(await screen.findByLabelText('Actor role'), 'Manager')
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))
    const dialog = await screen.findByRole('dialog', { name: 'Export the audit trail as CSV' })
    expect(within(dialog).getByText('8 entries')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(within(dialog).getByText('Audit trail CSV downloaded.')).toBeInTheDocument()
  })
})
