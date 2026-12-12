import { COMPANY_SCOPE } from '../lib/dashboardScope'
import fs from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

function sample(name: string): string {
  return fs.readFileSync(`mock/samples/dashboard/${name}`, 'utf8')
}

async function loadDashboard() {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  return import('./dashboard')
}

function stubFetch(body: string) {
  const spy = vi.fn(async () => new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }))
  vi.stubGlobal('fetch', spy)
  return spy
}

function calledPath(spy: ReturnType<typeof stubFetch>): string {
  return (spy.mock.calls[0] as unknown as [string])[0]
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('dashboard in api mode', () => {
  it('maps the real response to the view model', async () => {
    const spy = stubFetch(sample('dashboard.all.json'))
    const { getDashboard } = await loadDashboard()
    const data = await getDashboard(COMPANY_SCOPE)
    expect(calledPath(spy)).toBe('/api/compliance/dashboard')
    expect(data.scope.headline).toMatchObject({ rate: 4.18, people: 52, population: 1244, nonCompliant: 1192 })
    expect(data.scope.status).toEqual({ completed: 952, notCompleted: null, inProgress: 222, notStarted: 555, missingHours: 697 })
    expect(data.scope.kpis.map((kpi) => kpi.key)).toEqual(['req', 'impl', 'rate', 'hours', 'avg', 'dist', 'part', 'status', 'comp'])
    expect(data.scope.kpis[3]).toMatchObject({ kpi: 'TOTAL_TRAINING_HOURS', title: 'Total training hours', source: null, narrative: null })
    expect(data.businessUnits).toHaveLength(16)
    expect(data.coverage.pluralsight).toBe('2026-10')
  })

  it('keeps a missing KPI value as null', async () => {
    const body = JSON.parse(sample('dashboard.all.json'))
    body.scopes.all.kpis[2].value = null
    stubFetch(JSON.stringify(body))
    const { getDashboard } = await loadDashboard()
    const data = await getDashboard(COMPANY_SCOPE)
    expect(data.scope.kpis[2]).toMatchObject({ key: 'rate', value: null })
    expect(data.scope.kpis[3].value).not.toBeNull()
  })

  it('asks for the CACIB business unit when the scope is CACIB', async () => {
    const spy = stubFetch(sample('dashboard.CACIB.json'))
    const { getDashboard } = await loadDashboard()
    const data = await getDashboard({ businessUnit: 'CACIB', category: null, period: null })
    expect(calledPath(spy)).toBe('/api/compliance/dashboard?bu=CACIB')
    expect(data.scope.headline.rate).toBe(7.1)
    expect(data.scope.headline.obligations.courseRate).toBeNull()
  })

  it('keeps the trace key only on the KPIs the service can trace', async () => {
    stubFetch(sample('dashboard.all.json'))
    const { getDashboard } = await loadDashboard()
    const { scope } = await getDashboard(COMPANY_SCOPE)
    expect(scope.kpis.filter((kpi) => kpi.kpi === undefined).map((kpi) => kpi.key)).toEqual(['req', 'impl', 'rate'])
    expect(scope.kpis.find((kpi) => kpi.key === 'comp')?.kpi).toBe('EMPLOYEE_RATE')
  })

  it('maps the rate rows and leaves the rate and the count KPIs without invented figures', async () => {
    stubFetch(sample('dashboard.all.json'))
    const { getDashboard } = await loadDashboard()
    const { scope } = await getDashboard(COMPANY_SCOPE)
    expect(scope.kpis[2]).toMatchObject({ key: 'rate', value: null, rows: [{ label: 'Numerator', value: 0, digits: 0 }, { label: 'Denominator', value: 0, digits: 0 }] })
    expect(scope.kpis[0]).toMatchObject({ key: 'req', value: 80, rows: [] })
    expect(scope.status?.notCompleted).toBeNull()
  })

  it('fails when the response lacks the requested scope', async () => {
    stubFetch(sample('dashboard.CACIB.json'))
    const { getDashboard } = await loadDashboard()
    await expect(getDashboard({ businessUnit: 'CACIB', category: null, period: null })).resolves.toMatchObject({ scope: { headline: { rate: 7.1 } } })
    const body = JSON.parse(sample('dashboard.CACIB.json'))
    delete body.scopes.cacib
    stubFetch(JSON.stringify(body))
    await expect(getDashboard({ businessUnit: 'CACIB', category: null, period: null })).rejects.toThrow('no cacib scope')
  })

  it('maps the records behind a KPI with their source file and row', async () => {
    const spy = stubFetch(sample('trace.TOTAL_TRAINING_HOURS.all.json'))
    const { getKpiTrace, tracesAvailable } = await loadDashboard()
    expect(tracesAvailable()).toBe(true)
    const trace = await getKpiTrace('TOTAL_TRAINING_HOURS', null)
    expect(calledPath(spy)).toBe('/api/compliance/kpis/TOTAL_TRAINING_HOURS/trace?page=0&size=10')
    expect(trace).toMatchObject({ kpi: 'TOTAL_TRAINING_HOURS', numerator: null })
    expect(trace.records[0]).toMatchObject({ type: 'ACTIVITY', status: 'Completed' })
    expect(trace.records[0].sources[0]).toEqual({ fileName: '20261118_Extract_IFCAM - Copia.csv', rowNumber: 2907 })
  })

  it('sends the category and the activity period and keeps the reporting interval apart', async () => {
    const raw = JSON.parse(sample('dashboard.all.json')) as { scopes: Record<string, unknown>; interval: unknown }
    const body = { ...raw, interval: { from: '2025-01-01', to: '2025-12-31' }, reportingInterval: raw.interval, scopes: { ...raw.scopes, 'cacib_category-klx-int': raw.scopes.all } }
    const spy = stubFetch(JSON.stringify(body))
    const { getDashboard } = await loadDashboard()
    const data = await getDashboard({ businessUnit: 'CACIB', category: 'KLx_Int', period: { from: '2025-01-01', to: '2025-12-31' } })
    expect(calledPath(spy)).toBe('/api/compliance/dashboard?bu=CACIB&category=KLx_Int&from=2025-01-01&to=2025-12-31')
    expect(data.interval).toEqual({ from: '2025-01-01', to: '2025-12-31' })
    expect(data.reportingInterval).toEqual(raw.interval)
    expect(data.filterable).toMatchObject({ population: true, period: true })
  })

  it('sends the period on a trace', async () => {
    const spy = stubFetch(sample('trace.EMPLOYEE_RATE.CACIB.json'))
    const { getKpiTrace } = await loadDashboard()
    await getKpiTrace('TOTAL_TRAINING_HOURS', { type: 'CATEGORY', key: 'KLx_Ext' }, { from: '2025-01-01', to: '2025-12-31' })
    expect(calledPath(spy)).toBe('/api/compliance/kpis/TOTAL_TRAINING_HOURS/trace?page=0&size=10&scopeType=CATEGORY&scopeKey=KLx_Ext&from=2025-01-01&to=2025-12-31')
  })

  it('sends the business unit scope on a trace', async () => {
    const spy = stubFetch(sample('trace.EMPLOYEE_RATE.CACIB.json'))
    const { getKpiTrace } = await loadDashboard()
    const trace = await getKpiTrace('EMPLOYEE_RATE', { type: 'BU', key: 'CACIB' })
    expect(calledPath(spy)).toBe('/api/compliance/kpis/EMPLOYEE_RATE/trace?page=0&size=10&scopeType=BU&scopeKey=CACIB')
    expect(trace.denominator).toBe(183)
  })
})

describe('dashboard scenario selection', () => {
  const KEY = 'lighthouse.training.scenarioId'

  afterEach(() => window.localStorage.clear())

  it('asks for the baseline when no test copy is selected', async () => {
    const spy = stubFetch(sample('dashboard.all.json'))
    const { getDashboard } = await loadDashboard()
    await getDashboard(COMPANY_SCOPE)
    expect(calledPath(spy)).toBe('/api/compliance/dashboard')
  })

  it('asks for the selected test copy on the dashboard', async () => {
    window.localStorage.setItem(KEY, 'copy-2')
    const spy = stubFetch(sample('dashboard.all.json'))
    const { getDashboard } = await loadDashboard()
    await getDashboard(COMPANY_SCOPE)
    expect(calledPath(spy)).toBe('/api/compliance/dashboard?scenarioId=copy-2')
  })

  it('asks for the selected test copy on a KPI trace', async () => {
    window.localStorage.setItem(KEY, 'copy-2')
    const spy = stubFetch(sample('trace.TOTAL_TRAINING_HOURS.all.json'))
    const { getKpiTrace } = await loadDashboard()
    await getKpiTrace('TOTAL_TRAINING_HOURS', null)
    expect(calledPath(spy)).toBe('/api/compliance/kpis/TOTAL_TRAINING_HOURS/trace?page=0&size=10&scenarioId=copy-2')
  })

  it('clears a deleted test copy and loads the baseline instead of failing', async () => {
    window.localStorage.setItem(KEY, 'gone')
    const body = sample('dashboard.all.json')
    const spy = vi.fn(async (path: string) =>
      path.includes('scenarioId=gone')
        ? new Response(JSON.stringify({ title: 'Not found', status: 404 }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
        : new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
    vi.stubGlobal('fetch', spy)
    const { getDashboard } = await loadDashboard()
    const data = await getDashboard(COMPANY_SCOPE)
    expect(spy.mock.calls.map(([path]) => path)).toEqual(['/api/compliance/dashboard?scenarioId=gone', '/api/compliance/dashboard'])
    expect(data.scope.headline.people).toBe(52)
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })

  it('does not hide a 404 when no test copy was requested', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ title: 'Not found', status: 404 }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })))
    const { getDashboard } = await loadDashboard()
    await expect(getDashboard(COMPANY_SCOPE)).rejects.toMatchObject({ status: 404 })
  })
})


