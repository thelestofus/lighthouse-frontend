import { randomUUID } from 'node:crypto'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { pageOf, readSample } from './training-ops-samples.ts'

interface Counts {
  rowsRead: number
  accepted: number
  rejected: number
  unmatched: number | null
  added: number
  updated: number
  skipped: number
  rowsWithWarnings: number
}

interface BatchFile {
  id: string
  counts: Counts
}

interface Diagnostic {
  fileId: string
  severity: string
}

interface Batch {
  id: string
  status: string
  filesTotal: number
  filesProcessed: number
  totals: Counts
  files: BatchFile[]
}

interface Upload {
  batch: Batch
  polls: number
}

const MAX_FILE_BYTES = 20 * 1024 * 1024
const uploads: Upload[] = []

function baseline(): Batch {
  return readSample<Batch>('batch.json')
}

function sumCounts(files: readonly BatchFile[]): Counts {
  const totals: Counts = { rowsRead: 0, accepted: 0, rejected: 0, unmatched: 0, added: 0, updated: 0, skipped: 0, rowsWithWarnings: 0 }
  for (const file of files) {
    for (const key of Object.keys(totals) as (keyof Counts)[]) totals[key] = (totals[key] ?? 0) + (file.counts[key] ?? 0)
  }
  return totals
}

function uploadedFileCount(body: Buffer): number {
  return [...body.toString('latin1').matchAll(/name="files"; filename="([^"]+)"/g)].length
}

function createBatch(fileCount: number): Batch {
  const files = baseline().files.slice(0, fileCount)
  return { ...baseline(), id: randomUUID(), status: 'QUEUED', filesTotal: files.length, filesProcessed: 0, totals: sumCounts(files), files }
}

function stateOf({ batch, polls }: Upload): Batch {
  const filesProcessed = Math.min(polls * Math.ceil(batch.filesTotal / 3), batch.filesTotal)
  return { ...batch, status: filesProcessed >= batch.filesTotal ? 'COMPLETED' : 'RUNNING', filesProcessed }
}

function findBatch(id: string): Batch | null {
  const found = uploads.find((item) => item.batch.id === id)
  if (found) return stateOf(found)
  return id === baseline().id ? baseline() : null
}

function latestBatch(): Batch {
  const last = uploads.at(-1)
  return last ? stateOf(last) : baseline()
}

function summaryOf(batch: Batch) {
  const { files: _files, ...summary } = batch
  return summary
}

function list(request: MockRequest): MockReply {
  return { status: 200, body: pageOf([summaryOf(latestBatch())], request.url) }
}

function detail(request: MockRequest): MockReply {
  const polled = uploads.find((item) => item.batch.id === request.params.batchId)
  if (polled) polled.polls += 1
  const batch = findBatch(request.params.batchId ?? '')
  return batch ? { status: 200, body: batch } : { status: 404, body: 'Import batch not found.' }
}

function diagnostics(request: MockRequest): MockReply {
  const batch = findBatch(request.params.batchId ?? '')
  if (!batch) return { status: 404, body: 'Import batch not found.' }
  const severity = request.url.searchParams.get('severity')
  const fileIds = new Set(batch.files.map((file) => file.id))
  const items = readSample<{ items: Diagnostic[] }>('diagnostics.json').items.filter((item) => fileIds.has(item.fileId) && (severity === null || item.severity === severity))
  return { status: 200, body: pageOf(items, request.url) }
}

function upload(request: MockRequest): MockReply {
  const count = uploadedFileCount(request.body)
  if (count === 0) return { status: 400, body: 'Choose at least one file that is not empty.' }
  if (request.body.length > MAX_FILE_BYTES) return { status: 413, body: 'A file is above the 20 MB limit.' }
  const batch = createBatch(count)
  uploads.push({ batch, polls: 0 })
  return { status: 202, body: summaryOf(batch) }
}

export const importRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/compliance/imports', roles: ['training'], handle: list },
  { method: 'POST', pattern: '/api/compliance/imports', roles: ['training'], handle: upload },
  { method: 'GET', pattern: '/api/compliance/imports/:batchId', roles: ['training'], handle: detail },
  { method: 'GET', pattern: '/api/compliance/imports/:batchId/diagnostics', roles: ['training'], handle: diagnostics },
]
