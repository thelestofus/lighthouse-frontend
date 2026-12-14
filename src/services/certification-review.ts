import { WARNING_WINDOW_DAYS, certificateFromApi, fetchCertification } from './certification-api'
import { dayOf, todayIso } from './api-pages'
import { requestLinkOf } from './certifications-api'
import { dataSource, loadData } from './client'
import { getCertificationQueueData, toCertificateRow } from './certification-queue'
import { readCertificationDocument } from './insights'
import type { Lang } from '../i18n/languages'
import type { CertificateReading } from './types/insights'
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
    personId: wire.personId,
    cost: wire.costEur,
    request: requestLinkOf(wire),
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

function words(value: string): string[] {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== '' && !/^\d+$/.test(word))
    .sort()
}

function sameText(registered: string, read: string): boolean {
  const left = words(registered)
  const right = words(read)
  return left.length > 0 && left.join(' ') === right.join(' ')
}

export function checksFromReading(certificate: CertificateRow, reading: CertificateReading): DocumentCheck[] {
  const text = (field: DocumentCheck['field'], registered: string, read: string | null): DocumentCheck => ({
    field,
    registered,
    onDocument: read?.trim() ?? '',
    matches: read !== null && sameText(registered, read),
  })
  const date = (field: DocumentCheck['field'], registered: string, read: string | null): DocumentCheck => ({
    field,
    registered,
    onDocument: read ?? '',
    matches: read !== null && read === registered,
  })
  return [
    text('Name', certificate.certificate, reading.name),
    text('Issuer', certificate.issuer, reading.issuer),
    text('Person', certificate.person, reading.person),
    date('Obtained', certificate.obtained, reading.obtained),
    date('Expires', certificate.expires, reading.expires),
  ]
}

export async function getDocumentChecks(review: CertificationReview, language: Lang): Promise<DocumentCheck[] | null> {
  if (dataSource() !== 'api' || review.checks !== null) return review.checks
  try {
    return checksFromReading(review.certificate, await readCertificationDocument(review.certificate.id, language))
  } catch {
    return null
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
    personId: null,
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
