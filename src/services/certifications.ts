import { fromFixture } from './client'
import type { CertificationsData } from './types/employee-records'

export function getCertifications(): Promise<CertificationsData> {
  return fromFixture<CertificationsData>(() => import('./fixtures/employee/certifications.json') as Promise<{ default: CertificationsData }>)
}
