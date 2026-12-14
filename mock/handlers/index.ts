import type { MockRequest, MockRoute } from '../types.ts'
import { analyticsRoutes } from './analytics.ts'
import { assistantRoutes } from './assistant.ts'
import { assignmentRoutes } from './learning-assignments.ts'
import { catalogueRoutes } from './catalogue.ts'
import { courseRecordRoutes } from './course-records.ts'
import { dashboardRoutes } from './dashboard.ts'
import { employeeRecordsRoutes } from './employee-records.ts'
import { employeeRoutes } from './employee.ts'
import { financeRoutes } from './finance.ts'
import { insightRoutes } from './insights.ts'
import { managerRoutes } from './manager.ts'
import { notificationRoutes } from './notifications.ts'
import { notificationSettingsRoutes } from './notification-settings.ts'
import { peopleRoutes } from './people.ts'
import { reminderRoutes } from './reminders.ts'
import { trainingAdminRoutes } from './training-admin.ts'
import { trainingOpsRoutes } from './training-ops.ts'

function routeFor(group: MockRoute[], request: MockRequest): MockRoute {
  const referer = String(request.headers.referer ?? '')
  const byToken = group.find((route) => request.roles?.some((role) => route.roles.includes(role)))
  return byToken ?? group.find((route) => route.roles.some((role) => referer.includes(`/${role}/`))) ?? group[0]
}

export function mergeByRole(routes: MockRoute[]): MockRoute[] {
  const merged = new Map<string, MockRoute[]>()
  for (const route of routes) merged.set(`${route.method} ${route.pattern}`, [...(merged.get(`${route.method} ${route.pattern}`) ?? []), route])
  return [...merged.values()].map((group) => {
    const [first] = group
    if (group.length === 1) return first
    return {
      ...first,
      roles: group.flatMap((route) => route.roles),
      handle: (request) => routeFor(group, request).handle(request),
    }
  })
}

export const handlerRoutes: MockRoute[] = mergeByRole([...dashboardRoutes, ...employeeRoutes, ...employeeRecordsRoutes, ...financeRoutes, ...managerRoutes, ...trainingAdminRoutes, ...trainingOpsRoutes, ...notificationRoutes, ...notificationSettingsRoutes, ...assistantRoutes, ...reminderRoutes, ...catalogueRoutes, ...courseRecordRoutes, ...assignmentRoutes, ...peopleRoutes, ...insightRoutes, ...analyticsRoutes])
