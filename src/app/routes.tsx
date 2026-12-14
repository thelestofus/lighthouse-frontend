import { lazy } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'
import { createBrowserRouter, useLocation } from 'react-router'
import type { RouteObject } from 'react-router'
import { ROLES } from '../services/session'
import type { Role } from '../services/session'
import { BareLayout, RedirectHome, RoleLayout, RootLayout } from './layouts'

type Page = LazyExoticComponent<ComponentType>

interface ScreenRoute {
  path: string
  role?: Role
  page: Page
}

const AnswerReport = lazy(() => import('../pages/assistant/AnswerReport'))

export const SCREEN_ROUTES: readonly ScreenRoute[] = [
  { path: '/sign-in', page: lazy(() => import('../pages/auth/SignIn')) },
  { path: '/components', page: lazy(() => import('../pages/system/Components')) },
  { path: '/employee', role: 'Employee', page: lazy(() => import('../pages/employee/Home')) },
  { path: '/employee/training/:tab?', role: 'Employee', page: lazy(() => import('../pages/employee/MyTraining')) },
  { path: '/employee/catalogue', role: 'Employee', page: lazy(() => import('../pages/employee/Catalogue')) },
  { path: '/employee/catalogue/:courseId', role: 'Employee', page: lazy(() => import('../pages/employee/CourseDetail')) },
  { path: '/employee/requests', role: 'Employee', page: lazy(() => import('../pages/employee/Requests')) },
  { path: '/employee/requests/:requestId', role: 'Employee', page: lazy(() => import('../pages/employee/RequestDetail')) },
  { path: '/employee/certifications', role: 'Employee', page: lazy(() => import('../pages/employee/Certifications')) },
  { path: '/employee/certifications/:certificationId', role: 'Employee', page: lazy(() => import('../pages/employee/CertificationDetail')) },
  { path: '/employee/notifications', role: 'Employee', page: lazy(() => import('../pages/employee/Notifications')) },
  { path: '/employee/assistant', role: 'Employee', page: lazy(() => import('../pages/employee/Assistant')) },
  { path: '/employee/assistant/report/:conversationId/:turnId', role: 'Employee', page: AnswerReport },
  { path: '/manager/team', role: 'Manager', page: lazy(() => import('../pages/manager/Team')) },
  { path: '/manager/team/:personId', role: 'Manager', page: lazy(() => import('../pages/manager/PersonDetail')) },
  { path: '/manager/approvals', role: 'Manager', page: lazy(() => import('../pages/manager/Approvals')) },
  { path: '/manager/approvals/:requestId', role: 'Manager', page: lazy(() => import('../pages/manager/ApprovalDetail')) },
  { path: '/manager/notifications', role: 'Manager', page: lazy(() => import('../pages/employee/Notifications')) },
  { path: '/manager/assistant', role: 'Manager', page: lazy(() => import('../pages/manager/Assistant')) },
  { path: '/manager/assistant/report/:conversationId/:turnId', role: 'Manager', page: AnswerReport },
  { path: '/training', role: 'Training', page: lazy(() => import('../pages/training/Dashboard')) },
  { path: '/training/business-units', role: 'Training', page: lazy(() => import('../pages/training/BusinessUnits')) },
  { path: '/training/business-units/:unitId', role: 'Training', page: lazy(() => import('../pages/training/BusinessUnitDetail')) },
  { path: '/training/business-units/:unitId/people/:personId', role: 'Training', page: lazy(() => import('../pages/training/BusinessUnitPerson')) },
  { path: '/training/people/:personId', role: 'Training', page: lazy(() => import('../pages/training/BusinessUnitPerson')) },
  { path: '/training/sync', role: 'Training', page: lazy(() => import('../pages/training/Sync')) },
  { path: '/training/approvals', role: 'Training', page: lazy(() => import('../pages/training/Approvals')) },
  { path: '/training/approvals/:requestId', role: 'Training', page: lazy(() => import('../pages/training/RequestDetail')) },
  { path: '/training/catalogue', role: 'Training', page: lazy(() => import('../pages/training/Catalogue')) },
  { path: '/training/catalogue/new', role: 'Training', page: lazy(() => import('../pages/training/CourseForm')) },
  { path: '/training/catalogue/:courseId', role: 'Training', page: lazy(() => import('../pages/training/CourseDetail')) },
  { path: '/training/catalogue/:courseId/edit', role: 'Training', page: lazy(() => import('../pages/training/CourseEdit')) },
  { path: '/training/certifications', role: 'Training', page: lazy(() => import('../pages/training/CertificationQueue')) },
  { path: '/training/certifications/:certificationId', role: 'Training', page: lazy(() => import('../pages/training/CertificationReview')) },
  { path: '/training/imports', role: 'Training', page: lazy(() => import('../pages/training/Imports')) },
  { path: '/training/rules', role: 'Training', page: lazy(() => import('../pages/training/Rules')) },
  { path: '/training/audit', role: 'Training', page: lazy(() => import('../pages/training/Audit')) },
  { path: '/admin', role: 'Admin', page: lazy(() => import('../pages/admin/Users')) },
  { path: '/admin/ai', role: 'Admin', page: lazy(() => import('../pages/admin/Policies')) },
  { path: '/admin/prompt', role: 'Admin', page: lazy(() => import('../pages/admin/Prompt')) },
  { path: '/admin/usage', role: 'Admin', page: lazy(() => import('../pages/admin/Usage')) },
  { path: '/admin/quality', role: 'Admin', page: lazy(() => import('../pages/admin/Quality')) },
  { path: '/training/acceptance', role: 'Training', page: lazy(() => import('../pages/training/Acceptance')) },
  { path: '/training/acceptance/:caseId', role: 'Training', page: lazy(() => import('../pages/training/AcceptanceDetail')) },
  { path: '/training/notifications', role: 'Training', page: lazy(() => import('../pages/employee/Notifications')) },
  { path: '/training/assistant', role: 'Training', page: lazy(() => import('../pages/training/Assistant')) },
  { path: '/training/assistant/report/:conversationId/:turnId', role: 'Training', page: AnswerReport },
  { path: '/finance/approvals', role: 'Finance', page: lazy(() => import('../pages/finance/Approvals')) },
  { path: '/finance/approvals/:requestId', role: 'Finance', page: lazy(() => import('../pages/finance/RequestDetail')) },
  { path: '/finance/notifications', role: 'Finance', page: lazy(() => import('../pages/employee/Notifications')) },
  { path: '/finance/assistant', role: 'Finance', page: lazy(() => import('../pages/finance/Assistant')) },
  { path: '/finance/assistant/report/:conversationId/:turnId', role: 'Finance', page: AnswerReport },
]

function RoutePage({ page: Screen }: { page: Page }) {
  const { pathname } = useLocation()
  return <Screen key={pathname} />
}

function buildRoutes(): RouteObject[] {
  const toRoute = (spec: ScreenRoute): RouteObject => ({ path: spec.path, element: <RoutePage page={spec.page} /> })
  const bare = SCREEN_ROUTES.filter((spec) => !spec.role).map(toRoute)
  const byRole = (role: Role) => SCREEN_ROUTES.filter((spec) => spec.role === role).map(toRoute)
  return [
    {
      element: <RootLayout />,
      children: [
        { path: '/', element: <RedirectHome /> },
        { element: <BareLayout />, children: bare },
        ...ROLES.map((role) => ({ element: <RoleLayout role={role} />, children: byRole(role) })),
        { path: '*', element: <RedirectHome /> },
      ],
    },
  ]
}

export function createAppRouter() {
  return createBrowserRouter(buildRoutes())
}
