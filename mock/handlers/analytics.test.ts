import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { mergeByRole } from './index'
import { analyticsRoutes } from './analytics'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: mergeByRole(analyticsRoutes) })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function get(base: string, role: string, path: string): Promise<Response> {
  const payload = Buffer.from(JSON.stringify({ realm_access: { roles: [role] } })).toString('base64url')
  return fetch(`${base}/api/learning/analytics/${path}`, { headers: { Authorization: `Bearer h.${payload}.s` } })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('analytics handlers', () => {
  it('lists only the reports of the role and refuses admin', async () => {
    const base = await start()
    const finance = (await (await get(base, 'finance', 'reports')).json()) as { reports: { id: string }[] }
    expect(finance.reports.map((report) => report.id)).toEqual(['requests_pipeline', 'finance_spend'])
    expect((await get(base, 'admin', 'reports')).status).toBe(403)
  })

  it('returns a report with the asked period and hides the reports of other roles', async () => {
    const base = await start()
    const body = (await (await get(base, 'manager', 'reports/team_overview?from=2026-01-01&to=2026-12-12')).json()) as { id: string; from: string; to: string; charts: { id: string }[] }
    expect(body).toMatchObject({ id: 'team_overview', from: '2026-01-01', to: '2026-12-12' })
    expect(body.charts.map((chart) => chart.id)).toEqual(['team_headline', 'team_people_state', 'overdue_by_person', 'team_deadlines'])
    expect((await get(base, 'manager', 'reports/finance_spend')).status).toBe(404)
    expect((await get(base, 'manager', 'reports/unknown')).status).toBe(404)
  })

  it('rejects a bad period', async () => {
    const base = await start()
    expect((await get(base, 'training', 'reports/catalogue?from=2026-12-12&to=2026-01-01')).status).toBe(400)
    expect((await get(base, 'training', 'reports/catalogue?from=12-12-2026')).status).toBe(400)
    expect((await get(base, 'training', 'reports/catalogue?from=2020-01-01&to=2026-12-12')).status).toBe(400)
  })
})
