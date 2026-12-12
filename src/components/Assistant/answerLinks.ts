import { paths } from '../../app/paths'
import type { Role } from '../../services/session'

export interface AnswerLinks {
  request: ((requestId: string) => string) | null
  course: ((courseId: string) => string) | null
}

const LINKS: Partial<Record<Role, AnswerLinks>> = {
  Employee: { request: paths.employee.request, course: paths.employee.course },
  Manager: { request: paths.manager.approval, course: null },
  Training: { request: paths.training.approval, course: paths.training.course },
  Finance: { request: paths.finance.approval, course: null },
}

const NO_LINKS: AnswerLinks = { request: null, course: null }

export function answerLinksFor(role: Role | undefined): AnswerLinks {
  return (role && LINKS[role]) || NO_LINKS
}
