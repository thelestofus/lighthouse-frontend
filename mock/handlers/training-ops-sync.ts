import { randomUUID } from 'node:crypto'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { pageOf, readSample } from './training-ops-samples.ts'

interface Summary {
  id: string
  downloads: { directory: string; changeReport: string }
}

interface Change {
  externalId: string
  type: string
  field: string
  before: string
  after: string
}

interface ChangeTrace {
  externalId: string
  field: string
}

interface Detail {
  summary: Summary
  changes: Change[]
  exceptionList: unknown[]
}

const BASE = '/api/compliance/ifcam/syncs'
const BOM = '﻿'
const runs: Detail[] = []

function baseline(): Detail {
  return readSample<Detail>('sync.json')
}

function createRun(): Detail {
  const sample = baseline()
  const id = randomUUID()
  const downloads = { directory: `${BASE}/${id}/directory.csv`, changeReport: `${BASE}/${id}/change-report.csv` }
  const run = { ...sample, summary: { ...sample.summary, id, downloads } }
  runs.push(run)
  return run
}

function find(id: string): Detail | null {
  return runs.find((run) => run.summary.id === id) ?? (id === baseline().summary.id ? baseline() : null)
}

function quoted(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

function changeReportCsv(detail: Detail): string {
  const rows = detail.changes.map((change) => [change.externalId, change.type, change.field, change.before, change.after].map(quoted).join(','))
  return `${BOM}${['ExternalId,Action,Field,Before,After', ...rows].join('\r\n')}\r\n`
}

function directoryCsv(detail: Detail): string {
  const ids = [...new Set(detail.changes.filter((change) => change.type !== 'Removed').map((change) => change.externalId))]
  return `${BOM}${['ExternalId;Login;LastName;FirstName', ...ids.map((id) => `${id};;;`)].join('\r\n')}\r\n`
}

function changes(request: MockRequest): MockReply {
  if (!find(request.params.syncId ?? '')) return { status: 404, body: 'Sync run not found.' }
  const externalId = request.url.searchParams.get('externalId')
  const field = request.url.searchParams.get('field')
  const matching = readSample<ChangeTrace[]>('sync-changes.json').filter((change) => (!externalId || change.externalId === externalId) && (!field || change.field === field))
  return { status: 200, body: pageOf(matching, request.url) }
}

function run(): MockReply {
  return { status: 200, body: createRun().summary }
}

function detail(request: MockRequest): MockReply {
  const found = find(request.params.syncId ?? '')
  return found ? { status: 200, body: found } : { status: 404, body: 'Sync run not found.' }
}

function file(name: string, content: (found: Detail) => string) {
  return (request: MockRequest): MockReply => {
    const found = find(request.params.syncId ?? '')
    if (!found) return { status: 404, body: 'Sync run not found.' }
    return { status: 200, text: content(found), headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"` } }
  }
}

export const syncRoutes: MockRoute[] = [
  { method: 'POST', pattern: BASE, roles: ['training'], handle: run },
  { method: 'GET', pattern: `${BASE}/:syncId`, roles: ['training'], handle: detail },
  { method: 'GET', pattern: `${BASE}/:syncId/changes`, roles: ['training'], handle: changes },
  { method: 'GET', pattern: `${BASE}/:syncId/directory.csv`, roles: ['training'], handle: file('directory.csv', directoryCsv) },
  { method: 'GET', pattern: `${BASE}/:syncId/change-report.csv`, roles: ['training'], handle: file('change-report.csv', changeReportCsv) },
]
