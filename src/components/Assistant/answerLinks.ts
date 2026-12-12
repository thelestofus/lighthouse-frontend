import { paths } from '../../app/paths'
import type { Role } from '../../services/session'

export interface AnswerLinks {
  request: ((requestId: string) => string) | null
  course: ((courseId: string) => string) | null
  requests: string | null
}

const LINKS: Partial<Record<Role, AnswerLinks>> = {
  Employee: { request: paths.employee.request, course: paths.employee.course, requests: paths.employee.requests },
  Manager: { request: paths.manager.approval, course: null, requests: paths.manager.approvals },
  Training: { request: paths.training.approval, course: paths.training.course, requests: paths.training.approvals },
  Finance: { request: paths.finance.approval, course: null, requests: paths.finance.approvals },
}

const NO_LINKS: AnswerLinks = { request: null, course: null, requests: null }

export function answerLinksFor(role: Role | undefined): AnswerLinks {
  return (role && LINKS[role]) || NO_LINKS
}
