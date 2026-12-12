import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { HOME } from '../app/paths'
import { identityFromClaims } from '../services/auth/identity'
import { initKeycloak, keepTokenFresh, loginWithHint, logout, resumeSwitch, switchTo, tokenClaims } from '../services/auth/keycloak'
import type { DemoSession, Role } from '../services/session'
import { useSelectionOwner } from '../hooks/useSelectionOwner'
import { SessionError } from './SessionError'
import type { SessionErrorKind } from './SessionError'
import { SessionContext } from './types'
import type { Session, SessionStatus } from './types'
import { useTheme } from './useTheme'

interface AuthState {
  status: SessionStatus
  current: DemoSession | null
  failure: SessionErrorKind | null
}

const LOADING: AuthState = { status: 'loading', current: null, failure: null }
const SIGNED_OUT: AuthState = { status: 'ready', current: null, failure: null }

function stateFromToken(): AuthState {
  const identity = identityFromClaims(tokenClaims())
  if (!identity) return { status: 'error', current: null, failure: 'role' }
  return { status: 'ready', current: identity, failure: null }
}

function stateAfterInit(authenticated: boolean): AuthState {
  if (authenticated) return stateFromToken()
  return resumeSwitch() ? LOADING : SIGNED_OUT
}

export function KeycloakSessionProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(LOADING)
  const { theme, setTheme } = useTheme()
  useSelectionOwner(auth.current?.person ?? null)

  useEffect(() => {
    let active = true
    initKeycloak()
      .then((authenticated) => {
        if (active) setAuth(stateAfterInit(authenticated))
      })
      .catch(() => {
        if (active) setAuth({ status: 'error', current: null, failure: 'unavailable' })
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => (auth.current ? keepTokenFresh() : undefined), [auth.current])

  const signIn = useCallback(
    (role?: Role) => {
      if (!role) loginWithHint(undefined, '/')
      else if (auth.current) switchTo(role)
      else loginWithHint(role, HOME[role])
    },
    [auth.current],
  )

  const value = useMemo<Session>(
    () => ({ current: auth.current, status: auth.status, theme, signIn, signOut: logout, setTheme }),
    [auth.current, auth.status, theme, signIn, setTheme],
  )

  return (
    <SessionContext.Provider value={value}>
      {renderContent(auth, children)}
    </SessionContext.Provider>
  )
}

function renderContent(auth: AuthState, children: ReactNode): ReactNode {
  if (auth.status === 'loading') return <div aria-busy="true" />
  if (auth.failure) return <SessionError kind={auth.failure} onSignOut={logout} />
  return children
}
