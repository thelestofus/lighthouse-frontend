import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRoute } from '../types.ts'

const FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'manager')

const KINDS: Record<string, string> = { PIFOR: 'PIFOR', Mandatory: 'MANDATORY', Certification: 'CERTIFICATION' }
const ORIGINS: Record<string, string> = {
  'Entry date + 30 days': 'ENTRY_PLUS_DAYS',
  'IFCAM registration end': 'IFCAM_END_OF_REGISTRATION',
  'Assignment target date': 'ASSIGNMENT_TARGET_DATE',
  'Certificate expiry': 'CERTIFICATION_EXPIRY',
}
const WARNING_DAYS = 15
const CERTIFICATION_STATES: Record<string, string> = { Pending: 'PENDING_VALIDATION', Approved: 'VALIDATED', Rejected: 'REJECTED', 'Non-Compliant': 'EXPIRED' }
const ACCESS_STATES: Record<string, string> = { Active: 'ACTIVE', Inactive: 'INACTIVE', Unknown: 'UNKNOWN' }

interface TeamFile {
  summary: { totalOverdueHours: number; obligationsWithoutDuration: number }
  rows: { id: string; name: string }[]
}

interface ObligationFile {
  id: string
  courseId: string
  title: string
  kind: string
  provider: string
  durationHours: number | null
  dueDate: string
  completedOn: string | null
  daysUntilDue: number | null
  deadlineOrigin: string
  state: string
}

interface PersonCertificationFile {
  id: string
  title: string
  issuer: string
  obtained: string
  expires: string
  roleRelevant: boolean
  state: string
  document: { evidenceRef: string }
}

interface PersonFile {
  certifications: PersonCertificationFile[]
  platformAccess: { platform: string; state: string; renewsOn: string | null }[]
  profile: unknown
  headline: unknown
  recoveryPlan: unknown
  obligations: ObligationFile[]
}

function readFixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8')) as T
}

function toApiObligation(item: ObligationFile) {
  return {
    id: item.id,
    courseId: item.courseId,
    title: item.title,
    kind: KINDS[item.kind] ?? item.kind,
    provider: item.provider,
    durationHours: item.durationHours,
    dueDate: item.dueDate,
    completedOn: item.completedOn,
    daysUntilDue: item.daysUntilDue,
    deadlineOrigin: ORIGINS[item.deadlineOrigin] ?? item.deadlineOrigin,
    windowDays: WARNING_DAYS,
    state: item.state === 'Completed' ? 'Compliant' : item.state,
  }
}

function team(): MockReply {
  const file = readFixture<TeamFile & Record<string, unknown>>('team.json')
  const { totalOverdueHours, obligationsWithoutDuration } = file.summary
  return { status: 200, body: { ...file, summary: { totalOverdueHours, obligationsWithoutDuration } } }
}

function page<T>(items: T[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

function teamCertifications(): MockReply {
  const names = new Map(readFixture<TeamFile>('team.json').rows.map((row) => [row.id, row.name]))
  const records = readFixture<Record<string, PersonFile>>('person-detail.json')
  const items = Object.entries(records)
    .filter(([personId]) => names.has(personId))
    .flatMap(([personId, record]) =>
      record.certifications.map((certification) => ({
        id: certification.id,
        personId,
        person: names.get(personId),
        name: certification.title,
        issuer: certification.issuer,
        obtainedDate: certification.obtained,
        expirationDate: certification.expires,
        roleRelevant: certification.roleRelevant,
        paid: false,
        costEur: 0,
        state: CERTIFICATION_STATES[certification.state] ?? 'PENDING_VALIDATION',
        evidenceReference: certification.document.evidenceRef,
        hasEvidenceFile: false,
        evidenceFileName: null,
        evidenceContentType: null,
        renewsCertificationId: null,
        renewedBy: null,
        requestId: null,
        requestState: null,
        requestStage: null,
        validatedOn: null,
        decidedAt: null,
        decisionComment: null,
        createdAt: '2026-12-02T09:00:00Z',
        version: 0,
      })),
    )
  return { status: 200, body: page(items) }
}

function teamPlatformAccess(): MockReply {
  const team = readFixture<TeamFile>('team.json')
  const records = readFixture<Record<string, PersonFile>>('person-detail.json')
  const body = team.rows.flatMap((row) => {
    const record = records[row.id]
    if (!record) return []
    return [{ personId: row.id, platforms: record.platformAccess.map((item) => ({ platform: item.platform === 'LinkedIn Learning' ? 'LinkedIn' : item.platform, state: ACCESS_STATES[item.state] ?? 'UNKNOWN', renewalDate: item.renewsOn })) }]
  })
  return { status: 200, body }
}

export function complianceRecordOf(personId: string): Record<string, unknown> | null {
  const record = readFixture<Record<string, PersonFile>>('person-detail.json')[personId]
  if (!record) return null
  const { profile, headline, recoveryPlan, obligations } = record
  return { personId, profile, headline, recoveryPlan, obligations: obligations.map(toApiObligation) }
}

function person(personId: string): MockReply {
  const inTeam = readFixture<TeamFile>('team.json').rows.some((row) => row.id === personId)
  const record = complianceRecordOf(personId)
  if (!inTeam || !record) return { status: 404, body: 'This person is not a direct report of the current user.' }
  return { status: 200, body: record }
}

export function openDeadlinesOf(personId: string): Map<string, string> | null {
  const inTeam = readFixture<TeamFile>('team.json').rows.some((row) => row.id === personId)
  const record = readFixture<Record<string, PersonFile>>('person-detail.json')[personId]
  if (!inTeam || !record) return null
  const open = record.obligations.filter((obligation) => obligation.completedOn === null)
  return new Map(open.map((obligation) => [obligation.courseId, obligation.dueDate]))
}

export const managerRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/learning/certifications/team', roles: ['manager'], handle: teamCertifications },
  { method: 'GET', pattern: '/api/learning/platform-access/team', roles: ['manager'], handle: teamPlatformAccess },
  { method: 'GET', pattern: '/api/compliance/team', roles: ['manager'], handle: () => team() },
  { method: 'GET', pattern: '/api/compliance/team/:personId', roles: ['manager'], handle: (request) => person(request.params.personId ?? '') },
]
