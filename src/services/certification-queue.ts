import { fetchCertificationQueueData } from './certification-api'
import { dataSource, loadData } from './client'
import { daysBetween } from './training-approvals'
import type {
  CertificateCompliance,
  CertificateRecord,
  CertificateRow,
  CertificationQueue,
  CertificationQueueCounts,
  CertificationQueueData,
  ComplianceNote,
  ExpiryBucket,
} from './types/training-admin'

export function effectOf(daysToExpiry: number, windowDays: number): CertificateCompliance {
  if (daysToExpiry < 0) return 'Non-Compliant'
  return daysToExpiry <= windowDays ? 'At Risk' : 'Compliant'
}

function bucketOf(daysToExpiry: number, windowDays: number): ExpiryBucket {
  if (daysToExpiry < 0) return 'Expired'
  return daysToExpiry <= windowDays ? 'Within 60 days' : 'Later'
}

function noteOf(record: CertificateRecord): ComplianceNote {
  if (!record.roleRelevant) return 'notRelevant'
  return record.validation === 'Validated' ? 'counts' : 'onceValidated'
}

export function toCertificateRow(record: CertificateRecord, index: number, referenceDate: string, windowDays: number): CertificateRow {
  const daysToExpiry = daysBetween(referenceDate, record.expires)
  const effect = effectOf(daysToExpiry, windowDays)
  const counted = record.validation === 'Validated' && record.roleRelevant
  return {
    ...record,
    row: index + 2,
    daysToExpiry,
    expiryBucket: bucketOf(daysToExpiry, windowDays),
    effect,
    compliance: counted ? effect : 'Not counted',
    note: noteOf(record),
  }
}

function countsOf(rows: CertificateRow[]): CertificationQueueCounts {
  const count = (test: (row: CertificateRow) => boolean) => rows.filter(test).length
  const notCounted = (row: CertificateRow) => row.compliance === 'Not counted'
  return {
    pending: count((row) => row.validation === 'Pending'),
    validated: count((row) => row.validation === 'Validated'),
    all: rows.length,
    counted: count((row) => !notCounted(row)),
    nonCompliant: count((row) => row.compliance === 'Non-Compliant'),
    atRisk: count((row) => row.compliance === 'At Risk'),
    compliant: count((row) => row.compliance === 'Compliant'),
    notCountedPending: count((row) => notCounted(row) && row.validation === 'Pending'),
    notCountedNotRelevant: count((row) => notCounted(row) && row.validation === 'Validated'),
  }
}

export function getCertificationQueueData(): Promise<CertificationQueueData> {
  return dataSource() === 'api' ? fetchCertificationQueueData() : loadData<CertificationQueueData>('training/certification-queue')
}

export async function getCertificationQueue(): Promise<CertificationQueue> {
  const data = await getCertificationQueueData()
  const rows = data.certificates.map((record, index) => toCertificateRow(record, index, data.referenceDate, data.windowDays))
  return {
    referenceDate: data.referenceDate,
    windowDays: data.windowDays,
    rows,
    counts: countsOf(rows),
    initial: { tab: 'pending', sort: { key: 'exp', direction: 1 }, pageSize: 10, filters: { compliance: '', roleRelevant: '', expiry: '' } },
  }
}
