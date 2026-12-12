import { fetchAllPages, todayIso } from './api-pages'
import { apiJson } from './api'
import { fetchTeamAssignments } from './assignments-api'
import { mapCertificate } from './certifications-api'
import { ROLES } from './finance-api'
import { stateKeyOf } from './training-approvals'
import { ACCESS_STATES } from './my-training-learning-api'
import { providerName } from './my-training-api'
import { subjectOf } from './request-subject'
import { statusOf } from './training-request-api'
import type { ApiAssignment, ApiCertification, ApiLearningRequest, ApiPersonAccess } from './types/learning-api'
import type { PersonCertification, PersonDetailRecord, PersonRequest, PlatformAccess } from './types/manager'

export type PersonLearning = Pick<PersonDetailRecord, 'certifications' | 'recommendations' | 'request' | 'platformAccess' | 'platformNote'>

interface TeamLearning {
  certifications: ApiCertification[]
  requests: ApiLearningRequest[]
  assignments: ApiAssignment[]
  access: ApiPersonAccess[]
}

export function certificationFromApi(certification: ApiCertification, today: string): PersonCertification {
  const certificate = mapCertificate(certification, today)
  const fileName = certification.evidenceFileName ?? certification.evidenceReference ?? ''
  return {
    id: certification.id,
    title: certification.name,
    issuer: certification.issuer,
    obtained: certification.obtainedDate,
    expires: certification.expirationDate,
    roleRelevant: certification.roleRelevant,
    state: certificate.state,
    stateLabel: certificate.validationLabel,
    hasEvidenceFile: certification.hasEvidenceFile,
    document: {
      kind: 'certificate',
      fileName,
      title: certification.name,
      awardedTo: certification.person,
      issuer: certification.issuer,
      obtained: certification.obtainedDate,
      expires: certification.expirationDate,
      reference: certification.id,
      evidenceRef: certificate.evidenceRef,
      validatedBy: 'Training',
    },
  }
}

export function requestFromApi(request: ApiLearningRequest): PersonRequest {
  const status = statusOf(request)
  return {
    id: request.id,
    courseTitle: subjectOf(request),
    type: request.certificationId ? 'Certification' : 'Course',
    cost: { amount: request.costEur, currency: request.currency },
    sent: request.sent,
    state: stateKeyOf(status),
    status,
    steps: request.steps.map((step) => ({ role: ROLES[step.role], status: step.status, date: step.date ? step.date.slice(0, 10) : null })),
  }
}

function latestRequest(requests: readonly ApiLearningRequest[]): ApiLearningRequest | undefined {
  return [...requests].sort((a, b) => b.sent.localeCompare(a.sent))[0]
}

function accessOf(access: ApiPersonAccess | undefined): PlatformAccess[] {
  return (access?.platforms ?? []).map((item) => ({ platform: providerName(item.platform), state: ACCESS_STATES[item.state], renewsOn: item.renewalDate }))
}

export function personLearningFrom(personId: string, team: TeamLearning, today: string): PersonLearning {
  const request = latestRequest(team.requests.filter((item) => item.personId === personId))
  return {
    certifications: team.certifications.filter((item) => item.personId === personId).map((item) => certificationFromApi(item, today)),
    recommendations: team.assignments
      .filter((item) => item.personId === personId && item.type === 'RECOMMENDED' && item.state !== 'DECLINED')
      .map((item) => ({ id: item.id, courseId: item.courseId, title: item.course, provider: item.provider, accepted: item.state === 'ACCEPTED', recommendedOn: item.assignedDate.slice(0, 10) })),
    request: request ? requestFromApi(request) : null,
    platformAccess: accessOf(team.access.find((item) => item.personId === personId)),
    platformNote: null,
  }
}

export async function fetchPersonLearning(personId: string): Promise<PersonLearning> {
  const [certifications, pending, decided, assignments, access] = await Promise.all([
    fetchAllPages<ApiCertification>('/api/learning/certifications/team'),
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=pending'),
    fetchAllPages<ApiLearningRequest>('/api/learning/approvals?state=decided'),
    fetchTeamAssignments(),
    apiJson<ApiPersonAccess[]>('/api/learning/platform-access/team'),
  ])
  return personLearningFrom(personId, { certifications, requests: [...pending, ...decided], assignments, access }, todayIso())
}
