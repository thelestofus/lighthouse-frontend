import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'

let server: Server | null = null

interface DashboardBody {
  scopes: Record<string, { headline: { population: number; rate: number } }>
  businessUnits: unknown[]
}

interface TraceBody {
  kpi: string
  numerator: number | null
  denominator: number | null
}

async function json<T>(url: string): Promise<T> {
  return (await fetch(url)).json() as Promise<T>
}

async function start(): Promise<string> {
  server = createMockServer()
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(role: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [role] } })}.signature`
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('dashboard handlers', () => {
  it('serves the company and the business unit dashboards in the real shape', async () => {
    const base = await start()
    const company = await json<DashboardBody>(`${base}/api/compliance/dashboard`)
    expect(company.scopes.all.headline.population).toBe(1244)
    expect(company.businessUnits).toHaveLength(16)
    const cacib = await json<DashboardBody>(`${base}/api/compliance/dashboard?bu=CACIB`)
    expect(cacib.scopes.all.headline.rate).toBe(4.18)
    expect(cacib.scopes.cacib.headline.rate).toBe(7.1)
    const caa = await json<DashboardBody>(`${base}/api/compliance/dashboard?bu=CAA`)
    expect(caa.scopes.caa.headline).toMatchObject({ rate: 10.26, population: 78 })
    expect((await fetch(`${base}/api/compliance/dashboard?bu=Nowhere`)).status).toBe(404)
  })

  it('serves traces by KPI and scope and answers 404 for an unknown KPI', async () => {
    const base = await start()
    const rate = await json<TraceBody>(`${base}/api/compliance/kpis/COMPLIANCE_RATE/trace?page=0&size=10`)
    expect(rate).toMatchObject({ kpi: 'COMPLIANCE_RATE', numerator: 851, denominator: 8752 })
    const unit = await json<TraceBody>(`${base}/api/compliance/kpis/EMPLOYEE_RATE/trace?scopeType=BU&scopeKey=CACIB`)
    expect(unit.denominator).toBe(183)
    const average = await json<TraceBody>(`${base}/api/compliance/kpis/AVERAGE_TRAINING_HOURS/trace`)
    expect(average.kpi).toBe('AVERAGE_TRAINING_HOURS')
    expect((await fetch(`${base}/api/compliance/kpis/NOPE/trace`)).status).toBe(404)
  })

  it('answers 403 to a manager token', async () => {
    const base = await start()
    const response = await fetch(`${base}/api/compliance/dashboard`, { headers: { Authorization: token('manager') } })
    expect(response.status).toBe(403)
  })
})

describe('dashboard handlers for one person', () => {
  const PERSON = 'adriana.amaral.02103'

  it('serves the person scope, the traces and the people search by name', async () => {
    const base = await start()
    const dashboard = await json<DashboardBody>(`${base}/api/compliance/dashboard?personId=${PERSON}`)
    expect(Object.keys(dashboard.scopes)).toEqual([`person-${PERSON}`])
    expect(dashboard.scopes[`person-${PERSON}`].headline.population).toBe(1)
    const trace = await json<TraceBody>(`${base}/api/compliance/kpis/EMPLOYEE_RATE/trace?personId=${PERSON}`)
    expect(trace.kpi).toBe('EMPLOYEE_RATE')
    const found = await json<{ items: { id: string }[] }>(`${base}/api/compliance/people?q=Adriana%20Amaral`)
    expect(found.items.map((item) => item.id)).toEqual([PERSON])
  })

  it('answers 404 for an unknown person and 400 for the training rate of a person', async () => {
    const base = await start()
    expect((await fetch(`${base}/api/compliance/dashboard?personId=nobody`)).status).toBe(404)
    expect((await fetch(`${base}/api/compliance/kpis/TRAINING_RATE/trace?personId=${PERSON}`)).status).toBe(400)
  })
})
