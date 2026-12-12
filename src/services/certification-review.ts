import { WARNING_WINDOW_DAYS, certificateFromApi, fetchCertification } from './certification-api'
import { dayOf, todayIso } from './api-pages'
import { dataSource, loadData } from './client'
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
  return loadData<CertificationReviewData>('training/certification-review')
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

const REJECTION_REASONS = ['The evidence is not readable.', 'The document is for another person.', 'The dates do not match the document.']

async function getCertificationReviewFromApi(certificateId: string): Promise<CertificationReview | null> {
  const wire = await fetchCertification(certificateId)
  if (!wire) return null
  const referenceDate = todayIso()
  const certificate = toCertificateRow(certificateFromApi(wire), -2, referenceDate, WARNING_WINDOW_DAYS)
  return {
    referenceDate,
    reviewer: '',
    certificate,
    cost: wire.costEur,
    windowDays: WARNING_WINDOW_DAYS,
    evidenceReference: wire.evidenceReference,
    checks: null,
    phases: phasesOf(certificate, WARNING_WINDOW_DAYS),
    impact: null,
    earlierCertificates: null,
    rejectionReasons: REJECTION_REASONS,
    hasRecord: true,
    version: wire.version,
    registeredOn: dayOf(wire.createdAt),
    decidedOn: dayOf(wire.decidedAt),
    decisionComment: wire.decisionComment,
    initial: { decision: '', roleRelevant: wire.roleRelevant, reason: '' },
  }
}

export async function getCertificationReview(certificateId: string): Promise<CertificationReview | null> {
  if (dataSource() === 'api') return getCertificationReviewFromApi(certificateId)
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
    hasRecord: extras !== undefined,
    version: 0,
    registeredOn: null,
    decidedOn: null,
    decisionComment: null,
    initial: { decision: '', roleRelevant: certificate.roleRelevant, reason: '' },
  }
}
