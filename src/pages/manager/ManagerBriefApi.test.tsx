import { screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiCourse, ApiLearningRequest } from '../../services/types/learning-api'
import { renderWithProviders } from '../../test/render'
import ApprovalDetail from './ApprovalDetail'

const request: ApiLearningRequest = {
  id: 'REQ-1',
  personId: 'person-1',
  person: 'Vasco Henriques',
  businessUnit: 'LCL',
  courseId: 'C00295',
  course: 'SQL Essential Training',
  provider: 'LinkedIn',
  durationHours: 2,
  costEur: 150,
  currency: 'EUR',
  paid: true,
  sent: '2026-11-20',
  justification: 'Synthetic professional development request',
  state: 'PENDING',
  stage: 'MANAGER',
  version: 0,
  waitingSince: '2026-11-20T00:00:00Z',
  closedOn: null,
  manager: 'Adriana Ramos',
  steps: [
    { role: 'MANAGER', status: 'now', actor: null, date: null },
    { role: 'TRAINING', status: 'locked', actor: null, date: null },
    { role: 'FINANCE', status: 'locked', actor: null, date: null },
  ],
  decisions: [],
}

function course(id: string, title: string, costEur: number): ApiCourse {
  return { id, title, description: null, provider: 'LinkedIn', providerContentId: null, category: 'Data', durationHours: 1, costEur, active: true, url: null, version: 0 }
}

const team = { manager: 'Adriana Ramos', referenceDate: '2026-12-12', summary: { totalOverdueHours: 0, obligationsWithoutDuration: 0 }, rows: [] }
const person = {
  personId: 'person-1',
  obligations: [{ id: 'o1', courseId: 'C00295', title: 'SQL', kind: 'MANDATORY', provider: 'LinkedIn', durationHours: 1, dueDate: '2027-02-01', completedOn: null, daysUntilDue: 50, deadlineOrigin: 'ASSIGNMENT_TARGET_DATE', windowDays: 15, state: 'Compliant' }],
}
const written = { lead: 'p1 asks 150,00 € for a course that costs 0,00 € and is already mandatory.', alternatives: [{ courseId: 'C00073', why: 'Free SQL course.' }] }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

function pageOf<T>(items: T[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

let insightStatus: number
let insightBodies: { facts: { requester: string; candidates: { id: string }[] } }[]

const page = (
  <Routes>
    <Route path="/manager/approvals/:requestId" element={<ApprovalDetail />} />
  </Routes>
)

beforeEach(() => {
  insightStatus = 200
  insightBodies = []
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === '/api/learning/insights/approval-brief') {
        insightBodies.push(JSON.parse(String(init?.body)))
        return insightStatus === 200 ? json(written) : json({ title: 'Unavailable', status: insightStatus }, insightStatus)
      }
      if (path === '/api/learning/requests/REQ-1') return json(request)
      if (path === '/api/compliance/team') return json(team)
      if (path === '/api/compliance/team/person-1') return json(person)
      if (path === '/api/learning/catalog/C00295') return json(course('C00295', 'SQL Essential Training', 0))
      if (path.startsWith('/api/learning/catalog?active=true')) return json(pageOf([course('C00073', 'SQL for Data Analysis', 0)]))
      if (path.startsWith('/api/learning/approvals?state=')) return json(pageOf([request]))
      return json({ title: 'Not found', status: 404 }, 404)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Manager approval brief in api mode', () => {
  it('shows the records, the written lead with the name and the picked free course', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/REQ-1' })
    const brief = await screen.findByRole('region', { name: 'Approval brief' }, { timeout: 3000 })
    expect(await within(brief).findByText('Vasco Henriques asks 150,00 € for a course that costs 0,00 € and is already mandatory.')).toBeInTheDocument()
    expect(within(brief).getByText('Written by AI from the data')).toBeInTheDocument()
    expect(within(brief).getByText('Mandatory, due 01/02/2027')).toBeInTheDocument()
    expect(within(brief).getByText('SQL for Data Analysis · C00073 · LinkedIn · free')).toBeInTheDocument()
    expect(insightBodies).toHaveLength(1)
    expect(insightBodies[0].facts.requester).toBe('p1')
    expect(insightBodies[0].facts.candidates.map((item) => item.id)).toEqual(['C00073'])
    expect(JSON.stringify(insightBodies[0])).not.toContain('Vasco')
  })

  it('keeps the records without the AI tag when the AI is unavailable', async () => {
    insightStatus = 503
    await renderWithProviders(page, { role: 'Manager', route: '/manager/approvals/REQ-1' })
    const brief = await screen.findByRole('region', { name: 'Approval brief' }, { timeout: 3000 })
    expect(await within(brief).findByText('AI is unavailable, so only the records are shown.')).toBeInTheDocument()
    expect(within(brief).getByText('Mandatory, due 01/02/2027')).toBeInTheDocument()
    expect(within(brief).queryByText('Written by AI from the data')).not.toBeInTheDocument()
  })
})
