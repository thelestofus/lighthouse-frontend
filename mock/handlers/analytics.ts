import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'analytics', 'reports.json')
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const MAX_DAYS = 1826
const MS_PER_DAY = 86_400_000

const OFFERED: Record<string, readonly string[]> = {
  training: ['compliance_overview', 'requests_pipeline', 'learning_activity', 'catalogue', 'certifications', 'ifcam_history'],
  manager: ['requests_pipeline', 'learning_activity', 'team_overview'],
  finance: ['requests_pipeline', 'finance_spend'],
  employee: ['requests_pipeline', 'learning_activity', 'certifications', 'my_progress'],
}

interface Summary {
  id: string
  title: string
  description: string
}

interface ReportFixture {
  reports: Summary[]
  details: Record<string, Record<string, unknown>>
}

function fixture(): ReportFixture {
  return JSON.parse(fs.readFileSync(FIXTURE, 'utf8')) as ReportFixture
}

function rangeProblem(from: string | null, to: string | null): string | null {
  if ((from !== null && !ISO_DAY.test(from)) || (to !== null && !ISO_DAY.test(to))) return 'Dates must be YYYY-MM-DD.'
  if (from === null || to === null) return null
  if (from > to) return 'from must not be after to.'
  return (Date.parse(to) - Date.parse(from)) / MS_PER_DAY + 1 > MAX_DAYS ? 'The period is too long.' : null
}

function report(role: string, request: MockRequest): MockReply {
  const id = request.params.id
  const detail = fixture().details[id]
  if (!OFFERED[role].includes(id) || !detail) return { status: 404, body: 'Not found.' }
  const from = request.url.searchParams.get('from')
  const to = request.url.searchParams.get('to')
  const problem = rangeProblem(from, to)
  if (problem) return { status: 400, body: problem }
  return { status: 200, body: { ...detail, from, to } }
}

export const analyticsRoutes: MockRoute[] = Object.keys(OFFERED).flatMap((role): MockRoute[] => [
  { method: 'GET', pattern: '/api/learning/analytics/reports', roles: [role], handle: () => ({ status: 200, body: { reports: fixture().reports.filter((item) => OFFERED[role].includes(item.id)) } }) },
  { method: 'GET', pattern: '/api/learning/analytics/reports/:id', roles: [role], handle: (request) => report(role, request) },
])
