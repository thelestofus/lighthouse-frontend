import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const SAMPLES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../samples/dashboard')
const ACTIVITY_KPIS = ['TOTAL_TRAINING_HOURS', 'AVERAGE_TRAINING_HOURS', 'DISTINCT_COURSES', 'INDIVIDUAL_PARTICIPATIONS', 'TRAINING_STATUS']
const COMPANY = 'all'

interface DashboardSample {
  scopes: Record<string, { kpis: { kpi: string; value: number }[] }>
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

function dashboard(request: MockRequest): MockReply {
  const businessUnit = request.url.searchParams.get('bu')
  const body = readSample<DashboardSample>(`dashboard.${businessUnit ?? COMPANY}.json`)
  return body ? { status: 200, body } : { status: 404, body: 'Business unit not found.' }
}

function activityTrace(kpi: string, businessUnit: string | null): TraceSample | null {
  if (!ACTIVITY_KPIS.includes(kpi)) return null
  const base = readSample<TraceSample>('trace.TOTAL_TRAINING_HOURS.all.json')
  const value = readSample<DashboardSample>(`dashboard.${businessUnit ?? COMPANY}.json`)?.scopes[scopeKey(businessUnit)]?.kpis.find((item) => item.kpi === kpi)?.value
  return base && value !== undefined ? { ...base, kpi, value } : null
}

function trace(request: MockRequest): MockReply {
  const kpi = request.params.kpi ?? ''
  const scopeType = request.url.searchParams.get('scopeType')
  const businessUnit = scopeType === 'BU' ? request.url.searchParams.get('scopeKey') : null
  const body = readSample<TraceSample>(`trace.${kpi}.${businessUnit ?? COMPANY}.json`) ?? activityTrace(kpi, businessUnit)
  return body ? { status: 200, body } : { status: 404, body: 'KPI not found.' }
}

export const dashboardRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/compliance/dashboard', roles: ['training'], handle: dashboard },
  { method: 'GET', pattern: '/api/compliance/kpis/:kpi/trace', roles: ['training'], handle: trace },
]
