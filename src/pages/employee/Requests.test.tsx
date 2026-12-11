import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Requests from './Requests'

describe('Requests', () => {
  it('lists the request in progress and in the table', async () => {
    await renderWithProviders(<Requests />, { role: 'Employee', route: '/employee/requests' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Requests' })).toBeInTheDocument()
    expect(screen.getByText('1 request, waiting for Training. Adriana Ramos approved it on 21/11/2026.')).toBeInTheDocument()
    expect(screen.getByText('In progress · R055 · sent 20/11/2026')).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Your requests' })
    expect(within(table).getByText('20/11/2026')).toBeInTheDocument()
  })

  it('validates and sends a new request', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Requests />, { role: 'Employee', route: '/employee/requests' })
    await user.click(await screen.findByRole('button', { name: 'New request' }))
    const dialog = await screen.findByRole('dialog', { name: 'New request' })
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(within(dialog).getByText('Choose a course or type a certification name.')).toBeInTheDocument()
    await user.type(within(dialog).getByRole('combobox'), '30 Practical AI Tips')
    await user.type(within(dialog).getByLabelText('Cost in EUR'), '0')
    await user.type(within(dialog).getByLabelText('Duration in hours'), '2')
    await user.type(within(dialog).getByLabelText('Cost centre'), 'CC-100')
    await user.type(within(dialog).getByLabelText('Justification'), 'I need it for my project')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(await within(dialog).findByText('Request sent to Adriana Ramos.')).toBeInTheDocument()
  })
})
