import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createFinanceRoutes } from './finance'

let server: Server | null = null

interface Page {
  items: { id: string; state: string; version: number; stage: string | null }[]
  totalItems: number
}

async function start(): Promise<string> {
  server = createMockServer({ routes: createFinanceRoutes() })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function decide(base: string, id: string, key: string, body: object): Promise<Response> {
  return fetch(`${base}/api/learning/requests/${id}/decisions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('finance learning handlers', () => {
  it('lists the requests waiting for Finance and the decided ones as pages', async () => {
    const base = await start()
    const pending = (await (await fetch(`${base}/api/learning/approvals?state=pending`)).json()) as Page
    const done = (await (await fetch(`${base}/api/learning/approvals?state=decided&size=5`)).json()) as Page
    expect(pending.items.map((item) => item.id)).toEqual(['REQ-MOCK0001', 'REQ-MOCK0002'])
    expect(done.items).toHaveLength(5)
    expect(done.totalItems).toBe(20)
    expect((await fetch(`${base}/api/learning/approvals?state=other`)).status).toBe(400)
  })

  it('approves a waiting request and replays the same answer for the same key', async () => {
    const base = await start()
    const first = await decide(base, 'REQ-MOCK0001', 'key-approve-1', { decision: 'APPROVE', comment: '', expectedStage: 'FINANCE', expectedVersion: 3 })
    expect(first.status).toBe(200)
    expect(await first.json()).toMatchObject({ state: 'APPROVED', stage: null, version: 4 })
    const replay = await decide(base, 'REQ-MOCK0001', 'key-approve-1', { decision: 'APPROVE', comment: '', expectedStage: 'FINANCE', expectedVersion: 3 })
    expect(replay.status).toBe(200)
    expect(await replay.json()).toMatchObject({ version: 4 })
    const pending = (await (await fetch(`${base}/api/learning/approvals?state=pending`)).json()) as Page
    expect(pending.totalItems).toBe(1)
  })

  it('rejects with a reason and refuses a rejection without one', async () => {
    const base = await start()
    expect((await decide(base, 'REQ-MOCK0002', 'key-reject-1', { decision: 'REJECT', comment: ' ', expectedStage: 'FINANCE', expectedVersion: 3 })).status).toBe(400)
    const rejected = await decide(base, 'REQ-MOCK0002', 'key-reject-2', { decision: 'REJECT', comment: 'Over budget', expectedStage: 'FINANCE', expectedVersion: 3 })
    expect(await rejected.json()).toMatchObject({ state: 'REJECTED', steps: [{}, {}, { role: 'FINANCE', status: 'no' }] })
  })

  it('answers 409 with the current request when the version is stale', async () => {
    const base = await start()
    const stale = await decide(base, 'REQ-MOCK0001', 'key-stale-01', { decision: 'APPROVE', comment: '', expectedStage: 'FINANCE', expectedVersion: 1 })
    expect(stale.status).toBe(409)
    expect(await stale.json()).toMatchObject({ id: 'REQ-MOCK0001', version: 3, stage: 'FINANCE' })
  })

  it('validates the key, the request id and the role', async () => {
    const base = await start()
    const body = { decision: 'APPROVE', comment: '', expectedStage: 'FINANCE', expectedVersion: 3 }
    expect((await decide(base, 'REQ-MOCK0001', 'short', body)).status).toBe(400)
    expect((await decide(base, 'REQ-NONE', 'key-missing-1', body)).status).toBe(404)
    expect((await fetch(`${base}/api/learning/requests/REQ-NONE`)).status).toBe(404)
    const forbidden = await fetch(`${base}/api/learning/approvals?state=pending`, { headers: { Authorization: `Bearer ${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify({ realm_access: { roles: ['employee'] } })).toString('base64url')}.x` } })
    expect(forbidden.status).toBe(403)
  })
})
