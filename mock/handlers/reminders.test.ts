import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createReminderRoutes, DIRECT_REPORTS, REMINDER_DUE_BY } from './reminders'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: createReminderRoutes() })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function command(overrides: object = {}) {
  return {
    dueBy: REMINDER_DUE_BY,
    message: 'Please finish',
    recipients: [{ personId: DIRECT_REPORTS[0]?.personId, courseIds: ['C00012'], expectedDeadlines: { C00012: '2021-03-17' } }],
    ...overrides,
  }
}

function send(base: string, key: string, body: object): Promise<Response> {
  return fetch(`${base}/api/learning/reminders`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('reminder handlers', () => {
  it('sends a reminder, replays the same answer for the same key and lists it', async () => {
    const base = await start()
    const first = await send(base, 'key-00001', command())
    expect(first.status).toBe(201)
    const created = (await first.json()) as { id: string }
    const replay = await send(base, 'key-00001', command())
    expect(((await replay.json()) as { id: string }).id).toBe(created.id)
    const sent = (await (await fetch(`${base}/api/learning/reminders/sent`)).json()) as { totalItems: number }
    expect(sent.totalItems).toBe(1)
  })

  it('refuses a bad key, an empty message and an empty recipient list with 400', async () => {
    const base = await start()
    expect((await send(base, 'short', command())).status).toBe(400)
    expect((await send(base, 'key-00002', command({ message: '   ' }))).status).toBe(400)
    expect((await send(base, 'key-00003', command({ recipients: [] }))).status).toBe(400)
  })

  it('answers 404 for a person outside the team and 409 when a deadline changed', async () => {
    const base = await start()
    const outsider = command({ recipients: [{ personId: 'someone-else', courseIds: ['C00012'], expectedDeadlines: {} }] })
    expect((await send(base, 'key-00004', outsider)).status).toBe(404)
    const stale = command({ recipients: [{ personId: DIRECT_REPORTS[0]?.personId, courseIds: ['C00012'], expectedDeadlines: { C00012: '2021-04-01' } }] })
    expect((await send(base, 'key-00005', stale)).status).toBe(409)
    expect((await send(base, 'key-00006', command({ dueBy: '2020-01-01' }))).status).toBe(409)
  })

  it('lists the differences in the 409 problem body', async () => {
    const base = await start()
    const personId = DIRECT_REPORTS[0]?.personId
    const stale = command({ recipients: [{ personId, courseIds: ['C00012', 'C00007'], expectedDeadlines: { C00012: '2021-04-01', C00007: '2021-03-17' } }] })
    const response = await send(base, 'key-00007', stale)
    expect(response.headers.get('Content-Type')).toContain('application/problem+json')
    const body = (await response.json()) as { title: string; status: number; differences: unknown }
    expect(body).toMatchObject({ status: 409 })
    expect(body.differences).toEqual([{ personId, courseId: 'C00012', expectedDeadline: '2021-04-01', currentDeadline: '2021-03-17' }])
  })

  it('knows the direct reports and open deadlines of the manager team', async () => {
    const base = await start()
    const recipient = { personId: 'duarte.azevedo.01201', courseIds: ['NOPE'], expectedDeadlines: {} }
    const unknownCourse = await send(base, 'key-00008', command({ recipients: [recipient] }))
    expect(unknownCourse.status).toBe(409)
    const body = (await unknownCourse.json()) as { differences: { currentDeadline: string | null }[] }
    expect(body.differences).toEqual([{ personId: 'duarte.azevedo.01201', courseId: 'NOPE', expectedDeadline: null, currentDeadline: null }])
  })

  it('answers 429 with Retry-After from the sixth reminder in an hour', async () => {
    const base = await start()
    for (let index = 0; index < 5; index++) expect((await send(base, `key-1000${index}`, command())).status).toBe(201)
    const sixth = await send(base, 'key-10005', command())
    expect(sixth.status).toBe(429)
    expect(Number(sixth.headers.get('Retry-After'))).toBeGreaterThan(3500)
  })
})
