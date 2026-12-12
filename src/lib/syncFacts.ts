import type { SyncSummaryFacts } from '../services/types/insights'
import type { SyncResult } from '../services/types/training-ops'

const MAX_ITEMS = 20

export function syncSummaryFacts(result: SyncResult): SyncSummaryFacts {
  return {
    kept: result.kept,
    added: result.added,
    removed: result.removed,
    exceptions: result.exceptions,
    fieldChanges: result.fieldChanges,
    causes: result.causes.slice(0, MAX_ITEMS).map((cause) => ({ cause: cause.title, count: cause.count })),
    exceptionTypes: result.exceptionList.slice(0, MAX_ITEMS).map((item) => ({ type: item.kind, count: item.people })),
  }
}
