import { dataSource, loadData } from './client'
import { fetchSyncChanges, fetchSyncFile, readySync, runIfcamSync } from './sync-api'
import type { SyncFile } from './sync-api'
import type { ChangeTraceFilter, ChangeTracePage, SyncData } from './types/training-ops'

export type { SyncFile } from './sync-api'

export function getSync(): Promise<SyncData> {
  return dataSource() === 'api' ? Promise.resolve(readySync()) : loadData<SyncData>('training/sync')
}

export function syncRunsLive(): boolean {
  return dataSource() === 'api'
}

export function runSync(): Promise<SyncData> {
  return runIfcamSync()
}

export function getSyncChanges(syncId: string, filter: ChangeTraceFilter, page: number): Promise<ChangeTracePage> {
  return fetchSyncChanges(syncId, filter, page)
}

export async function downloadSyncFile(syncId: string, file: SyncFile): Promise<void> {
  const { blob, name } = await fetchSyncFile(syncId, file)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}
