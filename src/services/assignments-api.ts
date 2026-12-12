import { apiJson } from './api'
import { fetchAllPages } from './api-pages'
import type { ApiAssignment, ApiBulkAssignmentResult, NewAssignmentInput } from './types/learning-api'

export function fetchMyAssignments(): Promise<ApiAssignment[]> {
  return fetchAllPages<ApiAssignment>('/api/learning/assignments/mine')
}

export function fetchTeamAssignments(): Promise<ApiAssignment[]> {
  return fetchAllPages<ApiAssignment>('/api/learning/assignments/team')
}

export function postEnrolment(courseId: string): Promise<ApiAssignment> {
  return apiJson<ApiAssignment>('/api/learning/enrolments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ courseId }),
  })
}

export function postAcceptAssignments(assignmentIds: string[]): Promise<ApiAssignment[]> {
  return apiJson<ApiAssignment[]>('/api/learning/assignments/accept', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assignmentIds }),
  })
}

export function postBulkAssignment(input: NewAssignmentInput): Promise<ApiBulkAssignmentResult> {
  return apiJson<ApiBulkAssignmentResult>('/api/learning/assignments/bulk', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
}
