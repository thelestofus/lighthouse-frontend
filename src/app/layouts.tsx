import { Suspense } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Outlet, ScrollRestoration } from 'react-router'
import { AppShell } from '../components/AppShell/AppShell'
import type { Role } from '../services/session'
import { useSession } from '../session/useSession'
import { HOME, paths } from './paths'
import { RouteFallback } from './RouteFallback'

export function RootLayout() {
  return (
    <>
      <ScrollRestoration />
      <Outlet />
    </>
  )
}

export function RoleGuard({ role, children }: { role: Role; children: ReactNode }) {
  const { current } = useSession()
  if (!current) return <Navigate to={paths.signIn} replace />
  if (current.role !== role) return <Navigate to={HOME[current.role]} replace />
  return <>{children}</>
}

export function RoleLayout({ role }: { role: Role }) {
  const { current } = useSession()
  return (
    <RoleGuard role={role}>
      <AppShell role={role} person={current?.person ?? ''}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </AppShell>
    </RoleGuard>
  )
}

export function BareLayout() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Outlet />
    </Suspense>
  )
}

export function RedirectHome() {
  const { current } = useSession()
  return <Navigate to={current ? HOME[current.role] : paths.signIn} replace />
}
