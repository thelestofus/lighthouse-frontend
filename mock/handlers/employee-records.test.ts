import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { createEmployeeRecordsRoutes } from './employee-records'
import { EMPLOYEE_ID } from './learning-assignments'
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

function upload(base: string, fields: Record<string, string>, fileName: string | null): Promise<Response> {
  const parts = Object.entries(fields).map(([name, value]) => `--B\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`)
  const file = fileName ? [`--B\r\nContent-Disposition: form-data; name="evidence"; filename="${fileName}"\r\nContent-Type: application/pdf\r\n\r\n%PDF-1.4 sample\r\n`] : []
  return fetch(`${base}/api/learning/certifications`, { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=B' }, body: [...parts, ...file, '--B--\r\n'].join('') })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('learning path routes', () => {
  it('shares an edited path with the employee and preserves the first deadline on replay', async () => {
    const base = await start()
    const paths = base + '/api/learning/paths'
    const [course] = await items(base, '/api/learning/catalog')
    const modules = [{ courseId: course.id, mandatory: true }]
    const send = (url: string, body: unknown, method = 'POST') =>
      fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const created = await send(paths, { title: 'Starter', modules })
    expect(created.status).toBe(201)
    const { pathId, revision } = await created.json() as { pathId: string; revision: number }
    const url = paths + '/' + pathId
    const edited = await send(url, { title: 'Introduction', modules, revision }, 'PUT')
    expect(edited.status).toBe(200)
    const assignment = { personId: EMPLOYEE_ID, targetDate: '2099-12-01', revision }
    expect((await send(url + '/assignments', assignment)).status).toBe(409)
    assignment.revision = (await edited.json() as { revision: number }).revision
    expect(await (await send(url + '/assignments', assignment)).json()).toMatchObject({ created: true })
    const replay = await send(url + '/assignments', { ...assignment, targetDate: '2099-12-02' })
    expect(await replay.json()).toMatchObject({ created: false, targetDate: assignment.targetDate })
    const mine = await (await fetch(paths + '/mine')).json() as { pathId: string }[]
    expect(mine.filter((item) => item.pathId === pathId)).toEqual([expect.objectContaining({ title: 'Introduction', dueOn: assignment.targetDate })])
  })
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
    expect(await created.clone().text()).toContain('CRT-MOCK')
    expect(await created.json()).toMatchObject({ name: 'New certificate', state: 'PENDING_VALIDATION', hasEvidenceFile: true, evidenceFileName: 'proof.txt' })
    expect((await items(base, '/api/learning/certifications/mine')).map((certification) => certification.id)).toEqual(['CRT-MOCK0002', 'CERT055'])
  })

  it('registers a paid certification with a linked request at the Manager stage', async () => {
    const store: LearningRequest[] = []
    const base = await start(store)
    const created = await postCertification(base, { ...VALID, paid: 'true', costEur: '450', justification: 'Needed for the role', renewsCertificationId: 'CERT055' }, 'proof.txt')
    const certification = (await created.json()) as { id: string; requestId: string }
    expect(created.status).toBe(201)
    expect(store[0]).toMatchObject({ id: certification.requestId, certificationId: certification.id, certificationName: 'New certificate', courseId: null, course: null, costEur: 450, paid: true, stage: 'MANAGER', state: 'PENDING', justification: 'Needed for the role' })
    const [mine] = (await items(base, '/api/learning/certifications/mine')) as unknown as { id: string; paid: boolean; requestId: string; requestState: string; requestStage: string }[]
    expect(mine).toMatchObject({ id: certification.id, paid: true, requestId: certification.requestId, requestState: 'PENDING', requestStage: 'MANAGER' })
    const renewed = (await (await fetch(`${base}/api/learning/certifications/CERT055`)).json()) as { renewedBy: string }
    expect(renewed.renewedBy).toBe(certification.id)
  })

  it('refuses a paid certification without a positive cost and creates no request', async () => {
    const store: LearningRequest[] = []
    const base = await start(store)
    expect((await postCertification(base, { ...VALID, paid: 'true' }, 'proof.txt')).status).toBe(400)
    expect((await postCertification(base, { ...VALID, paid: 'true', costEur: '0' }, 'proof.txt')).status).toBe(400)
    expect(store).toHaveLength(0)
  })

  it('answers 400 without the evidence and 404 for an unknown certification', async () => {
    const base = await start()
    expect((await postCertification(base, VALID, null)).status).toBe(400)
    expect((await fetch(`${base}/api/learning/certifications/NOPE`)).status).toBe(404)
  })

  it('stores an uploaded evidence file and serves it back', async () => {
    const base = await start()
    const created = await upload(base, { name: 'Cert', issuer: 'Issuer', obtainedDate: '2026-01-01', expirationDate: '2027-01-01', roleRelevant: 'true' }, 'proof.pdf')
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: string }
    const evidence = await fetch(`${base}/api/learning/certifications/${id}/evidence`)
    expect(evidence.status).toBe(200)
    expect(evidence.headers.get('content-type')).toBe('application/pdf')
    expect(evidence.headers.get('content-disposition')).toContain('proof.pdf')
    expect(await evidence.text()).toBe('%PDF-1.4 sample')
    expect((await fetch(`${base}/api/learning/certifications/CERT055/evidence`)).status).toBe(404)
  })

  it('refuses a certificate without a file and serves the path and platform access', async () => {
    const base = await start()
    expect((await upload(base, { name: 'Cert' }, null)).status).toBe(400)
    const paths = (await (await fetch(`${base}/api/learning/paths/mine`)).json()) as { id: string; status: string }[]
    expect(paths.map((path) => [path.id, path.status])).toEqual([['LP001', 'IN_PROGRESS']])
    const access = (await (await fetch(`${base}/api/learning/platform-access/mine`)).json()) as { platforms: { platform: string; state: string }[] }
    expect(access.platforms.map((item) => [item.platform, item.state])).toEqual([['IFCAM', 'ACTIVE'], ['LinkedIn', 'UNKNOWN'], ['Pluralsight', 'UNKNOWN']])
  })
})
