import { UPLOAD_TIMEOUT_MS, apiFetch, apiJson } from './api'
import { ApiError } from './api-error'
import { maskedEmail } from '../lib/text'
import { datasetKind, datasetTitle, diagnosticText, outcomeText } from './imports-text'
import type { ImportBatchWire, ImportDiagnosticWire, ImportFileWire, ImportBatchSummaryWire, Page, UnmatchedRowWire } from './types/compliance-api'
import type { ImportDiagnostic, ImportFile, ImportProgress, ImportsData } from './types/training-ops'

const BASE = '/api/compliance/imports'
const DIAGNOSTIC_PAGE_SIZE = 200
const DIAGNOSTIC_PAGE_CAP = 5
const DIAGNOSTIC_SEVERITIES = ['ERROR', 'WARNING'] as const
const SAMPLE_ROWS = 5

export const UNRESOLVED_PERSON = 'Unresolved person'

const UNRESOLVED_RULE = 'The provider email is matched to HR after trimming and ignoring case. Names alone never match. No match keeps the row as unresolved.'
const UNRESOLVED_NEXT = 'The row stays visible in the provider history and is left out of employee numbers until a person is matched. It is never merged by name.'
const UNRESOLVED_RAW: Readonly<Record<UnmatchedRowWire['status'], string>> = {
  UNRESOLVED: 'Email address: {0} (masked), not found in HR',
  CONFLICT: 'Email address: {0} (masked), matches more than one person in HR',
}

const UPLOAD_HINTS = [
  'Rows already imported are skipped, so nothing is duplicated.',
  'Rows that match nobody are kept as unresolved and shown in Diagnostics.',
  'Out-of-range values and unclear numbers get a diagnostic, never a guess.',
]

export function mapImportFile(file: ImportFileWire): ImportFile {
  return {
    id: file.id,
    title: datasetTitle(file.datasetType, file.fileName),
    fileName: file.fileName,
    dataset: datasetKind(file.datasetKind),
    rowsRead: file.counts.rowsRead,
    accepted: file.counts.accepted,
    unmatched: file.counts.unmatched ?? 0,
    secondImport: { added: file.counts.added, skipped: file.counts.skipped },
  }
}

export function mapImportDiagnostic(item: ImportDiagnosticWire): ImportDiagnostic {
  const text = diagnosticText(item.code)
  return {
    id: String(item.id),
    type: text.type,
    file: item.fileName,
    row: item.rowNumber,
    raw: item.rawValue ?? item.detail,
    outcome: outcomeText(item.outcome),
    rule: text.rule,
    next: text.next,
  }
}

export function mapUnmatchedRow(row: UnmatchedRowWire): ImportDiagnostic {
  return {
    id: `unmatched:${row.fileId}:${row.rowNumber}`,
    type: UNRESOLVED_PERSON,
    file: row.fileName,
    row: row.rowNumber,
    raw: UNRESOLVED_RAW[row.status],
    rawValues: [maskedEmail(row.sourceEmail)],
    outcome: 'Unresolved',
    rule: UNRESOLVED_RULE,
    next: UNRESOLVED_NEXT,
    activity: { courseId: row.contentId, course: row.contentName, date: row.activityDate, hours: row.observedHours, completed: row.completed },
  }
}

export function mapImportProgress(batch: ImportBatchSummaryWire): ImportProgress {
  return { batchId: batch.id, status: batch.status, filesTotal: batch.filesTotal, filesProcessed: batch.filesProcessed }
}

function emptyImports(): ImportsData {
  return {
    files: [],
    diagnostics: [],
    unresolved: { count: 0, how: '', file: '', sampleRows: [], moreRows: 0 },
    uploadHints: UPLOAD_HINTS,
    initial: { fileId: '', diagnosticId: '' },
  }
}

async function fetchDiagnostics(batchId: string, severity: string): Promise<ImportDiagnosticWire[]> {
  const items: ImportDiagnosticWire[] = []
  for (let page = 0; page < DIAGNOSTIC_PAGE_CAP; page++) {
    const query = `severity=${severity}&page=${page}&size=${DIAGNOSTIC_PAGE_SIZE}`
    const result = await apiJson<Page<ImportDiagnosticWire>>(`${BASE}/${batchId}/diagnostics?${query}`)
    items.push(...result.items)
    if (page + 1 >= result.totalPages) break
  }
  return items
}

async function fetchAllDiagnostics(batchId: string): Promise<ImportDiagnosticWire[]> {
  const bySeverity = await Promise.all(DIAGNOSTIC_SEVERITIES.map((severity) => fetchDiagnostics(batchId, severity)))
  return bySeverity.flat()
}

async function fetchUnmatched(batchId: string): Promise<UnmatchedRowWire[]> {
  const items: UnmatchedRowWire[] = []
  for (let page = 0; page < DIAGNOSTIC_PAGE_CAP; page++) {
    const result = await apiJson<Page<UnmatchedRowWire>>(`${BASE}/${batchId}/unmatched?page=${page}&size=${DIAGNOSTIC_PAGE_SIZE}`)
    items.push(...result.items)
    if (page + 1 >= result.totalPages) break
  }
  return items
}

async function fetchUnmatchedIfServed(batchId: string): Promise<UnmatchedRowWire[]> {
  try {
    return await fetchUnmatched(batchId)
  } catch (error: unknown) {
    if (error instanceof ApiError && error.kind === 'notFound') return []
    throw error
  }
}

function unresolvedOf(batch: ImportBatchWire, rows: readonly UnmatchedRowWire[]): ImportsData['unresolved'] {
  const source = batch.files.find((file) => (file.counts.unmatched ?? 0) > 0)
  const count = batch.totals.unmatched ?? 0
  const sample = rows.slice(0, SAMPLE_ROWS).map((row) => row.rowNumber)
  return {
    count,
    how: 'IFCAM rows whose email matches no person in the HR file. They stay visible as unresolved and never count for anyone.',
    file: rows[0]?.fileName ?? source?.fileName ?? '',
    sampleRows: sample,
    moreRows: Math.max(0, count - sample.length),
  }
}

export async function fetchImports(): Promise<ImportsData> {
  const latest = await apiJson<Page<ImportBatchSummaryWire>>(`${BASE}?page=0&size=1`)
  const summary = latest.items[0]
  if (!summary) return emptyImports()
  const [batch, diagnostics, unmatched] = await Promise.all([
    apiJson<ImportBatchWire>(`${BASE}/${summary.id}`),
    fetchAllDiagnostics(summary.id),
    fetchUnmatchedIfServed(summary.id),
  ])
  const files = batch.files.map(mapImportFile)
  const mapped = [...unmatched.map(mapUnmatchedRow), ...diagnostics.map(mapImportDiagnostic)]
  return {
    files,
    diagnostics: mapped,
    unresolved: unresolvedOf(batch, unmatched),
    uploadHints: UPLOAD_HINTS,
    initial: { fileId: files[0]?.id ?? '', diagnosticId: mapped[0]?.id ?? '' },
  }
}

export async function uploadImports(files: readonly File[]): Promise<ImportProgress> {
  const body = new FormData()
  for (const file of files) body.append('files', file)
  const response = await apiFetch(BASE, { method: 'POST', body, timeoutMs: UPLOAD_TIMEOUT_MS })
  return mapImportProgress(await response.json())
}

export async function fetchImportProgress(batchId: string): Promise<ImportProgress> {
  return mapImportProgress(await apiJson<ImportBatchSummaryWire>(`${BASE}/${batchId}`))
}
