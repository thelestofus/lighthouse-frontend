import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Notifications from './Notifications'

describe('Notifications', () => {
  it('shows the unread count and marks everything as read after confirming', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Notifications />, { role: 'Employee' })
    expect(await screen.findByText('4 unread. Shown in the app only. No email is sent.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All (8)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unread (4)' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Mark all as read' }))
    const dialog = await screen.findByRole('dialog', { name: 'Mark 4 notifications as read?' })
    await user.click(within(dialog).getByRole('button', { name: 'Mark all as read now' }))
    expect(await screen.findByText('4 notifications marked as read.')).toBeInTheDocument()
    expect(screen.getByText('All read. Shown in the app only. No email is sent.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unread (0)' })).toBeInTheDocument()
  })
})
