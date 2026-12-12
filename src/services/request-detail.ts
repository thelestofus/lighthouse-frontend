import { ApiError } from './api'
import { dataSource, loadData } from './client'
import { fetchRequest, mapRequestDetail } from './requests-api'
import type { RequestDetail } from './types/employee-records'

async function getRequestDetailFromApi(requestId: string): Promise<RequestDetail | null> {
  try {
    return mapRequestDetail(await fetchRequest(requestId))
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

export async function getRequestDetail(requestId: string): Promise<RequestDetail | null> {
  if (dataSource() === 'api') return getRequestDetailFromApi(requestId)
  const detail = await loadData<RequestDetail>('employee/request-detail')
  return detail.request.id === requestId ? detail : null
}
