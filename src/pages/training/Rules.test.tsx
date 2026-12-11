import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Rules from './Rules'

describe('Rules', () => {
  it('previews the 15/12/2026 reference date with the five parameters', async () => {
    await renderWithProviders(<Rules />, { role: 'Training', route: '/training/rules' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Rules and parameters' })).toBeInTheDocument()
    expect(screen.getByText('15/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Compared with 10/12/2026')).toBeInTheDocument()
    expect(screen.getByText('8 people move from Compliant to At Risk. The employee rate stays 4.18%.')).toBeInTheDocument()
    expect(screen.getByLabelText('Short or long course boundary')).toHaveValue('20')
    expect(screen.getByLabelText('Notifications')).toHaveValue('When a status changes')
  })

  it('moves to 16/12/2026 and lists who becomes Non-Compliant', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Rules />, { role: 'Training', route: '/training/rules' })
    await user.click(await screen.findByRole('button', { name: 'Later date' }))
    expect(screen.getByRole('button', { name: 'Later date' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '31 obligations' })).toBeInTheDocument()
    expect(screen.getByText('Adriana Esteves')).toBeInTheDocument()
    expect(screen.getByText('and 25 more')).toBeInTheDocument()
  })

  it('saves a changed value after confirming the listed changes', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Rules />, { role: 'Training', route: '/training/rules' })
    const input = await screen.findByLabelText('Certification window')
    await user.clear(input)
    await user.type(input, '45')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const dialog = await screen.findByRole('dialog', { name: 'Save these changes?' })
    expect(within(dialog).getByText('Reference date')).toBeInTheDocument()
    expect(within(dialog).getByText('10/12/2026 → 15/12/2026')).toBeInTheDocument()
    expect(within(dialog).getByText('60 days → 45 days')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Saved. The new values apply to the next calculation.')).toBeInTheDocument()
  })

  it('rejects values that are not whole numbers', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Rules />, { role: 'Training', route: '/training/rules' })
    const input = await screen.findByLabelText('Warning window, short courses')
    await user.clear(input)
    await user.type(input, '1.5')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Use whole numbers for the five parameters.')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('restores the defaults and the 10/12/2026 reference date', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Rules />, { role: 'Training', route: '/training/rules' })
    const input = await screen.findByLabelText('Certification window')
    await user.clear(input)
    await user.type(input, '45')
    await user.click(screen.getByRole('button', { name: 'Restore defaults' }))
    const dialog = await screen.findByRole('dialog', { name: 'Restore the defaults?' })
    expect(within(dialog).getByText('45 days → 60 days')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Restore defaults' }))
    expect(await screen.findByText('Defaults restored. The numbers match the baseline again.')).toBeInTheDocument()
    expect(screen.getByLabelText('Certification window')).toHaveValue('60')
    expect(screen.getByText('10/12/2026')).toBeInTheDocument()
  })
})
