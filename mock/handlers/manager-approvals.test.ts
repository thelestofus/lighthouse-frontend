import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createLearningRoutes } from './learning-requests'
import { trainingRequestSeed } from './training-admin'

let server: Server | null = null

interface Item {
  id: string
  version: number
  state: string
  stage: string | null
}

interface Page {
  items: Item[]
  totalItems: number
}

async function start(): Promise<string> {
  server = createMockServer({ routes: createLearningRoutes(trainingRequestSeed()) })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(role: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [role] } })}.signature`
}

function list(base: string, role: string, state: string): Promise<Page> {
  return fetch(`${base}/api/learning/approvals?state=${state}&size=100`, { headers: { Authorization: token(role) } }).then((reply) => reply.json() as Promise<Page>)
}

function decide(base: string, id: string, body: object, key: string): Promise<Response> {
  return fetch(`${base}/api/learning/requests/${id}/decisions`, {
    method: 'POST',
    headers: { Authorization: token('manager'), 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('Manager approvals routes', () => {
  it('lists the requests at the Manager stage and the ones the Manager decided', async () => {
    const base = await start()
    const pending = await list(base, 'manager', 'pending')
    const decided = await list(base, 'manager', 'decided')
    expect(pending.totalItems).toBe(20)
    expect(pending.items.every((item) => item.stage === 'MANAGER' && item.state === 'PENDING')).toBe(true)
    expect(decided.items.some((item) => item.id === 'R001')).toBe(true)
    expect(pending.items.some((item) => decided.items.some((other) => other.id === item.id))).toBe(false)
  })

  it('approves a request to Training and shows it in the Training approvals', async () => {
    const base = await start()
    const reply = await decide(base, 'R008', { decision: 'APPROVE', comment: 'Fits the plan', expectedStage: 'MANAGER', expectedVersion: 0 }, 'key-manager-1')
    expect(reply.status).toBe(200)
    expect(await reply.json()).toMatchObject({ state: 'PENDING', stage: 'TRAINING', version: 1, decisions: [{ role: 'MANAGER', outcome: 'APPROVE', comment: 'Fits the plan' }] })
    expect((await list(base, 'manager', 'pending')).totalItems).toBe(19)
    expect((await list(base, 'manager', 'decided')).items.some((item) => item.id === 'R008')).toBe(true)
    expect((await list(base, 'training', 'pending')).items.some((item) => item.id === 'R008')).toBe(true)
  })

  it('rejects with a reason, refuses a rejection without one and ends the request', async () => {
    const base = await start()
    expect((await decide(base, 'R003', { decision: 'REJECT', comment: ' ', expectedStage: 'MANAGER', expectedVersion: 0 }, 'key-manager-2')).status).toBe(400)
    const reply = await decide(base, 'R003', { decision: 'REJECT', comment: 'Not now', expectedStage: 'MANAGER', expectedVersion: 0 }, 'key-manager-3')
    expect(await reply.json()).toMatchObject({ state: 'REJECTED', stage: null, steps: [{ role: 'MANAGER', status: 'no' }, { role: 'TRAINING', status: 'skip' }] })
    expect((await list(base, 'training', 'pending')).items.some((item) => item.id === 'R003')).toBe(false)
  })

  it('answers 409 with the current request for a stale version and replays the same key', async () => {
    const base = await start()
    const stale = await decide(base, 'R008', { decision: 'APPROVE', comment: '', expectedStage: 'MANAGER', expectedVersion: 7 }, 'key-manager-4')
    expect(stale.status).toBe(409)
    expect(await stale.json()).toMatchObject({ id: 'R008', version: 0, stage: 'MANAGER' })
    const body = { decision: 'APPROVE', comment: '', expectedStage: 'MANAGER', expectedVersion: 0 }
    const first = await decide(base, 'R008', body, 'key-manager-5')
    const again = await decide(base, 'R008', body, 'key-manager-5')
    expect(await again.json()).toEqual(await first.json())
    expect((await decide(base, 'R008', body, 'key-manager-6')).status).toBe(409)
  })
})
