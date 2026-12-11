import { fromFixture } from './client'
import type { CertificationDetail } from './types/employee-records'

export async function getCertificationDetail(certificateId: string): Promise<CertificationDetail | null> {
  const detail = await fromFixture<CertificationDetail>(() => import('./fixtures/employee/certification-detail.json') as Promise<{ default: CertificationDetail }>)
  return detail.certificate.id === certificateId ? detail : null
}
