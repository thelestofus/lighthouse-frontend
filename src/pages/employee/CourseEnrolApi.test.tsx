import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'

const free = { id: 'C00001', title: 'Free course', provider: 'IFCAM', providerContentId: null, category: null, durationHours: 1, costEur: 0, active: true, url: null, version: 0, description: null }
const paid = { ...free, id: 'C00002', title: 'Paid course', costEur: 50 }

function json(body: unknown, status = 200, type = 'application/json'): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}

let assignments: unknown[]
let obligations: { todo: unknown[]; completed: unknown[] }
let enrol: () => Promise<Response>
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  assignments = []
  obligations = { todo: [], completed: [] }
  enrol = () => Promise.resolve(json({}, 201))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  fetchMock = vi.fn((path: string, init?: RequestInit) => {
    if (init?.method === 'POST') return enrol()
    if (path === '/api/compliance/me/obligations') return Promise.resolve(json(obligations))
    if (path.startsWith('/api/learning/assignments/mine?')) return Promise.resolve(json({ items: assignments, totalPages: 1 }))
    const found = [free, paid].find((course) => path.endsWith(course.id))
    return Promise.resolve(found ? json(found) : json({ status: 404 }, 404, 'application/problem+json'))
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function open(courseId: string) {
  const user = userEvent.setup()
  await renderWithProviders(
    <Routes>
      <Route path="/employee/catalogue/:courseId" element={<CourseDetail />} />
    </Routes>,
    { role: 'Employee', route: `/employee/catalogue/${courseId}` },
  )
  return user
}

function posts() {
  return fetchMock.mock.calls.filter(([path, init]) => (init as RequestInit | undefined)?.method === 'POST' && !String(path).startsWith('/api/learning/insights/'))
}

describe('Voluntary enrolment on the course detail', () => {
  it('enrols once on a double click, re-reads the assignments and keeps the enrolled state', async () => {
    let finish: (response: Response) => void = () => undefined
    enrol = () => new Promise((resolve) => (finish = resolve))
    const user = await open(free.id)
    const button = await screen.findByRole('button', { name: 'Enrol in this course' })
    expect(screen.queryByRole('button', { name: 'Request this course' })).not.toBeInTheDocument()
    await user.dblClick(button)
    expect(screen.getByRole('button', { name: 'Enrol in this course' })).toBeDisabled()
    assignments.push({ courseId: free.id, type: 'VOLUNTARY', state: 'ACCEPTED' })
    finish(json({}, 201))
    expect(await screen.findByText('Enrolled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enrol in this course' })).not.toBeInTheDocument()
    expect(posts()).toHaveLength(1)
    expect(posts()[0][0]).toBe('/api/learning/enrolments')
    expect(JSON.parse(String((posts()[0][1] as RequestInit).body))).toEqual({ courseId: free.id })
  })

  it('shows the enrolled state after a reload without posting again', async () => {
    assignments.push({ courseId: free.id, type: 'VOLUNTARY', state: 'ACCEPTED' })
    await open(free.id)
    expect(await screen.findByText('Enrolled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enrol in this course' })).not.toBeInTheDocument()
    expect(posts()).toHaveLength(0)
  })

  it.each([
    ['course-not-free', 'This course is not free. Send a request instead.'],
    ['course-not-available', 'This course is no longer available.'],
    ['course-mandatory', 'This course is mandatory for you, so you cannot enrol in it voluntarily.'],
  ])('explains the %s refusal', async (type, text) => {
    enrol = () => Promise.resolve(json({ type: `https://lighthouse.local/problems/${type}`, title: 'Conflict', status: 409 }, 409, 'application/problem+json'))
    const user = await open(free.id)
    await user.click(await screen.findByRole('button', { name: 'Enrol in this course' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })

  it('keeps the request flow for a paid course and offers neither action for a mandatory one', async () => {
    await open(paid.id)
    expect(await screen.findByRole('button', { name: 'Request this course' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enrol in this course' })).not.toBeInTheDocument()
  })

  it('offers no enrolment for a mandatory free course', async () => {
    assignments.push({ courseId: free.id, type: 'MANDATORY', targetDate: '2027-01-01' })
    await open(free.id)
    await screen.findByText('Mandatory, due 01/01/2027')
    expect(screen.queryByRole('button', { name: 'Enrol in this course' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Request this course' })).not.toBeInTheDocument()
  })
})
