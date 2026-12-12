import { apiFetch, apiJson } from './api'
import { dayOf, fetchAllPages } from './api-pages'
import type { ApiNotification } from './types/learning-api'
import type { NotificationBadge, NotificationItem, NotificationKind, NotificationsView, Value } from './types/employee-learning'

type Params = Record<string, string>

interface Presentation {
  kind: NotificationKind
  title: Value
  target: NotificationItem['target']
  openLabel: Value
  badge: NotificationBadge | null
}

const REQUEST_BADGES: Record<string, NotificationBadge> = {
  PENDING: { state: 'Pending', label: null },
  APPROVED: { state: 'Approved', label: null },
  REJECTED: { state: 'Rejected', label: null },
  IMPLEMENTED: { state: 'Completed', label: 'Implemented' },
}

const CERTIFICATION_BADGES: Record<string, NotificationBadge> = {
  VALIDATED: { state: 'Approved', label: 'Validated' },
  REJECTED: { state: 'Rejected', label: null },
  EXPIRED: { state: 'Non-Compliant', label: 'Expired' },
}

const label = (value: string): Value => ({ type: 'label', value })
const date = (value: string): Value => ({ type: 'date', value })
const count = (value: string | undefined): Value => ({ type: 'integer', value: Number(value ?? 0) })
const template = (text: string, ...values: Value[]): Value => ({ type: 'template', template: text, values })

function requestPresentation(title: string, params: Params): Presentation {
  return {
    kind: 'Request',
    title: template(title, params.requestId ?? ''),
    target: { screen: 'RequestDetail', id: params.requestId ?? null },
    openLabel: label('Open the request'),
    badge: REQUEST_BADGES[params.state ?? ''] ?? null,
  }
}

function certificationPresentation(title: string, params: Params): Presentation {
  return {
    kind: 'Certificate',
    title: template(title, params.certificationId ?? ''),
    target: { screen: 'CertificationDetail', id: params.certificationId ?? null },
    openLabel: label('Open the certificate'),
    badge: CERTIFICATION_BADGES[params.state ?? ''] ?? null,
  }
}

function coursePresentation(kind: NotificationKind, title: Value, params: Params): Presentation {
  return { kind, title, target: { screen: 'CourseDetail', id: params.courseId ?? null }, openLabel: label('Open the course'), badge: null }
}

function assignmentTitle(params: Params): Value {
  const course = params.courseId ?? ''
  if (params.targetDate) return template('Mandatory course {0} assigned, due {1}', course, date(params.targetDate))
  return template('Mandatory course {0} assigned', course)
}

function transitionTitle(text: string, withDeadline: string, params: Params): Value {
  const course = params.courseId ?? ''
  return params.deadline ? template(withDeadline, course, date(params.deadline)) : template(text, course)
}

function atRiskPresentation(params: Params): Presentation {
  const title = transitionTitle('Course {0} is at risk', 'Course {0} is at risk, due {1}', params)
  return { ...coursePresentation('Compliance change', title, params), badge: { state: 'At Risk', label: null } }
}

function overduePresentation(params: Params): Presentation {
  const title = transitionTitle('Course {0} is overdue', 'Course {0} is overdue, it was due {1}', params)
  return { ...coursePresentation('Compliance change', title, params), badge: { state: 'Non-Compliant', label: null } }
}

function reminderPresentation(params: Params): Presentation {
  const title = params.dueBy ? template('Reminder: complete your courses by {0}', date(params.dueBy)) : label('Reminder to complete your courses')
  return { kind: 'Reminder', title, target: { screen: 'MyTraining', id: null }, openLabel: label('Open My training'), badge: null }
}

function digestPresentation(params: Params): Presentation {
  return {
    kind: 'Compliance change',
    title: template('Daily summary: {0} obligations became At Risk and {1} became Non-Compliant.', count(params.atRisk), count(params.overdue)),
    target: { screen: 'Home', id: null },
    openLabel: label('Open'),
    badge: null,
  }
}

const PRESENTATIONS: Record<string, (params: Params) => Presentation> = {
  REMINDER: reminderPresentation,
  OBLIGATION_AT_RISK: atRiskPresentation,
  OBLIGATION_OVERDUE: overduePresentation,
  OBLIGATION_DIGEST: digestPresentation,
  MANDATORY_ASSIGNED: (params) => coursePresentation('Assignment', assignmentTitle(params), params),
  RECOMMENDATION_RECEIVED: (params) => coursePresentation('Recommendation', template('Course {0} recommended to you', params.courseId ?? ''), params),
  APPROVAL_PENDING: (params) => requestPresentation('Request {0} waits for your decision', params),
  REQUEST_APPROVED: (params) => requestPresentation('Request {0} was approved', params),
  REQUEST_REJECTED: (params) => requestPresentation('Request {0} was rejected', params),
  REQUEST_IMPLEMENTED: (params) => requestPresentation('Request {0} was implemented', params),
  CERTIFICATION_VALIDATED: (params) => certificationPresentation('Certificate {0} was validated', params),
  CERTIFICATION_REJECTED: (params) => certificationPresentation('Certificate {0} was rejected', params),
  CERTIFICATION_EXPIRED: (params) => certificationPresentation('Certificate {0} expired', params),
}

function unknownPresentation(): Presentation {
  return { kind: 'Notification', title: label('New notification'), target: { screen: 'Home', id: null }, openLabel: label('Open'), badge: null }
}

export function notificationFromApi(item: ApiNotification): NotificationItem {
  const present = PRESENTATIONS[item.type]
  const presentation = present ? present(item.params) : unknownPresentation()
  return { id: item.id, date: dayOf(item.createdAt) ?? '', unread: item.readAt === null, ...presentation }
}

export async function notificationsFromApi(): Promise<NotificationsView> {
  const items = await fetchAllPages<ApiNotification>('/api/learning/notifications')
  return { initial: { filter: 'all', read: [], openModal: null, toast: null }, items: items.map(notificationFromApi) }
}

export async function unreadCountFromApi(): Promise<number> {
  const page = await apiJson<{ totalItems: number }>('/api/learning/notifications?unreadOnly=true&page=0&size=1')
  return page.totalItems
}

export async function markReadInApi(id: string): Promise<void> {
  await apiFetch(`/api/learning/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' })
}
