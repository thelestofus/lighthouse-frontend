import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'

const stored = { id: 'C00001', title: 'Alpha', description: 'Old text', provider: 'IFCAM', providerContentId: 'P1', category: 'Strategic', durationHours: 2, costEur: 0, active: true, url: 'https://x.invalid/1', version: 0 }

let current: typeof stored
let putReply: (body: Record<string, unknown>) => Response
let puts: Record<string, unknown>[]
let gets: number

function problem(status: number, type: string): Response {
  return new Response(JSON.stringify({ type: `https://lighthouse.local/problems/${type}`, title: 'Conflict', status }), { status, headers: { 'Content-Type': 'application/problem+json' } })
}

beforeEach(() => {
  current = stored
  puts = []
  gets = 0
  putReply = (body) => {
    current = { ...current, description: String(body.description), version: current.version + 1 }
    return Response.json(current)
  }
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string, init?: RequestInit) => {
      if (path.endsWith('/usage')) return Promise.resolve(Response.json({ requests: 2, voluntary: 0, mandatory: 0, recommended: 0, paths: ['Analyst path'] }))
      if (path.startsWith('/api/compliance/courses/C00001/records?')) return Promise.resolve(Response.json({ obligations: null, piforCodes: [], importedVoluntary: 0, activity: [{ provider: 'IFCAM', records: 3, completed: 1 }] }))
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>
        puts.push(body)
        return Promise.resolve(putReply(body))
      }
      if (path.startsWith('/api/learning/catalog?')) return Promise.resolve(Response.json({ items: [current], totalPages: 1 }))
      if (path === '/api/learning/catalog/C00001') {
        gets += 1
        return Promise.resolve(Response.json(current))
      }
      return Promise.resolve(new Response('{}', { status: 404 }))
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openEditor() {
  const user = userEvent.setup()
  await renderWithProviders(
    <Routes>
      <Route path="/training/catalogue/:courseId" element={<CourseDetail />} />
    </Routes>,
    { role: 'Training', route: '/training/catalogue/C00001' },
  )
  expect(await screen.findByText('Old text')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  const dialog = await screen.findByRole('dialog', { name: 'Edit the description' })
  return { user, dialog }
}

describe('Training course description in api mode', () => {
  it('shows live requests, paths and activity independently of calculated obligations', async () => {
    await renderWithProviders(<Routes><Route path="/training/catalogue/:courseId" element={<CourseDetail />} /></Routes>, { role: 'Training', route: '/training/catalogue/C00001' })
    expect(await screen.findByText('Analyst path')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('No calculation yet')).toBeInTheDocument()
    expect(screen.getByText('Records: 3 · Completed: 1')).toBeInTheDocument()
  })

  it('saves through PUT with the full course command and the version, reloads and shows the saved text on reopening', async () => {
    const { user, dialog } = await openEditor()
    const field = within(dialog).getByLabelText('Description')
    await user.clear(field)
    await user.type(field, 'New text')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await within(dialog).findByText('Description saved')).toBeInTheDocument()
    expect(puts).toEqual([
      { courseId: 'C00001', title: 'Alpha', description: 'New text', provider: 'IFCAM', providerContentId: 'P1', category: 'Strategic', durationHours: 2, costEur: 0, active: true, externalUrl: 'https://x.invalid/1', expectedVersion: 0 },
    ])
    await user.click(within(dialog).getAllByRole('button', { name: 'Close' })[1])
    expect(gets).toBeGreaterThan(1)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    expect(await screen.findByLabelText('Description')).toHaveValue('New text')
  })

  it('shows the changed-course message and reloads on a state-changed conflict', async () => {
    putReply = () => problem(409, 'state-changed')
    const { user, dialog } = await openEditor()
    const before = gets
    await user.type(within(dialog).getByLabelText('Description'), ' more')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await within(dialog).findByText('The course changed since you opened it. Reload the page to see its current version.')).toBeInTheDocument()
    expect(gets).toBeGreaterThan(before)
    expect(within(dialog).queryByText('Description saved')).toBeNull()
  })
})
