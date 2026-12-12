import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createEmployeeRecordsRoutes } from './employee-records'
import type { LearningRequest } from './finance'

let server: Server | null = null

async function start(store: LearningRequest[] = []): Promise<string> {
  server = createMockServer({ routes: createEmployeeRecordsRoutes(store) })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function post(base: string, body: unknown, key = 'key-12345'): Promise<Response> {
  return fetch(`${base}/api/learning/requests`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) })
}

async function items(base: string, path: string): Promise<{ id: string; stage?: string }[]> {
  return ((await (await fetch(`${base}${path}`)).json()) as { items: { id: string; stage?: string }[] }).items
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('employee requests routes', () => {
  it('lists the seeded request and finds it by id', async () => {
    const base = await start()
    expect((await items(base, '/api/learning/requests/mine')).map((request) => request.id)).toEqual(['R055'])
    expect((await fetch(`${base}/api/learning/requests/R055`)).status).toBe(200)
    expect((await fetch(`${base}/api/learning/requests/NOPE`)).status).toBe(404)
  })

  it('creates a request that waits for the Manager and replays the same key', async () => {
    const base = await start()
    const [course] = await items(base, '/api/learning/catalog')
    const first = await post(base, { courseId: course.id, justification: 'I need it for my project' })
    const created = (await first.json()) as { id: string }
    expect(first.status).toBe(201)
    const replay = (await (await post(base, { courseId: course.id, justification: 'I need it for my project' })).json()) as { id: string }
    expect(replay.id).toBe(created.id)
    const listed = await items(base, '/api/learning/requests/mine')
    expect(listed).toHaveLength(2)
    expect(listed[0]).toMatchObject({ id: created.id, stage: 'MANAGER' })
  })

  it('writes the new request to the shared store at the Manager stage', async () => {
    const store: LearningRequest[] = []
    const base = await start(store)
    const [course] = await items(base, '/api/learning/catalog')
    await post(base, { courseId: course.id, justification: 'I need it for my project' })
    expect(store).toHaveLength(1)
    expect(store[0]).toMatchObject({ stage: 'MANAGER', state: 'PENDING', person: 'Adriana Esteves' })
  })

  it('answers 400 for an invalid body and 409 for an unknown course', async () => {
    const base = await start()
    expect((await post(base, { courseId: '', justification: '' })).status).toBe(400)
    expect((await post(base, { courseId: 'NOPE', justification: 'I need it for my project' })).status).toBe(409)
  })
})

const BOUNDARY = 'testboundary'

function multipart(fields: Record<string, string>, fileName: string | null): string {
  const parts = Object.entries(fields).map(([name, value]) => `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`)
  const file = fileName ? `--${BOUNDARY}\r\nContent-Disposition: form-data; name="evidence"; filename="${fileName}"\r\nContent-Type: text/plain\r\n\r\nabc\r\n` : ''
  return `${parts.join('')}${file}--${BOUNDARY}--\r\n`
}

function postCertification(base: string, fields: Record<string, string>, fileName: string | null): Promise<Response> {
  return fetch(`${base}/api/learning/certifications`, { method: 'POST', headers: { 'Content-Type': `multipart/form-data; boundary=${BOUNDARY}` }, body: multipart(fields, fileName) })
}

const VALID = { name: 'New certificate', issuer: 'Issuer', obtainedDate: '2026-01-01', expirationDate: '2027-01-01', roleRelevant: 'true' }

describe('employee certifications routes', () => {
  it('registers a certification with its evidence', async () => {
    const base = await start()
    const created = await postCertification(base, VALID, 'proof.txt')
    expect(created.status).toBe(201)
    expect(await created.json()).toMatchObject({ name: 'New certificate', state: 'PENDING_VALIDATION', hasEvidenceFile: true, evidenceFileName: 'proof.txt' })
    expect((await items(base, '/api/learning/certifications/mine')).map((certification) => certification.id)).toEqual(['CRT-MOCK0002', 'CERT055'])
  })

  it('answers 400 without the evidence and 404 for an unknown certification', async () => {
    const base = await start()
    expect((await postCertification(base, VALID, null)).status).toBe(400)
    expect((await fetch(`${base}/api/learning/certifications/NOPE`)).status).toBe(404)
  })
})
