import { fromFixture } from './client'
import type { RequestsData } from './types/employee-records'

export function getRequests(): Promise<RequestsData> {
  return fromFixture<RequestsData>(() => import('./fixtures/employee/requests.json') as Promise<{ default: RequestsData }>)
}
