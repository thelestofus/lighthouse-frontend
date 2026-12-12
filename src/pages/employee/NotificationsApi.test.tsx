import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { renderWithProviders } from '../../test/render'
import Notifications from './Notifications'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json' } })
}

const items = [
  { id: 'n1', type: 'APPROVAL_PENDING', params: { requestId: 'REQ-1', courseId: 'C1', state: 'PENDING' }, sourceEventId: 'e1', createdAt: '2026-12-12T00:00:00Z', readAt: null },
  { id: 'n2', type: 'APPROVAL_PENDING', params: { requestId: 'REQ-2', courseId: 'C1', state: 'PENDING' }, sourceEventId: 'e2', createdAt: '2026-12-11T00:00:00Z', readAt: null },
]

function readCalls() {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/read'))
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((url) => Promise.resolve(String(url).endsWith('/read') ? json({}) : json({ items, page: 0, size: 100, totalItems: 2, totalPages: 1 })))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('Notifications in api mode', () => {
  it('lists the real notifications of a manager with links to the approvals', async () => {
    await renderWithProviders(<Notifications />, { role: 'Manager' })
    expect(await screen.findByText('2 unread. Shown in the app only. No email is sent.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Request REQ-1 waits for your decision' })).toHaveAttribute('href', '/manager/approvals/REQ-1')
  })

  it('marks one as read through the service', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Notifications />, { role: 'Manager' })
    await user.click(await screen.findByRole('button', { name: 'Mark as read: Request REQ-1 waits for your decision' }))
    expect(await screen.findByText('Marked as read.')).toBeInTheDocument()
    expect(readCalls().map(([url]) => url)).toEqual(['/api/learning/notifications/n1/read'])
  })

  it('marks all as read and shows a failure when one call fails', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation((url) => Promise.resolve(String(url).endsWith('/n2/read') ? json({ title: 'Error' }, 500) : String(url).endsWith('/read') ? json({}) : json({ items, page: 0, size: 100, totalItems: 2, totalPages: 1 })))
    await renderWithProviders(<Notifications />, { role: 'Manager' })
    await user.click(await screen.findByRole('button', { name: 'Mark all as read' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Mark all as read now' }))
    expect(await screen.findByText('Some notifications could not be marked as read. Try again.')).toBeInTheDocument()
    expect(screen.getByText('1 notification marked as read.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unread (1)' })).toBeInTheDocument()
  })
})
