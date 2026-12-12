import { apiJson } from './api'
import { PARAMETER_LABELS, auditText } from './audit-text'
import type { AuditEntryWire, AuditPageWire } from './types/compliance-api'
import type { AuditData, AuditEntry, AuditPeriod, AuditRole } from './types/training-ops'

const PAGE_SIZE = 50
const PAGE_CAP = 10
const DAY_MS = 86_400_000
const ROLES: readonly AuditRole[] = ['Employee', 'Manager', 'Training', 'Finance', 'System']
const EXPORT_COLUMNS = ['When', 'Actor', 'Actor role', 'Event type', 'Event', 'Before', 'After', 'Source file', 'Source row']
const NOT_APPLICABLE = 'Not applicable'

function auditRole(role: string): AuditRole {
  return ROLES.find((candidate) => candidate === role) ?? 'System'
}

function periodOf(date: string, referenceDate: string): AuditPeriod {
  const days = Math.floor((Date.parse(referenceDate) - Date.parse(date)) / DAY_MS)
  if (days <= 7) return 'Last 7 days'
  return days <= 14 ? '8 to 14 days ago' : '15 to 30 days ago'
}

function parseParameters(text: string | null | undefined): Record<string, unknown> {
  if (!text) return {}
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null ? { ...value } : {}
  } catch {
    return {}
  }
}

interface Change {
  labels: string[]
  before: string[]
  after: string[]
}

function parameterChange(entry: AuditEntryWire): Change {
  const previous = parseParameters(entry.details.old)
  const current = parseParameters(entry.details.new)
  const changed = Object.keys(PARAMETER_LABELS).filter((key) => previous[key] !== current[key])
  return { labels: changed.map((key) => PARAMETER_LABELS[key]), before: changed.map((key) => String(previous[key])), after: changed.map((key) => String(current[key])) }
}

function afterSummary(entry: AuditEntryWire): { text: string; values: (string | number)[] } {
  const { details } = entry
  if (entry.eventType === 'CALCULATION_RUN') return { text: '{0} obligations', values: [Number(details.obligations)] }
  if (entry.eventType === 'IFCAM_SYNC_RUN') return { text: '{0} field changes', values: [Number(details.fieldChanges)] }
  if (entry.eventType === 'IMPORT_FAILED') return { text: details.errorClass ?? NOT_APPLICABLE, values: [] }
  if (entry.eventType === 'SCENARIO_CREATED') return { text: details.name ?? NOT_APPLICABLE, values: [] }
  return { text: NOT_APPLICABLE, values: [] }
}

export function mapAuditEntry(entry: AuditEntryWire, referenceDate: string): AuditEntry {
  const text = auditText(entry.eventType)
  const change = entry.eventType.startsWith('SCENARIO_') ? parameterChange(entry) : null
  const eventValues = entry.eventType === 'IMPORT_REQUESTED' ? [Number(entry.details.filesTotal)] : []
  const summary = change && change.labels.length > 0 ? { text: change.after.join(', '), values: [] } : afterSummary(entry)
  return {
    id: entry.id,
    date: entry.date,
    time: entry.time,
    actor: entry.actor,
    actorNote: null,
    role: auditRole(entry.role),
    eventType: text.type,
    event: text.event,
    eventValues,
    before: change && change.labels.length > 0 ? change.before.join(', ') : NOT_APPLICABLE,
    after: summary.text,
    afterValues: summary.values,
    sourceFile: entry.sourceFile ?? text.source,
    sourceRow: entry.sourceRow ?? (change && change.labels.length > 0 ? change.labels.join(', ') : entry.targetId),
    period: (entry.period as AuditPeriod | null | undefined) ?? periodOf(entry.date, referenceDate),
  }
}

export async function fetchAudit(): Promise<AuditData> {
  const first = await apiJson<AuditPageWire>(`/api/compliance/audit?page=0&size=${PAGE_SIZE}`)
  const entries = [...first.entries]
  for (let page = 1; page < Math.min(first.totalPages, PAGE_CAP); page++) {
    entries.push(...(await apiJson<AuditPageWire>(`/api/compliance/audit?page=${page}&size=${PAGE_SIZE}`)).entries)
  }
  const mapped = entries.map((entry) => mapAuditEntry(entry, first.referenceDate))
  return { referenceDate: first.referenceDate, entries: mapped, exportColumns: EXPORT_COLUMNS, initial: { entryId: mapped[0]?.id ?? '' } }
}
