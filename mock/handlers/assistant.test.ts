import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { mergeByRole } from './index'
import { assistantRoutes } from './assistant'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: mergeByRole(assistantRoutes) })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function ask(base: string, role: string, question: unknown): Promise<Response> {
  const payload = Buffer.from(JSON.stringify({ realm_access: { roles: [role] } })).toString('base64url')
  return fetch(`${base}/api/learning/assistant/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer h.${payload}.s` },
    body: JSON.stringify({ question }),
  })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('assistant handlers', () => {
  it('answers each role with evidence and a data date', async () => {
    const base = await start()
    for (const role of ['employee', 'manager', 'training', 'finance']) {
      const body = (await (await ask(base, role, 'How many?')).json()) as { answer: string; evidence: unknown[]; dataAsOf: string; proposal?: unknown }
      expect(body.answer.length).toBeGreaterThan(0)
      expect(body.evidence).toHaveLength(1)
      expect(body.dataAsOf).toBe('2026-12-10T00:00:00Z')
      expect(body.proposal).toBeUndefined()
    }
  })

  it('adds a reminder proposal for a manager asking to remind', async () => {
    const base = await start()
    const body = (await (await ask(base, 'manager', 'Remind who has a course due by Friday')).json()) as { proposal: { type: string; recipients: unknown[] } }
    expect(body.proposal.type).toBe('REMINDER')
    expect(body.proposal.recipients).toHaveLength(3)
    const employee = (await (await ask(base, 'employee', 'remind me')).json()) as { proposal?: unknown }
    expect(employee.proposal).toBeUndefined()
  })

  it('refuses a blank question and simulates 429 with Retry-After and 503', async () => {
    const base = await start()
    expect((await ask(base, 'manager', '   ')).status).toBe(400)
    const busy = await ask(base, 'manager', 'is it busy')
    expect(busy.status).toBe(429)
    expect(busy.headers.get('Retry-After')).toBe('5')
    expect((await ask(base, 'manager', 'is it unavailable')).status).toBe(503)
  })
})