describe('dashboard for one person in api mode', () => {
  const PERSON = '5d2a1f3e-0000-4000-8000-000000000001'
  const KEY = 'lighthouse.training.scenarioId'

  function personBody(): string {
    const raw = JSON.parse(sample('dashboard.all.json'))
    return JSON.stringify({ ...raw, scopes: { [`person-${PERSON}`]: raw.scopes.all } })
  }

  afterEach(() => window.localStorage.clear())

  it('sends the person and reads the person scope', async () => {
    const spy = stubFetch(personBody())
    const { getDashboard } = await loadDashboard()
    const data = await getDashboard({ businessUnit: null, category: null, period: null, personId: PERSON })
    expect(calledPath(spy)).toBe(`/api/compliance/dashboard?personId=${PERSON}`)
    expect(data.scope.headline.people).toBe(52)
  })

  it('sends the person together with the period and the selected test copy', async () => {
    window.localStorage.setItem(KEY, 'copy-2')
    const spy = stubFetch(personBody())
    const { getDashboard } = await loadDashboard()
    await getDashboard({ businessUnit: null, category: null, period: { from: '2025-01-01', to: '2025-12-31' }, personId: PERSON })
    expect(calledPath(spy)).toBe(`/api/compliance/dashboard?scenarioId=copy-2&personId=${PERSON}&from=2025-01-01&to=2025-12-31`)
  })

  it('fails when the response has no scope for the person', async () => {
    stubFetch(sample('dashboard.all.json'))
    const { getDashboard } = await loadDashboard()
    await expect(getDashboard({ businessUnit: null, category: null, period: null, personId: PERSON })).rejects.toThrow(`person-${PERSON}`)
  })

  it('sends the person on a trace instead of a scope type', async () => {
    const spy = stubFetch(sample('trace.EMPLOYEE_RATE.CACIB.json'))
    const { getKpiTrace } = await loadDashboard()
    await getKpiTrace('EMPLOYEE_RATE', { type: 'PERSON', key: PERSON })
    expect(calledPath(spy)).toBe(`/api/compliance/kpis/EMPLOYEE_RATE/trace?page=0&size=10&personId=${PERSON}`)
  })
})
