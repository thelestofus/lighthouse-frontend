import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import team from '../../services/fixtures/manager/team.json'
import { renderWithProviders } from '../../test/render'
import PersonDetail from './PersonDetail'

const page = (
  <Routes>
    <Route path="/manager/team/:personId" element={<PersonDetail />} />
  </Routes>
)

const OUTSIDE_ID = 'diogo.iglesias.00461'
const fetchMock = vi.fn<typeof fetch>()

function reply(url: string): Response {
  if (url === '/api/compliance/team') return Response.json(team)
  return new Response(JSON.stringify({ title: 'Not Found', status: 404 }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((url) => Promise.resolve(reply(String(url))))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('PersonDetail for someone outside the team in api mode', () => {
  it('shows a neutral state and never the name or any attribute taken from the id', async () => {
    await renderWithProviders(page, { role: 'Manager', route: `/manager/team/${OUTSIDE_ID}` })
    expect(await screen.findByRole('heading', { name: 'Person not found or not in your team' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText(/Diogo|Iglesias/)).toBeNull()
    expect(screen.queryByText(OUTSIDE_ID)).toBeNull()
    expect(document.title).not.toMatch(/Diogo|Iglesias/)
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toContain('/api/compliance/team')
    const paths = fetchMock.mock.calls.map(([url]) => String(url))
    expect(paths.some((path) => path.includes(OUTSIDE_ID) && !path.startsWith('/api/compliance/team/'))).toBe(false)
  })
})
