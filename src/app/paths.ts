import type { Role } from '../services/session'

const id = (value: string): string => encodeURIComponent(value)

export type TrainingTab = 'todo' | 'recommended' | 'voluntary' | 'path' | 'completed' | 'access' | 'progress'

export const paths = {
  signIn: '/sign-in',
  components: '/components',
  employee: {
    home: '/employee',
    training: (tab: TrainingTab = 'todo') => (tab === 'todo' ? '/employee/training' : `/employee/training/${tab}`),
    catalogue: '/employee/catalogue',
    course: (courseId: string) => `/employee/catalogue/${id(courseId)}`,
    requests: '/employee/requests',
    request: (requestId: string) => `/employee/requests/${id(requestId)}`,
    certifications: '/employee/certifications',
    certification: (certificationId: string) => `/employee/certifications/${id(certificationId)}`,
    notifications: '/employee/notifications',
    assistant: '/employee/assistant',
  },
  manager: {
    team: '/manager/team',
    person: (personId: string) => `/manager/team/${id(personId)}`,
    approvals: '/manager/approvals',
    approval: (requestId: string) => `/manager/approvals/${id(requestId)}`,
    notifications: '/manager/notifications',
    assistant: '/manager/assistant',
  },
  training: {
    dashboard: '/training',
    businessUnits: '/training/business-units',
    businessUnit: (unitId: string) => `/training/business-units/${id(unitId)}`,
    businessUnitPerson: (unitId: string, personId: string) => `/training/business-units/${id(unitId)}/people/${id(personId)}`,
    person: (personId: string) => `/training/people/${id(personId)}`,
    sync: '/training/sync',
    approvals: '/training/approvals',
    approval: (requestId: string) => `/training/approvals/${id(requestId)}`,
    catalogue: '/training/catalogue',
    newCourse: '/training/catalogue/new',
    course: (courseId: string) => `/training/catalogue/${id(courseId)}`,
    editCourse: (courseId: string) => `/training/catalogue/${id(courseId)}/edit`,
    certifications: '/training/certifications',
    certification: (certificationId: string) => `/training/certifications/${id(certificationId)}`,
    imports: '/training/imports',
    rules: '/training/rules',
    audit: '/training/audit',
    acceptance: '/training/acceptance',
    acceptanceCase: (caseId: string) => `/training/acceptance/${id(caseId)}`,
    notifications: '/training/notifications',
    assistant: '/training/assistant',
  },
  admin: { users: '/admin', policy: '/admin/ai', prompt: '/admin/prompt', usage: '/admin/usage', quality: '/admin/quality' },
  finance: {
    approvals: '/finance/approvals',
    approval: (requestId: string) => `/finance/approvals/${id(requestId)}`,
    notifications: '/finance/notifications',
    assistant: '/finance/assistant',
  },
} as const

export const HOME: Record<Role, string> = {
  Admin: paths.admin.users,
  Employee: paths.employee.home,
  Manager: paths.manager.team,
  Training: paths.training.dashboard,
  Finance: paths.finance.approvals,
}

export const ASSISTANT: Record<Exclude<Role, 'Admin'>, string> = {
  Employee: paths.employee.assistant,
  Manager: paths.manager.assistant,
  Training: paths.training.assistant,
  Finance: paths.finance.assistant,
}

export function assistantReport(role: Exclude<Role, 'Admin'>, conversationId: string, turnId: string): string {
  return `${ASSISTANT[role]}/report/${id(conversationId)}/${id(turnId)}`
}

export const NOTIFICATIONS: Record<Exclude<Role, 'Admin'>, string> = {
  Employee: paths.employee.notifications,
  Manager: paths.manager.notifications,
  Training: paths.training.notifications,
  Finance: paths.finance.notifications,
}
