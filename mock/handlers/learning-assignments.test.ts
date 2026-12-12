import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createAssignmentRoutes, EMPLOYEE_ID } from './learning-assignments'
import { sharedCourses } from './catalogue'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: createAssignmentRoutes() })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function post(base: string, path: string, body: unknown): Promise<Response> {
  return fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

async function mine(base: string): Promise<{ id: string; state: string; type: string }[]> {
  return ((await (await fetch(`${base}/api/learning/assignments/mine`)).json()) as { items: { id: string; state: string; type: string }[] }).items
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('assignment routes', () => {
  it('lists the seeded recommendations and accepts them once', async () => {
    const base = await start()
    expect((await mine(base)).map((item) => [item.id, item.state])).toEqual([['ASG-SEED1', 'ASSIGNED'], ['ASG-SEED2', 'ASSIGNED']])
    const accepted = await post(base, '/api/learning/assignments/accept', { assignmentIds: ['ASG-SEED1'] })
    expect(accepted.status).toBe(200)
    expect((await mine(base)).map((item) => item.state)).toEqual(['ACCEPTED', 'ASSIGNED'])
    expect((await post(base, '/api/learning/assignments/ASG-SEED1/accept', {})).status).toBe(200)
    expect((await post(base, '/api/learning/assignments/accept', { assignmentIds: ['NOPE'] })).status).toBe(404)
    expect((await post(base, '/api/learning/assignments/accept', { assignmentIds: [] })).status).toBe(400)
  })

  it('recommends and assigns in bulk, skipping people who already have the course', async () => {
    const base = await start()
    const course = sharedCourses.find((candidate) => candidate.active)
    const command = { personIds: [EMPLOYEE_ID], courseId: course?.id, type: 'RECOMMENDED' }
    const first = await post(base, '/api/learning/assignments/bulk', command)
    expect(first.status).toBe(201)
    expect(((await first.json()) as { created: unknown[] }).created).toHaveLength(1)
    const again = await post(base, '/api/learning/assignments/bulk', command)
    expect(await again.json()).toMatchObject({ created: [], skippedPersonIds: [EMPLOYEE_ID] })
    expect((await mine(base)).map((item) => item.type)).toContain('RECOMMENDED')
    const mandatory = await post(base, '/api/learning/assignments/bulk', { ...command, type: 'MANDATORY', targetDate: '2099-01-01' })
    expect(mandatory.status).toBe(201)
  })

  it('refuses invalid commands', async () => {
    const base = await start()
    const course = sharedCourses.find((candidate) => candidate.active)
    expect((await post(base, '/api/learning/assignments/bulk', { personIds: [], courseId: course?.id, type: 'RECOMMENDED' })).status).toBe(400)
    expect((await post(base, '/api/learning/assignments/bulk', { personIds: [EMPLOYEE_ID], courseId: course?.id, type: 'MANDATORY' })).status).toBe(400)
    expect((await post(base, '/api/learning/assignments/bulk', { personIds: [EMPLOYEE_ID], courseId: 'NOPE', type: 'RECOMMENDED' })).status).toBe(409)
    expect((await post(base, '/api/learning/assignments/bulk', { personIds: ['stranger'], courseId: course?.id, type: 'RECOMMENDED' })).status).toBe(403)
  })
})
