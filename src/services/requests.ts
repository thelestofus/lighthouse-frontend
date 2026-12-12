import { apiFetch } from './api'
import { afterLatency, dataSource, loadData } from './client'
import { getMyCourseObligations } from './course-obligations'
import { fetchNewRequestOptions, fetchRequests, mapRequest } from './requests-api'
import type { NewRequestInput, RequestsData } from './types/employee-records'

async function getRequestsFromApi(): Promise<RequestsData> {
  const [requests, newRequest] = await Promise.all([fetchRequests(), fetchNewRequestOptions()])
  return { requests: requests.map(mapRequest), newRequest }
}

export async function getRequests(): Promise<RequestsData> {
  const [data, obligations] = await Promise.all([
    dataSource() === 'api' ? getRequestsFromApi() : loadData<RequestsData>('employee/requests'),
    getMyCourseObligations(),
  ])
  const courses = data.newRequest.courses.filter((course) => !obligations.has(course.id))
  return { ...data, newRequest: { ...data.newRequest, courses } }
}

export async function sendRequest(input: NewRequestInput, idempotencyKey: string): Promise<void> {
  if (dataSource() !== 'api') {
    await afterLatency(undefined)
    return
  }
  await apiFetch('/api/learning/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(input),
  })
}
