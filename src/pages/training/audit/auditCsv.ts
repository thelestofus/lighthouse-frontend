import type { Formatter } from '../../../lib/format'
import { csvBlob, toCsv } from '../../../lib/csv'
import type { AuditEntry } from '../../../services/types/training-ops'

type Translate = (key: string, ...values: (string | number)[]) => string
type Cell = (entry: AuditEntry) => string

export function auditCsv(entries: readonly AuditEntry[], columns: readonly string[], t: Translate, fmt: Formatter): Blob {
  const cells: Record<string, Cell> = {
    When: (entry) => (entry.time ? `${fmt.date(entry.date)} ${entry.time}` : fmt.date(entry.date)),
    Actor: (entry) => t(entry.actor),
    'Actor role': (entry) => t(entry.role),
    'Event type': (entry) => t(entry.eventType),
    Event: (entry) => t(entry.event, ...(entry.eventValues ?? [])),
    Before: (entry) => t(entry.before),
    After: (entry) => t(entry.after, ...(entry.afterValues ?? [])),
    'Source file': (entry) => t(entry.sourceFile),
    'Source row': (entry) => t(entry.sourceRow),
  }
  const rows = entries.map((entry) => columns.map((name) => cells[name]?.(entry) ?? ''))
  return csvBlob(toCsv(columns.map((name) => t(name)), rows))
}
