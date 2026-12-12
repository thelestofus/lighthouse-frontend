import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestInsight } from '../../services/insights'
import { renderWithProviders } from '../../test/render'
import EmployeeCourseDetail from '../employee/CourseDetail'
import CourseDetail from './CourseDetail'

vi.mock('../../services/insights', () => ({ requestInsight: vi.fn() }))

const base = { id: 'C00001', title: 'Alpha', description: null as string | null, provider: 'IFCAM', providerContentId: 'P1', category: 'Strategic', durationHours: 2, costEur: 0, active: true, url: 'https://x.invalid/1', version: 0 }

let current: typeof base
let puts: Record<string, unknown>[]

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  puts = []
  vi.mocked(requestInsight).mockReset()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string, init?: RequestInit) => {
      if (path.endsWith('/usage')) return Promise.resolve(json({ requests: 0, voluntary: 0, mandatory: 0, recommended: 0, paths: [] }))
      if (path.startsWith('/api/compliance/courses/')) return Promise.resolve(json({ obligations: null, piforCodes: ['SI-01'], importedVoluntary: 0, activity: [] }))
      if (path === '/api/compliance/me/obligations') return Promise.resolve(json({ todo: [], completed: [] }))
      if (path.startsWith('/api/learning/assignments/mine?')) return Promise.resolve(json({ items: [], totalPages: 1 }))
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>
        puts.push(body)
        current = { ...current, description: String(body.description), version: current.version + 1 }
        return Promise.resolve(json(current))
      }
      if (path === `/api/learning/catalog/${current.id}`) return Promise.resolve(json(current))
      return Promise.resolve(json({ status: 404 }, 404))
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openTraining() {
  await renderWithProviders(
    <Routes>
      <Route path="/training/catalogue/:courseId" element={<CourseDetail />} />
    </Routes>,
    { role: 'Training', route: `/training/catalogue/${current.id}` },
  )
}

async function openEmployee() {
  await renderWithProviders(
    <Routes>
      <Route path="/employee/catalogue/:courseId" element={<EmployeeCourseDetail />} />
    </Routes>,
    { role: 'Employee', route: `/employee/catalogue/${current.id}` },
  )
}

describe('Generated course description in api mode', () => {
  it('lets Training approve the generated text, which saves it as the course description', async () => {
    current = { ...base, title: 'Alpha budgets' }
    vi.mocked(requestInsight).mockResolvedValue({ description: 'A short course about project budgets.' })
    await openTraining()
    expect(await screen.findByText('A short course about project budgets.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Generated, to review')).toBeInTheDocument()
    expect(requestInsight).toHaveBeenCalledWith(
      'course-description',
      { title: 'Alpha budgets', provider: 'IFCAM', category: 'Strategic', duration: '2 h', pifor: 'SI-01', sessions: [] },
      'en',
    )
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Approve text' }))
    const dialog = await screen.findByRole('dialog', { name: 'Approve the description?' })
    await user.click(within(dialog).getByRole('button', { name: 'Approve' }))
    expect(await within(dialog).findByText('Description approved')).toBeInTheDocument()
    expect(puts).toHaveLength(1)
    expect(puts[0]).toMatchObject({ description: 'A short course about project budgets.' })
  })

  it('shows that there is no description when the generation fails', async () => {
    current = { ...base, title: 'Alpha failing' }
    vi.mocked(requestInsight).mockRejectedValue(new Error('unavailable'))
    await openTraining()
    expect(await screen.findByText('No description. Employees see only the title and the facts.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Generated, to review')).toBeNull()
  })

  it('shows employees the generated text when the catalogue has none', async () => {
    current = { ...base, title: 'Alpha employees' }
    vi.mocked(requestInsight).mockResolvedValue({ description: 'Learn how to plan a project budget.' })
    await openEmployee()
    expect(await screen.findByText('Learn how to plan a project budget.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Generated, to review')).toBeInTheDocument()
  })

  it('shows employees the catalogue description without asking the AI', async () => {
    current = { ...base, title: 'Alpha described', description: 'Written by Training.' }
    await openEmployee()
    expect(await screen.findByText('Written by Training.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Generated, to review')).toBeNull()
    expect(requestInsight).not.toHaveBeenCalled()
  })
})
