import { fromFixture } from './client'
import type { ManagerActions } from './types/manager'

export function getManagerActions(): Promise<ManagerActions> {
  return fromFixture<ManagerActions>(() => import('./fixtures/manager/actions.json') as Promise<{ default: ManagerActions }>)
}
