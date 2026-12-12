import type { StateKey } from '../components/StateBadge/StateBadge'
import { providerName } from './my-training-api'
import type {
  Evidence,
  LearningPath,
  MyTrainingTab,
  MyTrainingView,
  ObligationsResponse,
  PathModule,
  PlatformAccess,
  Recommendation,
  Templated,
  TodoTraining,
  Value,
} from './types/employee-learning'
import type { ApiAssignment, ApiPath, ApiPathModule, ApiPathStatus, ApiPersonAccess, ApiPlatformAccess, ApiPlatformAccessState } from './types/learning-api'

export interface MyLearning {
  paths: ApiPath[]
  access: ApiPersonAccess
  assignments: ApiAssignment[]
}

const PATH_EVIDENCE_ID = 'learning-path'
const LINKEDIN = 'LinkedIn Learning'
const PATH_STATES: Record<ApiPathStatus, StateKey> = { NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', COMPLETE: 'Completed', NOT_APPLICABLE: 'Not Applicable' }
export const ACCESS_STATES: Record<ApiPlatformAccessState, StateKey> = { ACTIVE: 'Active', INACTIVE: 'Inactive', UNKNOWN: 'Unknown' }

function template(text: string, ...values: Value[]): Templated {
  return { type: 'template', template: text, values }
}

function moduleOf(module: ApiPathModule): PathModule {
  return {
    number: module.number,
    code: module.moduleId,
    courseId: module.courseId,
    title: module.title,
    provider: providerName(module.provider),
    state: module.completed ? 'Completed' : 'Not Started',
    completedOn: module.completedOn,
    evidence: null,
  }
}

export function pathFromApi(path: ApiPath): LearningPath {
  return {
    id: path.id,
    title: path.title,
    assignedOn: path.assignedOn,
    dueOn: path.dueOn,
    mandatoryModules: path.mandatoryModules,
    completedModules: path.completedModules,
    percent: Math.round(path.percent ?? 0),
    state: PATH_STATES[path.status],
    evidenceId: PATH_EVIDENCE_ID,
    modules: path.modules.map(moduleOf),
  }
}

function pathEvidence(path: ApiPath, referenceDate: string): Evidence {
  const how = template(
    '{0} completed mandatory modules divided by {1} mandatory modules, times 100. Each module counts once. Optional modules do not change the denominator.',
    { type: 'integer', value: path.completedModules },
    { type: 'integer', value: path.mandatoryModules },
  )
  const records = path.modules.filter((module) => module.mandatory).map((module) => ({ label: module.title, value: { type: 'label' as const, value: module.completed ? 'Completed' : 'Not started' } }))
  return { id: PATH_EVIDENCE_ID, heading: 'Learning path progress', headline: { type: 'percent', value: Math.round(path.percent ?? 0) }, how, records, sources: [], referenceDate }
}

function isOnPlatform(row: Pick<TodoTraining, 'provider'>, platform: string): boolean {
  return row.provider === providerName(platform)
}

function accessFromApi(item: ApiPlatformAccess, obligations: ObligationsResponse): PlatformAccess {
  const open = obligations.todo.filter((row) => isOnPlatform(row, item.platform)).length
  const completed = obligations.completed.filter((row) => isOnPlatform(row, item.platform)).length
  return {
    platform: providerName(item.platform),
    licenceState: ACCESS_STATES[item.state],
    renewal: item.renewalDate,
    seenInExports: null,
    records: null,
    lastAccess: null,
    mandatory: { total: open + completed, completed, open },
    licenceEvidenceId: item.renewalDate ? `licence-${item.platform}` : null,
    recordsEvidenceId: null,
  }
}

function licenceEvidence(item: ApiPlatformAccess, referenceDate: string): Evidence[] {
  if (!item.renewalDate) return []
  const how = template('Renewal date of your {0} licence. Its state is {1}.', providerName(item.platform), { type: 'label', value: ACCESS_STATES[item.state] })
  return [{ id: `licence-${item.platform}`, heading: 'Where this comes from', headline: { type: 'date', value: item.renewalDate }, how, records: [], sources: [], referenceDate }]
}

function withoutLicence(access: PlatformAccess[], obligations: ObligationsResponse): { platform: string; count: number } {
  const unknown = access.some((row) => row.platform === LINKEDIN && row.licenceState === 'Unknown')
  return { platform: LINKEDIN, count: unknown ? obligations.todo.filter((row) => row.provider === LINKEDIN).length : 0 }
}

export function recommendationsOf(assignments: readonly ApiAssignment[]): Recommendation[] {
  return assignments
    .filter((item) => item.type === 'RECOMMENDED' && item.state !== 'DECLINED')
    .map((item) => ({
      id: item.id,
      courseId: item.courseId,
      title: item.course,
      provider: providerName(item.provider),
      durationHours: item.durationHours,
      recommendedBy: item.assignedBy,
      recommendedOn: item.assignedDate,
    }))
}

function tabsOf(obligations: ObligationsResponse, recommendations: number): MyTrainingTab[] {
  return [
    { key: 'todo', count: obligations.todo.length },
    { key: 'rec', count: recommendations },
    { key: 'path', count: 0 },
    { key: 'done', count: obligations.completed.length },
    { key: 'acc', count: 0 },
  ]
}

export function buildMyTraining(obligations: ObligationsResponse, learning: MyLearning): MyTrainingView {
  const { referenceDate } = obligations.context
  const recommendations = recommendationsOf(learning.assignments)
  const accepted = learning.assignments.filter((item) => item.type === 'RECOMMENDED' && item.state === 'ACCEPTED').map((item) => item.id)
  const path = learning.paths[0]
  const access = learning.access.platforms.map((item) => accessFromApi(item, obligations))
  return {
    ...obligations,
    tabs: tabsOf(obligations, recommendations.length),
    initial: {
      tab: 'todo',
      pageSize: 10,
      sorts: { todo: { column: 'due', direction: 1 }, done: { column: 'completedOn', direction: -1 } },
      openPanel: null,
      openModal: null,
      acceptedRecommendations: accepted,
      toast: null,
    },
    recommendations,
    path: path ? pathFromApi(path) : null,
    access,
    openOnPlatformWithoutLicence: withoutLicence(access, obligations),
    evidence: [...obligations.evidence, ...(path ? [pathEvidence(path, referenceDate)] : []), ...learning.access.platforms.flatMap((item) => licenceEvidence(item, referenceDate))],
  }
}
