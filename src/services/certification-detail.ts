import { ApiError } from './api'
import { fetchCertification, mapCertificationDetail } from './certifications-api'
import { dataSource, loadData } from './client'
import { todayIso } from './certifications'
import type { CertificationDetail } from './types/employee-records'

async function getCertificationDetailFromApi(certificateId: string): Promise<CertificationDetail | null> {
  try {
    return mapCertificationDetail(await fetchCertification(certificateId), todayIso())
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

export async function getCertificationDetail(certificateId: string): Promise<CertificationDetail | null> {
  if (dataSource() === 'api') return getCertificationDetailFromApi(certificateId)
  const detail = await loadData<CertificationDetail>('employee/certification-detail')
  return detail.certificate.id === certificateId ? detail : null
}
