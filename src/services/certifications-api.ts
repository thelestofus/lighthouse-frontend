import type { StateKey } from '../components/StateBadge/StateBadge'
import { apiFetch, apiJson, UPLOAD_TIMEOUT_MS } from './api'
import { ROLES } from './finance-api'
import type { Certificate, CertificationDetail, CertificationRequestLink, CertificationsData, HistoryEvent } from './types/employee-records'
import type { ApiCertification, ApiCertificationState, ApiRequestState } from './types/learning-api'

interface ApiPage<T> {
  items: T[]
}

export interface NewCertificationInput {
  name: string
  issuer: string
  obtainedDate: string
  expirationDate: string
  roleRelevant: boolean
  renewsCertificationId: string | null
  paid: boolean
  costEur: number | null
  justification: string | null
}

const STATES: Readonly<Record<ApiCertificationState, readonly [StateKey, string]>> = {
  PENDING_VALIDATION: ['Pending', 'Pending validation'],
  VALIDATED: ['Approved', 'Validated'],
  REJECTED: ['Rejected', 'Rejected'],
  EXPIRED: ['Non-Compliant', 'Expired'],
}
const REQUEST_STATES: Readonly<Record<ApiRequestState, readonly [StateKey, string]>> = {
  PENDING: ['Pending', 'Pending'],
  APPROVED: ['Approved', 'Approved'],
  REJECTED: ['Rejected', 'Rejected'],
  IMPLEMENTED: ['Approved', 'Implemented'],
}
const WARNING_WINDOW_DAYS = 60
const MS_PER_DAY = 86_400_000
const PAGE_SIZE = 100

function day(instant: string): string {
  return instant.slice(0, 10)
}

function daysBetween(fromDay: string, toDay: string): number {
  return Math.round((Date.parse(toDay) - Date.parse(fromDay)) / MS_PER_DAY)
}

function daysSinceExpiry(certification: ApiCertification, today: string): number | null {
  const days = daysBetween(certification.expirationDate, today)
  return days > 0 ? days : null
}

function evidenceOf(certification: ApiCertification): string {
  return certification.evidenceReference ?? certification.evidenceFileName ?? ''
}

export function requestLinkOf(certification: ApiCertification): CertificationRequestLink | null {
  if (!certification.requestId || !certification.requestState) return null
  const [state, stateLabel] = REQUEST_STATES[certification.requestState]
  return { id: certification.requestId, state, stateLabel, stage: certification.requestStage ? ROLES[certification.requestStage] : null }
}

export function mapCertificate(certification: ApiCertification, today: string): Certificate {
  const [state, validationLabel] = STATES[certification.state]
  return {
    id: certification.id,
    name: certification.name,
    issuer: certification.issuer,
    obtainedOn: certification.obtainedDate,
    expiresOn: certification.expirationDate,
    daysSinceExpiry: daysSinceExpiry(certification, today),
    state,
    validationLabel,
    evidenceRef: evidenceOf(certification),
    roleRelevant: certification.roleRelevant,
    costEur: certification.costEur,
    hasEvidenceFile: certification.hasEvidenceFile,
    validatedOn: certification.validatedOn ?? null,
    request: requestLinkOf(certification),
    renews: certification.renewsCertificationId,
    renewedBy: certification.renewedBy ?? null,
  }
}

export function mapCertifications(items: readonly ApiCertification[], today: string): CertificationsData {
  return {
    referenceDate: today,
    owner: items[0]?.person ?? '',
    certificates: items.map((item) => mapCertificate(item, today)),
    renewalPreset: { fileName: '', name: '', issuer: '', obtainedOn: today, expiresOn: today, renews: 'new' },
  }
}

function decisionEvent(certification: ApiCertification): HistoryEvent {
  if (certification.state === 'PENDING_VALIDATION') return { date: null, actor: 'Training', what: 'Waiting for Training to validate it', state: 'Pending' }
  const validated = certification.state === 'VALIDATED'
  return { date: certification.decidedAt ? day(certification.decidedAt) : null, actor: 'Training', what: validated ? 'Certificate validated' : 'Certificate rejected', state: validated ? 'Approved' : 'Rejected' }
}

function warningWindowStart(expirationDate: string): string {
  return new Date(Date.parse(expirationDate) - WARNING_WINDOW_DAYS * MS_PER_DAY).toISOString().slice(0, 10)
}

export function mapCertificationDetail(certification: ApiCertification, today: string): CertificationDetail {
  const registered: HistoryEvent = { date: day(certification.createdAt), actor: certification.person, what: 'Certificate registered', state: 'Added' }
  return {
    referenceDate: today,
    owner: certification.person,
    certificate: mapCertificate(certification, today),
    evidenceNote: certification.hasEvidenceFile ? 'Evidence file attached' : 'Evidence reference from the certificate record',
    warningWindowDays: WARNING_WINDOW_DAYS,
    warningWindowStartsOn: warningWindowStart(certification.expirationDate),
    renews: certification.renewsCertificationId,
    renewedBy: certification.renewedBy ?? null,
    renewalFileName: '',
    history: [decisionEvent(certification), registered],
  }
}

export async function fetchCertifications(): Promise<ApiCertification[]> {
  const page = await apiJson<ApiPage<ApiCertification>>(`/api/learning/certifications/mine?page=0&size=${PAGE_SIZE}`)
  return page.items
}

export function fetchCertification(certificationId: string): Promise<ApiCertification> {
  return apiJson<ApiCertification>(`/api/learning/certifications/${encodeURIComponent(certificationId)}`)
}

export function postCertification(input: NewCertificationInput, evidence: File, idempotencyKey: string): Promise<Response> {
  const form = new FormData()
  form.set('name', input.name)
  form.set('issuer', input.issuer)
  form.set('obtainedDate', input.obtainedDate)
  form.set('expirationDate', input.expirationDate)
  form.set('roleRelevant', String(input.roleRelevant))
  if (input.renewsCertificationId) form.set('renewsCertificationId', input.renewsCertificationId)
  form.set('paid', String(input.paid))
  if (input.paid && input.costEur !== null) form.set('costEur', String(input.costEur))
  if (input.paid && input.justification) form.set('justification', input.justification)
  form.set('evidence', evidence)
  return apiFetch('/api/learning/certifications', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: form, timeoutMs: UPLOAD_TIMEOUT_MS })
}

export async function fetchEvidence(certificationId: string): Promise<Blob> {
  const response = await apiFetch(`/api/learning/certifications/${encodeURIComponent(certificationId)}/evidence`)
  return response.blob()
}
