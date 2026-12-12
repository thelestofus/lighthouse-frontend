import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { listCourses, sharedCourses } from './catalogue.ts'
import type { MockCourse } from './catalogue.ts'
import { sharedRequests } from './finance.ts'
import type { LearningRequest } from './finance.ts'

const FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'employee')
const ROLES = ['employee']
const CATALOGUE_ROLES = ['employee', 'manager', 'training']
const PERSON = 'Adriana Esteves'
const PERSON_ID = 'person-adriana-esteves'
const MANAGER = 'Adriana Ramos'
const MIN_KEY_LENGTH = 8
const MIN_JUSTIFICATION = 10
const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024
const PATH_STATES: Record<string, string> = { 'Not Started': 'NOT_STARTED', 'In Progress': 'IN_PROGRESS', Completed: 'COMPLETE' }
const ACCESS_STATES: Record<string, string> = { Active: 'ACTIVE', Inactive: 'INACTIVE', Unknown: 'UNKNOWN' }

interface MockCertificationRecord {
  id: string
  person: string
  name: string
  issuer: string
  obtainedDate: string
  expirationDate: string
  roleRelevant: boolean
  costEur: number
  state: string
  evidenceReference: string | null
  hasEvidenceFile: boolean
  evidenceFileName: string | null
  renewsCertificationId: string | null
  renewedBy: string | null
  requestId: string | null
  requestState: string | null
  requestStage: string | null
  validatedOn: string | null
  paid: boolean
  decidedAt: string | null
  createdAt: string
  version: number
}

interface RequestsFixture {
  newRequest: { courses: { id: string; title: string; costEur: number }[] }
  requests: { id: string; courseId: string; course: string; sentOn: string }[]
}

interface CertificationsFixture {
  certificates: { id: string; name: string; issuer: string; obtainedOn: string; expiresOn: string; evidenceRef: string; roleRelevant: boolean }[]
}

interface TrainingFixture {
  paths: { id: string; title: string; assignedOn: string; dueOn: string; mandatoryModules: number; completedModules: number; percent: number; state: string; modules: { number: number; code: string; courseId: string; title: string; provider: string; state: string; completedOn: string | null }[] }[]
  access: { platform: string; licenceState: string; renewal: string | null }[]
}

interface StoredEvidence {
  fileName: string
  contentType: string
  content: string
}

function fixture<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8')) as T
}

