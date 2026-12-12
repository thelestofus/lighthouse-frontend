import { afterLatency, dataSource, loadData } from './client'
import { fetchCertifications, fetchEvidence, mapCertifications, postCertification } from './certifications-api'
import type { NewCertificationInput } from './certifications-api'
import type { CertificationsData } from './types/employee-records'

export type { NewCertificationInput } from './certifications-api'

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

async function getCertificationsFromApi(): Promise<CertificationsData> {
  return mapCertifications(await fetchCertifications(), todayIso())
}

export function getCertifications(): Promise<CertificationsData> {
  return dataSource() === 'api' ? getCertificationsFromApi() : loadData<CertificationsData>('employee/certifications')
}

export async function registerCertification(input: NewCertificationInput, evidence: File, idempotencyKey: string): Promise<void> {
  if (dataSource() !== 'api') {
    await afterLatency(undefined)
    return
  }
  await postCertification(input, evidence, idempotencyKey)
}

export async function saveEvidence(certificationId: string, fileName: string): Promise<boolean> {
  const blob = await downloadEvidence(certificationId)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
  return true
}

export async function downloadEvidence(certificationId: string): Promise<Blob | null> {
  return dataSource() === 'api' ? fetchEvidence(certificationId) : afterLatency(null)
}
