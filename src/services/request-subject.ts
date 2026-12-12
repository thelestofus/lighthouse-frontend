import type { ApiLearningRequest } from './types/learning-api'
import type { CertificationRef } from './types/manager'

export function subjectOf(request: Pick<ApiLearningRequest, 'course' | 'certificationName'>): string {
  return request.course ?? request.certificationName ?? ''
}

export function certificationRefOf(request: Pick<ApiLearningRequest, 'certificationId' | 'certificationName'>): CertificationRef | null {
  if (!request.certificationId) return null
  return { id: request.certificationId, name: request.certificationName ?? request.certificationId }
}