function page<T>(items: T[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

function problem(status: number, detail: string): MockReply {
  return { status, body: detail }
}

function newSteps(paid: boolean): LearningRequest['steps'] {
  return [
    { role: 'MANAGER', status: 'now', actor: null, date: null },
    { role: 'TRAINING', status: 'locked', actor: null, date: null },
    { role: 'FINANCE', status: paid ? 'locked' : 'skip', actor: null, date: null },
  ]
}

function seedRequests(): LearningRequest[] {
  const data = fixture<RequestsFixture>('requests.json')
  return data.requests.map((request) => ({
    id: request.id,
    personId: PERSON_ID,
    person: PERSON,
    businessUnit: 'LCL',
    courseId: request.courseId,
    course: request.course,
    provider: 'LinkedIn',
    durationHours: null,
    costEur: 0,
    currency: 'EUR',
    paid: false,
    sent: request.sentOn,
    justification: 'Synthetic professional development request',
    state: 'PENDING',
    stage: 'TRAINING',
    version: 1,
    waitingSince: '2026-11-21T09:00:00Z',
    closedOn: null,
    manager: MANAGER,
    steps: [
      { role: 'MANAGER', status: 'done', actor: MANAGER, date: '2026-11-21T09:00:00Z' },
      { role: 'TRAINING', status: 'now', actor: null, date: '2026-11-21T09:00:00Z' },
      { role: 'FINANCE', status: 'skip', actor: null, date: null },
    ],
    decisions: [{ sequence: 1, role: 'MANAGER', outcome: 'APPROVE', decider: MANAGER, comment: null, date: '2026-11-21T09:00:00Z' }],
  }))
}

function seedCertifications(): MockCertificationRecord[] {
  return fixture<CertificationsFixture>('certifications.json').certificates.map((certificate) => ({
    id: certificate.id,
    person: PERSON,
    name: certificate.name,
    issuer: certificate.issuer,
    obtainedDate: certificate.obtainedOn,
    expirationDate: certificate.expiresOn,
    roleRelevant: certificate.roleRelevant,
    paid: false,
    costEur: 0,
    state: 'PENDING_VALIDATION',
    evidenceReference: certificate.evidenceRef,
    hasEvidenceFile: false,
    evidenceFileName: null,
    renewsCertificationId: null,
    renewedBy: null,
    requestId: null,
    requestState: null,
    requestStage: null,
    validatedOn: null,
    decidedAt: null,
    createdAt: '2026-12-02T09:00:00Z',
    version: 0,
  }))
}

function parseJson(request: MockRequest): Record<string, unknown> | null {
  try {
    const body: unknown = JSON.parse(request.body.toString('utf8'))
    return typeof body === 'object' && body !== null ? { ...body } : null
  } catch {
    return null
  }
}

function formField(body: string, name: string): string | null {
  const match = new RegExp(`name="${name}"(?:; filename="([^"]*)")?\\r\\n(?:[^\\r\\n]+\\r\\n)*\\r\\n([\\s\\S]*?)\\r\\n--`).exec(body)
  if (!match) return null
  return match[1] === undefined ? match[2] : match[1]
}

function formFile(body: string, name: string): StoredEvidence | null {
  const match = new RegExp(`name="${name}"; filename="([^"]*)"\\r\\n(?:Content-Type: ([^\\r\\n]+)\\r\\n)?\\r\\n([\\s\\S]*?)\\r\\n--`).exec(body)
  return match ? { fileName: match[1], contentType: match[2] ?? 'application/octet-stream', content: match[3] } : null
}

function pathsOf(): unknown[] {
  const { paths: [learningPath] } = fixture<TrainingFixture>('my-training.json')
  const modules = learningPath.modules.map((module) => ({
    number: module.number,
    moduleId: module.code,
    courseId: module.courseId,
    title: module.title,
    provider: module.provider,
    mandatory: true,
    completed: module.state === 'Completed',
    completedOn: module.completedOn,
    completionEvidence: null,
  }))
  return [
    {
      id: learningPath.id,
      personId: PERSON_ID,
      pathId: learningPath.id,
      title: learningPath.title,
      assignedOn: learningPath.assignedOn,
      dueOn: learningPath.dueOn,
      mandatoryModules: learningPath.mandatoryModules,
      completedModules: learningPath.completedModules,
      percent: learningPath.percent,
      status: PATH_STATES[learningPath.state] ?? 'NOT_STARTED',
      validationError: null,
      modules,
    },
  ]
}

function accessOf(): unknown {
  const { access } = fixture<TrainingFixture>('my-training.json')
  return {
    personId: PERSON_ID,
    platforms: access.map((item) => ({ platform: item.platform === 'LinkedIn Learning' ? 'LinkedIn' : item.platform, state: ACCESS_STATES[item.licenceState] ?? 'UNKNOWN', renewalDate: item.renewal })),
  }
}

function linkRequest(certification: MockCertificationRecord, request: LearningRequest): void {
  certification.requestId = request.id
  certification.requestState = request.state
  certification.requestStage = request.stage
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function createEmployeeRecordsRoutes(requests: LearningRequest[] = [], courses: MockCourse[] = sharedCourses): MockRoute[] {
  const seeded = seedRequests()
  const mine = () => [...requests.filter((item) => item.person === PERSON), ...seeded]
  const certifications = seedCertifications()
  const replays = new Map<string, MockReply>()
  const evidenceFiles = new Map<string, StoredEvidence>()

  const nextRequestId = () => `REQ-MOCK${String(requests.length + seeded.length + 1).padStart(4, '0')}`

  const withLiveRequest = (certification: MockCertificationRecord): MockCertificationRecord => {
    const linked = requests.find((item) => item.id === certification.requestId)
    return linked ? { ...certification, requestState: linked.state, requestStage: linked.stage } : certification
  }

  const createCertificationRequest = (certification: MockCertificationRecord, justification: string): LearningRequest => {
    const now = new Date().toISOString()
    const created: LearningRequest = {
      id: nextRequestId(),
      personId: PERSON_ID,
      person: PERSON,
      businessUnit: 'LCL',
      courseId: null,
      course: null,
      certificationId: certification.id,
      certificationName: certification.name,
      provider: certification.issuer,
      durationHours: null,
      costEur: certification.costEur,
      currency: 'EUR',
      paid: true,
      sent: now.slice(0, 10),
      justification,
      state: 'PENDING',
      stage: 'MANAGER',
      version: 0,
      waitingSince: now,
      closedOn: null,
      manager: MANAGER,
      steps: newSteps(true),
      decisions: [],
    }
    requests.unshift(created)
    return created
  }

  const createRequest = (request: MockRequest): MockReply => {
    const key = request.headers['idempotency-key']
    if (typeof key !== 'string' || key.length < MIN_KEY_LENGTH) return problem(400, 'The Idempotency-Key header is required.')
    const replay = replays.get(key)
    if (replay) return replay
    const body = parseJson(request)
    const justification = text(body?.justification)
    if (text(body?.courseId) === '' || justification.length < MIN_JUSTIFICATION) return problem(400, 'The request is invalid.')
    const course = courses.find((candidate) => candidate.id === body?.courseId)
    if (!course?.active) return problem(409, 'The course does not exist or is not active.')
    const now = new Date().toISOString()
    const paid = course.costEur > 0
    const created: LearningRequest = {
      id: nextRequestId(),
      personId: PERSON_ID,
      person: PERSON,
      businessUnit: 'LCL',
      courseId: course.id,
      course: course.title,
      provider: 'IFCAM',
      durationHours: null,
      costEur: course.costEur,
      currency: 'EUR',
      paid,
      sent: now.slice(0, 10),
      justification,
      state: 'PENDING',
      stage: 'MANAGER',
      version: 0,
      waitingSince: now,
      closedOn: null,
      manager: MANAGER,
      steps: newSteps(paid),
      decisions: [],
    }
    requests.unshift(created)
    const reply = { status: 201, body: created }
    replays.set(key, reply)
    return reply
  }

  const createCertification = (request: MockRequest): MockReply => {
    const body = request.body.toString('latin1')
    const fields = Object.fromEntries(['name', 'issuer', 'obtainedDate', 'expirationDate', 'roleRelevant', 'renewsCertificationId', 'paid', 'costEur', 'justification'].map((name) => [name, formField(body, name)]))
    const file = formFile(body, 'evidence')
    const fileName = file?.fileName ?? null
    if (request.body.length > MAX_EVIDENCE_BYTES) return problem(413, 'The evidence file exceeds 10 MB.')
    if (!text(fields.name) || !text(fields.issuer) || !fields.obtainedDate || !fields.expirationDate || !fileName) return problem(400, 'The certification is invalid.')
    const paid = fields.paid === 'true'
    const costEur = Number(fields.costEur)
    if (paid && !(costEur > 0)) return problem(400, 'The cost must be above 0 when the certification is paid.')
    const created: MockCertificationRecord = {
      id: `CRT-MOCK${String(certifications.length + 1).padStart(4, '0')}`,
      person: PERSON,
      name: text(fields.name),
      issuer: text(fields.issuer),
      obtainedDate: fields.obtainedDate,
      expirationDate: fields.expirationDate,
      roleRelevant: fields.roleRelevant === 'true',
      paid,
      costEur: paid ? costEur : 0,
      state: 'PENDING_VALIDATION',
      evidenceReference: null,
      hasEvidenceFile: true,
      evidenceFileName: fileName,
      renewsCertificationId: fields.renewsCertificationId || null,
      renewedBy: null,
      requestId: null,
      requestState: null,
      requestStage: null,
      validatedOn: null,
      decidedAt: null,
      createdAt: new Date().toISOString(),
      version: 0,
    }
    const renewed = certifications.find((candidate) => candidate.id === created.renewsCertificationId)
    if (renewed) renewed.renewedBy = created.id
    if (paid) linkRequest(created, createCertificationRequest(created, text(fields.justification)))
    certifications.unshift(created)
    if (file) evidenceFiles.set(created.id, file)
    return { status: 201, body: created }
  }

  const readEvidence = (request: MockRequest): MockReply => {
    const stored = evidenceFiles.get(request.params.id ?? '')
    if (!stored) return problem(404, 'This certification has no evidence file.')
    return { status: 200, text: stored.content, headers: { 'Content-Type': stored.contentType, 'Content-Disposition': `attachment; filename="${stored.fileName}"`, 'Cache-Control': 'no-store' } }
  }

  return [
    { method: 'GET', pattern: '/api/learning/catalog', roles: CATALOGUE_ROLES, handle: (request) => listCourses(courses, request) },
    { method: 'GET', pattern: '/api/learning/requests/mine', roles: ROLES, handle: () => ({ status: 200, body: page(mine()) }) },
    {
      method: 'GET',
      pattern: '/api/learning/requests/:id',
      roles: ROLES,
      handle: (request) => {
        const found = mine().find((candidate) => candidate.id === request.params.id)
        return found ? { status: 200, body: found } : problem(404, 'Request not found.')
      },
    },
    { method: 'POST', pattern: '/api/learning/requests', roles: ROLES, handle: createRequest },
    { method: 'GET', pattern: '/api/learning/certifications/mine', roles: ROLES, handle: () => ({ status: 200, body: page(certifications.map(withLiveRequest)) }) },
    {
      method: 'GET',
      pattern: '/api/learning/certifications/:certificationId',
      roles: ROLES,
      handle: (request) => {
        const found = certifications.find((candidate) => candidate.id === request.params.certificationId)
        return found ? { status: 200, body: withLiveRequest(found) } : problem(404, 'Certification not found.')
      },
    },
    { method: 'POST', pattern: '/api/learning/certifications', roles: ROLES, handle: createCertification },
    { method: 'GET', pattern: '/api/learning/certifications/:id/evidence', roles: [...ROLES, 'manager'], handle: readEvidence },
    { method: 'GET', pattern: '/api/learning/paths/mine', roles: ROLES, handle: () => ({ status: 200, body: pathsOf() }) },
    { method: 'GET', pattern: '/api/learning/platform-access/mine', roles: ROLES, handle: () => ({ status: 200, body: accessOf() }) },
  ]
}

export const employeeRecordsRoutes: MockRoute[] = createEmployeeRecordsRoutes(sharedRequests)
