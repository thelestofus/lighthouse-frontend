import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { ApiError } from './api'
import { loadReports } from './analytics-reports'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json' } })
}

const catalogue = {
  reports: [
    { id: 'requests_pipeline', title: 'Training requests', description: 'Training requests by stage, state, business unit, cost and month.' },
    { id: 'finance_spend', title: 'Paid training spend', description: 'Paid requests by decision, month and business unit.' },
    { id: 'made_up', title: 'Unknown', description: '' },
  ],
}

const stage = { id: 'requests_by_stage', type: 'column', title: 'Open requests by stage', unit: 'count', x: 'stage', y: ['requests'], series: null, rows: [{ stage: 'MANAGER', requests: 18 }, { stage: null, requests: 2 }] }

function serve(details: Record<string, () => Response>) {
  fetchMock.mockImplementation((input) => {
    const url = String(input)
    if (url === '/api/learning/analytics/reports') return Promise.resolve(json(catalogue))
    const id = url.replace('/api/learning/analytics/reports/', '').split('?')[0]
    const reply = details[id]
    if (!reply) return Promise.resolve(json({ status: 404, title: 'Not Found' }, 404))
    return Promise.resolve(reply())
  })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('loadReports in api mode', () => {
  it('reads the catalogue and each report, keeping the asked order and the valid charts', async () => {
    serve({
      finance_spend: () => json({ id: 'finance_spend', title: 'Paid training spend', dataAsOf: '2026-12-10', from: null, to: null, charts: [] }),
      requests_pipeline: () => json({ id: 'requests_pipeline', title: '', dataAsOf: '2026-12-10T00:00:00Z', from: '2025-12-13', to: '2026-12-12', charts: [stage, { id: 'broken', type: 'pie', x: 'a', y: ['b'], rows: [{ a: 1, b: 2 }] }, { ...stage, id: 'empty', rows: [] }] }),
    })
    const reports = await loadReports(['finance_spend', 'requests_pipeline'], null)
    expect(reports.map((report) => report.id)).toEqual(['finance_spend', 'requests_pipeline'])
    expect(reports[0]).toEqual({ id: 'finance_spend', title: 'Paid training spend', description: 'Paid requests by decision, month and business unit.', dataAsOf: '2026-12-10', from: null, to: null, charts: [] })
    expect(reports[1]).toMatchObject({ title: 'Training requests', dataAsOf: '2026-12-10', from: '2025-12-13', to: '2026-12-12' })
    expect(reports[1].charts).toEqual([{ id: 'requests_by_stage', type: 'column', title: 'Open requests by stage', unit: 'count', x: 'stage', y: ['requests'], series: null, columns: ['stage', 'requests'], rows: [['MANAGER', 18], [null, 2]], truncated: false }])
  })

  it('sends the period only when one is chosen', async () => {
    serve({ finance_spend: () => json({ id: 'finance_spend', title: 'Paid training spend', dataAsOf: null, charts: [] }) })
    await loadReports(['finance_spend'], { from: '2026-09-14', to: '2026-12-12' })
    await loadReports(['finance_spend'], null)
    const urls = fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url.includes('finance_spend'))
    expect(urls).toEqual(['/api/learning/analytics/reports/finance_spend?from=2026-09-14&to=2026-12-12', '/api/learning/analytics/reports/finance_spend'])
  })

  it('leaves out a report the role is not offered or that answers 404', async () => {
    serve({ catalogue: () => json({ id: 'catalogue', title: 'Course catalogue', charts: [stage] }) })
    expect(await loadReports(['finance_spend', 'catalogue'], null)).toEqual([])
  })

  it('fails when the integrations are unavailable', async () => {
    serve({ finance_spend: () => json({ status: 503, title: 'Service Unavailable' }, 503) })
    const failure = await loadReports(['finance_spend'], null).catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure instanceof ApiError && failure.kind).toBe('server')
  })
})

describe('loadReports with fixtures', () => {
  it('reads every report of the catalogue from the fixture and keeps the chosen period', async () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'fixtures')
    const reports = await loadReports(['compliance_overview', 'requests_pipeline', 'learning_activity', 'catalogue', 'certifications', 'ifcam_history', 'team_overview', 'finance_spend', 'my_progress'], { from: '2026-09-14', to: '2026-12-12' })
    expect(reports.map((report) => [report.id, report.charts.length])).toEqual([
      ['compliance_overview', 5],
      ['requests_pipeline', 6],
      ['learning_activity', 4],
      ['catalogue', 4],
      ['certifications', 3],
      ['ifcam_history', 3],
      ['team_overview', 4],
      ['finance_spend', 4],
      ['my_progress', 5],
    ])
    expect(reports.every((report) => report.from === '2026-09-14' && report.to === '2026-12-12' && report.dataAsOf === '2026-12-10')).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
