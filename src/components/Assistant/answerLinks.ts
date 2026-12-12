import { paths } from '../../app/paths'
import { EMPTY_DIRECTORY } from '../../lib/answerEntities'
import type { EntityDirectory } from '../../lib/answerEntities'
import type { Role } from '../../services/session'

export interface AnswerLinks {
  request: ((requestId: string) => string) | null
  course: ((courseId: string) => string) | null
  certification: ((certificationId: string) => string) | null
  requests: string | null
  entities: EntityDirectory
}

type RouteLinks = Omit<AnswerLinks, 'entities'>

const LINKS: Partial<Record<Role, RouteLinks>> = {
  Employee: { request: paths.employee.request, course: paths.employee.course, certification: paths.employee.certification, requests: paths.employee.requests },
  Manager: { request: paths.manager.approval, course: null, certification: null, requests: paths.manager.approvals },
  Training: { request: paths.training.approval, course: paths.training.course, certification: paths.training.certification, requests: paths.training.approvals },
  Finance: { request: paths.finance.approval, course: null, certification: null, requests: paths.finance.approvals },
}

const NO_LINKS: RouteLinks = { request: null, course: null, certification: null, requests: null }

export function answerLinksFor(role: Role | undefined, entities: EntityDirectory = EMPTY_DIRECTORY): AnswerLinks {
  return { ...((role && LINKS[role]) || NO_LINKS), entities }
}
