import fs from 'node:fs'
import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import MyTraining from './MyTraining'

const obligations = JSON.parse(fs.readFileSync('mock/samples/employee/obligations.json', 'utf8'))

function module(number: number, completed: boolean, extra: object = {}) {
  return { number, moduleId: `LM0${number}`, courseId: `C0004${number}`, title: `Module ${number}`, provider: 'IFCAM', mandatory: true, completed, completedOn: completed ? '2026-11-25' : null, completionEvidence: null, ...extra }
}

const base = { personId: 'p1', assignedOn: '2026-11-20', dueOn: '2026-12-20', validationError: null }
const paths = [
  { ...base, id: 'LP1', pathId: 'LP1', title: 'First path', mandatoryModules: 5, completedModules: 3, percent: 60, status: 'IN_PROGRESS', modules: [module(1, true, { completionEvidence: { activityId: 'ACT-9', completedOn: '2026-11-25', evidenceCount: 2 } }), module(2, true), module(3, true), module(4, false), module(5, false)] },
  { ...base, id: 'LP2', pathId: 'LP2', title: 'Finished path', mandatoryModules: 5, completedModules: 5, percent: 100, status: 'COMPLETE', modules: [module(1, true)] },
  { ...base, id: 'LP3', pathId: 'LP3', title: 'Empty path', mandatoryModules: 0, completedModules: 0, percent: null, status: 'NOT_APPLICABLE', validationError: 'path-has-no-mandatory-modules', modules: [] },
]
const voluntary = { id: 'V1', personId: 'p1', person: 'P', courseId: 'C00099', course: 'Free extra course', provider: 'IFCAM', durationHours: 2, type: 'VOLUNTARY', assignedByPersonId: 'p1', assignedBy: 'P', assignedDate: '2026-12-03', targetDate: null, state: 'ACCEPTED', version: 0 }
const access = { personId: 'p1', platforms: [{ platform: 'IFCAM', state: 'ACTIVE', renewalDate: '2027-01-31' }, { platform: 'LinkedIn', state: 'UNKNOWN', renewalDate: null }] }
const activity = [{ provider: 'LinkedIn', records: 4, lastActivityOn: '2026-11-30', hours: 2.5 }]

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => {
      if (path === '/api/compliance/me/obligations') return Promise.resolve(Response.json(obligations))
      if (path === '/api/compliance/me/platform-activity') return Promise.resolve(Response.json(activity))
      if (path === '/api/learning/paths/mine') return Promise.resolve(Response.json(paths))
      if (path === '/api/learning/platform-access/mine') return Promise.resolve(Response.json(access))
      if (path.startsWith('/api/learning/assignments/mine')) return Promise.resolve(Response.json({ items: [voluntary], totalPages: 1 }))
      return Promise.resolve(new Response('{}', { status: 404 }))
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/employee/training/:tab?" element={<MyTraining />} />
    </Routes>,
    { role: 'Employee', route },
  )
}

describe('My training in api mode', () => {
  it('shows every assigned path with 60 %, 100 % and N/A, and the completion evidence of a module', async () => {
    await renderAt('/employee/training/path')
    expect(await screen.findByRole('heading', { name: 'First path' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Finished path' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Empty path' })).toBeInTheDocument()
    expect(screen.getByText(/3 of 5 courses completed/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '60%' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'N/A' })).toBeInTheDocument()
    expect(screen.getByText('Activity ACT-9')).toBeInTheDocument()
    expect(screen.getByText('2 activities, counted once')).toBeInTheDocument()
  })

  it('keeps voluntary enrolments out of the mandatory tab', async () => {
    await renderAt('/employee/training')
    const mandatory = await screen.findByRole('table', { name: 'Mandatory trainings to do' }, { timeout: 3000 })
    expect(within(mandatory).queryByText('Free extra course')).toBeNull()
    expect(screen.queryByRole('table', { name: 'Voluntary enrolments' })).toBeNull()
    expect(screen.getByRole('link', { name: /^Voluntary enrolments\s*1$/ })).toHaveAttribute('href', '/employee/training/voluntary')
  })

  it('lists voluntary enrolments in their own tab, enrolled and outside compliance', async () => {
    await renderAt('/employee/training/voluntary')
    const table = await screen.findByRole('table', { name: 'Voluntary enrolments' }, { timeout: 3000 })
    const row = within(table).getByText('Free extra course').closest('tr') as HTMLElement
    expect(within(row).getByText('IFCAM')).toBeInTheDocument()
    expect(within(row).getByText('03/12/2026')).toBeInTheDocument()
    expect(within(row).getByText('2 h')).toBeInTheDocument()
    expect(within(row).getByText('Enrolled')).toBeInTheDocument()
    expect(screen.getByText('Free courses you joined yourself. They do not count for your compliance.')).toBeInTheDocument()
    expect(screen.getByLabelText('Provider')).toBeInTheDocument()
  })

  it('shows observed activity next to an Unknown licence without turning it into Active', async () => {
    await renderAt('/employee/training/access')
    const row = (await screen.findByText('LinkedIn Learning', undefined, { timeout: 3000 })).closest('tr') as HTMLElement
    expect(within(row).getByText('Unknown')).toBeInTheDocument()
    expect(within(row).queryByText('Active')).toBeNull()
    expect(within(row).getByText('Yes · 4 records')).toBeInTheDocument()
    expect(within(row).getByText('Last activity 30/11/2026')).toBeInTheDocument()
    expect(within(row).getByText('Activity observed, access unknown')).toBeInTheDocument()
  })
})
