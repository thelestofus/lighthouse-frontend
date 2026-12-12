import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer()
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(role: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [role] } })}.signature`
}

function authorized(role = 'training'): { headers: Record<string, string> } {
  return { headers: { Authorization: token(role) } }
}

function jsonBody(body: object, method: string): RequestInit {
  return { method, headers: { Authorization: token('training'), 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

function upload(names: string[]): RequestInit {
  const parts = names.map((name) => `--b\r\nContent-Disposition: form-data; name="files"; filename="${name}"\r\nContent-Type: text/csv\r\n\r\na;b\r\n`)
  return { method: 'POST', headers: { Authorization: token('training'), 'Content-Type': 'multipart/form-data; boundary=b' }, body: `${parts.join('')}--b--\r\n` }
}

async function json<T>(response: Response): Promise<T> {
  return response.json() as Promise<T>
}

interface Batch {
  id: string
  status: string
  filesTotal: number
  filesProcessed: number
  files?: { id: string }[]
}

interface Page {
  items: { severity: string }[]
  totalItems: number
  totalPages: number
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('training operations handlers', () => {
  it('lists the latest batch and its files, and pages its diagnostics by severity', async () => {
    const base = await start()
    const latest = await json<{ items: Batch[]; totalItems: number }>(await fetch(`${base}/api/compliance/imports?page=0&size=1`, authorized()))
    expect(latest.items).toHaveLength(1)
    expect(latest.items[0].files).toBeUndefined()
    const batch = await json<Batch>(await fetch(`${base}/api/compliance/imports/${latest.items[0].id}`, authorized()))
    expect(batch.files).toHaveLength(20)
    const warnings = await json<Page>(await fetch(`${base}/api/compliance/imports/${batch.id}/diagnostics?severity=WARNING&page=0&size=5`, authorized()))
    expect(warnings.items).toHaveLength(5)
    expect(warnings.items.every((item) => item.severity === 'WARNING')).toBe(true)
    expect(warnings.totalPages).toBe(Math.ceil(warnings.totalItems / 5))
    const errors = await json<Page>(await fetch(`${base}/api/compliance/imports/${batch.id}/diagnostics?severity=ERROR&page=0&size=5`, authorized()))
    expect(errors.totalItems).toBe(0)
  })

  it('accepts an upload with 202 and advances the batch over a few polls', async () => {
    const base = await start()
    const created = await fetch(`${base}/api/compliance/imports`, upload(['a.csv', 'b.csv', 'c.csv', 'd.csv', 'e.csv', 'f.csv']))
    expect(created.status).toBe(202)
    const queued = await json<Batch>(created)
    expect(queued).toMatchObject({ status: 'QUEUED', filesTotal: 6, filesProcessed: 0 })
    const states: string[] = []
    for (let poll = 0; poll < 3; poll++) {
      const next = await json<Batch>(await fetch(`${base}/api/compliance/imports/${queued.id}`, authorized()))
      states.push(`${next.status}:${next.filesProcessed}`)
    }
    expect(states).toEqual(['RUNNING:2', 'RUNNING:4', 'COMPLETED:6'])
    const latest = await json<{ items: Batch[] }>(await fetch(`${base}/api/compliance/imports?page=0&size=1`, authorized()))
    expect(latest.items[0].id).toBe(queued.id)
  })

  it('rejects an upload without files and a request from the wrong role', async () => {
    const base = await start()
    const empty = await fetch(`${base}/api/compliance/imports`, { method: 'POST', headers: { Authorization: token('training'), 'Content-Type': 'multipart/form-data; boundary=b' }, body: '--b--\r\n' })
    expect(empty.status).toBe(400)
    expect((await fetch(`${base}/api/compliance/imports?page=0&size=1`, authorized('employee'))).status).toBe(403)
    expect((await fetch(`${base}/api/compliance/imports/missing`, authorized())).status).toBe(404)
  })

  it('pages the audit entries in the real shape', async () => {
    const base = await start()
    const first = await json<{ referenceDate: string; entries: unknown[]; page: number; totalItems: number; totalPages: number }>(await fetch(`${base}/api/compliance/audit?page=0&size=10`, authorized()))
    expect(first).toMatchObject({ referenceDate: '2026-12-12', page: 0, totalItems: 16, totalPages: 2 })
    expect(first.entries).toHaveLength(10)
  })

  it('creates a test copy, saves its parameters and restores them, and protects the baseline', async () => {
    const base = await start()
    const url = `${base}/api/compliance/scenarios`
    const baseline = (await json<{ id: string; kind: string }[]>(await fetch(url, authorized())))[0]
    expect(baseline.kind).toBe('BASELINE')
    const copy = await json<{ id: string; kind: string; parametersChangedBy: string | null; parametersChangedAt: string | null; parameters: { shortCourseMaxHours: number } }>(await fetch(url, jsonBody({ name: 'Test copy' }, 'POST')))
    expect(copy.kind).toBe('SIMULATION')
    expect([copy.parametersChangedBy, copy.parametersChangedAt]).toEqual([null, null])
    const parameters = { ...copy.parameters, shortCourseMaxHours: 25 }
    const saved = await json<typeof copy>(await fetch(`${url}/${copy.id}/parameters`, jsonBody(parameters, 'PUT')))
    expect(saved.parameters.shortCourseMaxHours).toBe(25)
    expect(saved.parametersChangedBy).toBe('training.demo')
    expect(saved.parametersChangedAt).not.toBeNull()
    expect((await fetch(`${url}/${copy.id}/recalculate`, jsonBody({}, 'POST'))).status).toBe(200)
    const restored = await json<typeof copy>(await fetch(`${url}/${copy.id}/reset`, jsonBody({}, 'POST')))
    expect(restored.parameters.shortCourseMaxHours).toBe(20)
    expect((await fetch(`${url}/${baseline.id}/parameters`, jsonBody(parameters, 'PUT'))).status).toBe(409)
    expect((await fetch(`${url}/${copy.id}/parameters`, jsonBody({ ...parameters, trainingWarningDaysShort: 0 }, 'PUT'))).status).toBe(400)
  })

  it('runs a sync, reads its detail and serves both CSV files', async () => {
    const base = await start()
    const url = `${base}/api/compliance/ifcam/syncs`
    const summary = await json<{ id: string; kept: number; downloads: { directory: string } }>(await fetch(url, jsonBody({}, 'POST')))
    expect(summary.kept).toBe(1118)
    expect(summary.downloads.directory).toBe(`/api/compliance/ifcam/syncs/${summary.id}/directory.csv`)
    const detail = await json<{ changes: unknown[]; exceptionList: unknown[] }>(await fetch(`${url}/${summary.id}`, authorized()))
    expect(detail.changes.length).toBeGreaterThan(0)
    expect(detail.exceptionList).toHaveLength(15)
    const report = await fetch(`${url}/${summary.id}/change-report.csv`, authorized())
    expect(report.headers.get('content-type')).toBe('text/csv; charset=utf-8')
    expect(Buffer.from(await report.arrayBuffer()).toString('utf8')).toMatch(/^\uFEFFExternalId,Action,Field,Before,After\r\n/)
    const directory = await fetch(`${url}/${summary.id}/directory.csv`, authorized())
    expect(Buffer.from(await directory.arrayBuffer()).toString('utf8')).toMatch(/^\uFEFFExternalId;Login;LastName;FirstName\r\n/)
  })

  it('serves the traced changes with one movement change and one HR-only change, filtered and paged', async () => {
    const base = await start()
    const url = `${base}/api/compliance/ifcam/syncs`
    const summary = await json<{ id: string }>(await fetch(url, jsonBody({}, 'POST')))
    const all = await json<{ items: { movementId: string | null; sourceFile: string | null; sourceRow: number | null }[]; totalItems: number }>(await fetch(`${url}/${summary.id}/changes`, authorized()))
    expect(all.totalItems).toBe(2)
    expect(all.items.map((item) => [item.movementId, item.sourceFile, item.sourceRow])).toEqual([
      ['M003', 'Employee_Movements.csv', 4],
      [null, null, null],
    ])
    const filtered = await json<{ items: { externalId: string }[] }>(await fetch(`${url}/${summary.id}/changes?externalId=I9000001&field=PositionTitle`, authorized()))
    expect(filtered.items.map((item) => item.externalId)).toEqual(['I9000001'])
    expect((await fetch(`${url}/00000000-0000-0000-0000-0000000000aa/changes`, authorized())).status).toBe(404)
  })

  it('refuses unknown sync runs and other roles', async () => {
    const base = await start()
    const url = `${base}/api/compliance/ifcam/syncs`
    expect((await fetch(`${url}/00000000-0000-0000-0000-0000000000aa`, authorized())).status).toBe(404)
    expect((await fetch(`${url}/00000000-0000-0000-0000-0000000000aa/directory.csv`, authorized())).status).toBe(404)
    expect((await fetch(url, { ...jsonBody({}, 'POST'), headers: { Authorization: token('employee') } })).status).toBe(403)
  })
})
