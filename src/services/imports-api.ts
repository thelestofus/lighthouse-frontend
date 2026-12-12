import { UPLOAD_TIMEOUT_MS, apiFetch, apiJson } from './api'
import { datasetKind, datasetTitle, diagnosticText, outcomeText } from './imports-text'
import type { ImportBatchWire, ImportDiagnosticWire, ImportFileWire, ImportBatchSummaryWire, Page } from './types/compliance-api'
import type { ImportDiagnostic, ImportFile, ImportProgress, ImportsData } from './types/training-ops'

const BASE = '/api/compliance/imports'
const DIAGNOSTIC_PAGE_SIZE = 200
const DIAGNOSTIC_PAGE_CAP = 5
const DIAGNOSTIC_SEVERITIES = ['ERROR', 'WARNING'] as const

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

function unresolvedOf(batch: ImportBatchWire): ImportsData['unresolved'] {
  const source = batch.files.find((file) => (file.counts.unmatched ?? 0) > 0)
  return {
    count: batch.totals.unmatched ?? 0,
    how: 'IFCAM rows whose email matches no person in the HR file. They stay visible as unresolved and never count for anyone.',
    file: source?.fileName ?? '',
    sampleRows: [],
    moreRows: 0,
  }
}

export async function fetchImports(): Promise<ImportsData> {
  const latest = await apiJson<Page<ImportBatchSummaryWire>>(`${BASE}?page=0&size=1`)
  const summary = latest.items[0]
  if (!summary) return emptyImports()
  const [batch, diagnostics] = await Promise.all([apiJson<ImportBatchWire>(`${BASE}/${summary.id}`), fetchAllDiagnostics(summary.id)])
  const files = batch.files.map(mapImportFile)
  const mapped = diagnostics.map(mapImportDiagnostic)
  return {
    files,
    diagnostics: mapped,
    unresolved: unresolvedOf(batch),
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
