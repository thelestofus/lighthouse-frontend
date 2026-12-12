import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createCatalogueRoutes, seedCourses } from './catalogue'
import { createEmployeeRecordsRoutes } from './employee-records'

let server: Server | null = null

async function start(): Promise<string> {
  const courses = seedCourses()
  server = createMockServer({ routes: [...createEmployeeRecordsRoutes([], courses), ...createCatalogueRoutes(courses)] })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(role: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [role] } })}.signature`
}

function send(base: string, method: string, path: string, role: string, body?: unknown): Promise<Response> {
  return fetch(`${base}${path}`, { method, headers: { Authorization: token(role), 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
}

interface Page {
  items: { id: string; active: boolean; version: number }[]
  totalItems: number
  totalPages: number
  size: number
}

const valid = { courseId: 'C99999', title: 'Brand new', provider: 'IFCAM', providerContentId: 'X-1', category: 'Compliance', durationHours: 1.5, costEur: 0, active: true, externalUrl: 'https://x.invalid/n', expectedVersion: null }

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('catalogue routes', () => {
  it('pages the whole catalogue with the demo paid course', async () => {
    const base = await start()
    const page = (await (await send(base, 'GET', '/api/learning/catalog?size=100', 'employee')).json()) as Page
    expect(page.items).toHaveLength(100)
    expect(page.totalItems).toBe(386)
    expect(page.totalPages).toBe(4)
    const demo = (await (await send(base, 'GET', '/api/learning/catalog?q=demo-paid', 'training')).json()) as Page
    expect(demo.items.map((item) => item.id)).toEqual(['DEMO-PAID-01'])
  })

  it('filters by provider and active and rejects a bad size', async () => {
    const base = await start()
    const ifcam = (await (await send(base, 'GET', '/api/learning/catalog?provider=ifcam&size=100', 'manager')).json()) as Page
    expect(ifcam.totalItems).toBe(42)
    expect(((await (await send(base, 'GET', '/api/learning/catalog?active=false', 'training')).json()) as Page).totalItems).toBe(0)
    expect((await send(base, 'GET', '/api/learning/catalog?size=101', 'employee')).status).toBe(400)
    expect((await send(base, 'GET', '/api/learning/catalog?page=-1', 'employee')).status).toBe(400)
  })

  it('opens a course and answers 404 for an unknown one', async () => {
    const base = await start()
    expect((await send(base, 'GET', '/api/learning/catalog/C00001', 'employee')).status).toBe(200)
    expect((await send(base, 'GET', '/api/learning/catalog/NOPE', 'employee')).status).toBe(404)
  })

  it('creates a course and refuses a duplicate id', async () => {
    const base = await start()
    const created = await send(base, 'POST', '/api/learning/catalog', 'training', valid)
    expect(created.status).toBe(201)
    expect(((await created.json()) as { version: number }).version).toBe(0)
    expect((await send(base, 'POST', '/api/learning/catalog', 'training', valid)).status).toBe(409)
  })

  it('returns field errors for an invalid course', async () => {
    const base = await start()
    const response = await send(base, 'POST', '/api/learning/catalog', 'training', { ...valid, title: ' ', costEur: -1, provider: '' })
    const body = (await response.json()) as { errors: { field: string }[] }
    expect(response.status).toBe(400)
    expect(body.errors.map((error) => error.field)).toEqual(['title', 'costEur', 'completeWhenActive'])
  })

  it('updates with the expected version and refuses a stale one', async () => {
    const base = await start()
    const updated = await send(base, 'PUT', '/api/learning/catalog/C00001', 'training', { ...valid, courseId: 'C00001', expectedVersion: 0 })
    expect(((await updated.json()) as { version: number }).version).toBe(1)
    expect((await send(base, 'PUT', '/api/learning/catalog/C00001', 'training', { ...valid, expectedVersion: 0 })).status).toBe(409)
    expect((await send(base, 'PUT', '/api/learning/catalog/NOPE', 'training', { ...valid, expectedVersion: 0 })).status).toBe(404)
    expect((await send(base, 'PUT', '/api/learning/catalog/C00001', 'training', { ...valid, expectedVersion: null })).status).toBe(400)
  })

  it('deactivates a course and then refuses a request for it', async () => {
    const base = await start()
    const done = await send(base, 'POST', '/api/learning/catalog/C00001/deactivate', 'training')
    expect(((await done.json()) as { active: boolean }).active).toBe(false)
    expect((await send(base, 'POST', '/api/learning/catalog/NOPE/deactivate', 'training')).status).toBe(404)
    const request = await fetch(`${base}/api/learning/requests`, {
      method: 'POST',
      headers: { Authorization: token('employee'), 'Content-Type': 'application/json', 'Idempotency-Key': 'key-12345' },
      body: JSON.stringify({ courseId: 'C00001', justification: 'I need it for my project' }),
    })
    expect(request.status).toBe(409)
  })

  it('keeps writes for training only', async () => {
    const base = await start()
    expect((await send(base, 'POST', '/api/learning/catalog', 'employee', valid)).status).toBe(403)
    expect((await send(base, 'POST', '/api/learning/catalog/C00001/deactivate', 'manager')).status).toBe(403)
  })
})
