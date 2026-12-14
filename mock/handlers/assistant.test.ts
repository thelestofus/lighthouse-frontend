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

function headersOf(role: string): Record<string, string> {
  const payload = Buffer.from(JSON.stringify({ realm_access: { roles: [role] } })).toString('base64url')
  return { 'Content-Type': 'application/json', Authorization: `Bearer h.${payload}.s` }
}

function ask(base: string, role: string, question: unknown, conversationId?: string): Promise<Response> {
  return fetch(`${base}/api/learning/assistant/questions`, { method: 'POST', headers: headersOf(role), body: JSON.stringify({ question, conversationId }) })
}

function get(base: string, role: string, path: string): Promise<Response> {
  return fetch(`${base}/api/learning/assistant/${path}`, { headers: headersOf(role) })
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

  it('adds a request decisions proposal for training, finance and manager when asked to approve or about pending ones', async () => {
    const base = await start()
    for (const [role, stage] of [['training', 'TRAINING'], ['finance', 'FINANCE'], ['manager', 'MANAGER']]) {
      const body = (await (await ask(base, role, 'What can I approve?')).json()) as { proposal?: { type: string; stage: string; requests: { requestId: string; stage: string; version: number; costEur: number }[] } }
      expect(body.proposal?.type).toBe('REQUEST_DECISIONS')
      expect(body.proposal?.stage).toBe(stage)
      expect(body.proposal?.requests.length).toBeGreaterThan(0)
      expect(body.proposal?.requests.every((request) => request.stage === stage && typeof request.version === 'number' && request.costEur >= 0)).toBe(true)
    }
    const pendente = (await (await ask(base, 'finance', 'o que está pendente?')).json()) as { proposal?: { type: string } }
    expect(pendente.proposal?.type).toBe('REQUEST_DECISIONS')
    const employee = (await (await ask(base, 'employee', 'approve')).json()) as { proposal?: unknown }
    expect(employee.proposal).toBeUndefined()
  })

  it('keeps a conversation per role, lists it newest first and returns its turns', async () => {
    const base = await start()
    const first = (await (await ask(base, 'employee', 'What is overdue?')).json()) as { conversationId: string }
    const second = (await (await ask(base, 'employee', 'Another topic')).json()) as { conversationId: string }
    expect(second.conversationId).not.toBe(first.conversationId)
    const followUp = (await (await ask(base, 'employee', 'And next week?', first.conversationId)).json()) as { conversationId: string }
    expect(followUp.conversationId).toBe(first.conversationId)
    const list = (await (await get(base, 'employee', 'conversations?page=0&size=20')).json()) as { items: { id: string; title: string }[]; totalItems: number }
    expect(list.items.slice(0, 2).map((item) => item.title)).toEqual(['What is overdue?', 'Another topic'])
    expect(list.totalItems).toBe(list.items.length)
    const detail = (await (await get(base, 'employee', `conversations/${first.conversationId}`)).json()) as { turns: { sequence: number; question: string; answer: { answer: string; conversationId?: string } }[] }
    expect(detail.turns.map((turn) => [turn.sequence, turn.question])).toEqual([[1, 'What is overdue?'], [2, 'And next week?']])
    expect(detail.turns[0]?.answer.answer.length).toBeGreaterThan(0)
    expect(detail.turns[0]?.answer.conversationId).toBeUndefined()
    const other = (await (await get(base, 'manager', 'conversations')).json()) as { items: { id: string }[] }
    expect(other.items.map((item) => item.id)).not.toContain(first.conversationId)
  })

  it('interrupts a slow question without adding it to the conversation', async () => {
    const base = await start()
    const first = await (await ask(base, 'employee', 'First')).json() as { conversationId: string }
    const id = crypto.randomUUID()
    const path = '/api/learning/assistant/questions'
    const slow = assistantRoutes.find((route) => route.pattern === path && route.roles.includes('employee'))!
    const pending = slow.handle({
      method: 'POST', url: new URL(path, base), params: {}, headers: {}, roles: ['employee'], correlationId: id,
      body: Buffer.from(JSON.stringify({ question: 'slow', conversationId: first.conversationId })),
    })
    const cancelled = await fetch(`${base}${path}/${id}/cancel`, { method: 'POST', headers: headersOf('employee') })
    expect(cancelled.status).toBe(204)
    expect((await pending).status).toBe(204)
    await ask(base, 'employee', 'Next', first.conversationId)
    const result = await (await get(base, 'employee', `conversations/${first.conversationId}`)).json() as { turns: { question: string }[] }
    expect(result.turns.map((turn) => turn.question)).toEqual(['First', 'Next'])
  })

  it('answers 404 for an unknown conversation', async () => {
    const base = await start()
    expect((await get(base, 'employee', 'conversations/missing')).status).toBe(404)
    expect((await ask(base, 'employee', 'Hello', 'missing')).status).toBe(404)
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
