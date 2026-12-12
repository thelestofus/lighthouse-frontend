import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'

let server: Server | null = null

interface PageBody {
  items: { id: string; businessUnit: string; state: string }[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

interface PersonBody {
  person: { id: string; businessUnit: string }
  referenceDate: string
  detail: { personId: string; obligations: unknown[]; profile: { manager: string | null } }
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

async function get<T>(url: string, role = 'training'): Promise<{ status: number; body: T }> {
  const response = await fetch(url, { headers: { Authorization: token(role) } })
  return { status: response.status, body: (await response.json()) as T }
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('people handlers', () => {
  it('pages the active people of a business unit and filters by state', async () => {
    const base = await start()
    const first = await get<PageBody>(`${base}/api/compliance/people?bu=AZQORE&page=0&size=100`)
    expect(first.status).toBe(200)
    expect(first.body).toMatchObject({ page: 0, size: 100, totalItems: 375, totalPages: 4 })
    expect(first.body.items).toHaveLength(100)
    expect(first.body.items.every((row) => row.businessUnit === 'AZQORE')).toBe(true)
    const last = await get<PageBody>(`${base}/api/compliance/people?bu=AZQORE&page=3&size=100`)
    expect(last.body.items).toHaveLength(75)
    const atRisk = await get<PageBody>(`${base}/api/compliance/people?bu=AZQORE&state=AT_RISK`)
    expect(atRisk.body.totalItems).toBe(2)
    expect(atRisk.body.items.map((row) => row.state)).toEqual(['At Risk', 'At Risk'])
  })

  it('returns the detail of a person and 404 for someone unknown', async () => {
    const base = await start()
    const found = await get<PersonBody>(`${base}/api/compliance/people/adriana.esteves.00279`)
    expect(found.status).toBe(200)
    expect(found.body.person).toMatchObject({ id: 'adriana.esteves.00279', businessUnit: 'LCL' })
    expect(found.body.referenceDate).toBe('2026-12-10')
    expect(found.body.detail.personId).toBe('adriana.esteves.00279')
    expect(found.body.detail.obligations.length).toBeGreaterThan(0)
    expect((await fetch(`${base}/api/compliance/people/nobody.00000`, { headers: { Authorization: token('training') } })).status).toBe(404)
  })

  it('refuses roles other than Training', async () => {
    const base = await start()
    expect((await fetch(`${base}/api/compliance/people?bu=LCL`, { headers: { Authorization: token('manager') } })).status).toBe(403)
  })
})
