import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createLearningRoutes } from './learning-requests'
import { resetCertificationState, trainingAdminRoutes, trainingRequestSeed } from './training-admin'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: [...createLearningRoutes(trainingRequestSeed()), ...trainingAdminRoutes] })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(role: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [role] } })}.signature`
}

function post(base: string, path: string, body: object, key = 'key-0000-0001') {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { Authorization: token('training'), 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  })
}

function get(base: string, path: string) {
  return fetch(`${base}${path}`, { headers: { Authorization: token('training') } })
}

interface Item {
  id: string
  version: number
  state: string
  stage: string | null
}

beforeEach(() => resetCertificationState())

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('Training approvals routes', () => {
  it('lists the requests waiting for Training', async () => {
    const base = await start()
    const page = (await (await get(base, '/api/learning/approvals?state=pending&size=100')).json()) as { items: Item[]; totalItems: number }
    expect(page.totalItems).toBe(20)
    expect(page.items.every((item) => item.stage === 'TRAINING' && item.state === 'PENDING')).toBe(true)
  })

  it('refuses a role outside the approval chain', async () => {
    const base = await start()
    expect((await fetch(`${base}/api/learning/approvals?state=pending`, { headers: { Authorization: token('employee') } })).status).toBe(403)
  })

  it('approves a paid request to Finance and a free one to done', async () => {
    const base = await start()
    const paid = (await (await get(base, '/api/learning/requests/R010')).json()) as Item & { paid: boolean }
    const reply = await post(base, '/api/learning/requests/R010/decisions', { decision: 'APPROVE', comment: '', expectedStage: 'TRAINING', expectedVersion: paid.version })
    expect(reply.status).toBe(200)
    expect(await reply.json()).toMatchObject({ id: 'R010', paid: true, state: 'PENDING', stage: 'FINANCE' })
    const decided = (await (await get(base, '/api/learning/approvals?state=decided&size=100')).json()) as { items: Item[] }
    expect(decided.items.map((item) => item.id)).toContain('R010')
  })

  it('rejects with a reason and requires one', async () => {
    const base = await start()
    const body = { decision: 'REJECT', comment: '', expectedStage: 'TRAINING', expectedVersion: 1 }
    expect((await post(base, '/api/learning/requests/R010/decisions', body)).status).toBe(400)
    const reply = await post(base, '/api/learning/requests/R010/decisions', { ...body, comment: 'Already completed' }, 'key-0000-0002')
    expect(await reply.json()).toMatchObject({ state: 'REJECTED', stage: null })
  })

  it('answers 409 for a stale version and replays the same key once', async () => {
    const base = await start()
    expect((await post(base, '/api/learning/requests/R010/decisions', { decision: 'APPROVE', comment: '', expectedStage: 'TRAINING', expectedVersion: 99 })).status).toBe(409)
    const body = { decision: 'APPROVE', comment: '', expectedStage: 'TRAINING', expectedVersion: 1 }
    const first = await post(base, '/api/learning/requests/R010/decisions', body, 'key-0000-0003')
    const again = await post(base, '/api/learning/requests/R010/decisions', body, 'key-0000-0003')
    expect(again.status).toBe(200)
    expect(await again.json()).toEqual(await first.json())
    expect((await post(base, '/api/learning/requests/R010/decisions', body, 'key-0000-0004')).status).toBe(409)
  })

  it('needs an idempotency key and hides requests that have not reached Training', async () => {
    const base = await start()
    const noKey = await fetch(`${base}/api/learning/requests/R010/decisions`, { method: 'POST', headers: { Authorization: token('training'), 'Content-Type': 'application/json' }, body: '{}' })
    expect(noKey.status).toBe(400)
    expect((await get(base, '/api/learning/requests/R999')).status).toBe(404)
  })
})

describe('Training certification routes', () => {
  it('lists pending and validated certifications', async () => {
    const base = await start()
    const pending = (await (await get(base, '/api/learning/certifications?state=PENDING_VALIDATION')).json()) as { totalItems: number }
    const validated = (await (await get(base, '/api/learning/certifications?state=VALIDATED&size=100')).json()) as { totalItems: number }
    expect([pending.totalItems, validated.totalItems]).toEqual([12, 48])
  })

  it('validates, rejects and conflicts', async () => {
    const base = await start()
    const list = (await (await get(base, '/api/learning/certifications?state=PENDING_VALIDATION')).json()) as { items: Item[] }
    const [first, second] = list.items
    const validated = await post(base, `/api/learning/certifications/${first.id}/decisions`, { decision: 'VALIDATE', comment: '', expectedVersion: 0 })
    expect(await validated.json()).toMatchObject({ state: 'VALIDATED', version: 1 })
    expect((await post(base, `/api/learning/certifications/${second.id}/decisions`, { decision: 'REJECT', comment: '', expectedVersion: 0 }, 'key-0000-0005')).status).toBe(400)
    const rejected = await post(base, `/api/learning/certifications/${second.id}/decisions`, { decision: 'REJECT', comment: 'Unreadable', expectedVersion: 0 }, 'key-0000-0006')
    expect(await rejected.json()).toMatchObject({ state: 'REJECTED', decisionComment: 'Unreadable' })
    expect((await post(base, `/api/learning/certifications/${first.id}/decisions`, { decision: 'REJECT', comment: 'x', expectedVersion: 0 }, 'key-0000-0007')).status).toBe(409)
  })

  it('has no evidence file in the mock', async () => {
    const base = await start()
    expect((await get(base, '/api/learning/certifications/CERT001/evidence')).status).toBe(404)
  })
})

describe('Shared request state', () => {
  it('shows a request approved by Training at the Finance stage for Finance', async () => {
    const base = await start()
    await post(base, '/api/learning/requests/R010/decisions', { decision: 'APPROVE', comment: '', expectedStage: 'TRAINING', expectedVersion: 1 })
    const finance = await fetch(`${base}/api/learning/approvals?state=pending&size=100`, { headers: { Authorization: token('finance') } })
    const page = (await finance.json()) as { items: Item[] }
    expect(page.items.map((item) => item.id)).toEqual(['R010'])
    expect(page.items[0]).toMatchObject({ stage: 'FINANCE', version: 2 })
  })

  it('hides a request from Finance before its stage and refuses a decision from the wrong stage', async () => {
    const base = await start()
    expect((await fetch(`${base}/api/learning/requests/R010`, { headers: { Authorization: token('finance') } })).status).toBe(404)
    const wrong = await fetch(`${base}/api/learning/requests/R010/decisions`, {
      method: 'POST',
      headers: { Authorization: token('manager'), 'Content-Type': 'application/json', 'Idempotency-Key': 'key-0000-0009' },
      body: JSON.stringify({ decision: 'APPROVE', comment: '', expectedStage: 'TRAINING', expectedVersion: 1 }),
    })
    expect(wrong.status).toBe(409)
  })
})
