import { fromFixture } from './client'
import type { RequestDetail } from './types/employee-records'

export async function getRequestDetail(requestId: string): Promise<RequestDetail | null> {
  const detail = await fromFixture<RequestDetail>(() => import('./fixtures/employee/request-detail.json') as Promise<{ default: RequestDetail }>)
  return detail.request.id === requestId ? detail : null
}
