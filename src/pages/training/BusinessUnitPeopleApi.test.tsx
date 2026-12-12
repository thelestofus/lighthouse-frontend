import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getUnitPeople } from '../../services/people'
import { selectScenario } from '../../services/scenario-selection'
import { renderWithProviders } from '../../test/render'
import BusinessUnitPerson from './BusinessUnitPerson'

const PERSON_ID = '5d2a1f3e-0000-4000-8000-000000000001'

const person = {
  id: PERSON_ID,
  name: 'Ana Example',
  jobTitle: 'Analyst',
  businessUnit: 'AZQORE',
  category: 'KLx_Int',
  state: 'At Risk',
  obligations: 2,
  nonCompliant: 0,
  atRisk: 1,
  compliant: 1,
}

const detail = {
  person,
  referenceDate: '2026-12-10',
  detail: {
    personId: PERSON_ID,
    profile: { team: 'Core', entryDate: '2026-01-05', manager: null },
    headline: { overdue: 0, dueSoon: { count: 1, inDays: null }, shortestThree: 0, shortestThreeHours: 0 },
    recoveryPlan: [],
    obligations: [
      { id: 'o1', courseId: 'C00175', title: 'Data protection', kind: 'MANDATORY', provider: 'IFCAM', durationHours: 0.5, dueDate: '2026-12-15', completedOn: null, daysUntilDue: 5, deadlineOrigin: 'ASSIGNMENT_TARGET_DATE', windowDays: 15, state: 'At Risk' },
      { id: 'o2', courseId: 'C00004', title: 'Ethics', kind: 'PIFOR', provider: 'IFCAM', durationHours: 1, dueDate: '2026-11-01', completedOn: '2026-10-20', daysUntilDue: null, deadlineOrigin: 'IFCAM_END_OF_REGISTRATION', windowDays: 15, state: 'Compliant' },
    ],
  },
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

function page(items: unknown[], index: number, totalPages: number): Response {
  return json({ items, page: index, size: 100, totalItems: items.length, totalPages })
}

let calls: string[]

beforeEach(() => {
  calls = []
  vi.resetModules()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      calls.push(path)
      if (path.startsWith('/api/compliance/people/missing')) return json({ title: 'Not Found', status: 404 }, 404)
      if (path.startsWith(`/api/compliance/people/${PERSON_ID}`)) return json(detail)
      if (path.startsWith('/api/compliance/people?')) {
        const index = Number(new URL(path, 'http://localhost').searchParams.get('page'))
        return page([{ ...person, id: `p${index}` }], index, 2)
      }
      return json({ title: 'Not Found', status: 404 }, 404)
    }),
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function renderPerson(personId: string) {
  await renderWithProviders(
    <Routes>
      <Route path="/training/business-units/:unitId/people/:personId" element={<BusinessUnitPerson />} />
    </Routes>,
    { role: 'Training', route: `/training/business-units/AZQORE/people/${personId}` },
  )
}

describe('Business unit people in api mode', () => {
  it('loads every page of the business unit with the selected scenario', async () => {
    selectScenario('11111111-1111-4111-8111-111111111111')
    const rows = await getUnitPeople('CAPF&M')
    selectScenario(null)
    expect(rows.map((row) => row.id)).toEqual(['p0', 'p1'])
    expect(calls).toEqual([
      '/api/compliance/people?bu=CAPF%26M&scenarioId=11111111-1111-4111-8111-111111111111&page=0&size=100',
      '/api/compliance/people?bu=CAPF%26M&scenarioId=11111111-1111-4111-8111-111111111111&page=1&size=100',
    ])
  })

  it('shows the compliance detail of a person', async () => {
    await renderPerson(PERSON_ID)
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Example' })).toBeInTheDocument()
    expect(calls).toEqual([`/api/compliance/people/${PERSON_ID}`])
    expect(screen.getByText('2 mandatory trainings: 1 completed, 0 overdue, 1 At Risk, 0 Compliant')).toBeInTheDocument()
    expect(screen.getByText('Core')).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Mandatory trainings of Ana Example' })).toBeInTheDocument()
  })

  it('says when the person is not active in the calculation', async () => {
    await renderPerson('missing')
    expect(await screen.findByText('Person not found')).toBeInTheDocument()
  })
})
