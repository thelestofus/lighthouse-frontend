import { fromFixture } from './client'
import { getCertificationQueueData, toCertificateRow } from './certification-queue'
import type {
  CertificateRow,
  CertificationReview,
  CertificationReviewData,
  CertificationReviewExtras,
  CompliancePhase,
  ComplianceImpact,
  DocumentCheck,
} from './types/training-admin'

const MS_PER_DAY = 86_400_000

function getReviewData(): Promise<CertificationReviewData> {
  return fromFixture<CertificationReviewData>(() => import('./fixtures/training/certification-review.json') as Promise<{ default: CertificationReviewData }>)
}

export function shiftDate(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * MS_PER_DAY).toISOString().slice(0, 10)
}

function checksOf(certificate: CertificateRow, extras: CertificationReviewExtras): DocumentCheck[] {
  const { document } = extras
  const pairs: [DocumentCheck['field'], string, string][] = [
    ['Name', certificate.certificate, document.name],
    ['Issuer', certificate.issuer, document.issuer],
    ['Person', certificate.person, document.person],
    ['Obtained', certificate.obtained, document.obtained],
    ['Expires', certificate.expires, document.expires],
  ]
  return pairs.map(([field, registered, onDocument]) => ({ field, registered, onDocument, matches: registered === onDocument }))
}

function phasesOf(certificate: CertificateRow, windowDays: number): CompliancePhase[] {
  const windowStart = shiftDate(certificate.expires, -windowDays)
  return [
    { state: 'Compliant', from: certificate.obtained, to: shiftDate(windowStart, -1) },
    { state: 'At Risk', from: windowStart, to: certificate.expires },
    { state: 'Non-Compliant', from: shiftDate(certificate.expires, 1), to: null },
  ]
}

function impactOf(data: CertificationReviewData, extras: CertificationReviewExtras): ComplianceImpact {
  const total = data.obligations.total + 1
  return {
    obligationsTotalAfter: total,
    obligationsCompliant: data.obligations.compliant,
    obligationRatePercent: (100 * data.obligations.compliant) / total,
    employeeRatePercent: data.employeeRatePercent,
    overdueTrainings: extras.overdueTrainings,
  }
}

export async function getCertificationReview(certificateId: string): Promise<CertificationReview | null> {
  const [queue, data] = await Promise.all([getCertificationQueueData(), getReviewData()])
  const index = queue.certificates.findIndex((item) => item.id === certificateId)
  const record = queue.certificates[index]
  if (!record) return null
  const certificate = toCertificateRow(record, index, queue.referenceDate, queue.windowDays)
  const extras = data.records[certificateId]
  return {
    referenceDate: data.referenceDate,
    reviewer: data.reviewer,
    certificate,
    cost: 0,
    windowDays: data.windowDays,
    evidenceReference: extras?.reference ?? null,
    checks: extras ? checksOf(certificate, extras) : null,
    phases: phasesOf(certificate, data.windowDays),
    impact: extras ? impactOf(data, extras) : null,
    earlierCertificates: extras?.earlierCertificates ?? null,
    rejectionReasons: data.rejectionReasons,
    initial: { decision: '', roleRelevant: certificate.roleRelevant, reason: '' },
  }
}
