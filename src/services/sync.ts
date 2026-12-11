import { fromFixture } from './client'
import type { SyncData } from './types/training-ops'

export function getSync(): Promise<SyncData> {
  return fromFixture<SyncData>(() => import('./fixtures/training/sync.json') as Promise<{ default: SyncData }>)
}
