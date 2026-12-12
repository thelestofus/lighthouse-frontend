import { UPLOAD_TIMEOUT_MS, apiFetch, apiJson } from './api'
import { causeText, downloadSpecs, exceptionText } from './sync-text'
import type { IfcamChangeTraceWire, IfcamChangeWire, IfcamExceptionWire, IfcamSyncDetailWire, IfcamSyncSummaryWire, Page } from './types/compliance-api'
import type { ChangeTrace, ChangeTraceFilter, ChangeTracePage, FieldChange, SyncCause, SyncData, SyncException, SyncResult } from './types/training-ops'

const BASE = '/api/compliance/ifcam/syncs'
const WHOLE_RECORD = 'Whole record'
const ALL_FIELDS = '*'
const CHANGES_PAGE_SIZE = 10

export type SyncFile = 'directory' | 'changeReport'

const FILE_NAMES: Readonly<Record<SyncFile, string>> = { directory: 'directory.csv', changeReport: 'change-report.csv' }

export function mapCauses(counts: Readonly<Record<string, number>>): SyncCause[] {
  const byTitle = new Map<string, SyncCause>()
  for (const [code, count] of Object.entries(counts)) {
    const { title, why } = causeText(code)
    const known = byTitle.get(title)
    byTitle.set(title, { key: title, title, why, count: (known?.count ?? 0) + count })
  }
  return [...byTitle.values()].sort((a, b) => b.count - a.count)
}

export function mapChanges(changes: readonly IfcamChangeWire[]): FieldChange[] {
  return changes.map((change, index) => ({
    id: `c${index}`,
    externalId: change.externalId,
    field: change.field === ALL_FIELDS ? WHOLE_RECORD : change.field,
    type: change.type,
    before: change.before,
    after: change.after,
    hr: 'N/A',
    rule: 'N/A',
    cause: causeText(change.cause).title,
  }))
}

function mapChangeTrace(change: IfcamChangeTraceWire): ChangeTrace {
  return {
    id: `c${change.changeOrder}`,
    externalId: change.externalId,
    type: change.action,
    field: change.field === ALL_FIELDS ? WHOLE_RECORD : change.field,
    before: change.before,
    after: change.after,
    cause: causeText(change.cause).title,
    movementId: change.movementId,
    sourceFile: change.sourceFile,
    sourceRow: change.sourceRow,
  }
}

export function mapChangePage(page: Page<IfcamChangeTraceWire>): ChangeTracePage {
  return { items: page.items.map(mapChangeTrace), page: page.page, totalPages: page.totalPages, total: page.totalItems }
}

export function mapExceptions(list: readonly IfcamExceptionWire[]): SyncException[] {
  const people = new Map<string, Set<string>>()
  for (const item of list) people.set(item.code, (people.get(item.code) ?? new Set()).add(item.externalId))
  return [...people].map(([code, ids]) => ({ id: code, ...exceptionText(code), people: ids.size, status: null, source: 'N/A' }))
}

function mapResult(detail: IfcamSyncDetailWire): SyncResult {
  const { summary } = detail
  return {
    kept: summary.kept,
    added: summary.added,
    removed: summary.removed,
    exceptions: summary.exceptions,
    fieldChanges: summary.fieldChanges,
    insight: null,
    causes: mapCauses(summary.causes),
    changes: mapChanges(detail.changes),
    exceptionList: mapExceptions(detail.exceptionList),
  }
}

function syncData(summary: IfcamSyncSummaryWire | null, result: SyncResult, syncId?: string): SyncData {
  return {
    syncId,
    referenceDate: summary?.referenceDate ?? null,
    previousDirectoryDate: null,
    hrExportDate: null,
    inputs: [],
    manualEffortPersonDays: null,
    run: { steps: [] },
    result,
    downloads: downloadSpecs(result.fieldChanges),
    initial: { step: syncId ? 'done' : 'ready', lineId: result.changes[0]?.id ?? '', exceptionId: result.exceptionList[0]?.id ?? '' },
  }
}

export function mapSync(detail: IfcamSyncDetailWire): SyncData {
  return syncData(detail.summary, mapResult(detail), detail.summary.id)
}

export function readySync(): SyncData {
  const empty: SyncResult = { kept: 0, added: 0, removed: 0, exceptions: 0, fieldChanges: 0, insight: null, causes: [], changes: [], exceptionList: [] }
  return syncData(null, empty)
}

export async function runIfcamSync(): Promise<SyncData> {
  const summary = await apiJson<IfcamSyncSummaryWire>(BASE, { method: 'POST', timeoutMs: UPLOAD_TIMEOUT_MS })
  return mapSync(await apiJson<IfcamSyncDetailWire>(`${BASE}/${summary.id}`))
}

export async function fetchSyncFile(syncId: string, file: SyncFile): Promise<{ blob: Blob; name: string }> {
  const response = await apiFetch(`${BASE}/${encodeURIComponent(syncId)}/${FILE_NAMES[file]}`)
  return { blob: await response.blob(), name: FILE_NAMES[file] }
}

export async function fetchSyncChanges(syncId: string, filter: ChangeTraceFilter, page: number): Promise<ChangeTracePage> {
  const params = new URLSearchParams()
  if (filter.externalId) params.set('externalId', filter.externalId)
  if (filter.field) params.set('field', filter.field)
  params.set('page', String(page))
  params.set('size', String(CHANGES_PAGE_SIZE))
  return mapChangePage(await apiJson<Page<IfcamChangeTraceWire>>(`${BASE}/${encodeURIComponent(syncId)}/changes?${params}`))
}
