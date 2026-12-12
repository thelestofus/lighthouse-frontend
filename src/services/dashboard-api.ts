import { COMPANY_SCOPE, scopeKey } from '../lib/dashboardScope'
import type { TraceScope } from '../lib/dashboardScope'
import { apiJson } from './api'
import { KPI_DEFINITIONS } from './dashboard-kpis'
import { requestWithScenario, withScenario } from './scenario-selection'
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
const UNKNOWN_UNIT = 'Unknown'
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
  reportingInterval?: DateRange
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

export function mapDashboard(raw: RawDashboard, requested: DashboardScope = COMPANY_SCOPE): DashboardData {
  const key = scopeKey(requested)
  const scope = raw.scopes[key]
  if (!scope) throw new Error(`The dashboard response has no ${key} scope`)
  return {
    referenceDate: raw.referenceDate,
    interval: raw.interval,
    reportingInterval: raw.reportingInterval ?? raw.interval,
    coverage: raw.coverage,
    filterExample: FILTER_EXAMPLE,
    scope: mapScope(scope),
    businessUnits: raw.businessUnits,
    filterable: { businessUnits: raw.businessUnits.map((unit) => unit.name).filter((name) => name !== UNKNOWN_UNIT), population: true, period: true },
  }
}

async function requestDashboard(scope: DashboardScope): Promise<DashboardData> {
  const params = withScenario(new URLSearchParams())
  if (scope.personId !== undefined) params.set('personId', scope.personId)
  if (scope.businessUnit !== null) params.set('bu', scope.businessUnit)
  if (scope.category !== null) params.set('category', scope.category)
  if (scope.period !== null) {
    params.set('from', scope.period.from)
    params.set('to', scope.period.to)
  }
  const query = params.size > 0 ? `?${params}` : ''
  return mapDashboard(await apiJson<RawDashboard>(`/api/compliance/dashboard${query}`), scope)
}

export function fetchDashboard(scope: DashboardScope): Promise<DashboardData> {
  return requestWithScenario(() => requestDashboard(scope))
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

async function requestKpiTrace(kpi: string, scope: TraceScope | null, period: DateRange | null): Promise<KpiTrace> {
  const params = withScenario(new URLSearchParams({ page: '0', size: String(TRACE_PAGE_SIZE) }))
  if (scope?.type === 'PERSON') params.set('personId', scope.key)
  else if (scope) {
    params.set('scopeType', scope.type)
    params.set('scopeKey', scope.key)
  }
  if (period) {
    params.set('from', period.from)
    params.set('to', period.to)
  }
  return mapTrace(await apiJson<RawTrace>(`/api/compliance/kpis/${encodeURIComponent(kpi)}/trace?${params}`))
}

export function fetchKpiTrace(kpi: string, scope: TraceScope | null, period: DateRange | null = null): Promise<KpiTrace> {
  return requestWithScenario(() => requestKpiTrace(kpi, scope, period))
}
