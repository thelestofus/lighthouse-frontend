import fs from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { IfcamSyncDetailWire } from './types/compliance-api'

const detail = JSON.parse(fs.readFileSync('mock/samples/training-ops/sync.json', 'utf8')) as IfcamSyncDetailWire
const ID = detail.summary.id

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

function stubFetch(answers: Record<string, () => Response>) {
  const spy = vi.fn(async (path: string, init?: RequestInit) => {
    const answer = answers[`${init?.method ?? 'GET'} ${path}`]
    if (!answer) throw new Error(`Unexpected call ${init?.method ?? 'GET'} ${path}`)
    return answer()
  })
  vi.stubGlobal('fetch', spy)
  return spy
}

async function load() {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  return { api: await import('./sync-api'), sync: await import('./sync') }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('sync in api mode', () => {
  it('opens ready without calling the service and without invented inputs', async () => {
    const spy = stubFetch({})
    const { sync } = await load()
    const data = await sync.getSync()
    expect(spy).not.toHaveBeenCalled()
    expect(data).toMatchObject({ syncId: undefined, inputs: [], previousDirectoryDate: null, hrExportDate: null, initial: { step: 'ready' } })
    expect(sync.syncRunsLive()).toBe(true)
  })

  it('maps the run counts, causes, changes and exceptions', async () => {
    const { api } = await load()
    const data = api.mapSync(detail)
    expect(data).toMatchObject({ syncId: ID, referenceDate: '2026-12-10', initial: { step: 'done' }, manualEffortPersonDays: null })
    expect(data.result).toMatchObject({ kept: 1118, added: 128, removed: 24, exceptions: 15, fieldChanges: 1980, insight: null })
    expect(data.result.causes.map((cause) => [cause.title, cause.count])).toEqual([
      ['HR refresh', 1980],
      ['New joiner', 128],
      ['Departure', 24],
      ['Movements applied', 9],
    ])
    expect(data.result.changes[0]).toMatchObject({ id: 'c0', externalId: 'I9000001', field: 'PositionTitle', cause: 'HR refresh', hr: 'N/A', rule: 'N/A' })
    expect(data.result.changes.find((change) => change.type === 'Added')?.field).toBe('Whole record')
    expect(data.result.exceptionList).toEqual([
      expect.objectContaining({ id: 'ABSENT_FROM_HR', kind: 'Absent from HR', people: 13, status: null, source: 'N/A' }),
      expect.objectContaining({ id: 'UNKNOWN_BU_QUARANTINED', people: 1 }),
      expect.objectContaining({ id: 'MANAGER_EMPTY', people: 1, outcome: 'The manager is left empty.' }),
    ])
    expect(data.downloads.changeReport.facts).toContainEqual({ label: 'Field changes', value: 1980 })
    expect(data.downloads.directory.columns).toHaveLength(28)
  })

  it('merges every movement code under one cause and keeps an unknown exception code visible', async () => {
    const { api } = await load()
    expect(api.mapCauses({ 'MOV-1': 2, 'MOV-2': 3 })).toEqual([expect.objectContaining({ title: 'Movements applied', count: 5 })])
    expect(api.mapExceptions([{ externalId: 'A', code: 'NEW_CODE', field: '', detail: 'x' }])).toEqual([expect.objectContaining({ kind: 'NEW_CODE', rule: 'N/A', people: 1 })])
  })

  it('posts the run and then reads its detail', async () => {
    const spy = stubFetch({
      'POST /api/compliance/ifcam/syncs': () => json(detail.summary),
      [`GET /api/compliance/ifcam/syncs/${ID}`]: () => json(detail),
    })
    const { sync } = await load()
    const data = await sync.runSync()
    expect(spy).toHaveBeenCalledTimes(2)
    expect(data.syncId).toBe(ID)
  })

  it('downloads a file through the authenticated client', async () => {
    const spy = stubFetch({ [`GET /api/compliance/ifcam/syncs/${ID}/directory.csv`]: () => new Response('a;b', { headers: { 'Content-Type': 'text/csv' } }) })
    const { api } = await load()
    const file = await api.fetchSyncFile(ID, 'directory')
    expect(file.name).toBe('directory.csv')
    expect(await file.blob.text()).toBe('a;b')
    expect(spy.mock.calls[0][0]).toBe(`/api/compliance/ifcam/syncs/${ID}/directory.csv`)
  })

  it('fails the run on a service error', async () => {
    stubFetch({ 'POST /api/compliance/ifcam/syncs': () => json({ title: 'Forbidden', status: 403 }, 403) })
    const { sync } = await load()
    await expect(sync.runSync()).rejects.toMatchObject({ status: 403 })
  })

  it('asks for the changes of a run with the filters and the page, and maps the movement and the source', async () => {
    const page = {
      items: [
        { changeOrder: 7, externalId: 'I9000002', action: 'Modified', field: 'ManagerExternalId#', before: 'I9000011', after: 'I9000027', cause: 'M003', movementId: 'M003', sourceFile: 'Employee_Movements.csv', sourceRow: 4 },
        { changeOrder: 8, externalId: 'I9000002', action: 'Modified', field: 'PositionTitle', before: 'A', after: 'B', cause: 'HR_REFRESH', movementId: null, sourceFile: null, sourceRow: null },
      ],
      page: 1,
      size: 10,
      totalItems: 12,
      totalPages: 2,
    }
    const spy = stubFetch({ [`GET /api/compliance/ifcam/syncs/${ID}/changes?externalId=I9000002&field=ManagerExternalId%23&page=1&size=10`]: () => json(page) })
    const { api } = await load()
    const result = await api.fetchSyncChanges(ID, { externalId: 'I9000002', field: 'ManagerExternalId#' }, 1)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(result).toMatchObject({ page: 1, totalPages: 2, total: 12 })
    expect(result.items[0]).toMatchObject({ id: 'c7', movementId: 'M003', sourceFile: 'Employee_Movements.csv', sourceRow: 4, cause: 'Movements applied' })
    expect(result.items[1]).toMatchObject({ movementId: null, sourceFile: null, sourceRow: null, cause: 'HR refresh' })
  })

  it('leaves empty filters out of the changes request', async () => {
    const spy = stubFetch({ [`GET /api/compliance/ifcam/syncs/${ID}/changes?page=0&size=10`]: () => json({ items: [], page: 0, size: 10, totalItems: 0, totalPages: 0 }) })
    const { api } = await load()
    await api.fetchSyncChanges(ID, { externalId: '', field: '' }, 0)
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
