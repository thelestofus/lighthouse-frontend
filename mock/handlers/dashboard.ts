import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { personRowOf } from './people.ts'
import type { PersonRow } from './people.ts'

const SAMPLES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../samples/dashboard')
const ACTIVITY_KPIS = ['TOTAL_TRAINING_HOURS', 'AVERAGE_TRAINING_HOURS', 'DISTINCT_COURSES', 'INDIVIDUAL_PARTICIPATIONS', 'TRAINING_STATUS']
const COMPANY = 'all'

interface SampleKpi {
  key: string
  kpi: string
  value: number | null
  rows: { label: string; value: number; digits: number }[]
}

interface SampleScope {
  headline: Record<string, unknown>
  status: Record<string, number>
  kpis: SampleKpi[]
}

interface DashboardSample {
  scopes: Record<string, SampleScope>
}

interface TraceSample {
  kpi: string
  value: number
}

function scopeKey(businessUnit: string | null): string {
  return businessUnit ? businessUnit.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : COMPANY
}

function readSample<T>(name: string): T | null {
  const file = path.join(SAMPLES, name)
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as T) : null
}

function personKpi(kpi: SampleKpi, person: PersonRow): SampleKpi {
  const hours = person.obligations * 2
  if (kpi.key === 'hours') return { ...kpi, value: hours, rows: [{ label: 'Records with missing hours', value: person.nonCompliant > 0 ? 1 : 0, digits: 0 }] }
  if (kpi.key === 'avg') return { ...kpi, value: hours, rows: [{ label: 'Total hours', value: hours, digits: 4 }, { label: 'Active people', value: 1, digits: 0 }] }
  if (kpi.key === 'comp') return { ...kpi, value: person.obligations === 0 ? null : ((person.compliant + person.atRisk) / person.obligations) * 100 }
  if (kpi.key === 'rate') return { ...kpi, value: null }
  return { ...kpi, value: person.obligations, rows: [] }
}

function personScope(person: PersonRow, company: SampleScope): SampleScope {
  const headline = { ...company.headline, people: 1, population: 1, nonCompliant: person.nonCompliant, atRisk: person.atRisk, compliant: person.compliant, unresolved: 0 }
  const status = { completed: person.compliant, inProgress: person.atRisk, notStarted: person.nonCompliant, missingHours: person.nonCompliant > 0 ? 1 : 0 }
  return { headline, status, kpis: company.kpis.map((kpi) => personKpi(kpi, person)) }
}

function personDashboard(personId: string): MockReply {
  const person = personRowOf(personId)
  const company = readSample<DashboardSample>(`dashboard.${COMPANY}.json`)
  if (!person || !company) return { status: 404, body: 'Person not found.' }
  return { status: 200, body: { ...company, scopes: { [`person-${personId}`]: personScope(person, company.scopes[COMPANY]) } } }
}

function dashboard(request: MockRequest): MockReply {
  const personId = request.url.searchParams.get('personId')
  if (personId) return personDashboard(personId)
  const businessUnit = request.url.searchParams.get('bu')
  const body = readSample<DashboardSample>(`dashboard.${businessUnit ?? COMPANY}.json`)
  return body ? { status: 200, body } : { status: 404, body: 'Business unit not found.' }
}

function activityTrace(kpi: string, businessUnit: string | null): TraceSample | null {
  if (!ACTIVITY_KPIS.includes(kpi)) return null
  const base = readSample<TraceSample>('trace.TOTAL_TRAINING_HOURS.all.json')
  const value = readSample<DashboardSample>(`dashboard.${businessUnit ?? COMPANY}.json`)?.scopes[scopeKey(businessUnit)]?.kpis.find((item) => item.kpi === kpi)?.value
  return base && value !== undefined && value !== null ? { ...base, kpi, value } : null
}

function personTrace(kpi: string, personId: string): MockReply {
  if (kpi === 'TRAINING_RATE') return { status: 400, body: 'Training rate has no person scope.' }
  const person = personRowOf(personId)
  const base = readSample<TraceSample>(`trace.${kpi}.${COMPANY}.json`) ?? activityTrace(kpi, null)
  if (!person || !base) return { status: 404, body: 'KPI or person not found.' }
  return { status: 200, body: { ...base, scopeType: 'PERSON', scopeKey: personId } }
}

function trace(request: MockRequest): MockReply {
  const kpi = request.params.kpi ?? ''
  const personId = request.url.searchParams.get('personId')
  if (personId) return personTrace(kpi, personId)
  const scopeType = request.url.searchParams.get('scopeType')
  const businessUnit = scopeType === 'BU' ? request.url.searchParams.get('scopeKey') : null
  const body = readSample<TraceSample>(`trace.${kpi}.${businessUnit ?? COMPANY}.json`) ?? activityTrace(kpi, businessUnit)
  return body ? { status: 200, body } : { status: 404, body: 'KPI not found.' }
}

export const dashboardRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/compliance/dashboard', roles: ['training'], handle: dashboard },
  { method: 'GET', pattern: '/api/compliance/kpis/:kpi/trace', roles: ['training'], handle: trace },
]
