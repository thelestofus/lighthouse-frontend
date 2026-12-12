import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import team from '../../services/fixtures/manager/team.json'
import { renderWithProviders } from '../../test/render'
import Team from './Team'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((url) => Promise.resolve(String(url).startsWith('/api/compliance/team') ? json(team) : json({ items: [], page: 0, size: 100, totalItems: 0, totalPages: 1 })))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('Team in api mode', () => {
  it('shows the team without reminder actions for several people', async () => {
    await renderWithProviders(<Team />, { role: 'Manager', route: '/manager/team' })
    await screen.findByText(/53 of 56 direct reports are Non-Compliant\./, undefined, { timeout: 3000 })
    expect(screen.queryByRole('button', { name: /^Remind the \d+ fastest$/ })).toBeNull()
    expect(screen.queryByText('Reminders to several people are not available yet. Open a person to remind them.')).toBeNull()
    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[0])
    expect(screen.queryByRole('button', { name: 'Remind selected people' })).toBeNull()
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/learning/reminders')).toBe(false)
  })
})
