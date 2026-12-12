import { getSyncChanges } from '../services/sync'
import type { ChangeTraceFilter } from '../services/types/training-ops'
import { useResource } from './useResource'

export function useSyncChanges(syncId: string, filter: ChangeTraceFilter, page: number) {
  return useResource(() => getSyncChanges(syncId, filter, page), `sync-changes:${syncId}:${filter.externalId}:${filter.field}:${page}`)
}
