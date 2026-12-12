import fs from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getPersonDetail } from './person-detail'
import { getTeam } from './team'
import type { ApiTeamResponse, CompliancePersonResponse } from './types/manager'

function sample<T>(name: string): T {
  return JSON.parse(fs.readFileSync(`mock/samples/manager/${name}.json`, 'utf8')) as T
}

const team = sample<ApiTeamResponse>('team')
const person = sample<CompliancePersonResponse>('person')
const notFound = sample<{ status: number }>('person-not-found')

function pageOf(items: unknown[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

const certification = {
  id: 'CERT9',
  personId: person.personId,
  person: 'Someone',
  name: 'Cert nine',
  issuer: 'Issuer',
  obtainedDate: '2026-01-10',
  expirationDate: '2027-01-10',
  roleRelevant: true,
  paid: false,
  costEur: 0,
  state: 'VALIDATED',
  evidenceReference: null,
  hasEvidenceFile: true,
  evidenceFileName: 'cert-nine.pdf',
  evidenceContentType: 'application/pdf',
  renewsCertificationId: null,
  decidedAt: '2026-02-01T10:00:00Z',
  decisionComment: null,
  createdAt: '2026-01-11T10:00:00Z',
  version: 1,
}

const request = (id: string, sent: string, personId: string) => ({
  id,
  personId,
  person: 'Someone',
  businessUnit: 'LCL',
  courseId: 'C1',
  course: `Course ${id}`,
  provider: 'IFCAM',
  durationHours: 1,
  costEur: 0,
  currency: 'EUR',
  paid: false,
  sent,
  justification: 'Because',
  state: 'PENDING',
  stage: 'MANAGER',
  version: 0,
  waitingSince: '2026-12-01T09:00:00Z',
  closedOn: null,
  manager: 'Boss',
  steps: [{ role: 'MANAGER', status: 'now', actor: null, date: '2026-12-01T09:00:00Z' }],
  decisions: [],
})

const assignment = (id: string, personId: string, type: string, state: string) => ({
  id,
  personId,
  person: 'Someone',
  courseId: 'C2',
  course: `Course ${id}`,
  provider: 'IFCAM',
  durationHours: 1,
  type,
  assignedByPersonId: 'm',
  assignedBy: 'Boss',
  assignedDate: '2026-12-01',
  targetDate: null,
  state,
  version: 0,
})

const learningRoutes: Record<string, unknown> = {
  '/api/learning/certifications/team?page=0&size=100': pageOf([certification, { ...certification, id: 'OTHER', personId: 'someone-else' }]),
  '/api/learning/approvals?state=pending&page=0&size=100': pageOf([request('R1', '2026-11-01', person.personId), request('R2', '2026-12-01', person.personId), request('R3', '2026-12-05', 'someone-else')]),
  '/api/learning/approvals?state=decided&page=0&size=100': pageOf([]),
  '/api/learning/assignments/team?page=0&size=100': pageOf([
    assignment('A1', person.personId, 'RECOMMENDED', 'ASSIGNED'),
    assignment('A2', person.personId, 'MANDATORY', 'ASSIGNED'),
    assignment('A3', person.personId, 'RECOMMENDED', 'DECLINED'),
    assignment('A4', 'someone-else', 'RECOMMENDED', 'ASSIGNED'),
  ]),
  '/api/learning/platform-access/team': [
    { personId: person.personId, platforms: [{ platform: 'IFCAM', state: 'ACTIVE', renewalDate: '2027-01-31' }, { platform: 'LinkedIn', state: 'UNKNOWN', renewalDate: null }] },
    { personId: 'someone-else', platforms: [] },
  ],
}

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

function route(path: string): Response {
  if (path === '/api/compliance/team') return reply(team)
  if (path === `/api/compliance/team/${person.personId}`) return reply(person)
  if (path.startsWith('/api/compliance/team/')) return reply(notFound, 404)
  return reply(learningRoutes[path] ?? {}, learningRoutes[path] ? 200 : 404)
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string) => Promise.resolve(route(path))))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('api mode', () => {
  it('maps the real team response to the team view model', async () => {
    const result = await getTeam()
    expect(result.rows).toHaveLength(56)
    expect(result.stateCounts.map((item) => item.count)).toEqual([53, 1, 1, 1])
    expect(result.summary.totalOverdueHours).toBe(218.2)
    expect(result.summary.fastestThresholdHours).toBe(2)
    expect(result.summary.hoursGroups.reduce((sum, group) => sum + group.people, 0)).toBe(53)
    expect(result.fastest).toHaveLength(8)
  })

  it('maps the obligations of a direct report and joins the Learning blocks of that person', async () => {
    const view = await getPersonDetail(person.personId)
    expect(view.kind).toBe('direct-report')
    if (view.kind !== 'direct-report') return
    const detail = view.detail
    expect(detail?.obligations).toHaveLength(person.obligations.length)
    expect(detail?.headline.dueSoon.inDays).toBe(0)
    expect(detail?.obligations[0]).toMatchObject({ kind: 'PIFOR', deadlineOrigin: 'Entry date + 30 days', state: 'Non-Compliant' })
    expect(detail?.obligations[0]?.explanation).toContain('Entry date 01/05/2018 + 30 days')
    expect(detail?.obligations.every((item) => typeof item.explanation === 'string')).toBe(true)
    expect(detail?.request).toMatchObject({ id: 'R2', courseTitle: 'Course R2', status: 'Waiting for Manager', state: 'Pending', steps: [{ role: 'Manager', status: 'now', date: '2026-12-01' }] })
    expect(detail?.certifications).toMatchObject([{ id: 'CERT9', state: 'Approved', stateLabel: 'Validated', hasEvidenceFile: true, document: { fileName: 'cert-nine.pdf', awardedTo: 'Someone' } }])
    expect(detail?.recommendations).toEqual([{ id: 'A1', courseId: 'C2', title: 'Course A1', provider: 'IFCAM', accepted: false, recommendedOn: '2026-12-01' }])
    expect(detail?.platformAccess).toEqual([
      { platform: 'IFCAM', state: 'Active', renewsOn: '2027-01-31' },
      { platform: 'LinkedIn Learning', state: 'Unknown', renewsOn: null },
    ])
    expect(detail?.platformNote).toBeNull()
  })

  it('turns a 404 for a person outside the team into the outside-team view', async () => {
    const view = await getPersonDetail('94f94a80-41cb-4d65-8658-6d92c3f1a472')
    expect(view).toMatchObject({ kind: 'outside-team', directReports: 56 })
  })
})
