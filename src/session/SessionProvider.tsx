import type { ReactNode } from 'react'
import { authConfig } from '../services/auth/config'
import { DemoSessionProvider } from './DemoSessionProvider'
import { KeycloakSessionProvider } from './KeycloakSessionProvider'

export { SessionContext } from './types'
export type { Session, SessionStatus, Theme } from './types'

export function SessionProvider({ children }: { children: ReactNode }) {
  if (authConfig.mode === 'keycloak') return <KeycloakSessionProvider>{children}</KeycloakSessionProvider>
  return <DemoSessionProvider>{children}</DemoSessionProvider>
}
