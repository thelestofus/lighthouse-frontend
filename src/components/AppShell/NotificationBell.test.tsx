import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/notifications', async (original) => ({
  ...(await original<typeof import('../../services/notifications')>()),
  getUnreadCount: vi.fn(),
}))

import { getUnreadCount, NOTIFICATIONS_CHANGED } from '../../services/notifications'
import { renderWithProviders } from '../../test/render'
import { NotificationBell } from './NotificationBell'

const unread = vi.mocked(getUnreadCount)

afterEach(() => {
  unread.mockReset()
})

describe('NotificationBell', () => {
  it('shows the unread count and names it for screen readers', async () => {
    unread.mockResolvedValue(3)
    await renderWithProviders(<NotificationBell to="/employee/notifications" />)
    expect(await screen.findByRole('link', { name: 'Notifications, 3 unread' })).toHaveTextContent('3')
  })

  it('caps the badge at 9+ and hides it when nothing is unread', async () => {
    unread.mockResolvedValue(14)
    await renderWithProviders(<NotificationBell to="/employee/notifications" />)
    expect(await screen.findByRole('link', { name: 'Notifications, 14 unread' })).toHaveTextContent('9+')
    unread.mockResolvedValue(0)
    act(() => {
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))
    })
    expect(await screen.findByRole('link', { name: 'Notifications' })).toHaveTextContent('')
  })
})
