import { apiJson } from './api'
import { KPI_DEFINITIONS } from './dashboard-kpis'
import type {
  BusinessUnitRow,
  ComplianceHeadline,
  DashboardCoverage,
  DashboardData,
  DashboardKpi,
  DashboardScope,
  DashboardScopeData,
  DateRange,
  EvidenceRow,
  KpiKey,
  KpiTrace,
  KpiUnit,
  TraceRecord,
  TrainingStatusCounts,
} from './types/training-ops'

const FILTER_EXAMPLE = 'CACIB people this year'
const CACIB = 'CACIB'
const TRACE_PAGE_SIZE = 10
const TRACEABLE_KEYS: readonly KpiKey[] = ['hours', 'avg', 'dist', 'part', 'status', 'comp']

interface RawKpi {
  key: KpiKey
  kpi: string
  unit: KpiUnit
  value: number | null
  rows: EvidenceRow[]
}

interface RawStatus {
  completed: number
  inProgress: number
  notStarted: number
  missingHours: number
}

interface RawScope {
  headline: ComplianceHeadline
  status: RawStatus | null
  kpis: RawKpi[]
}

interface RawDashboard {
  referenceDate: string
  interval: DateRange
  coverage: DashboardCoverage
  scopes: Record<string, RawScope>
  businessUnits: BusinessUnitRow[]
}

interface RawTraceSource {
  fileName: string
  rowNumber: number
}

interface RawTraceRecord {
  type: TraceRecord['type']
  id: string
  courseId: string | null
  status: string
  inNumerator: boolean | null
  hours: number | null
  date: string | null
  sources: RawTraceSource[]
}

interface RawTrace {
  kpi: string
  value: number
  numerator: number | null
  denominator: number | null
  records: { items: RawTraceRecord[]; totalItems: number }
}

function businessUnitOf(scope: DashboardScope): string | null {
  return scope === 'cacib' ? CACIB : null
}

function mapKpi(raw: RawKpi): DashboardKpi {
  const definition = KPI_DEFINITIONS[raw.key]
  const kpi = TRACEABLE_KEYS.includes(raw.key) ? raw.kpi : undefined
  return { key: raw.key, kpi, title: definition.title, unit: raw.unit, value: raw.value, how: definition.how, rows: raw.rows, source: null, narrative: null }
}

function mapStatus(raw: RawStatus | null): TrainingStatusCounts | null {
  if (!raw) return null
  return { completed: raw.completed, notCompleted: null, inProgress: raw.inProgress, notStarted: raw.notStarted, missingHours: raw.missingHours }
}

function mapScope(raw: RawScope): DashboardScopeData {
  return { headline: raw.headline, status: mapStatus(raw.status), kpis: raw.kpis.map(mapKpi) }
}

export function mapDashboard(raw: RawDashboard, requested: DashboardScope = 'all'): DashboardData {
  const scope = raw.scopes[requested]
  if (!scope) throw new Error(`The dashboard response has no ${requested} scope`)
  return {
    referenceDate: raw.referenceDate,
    interval: raw.interval,
    coverage: raw.coverage,
    filterExample: FILTER_EXAMPLE,
    scope: mapScope(scope),
    businessUnits: raw.businessUnits,
  }
}

export async function fetchDashboard(scope: DashboardScope): Promise<DashboardData> {
  const businessUnit = businessUnitOf(scope)
  const query = businessUnit ? `?${new URLSearchParams({ bu: businessUnit })}` : ''
  return mapDashboard(await apiJson<RawDashboard>(`/api/compliance/dashboard${query}`), scope)
}

function mapRecord(raw: RawTraceRecord): TraceRecord {
  return {
    type: raw.type,
    id: raw.id,
    courseId: raw.courseId,
    status: raw.status,
    inNumerator: raw.inNumerator,
    hours: raw.hours,
    date: raw.date,
    sources: raw.sources.map((source) => ({ fileName: source.fileName, rowNumber: source.rowNumber })),
  }
}

export function mapTrace(raw: RawTrace): KpiTrace {
  return {
    kpi: raw.kpi,
    value: raw.value,
    numerator: raw.numerator,
    denominator: raw.denominator,
    records: raw.records.items.map(mapRecord),
    total: raw.records.totalItems,
  }
}

export async function fetchKpiTrace(kpi: string, businessUnit: string | null): Promise<KpiTrace> {
  const params = new URLSearchParams({ page: '0', size: String(TRACE_PAGE_SIZE) })
  if (businessUnit) {
    params.set('scopeType', 'BU')
    params.set('scopeKey', businessUnit)
  }
  return mapTrace(await apiJson<RawTrace>(`/api/compliance/kpis/${encodeURIComponent(kpi)}/trace?${params}`))
}
