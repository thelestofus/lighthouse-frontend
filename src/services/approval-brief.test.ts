import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { briefFacts } from '../lib/briefFacts'
import { createFormatter } from '../lib/format'
import { freeCandidates, getBriefRecords } from './approval-brief'
import type { BriefSubject } from './approval-brief'
import type { ApiCourse } from './types/learning-api'

function course(id: string, title: string, costEur: number, category: string | null = null): ApiCourse {
  return { id, title, description: null, provider: 'LinkedIn', providerContentId: null, category, durationHours: 1.5, costEur, active: true, url: null, version: 0 }
}

const SUBJECT: BriefSubject = {
  requestId: 'R088',
  personId: 'person-1',
  person: 'Vasco Henriques',
  courseId: 'C00295',
  course: 'SQL Essential Training',
  provider: 'LinkedIn',
  costEur: 150,
  sent: '2026-11-20',
  justification: null,
}

function page<T>(items: T[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

describe('freeCandidates', () => {
  it('keeps free courses that share title words or the category, best first, never the requested course', () => {
    const courses = [
      course('C00295', 'SQL Essential Training', 0, 'Data'),
      course('C1', 'Advanced SQL Queries', 0, 'Data'),
      course('C2', 'Excel Basics', 0, 'Data'),
      course('C3', 'Leadership Essentials', 0, 'People'),
      course('C4', 'SQL Training Bootcamp', 120, 'Data'),
      course('C5', 'Cooking', 0, 'Life'),
    ]
    expect(freeCandidates(courses, { id: 'C00295', title: 'SQL Essential Training', category: 'Data' }).map((item) => item.id)).toEqual(['C1', 'C2'])
  })
})

describe('getBriefRecords for a manager', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path === '/api/learning/catalog/C00295') return json(course('C00295', 'SQL Essential Training', 0, 'Data'))
        if (path === '/api/compliance/team/person-1')
          return json({ personId: 'person-1', obligations: [{ id: 'o1', courseId: 'C00295', title: 'SQL', kind: 'MANDATORY', provider: 'LinkedIn', durationHours: 1, dueDate: '2027-02-01', completedOn: null, daysUntilDue: 50, deadlineOrigin: 'ASSIGNMENT_TARGET_DATE', windowDays: 15, state: 'Compliant' }] })
        if (path.startsWith('/api/learning/approvals?state=pending')) return json(page([{ id: 'R088', personId: 'person-1' }, { id: 'R090', personId: 'person-1' }, { id: 'R091', personId: 'person-2' }]))
        if (path.startsWith('/api/learning/approvals?state=decided')) return json(page([{ id: 'R012', personId: 'person-1' }]))
        if (path.startsWith('/api/learning/catalog?active=true')) return json(page([course('C1', 'Advanced SQL Queries', 0, 'Data')]))
        return json({ title: 'Not found', status: 404 }, 404)
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reads the price, the mandatory assignment, the other requests and the free candidates', async () => {
    const records = await getBriefRecords(SUBJECT, 'manager')
    expect(records).toEqual({
      cataloguePriceEur: 0,
      obligation: { kind: 'Mandatory', dueDate: '2027-02-01', completedOn: null },
      otherRequests: ['R012', 'R090'],
      candidates: [{ id: 'C1', title: 'Advanced SQL Queries', provider: 'LinkedIn', category: 'Data', durationHours: 1.5 }],
    })
  })

  it('sends the requester as a pseudonym and never the name', async () => {
    const facts = briefFacts(SUBJECT, await getBriefRecords(SUBJECT, 'manager'), createFormatter('en'))
    expect(facts.requester).toBe('p1')
    expect(facts.assignment).toBe('Mandatory, target date 01/02/2027')
    expect(JSON.stringify(facts)).not.toContain('Vasco')
  })
})

describe('getBriefRecords for Training', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DATA_SOURCE', 'api')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('reads the completion from the person compliance record', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path === '/api/learning/catalog/C00295') return json(course('C00295', 'SQL Essential Training', 0, 'Data'))
        if (path.startsWith('/api/compliance/people/person-1'))
          return json({
            person: { id: 'person-1', name: 'Vasco Henriques' },
            referenceDate: '2026-12-12',
            detail: {
              profile: { entryDate: null },
              headline: { dueSoon: { count: 0, inDays: null }, shortestThreeHours: 0 },
              recoveryPlan: [],
              obligations: [{ id: 'o1', courseId: 'C00295', title: 'SQL', kind: 'MANDATORY', provider: 'LinkedIn', durationHours: 1, dueDate: '2027-02-01', completedOn: '2026-03-12', daysUntilDue: null, deadlineOrigin: 'ASSIGNMENT_TARGET_DATE', windowDays: 15, state: 'Compliant' }],
            },
          })
        if (path.startsWith('/api/learning/approvals?state=')) return json(page([]))
        if (path.startsWith('/api/learning/catalog?active=true')) return json(page([]))
        return json({ title: 'Not found', status: 404 }, 404)
      }),
    )
    const records = await getBriefRecords(SUBJECT, 'training')
    expect(records.obligation).toEqual({ kind: 'Mandatory', dueDate: '2027-02-01', completedOn: '2026-03-12' })
    expect(records.otherRequests).toEqual([])
  })

  it('reads a course that is both PIFOR and mandatory as one mandatory obligation', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path === '/api/learning/catalog/C00295') return json(course('C00295', 'SQL Essential Training', 0, 'Data'))
        if (path.startsWith('/api/compliance/people/person-1'))
          return json({
            person: { id: 'person-1', name: 'Vasco Henriques' },
            referenceDate: '2026-12-12',
            detail: {
              profile: { entryDate: null },
              headline: { dueSoon: { count: 0, inDays: null }, shortestThreeHours: 0 },
              recoveryPlan: [],
              obligations: [
                { id: 'o0', courseId: 'C00295', title: 'SQL', kind: 'PIFOR', provider: 'LinkedIn', durationHours: 1, dueDate: '2027-03-01', completedOn: null, daysUntilDue: 70, deadlineOrigin: 'ENTRY_PLUS_DAYS', windowDays: 15, state: 'Compliant' },
                { id: 'o1', courseId: 'C00295', title: 'SQL', kind: 'PIFOR_AND_MANDATORY', provider: 'LinkedIn', durationHours: 1, dueDate: '2021-08-12', completedOn: '2021-08-03', daysUntilDue: null, deadlineOrigin: 'ENTRY_PLUS_DAYS', windowDays: 15, state: 'Compliant' },
              ],
            },
          })
        if (path.startsWith('/api/learning/approvals?state=')) return json(page([]))
        if (path.startsWith('/api/learning/catalog?active=true')) return json(page([]))
        return json({ title: 'Not found', status: 404 }, 404)
      }),
    )
    const records = await getBriefRecords(SUBJECT, 'training')
    expect(records.obligation).toEqual({ kind: 'PIFOR + Mandatory', dueDate: '2021-08-12', completedOn: '2021-08-03' })
  })

  it('leaves the obligation out when the role cannot read the person', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path.startsWith('/api/compliance/people/')) return json({ title: 'Forbidden', status: 403 }, 403)
        if (path === '/api/learning/catalog/C00295') return json(course('C00295', 'SQL Essential Training', 0, 'Data'))
        return json(page([]))
      }),
    )
    expect((await getBriefRecords(SUBJECT, 'training')).obligation).toBeNull()
  })
})
