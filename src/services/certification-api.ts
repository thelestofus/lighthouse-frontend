import { apiJson, ApiError } from './api'
import { fetchAllPages, todayIso } from './api-pages'
import type { ApiCertification } from './types/learning-api'
import type { CertificateRecord, CertificationQueueData, ValidationState } from './types/training-admin'

export const WARNING_WINDOW_DAYS = 60
const QUEUE_STATES = ['PENDING_VALIDATION', 'VALIDATED'] as const

function validationOf(certification: ApiCertification): ValidationState {
  if (certification.state === 'PENDING_VALIDATION') return 'Pending'
  return certification.state === 'REJECTED' ? 'Rejected' : 'Validated'
}

export function certificateFromApi(certification: ApiCertification): CertificateRecord {
  return {
    id: certification.id,
    person: certification.person,
    certificate: certification.name,
    issuer: certification.issuer,
    obtained: certification.obtainedDate,
    expires: certification.expirationDate,
    roleRelevant: certification.roleRelevant,
    validation: validationOf(certification),
  }
}

export async function fetchCertificationQueueData(): Promise<CertificationQueueData> {
  const groups = await Promise.all(QUEUE_STATES.map((state) => fetchAllPages<ApiCertification>(`/api/learning/certifications?state=${state}`)))
  return { referenceDate: todayIso(), windowDays: WARNING_WINDOW_DAYS, certificates: groups.flat().map(certificateFromApi) }
}

export async function fetchCertification(certificationId: string): Promise<ApiCertification | null> {
  try {
    return await apiJson<ApiCertification>(`/api/learning/certifications/${encodeURIComponent(certificationId)}`)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}
