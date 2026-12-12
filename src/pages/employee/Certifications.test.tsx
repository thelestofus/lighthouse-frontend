import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Certifications from './Certifications'

const LOAD = { timeout: 3000 }

describe('Certifications', () => {
  it('shows the attention card and the certificate table', async () => {
    await renderWithProviders(<Certifications />, { role: 'Employee' })
    expect(await screen.findByRole('heading', { name: 'Certifications', level: 1 }, LOAD)).toBeInTheDocument()
    expect(screen.getByText('Synthetic Professional Certificate expired 9 days ago')).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Your certificates' })
    expect(within(table).getByRole('link', { name: 'Synthetic Professional Certificate' })).toHaveAttribute('href', '/employee/certifications/CERT055')
    expect(within(table).getByText('01/12/2026')).toBeInTheDocument()
    expect(within(table).getByText('Pending validation')).toBeInTheDocument()
  })

  it('adds a certificate through the review step and confirms it', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Certifications />, { role: 'Employee' })
    await user.click(await screen.findByRole('button', { name: 'Add a certificate' }, LOAD))
    const dialog = await screen.findByRole('dialog', { name: 'Add a certificate' })
    await user.click(within(dialog).getByRole('button', { name: 'Choose a file' }))
    expect(within(dialog).getByDisplayValue('Example Institute')).toBeInTheDocument()
    expect(within(dialog).getByDisplayValue('2028-12-05')).toHaveAttribute('type', 'date')
    await user.clear(within(dialog).getByLabelText(/^Name/))
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(within(dialog).getByText('Enter the certificate name.')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText(/^Name/), 'Renewed certificate')
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(within(dialog).getByText('Sent to Training for validation.')).toBeInTheDocument()
    await user.click(within(dialog).getByText('Close', { selector: 'button' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
