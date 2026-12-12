import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useSelectionOwner } from '../hooks/useSelectionOwner'
import { demoSession, isRole } from '../services/session'
import type { Role } from '../services/session'
import { DEFAULT_DEMO_ROLE, SessionContext } from './types'
import type { Session } from './types'
import { useTheme } from './useTheme'

const SESSION_KEY = 'lighthouse.session'

function storedRole(): Role | null {
  const value = window.localStorage.getItem(SESSION_KEY)
  return isRole(value) ? value : null
}

export function DemoSessionProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(storedRole)
  const { theme, setTheme } = useTheme()
  useSelectionOwner(role ? demoSession(role).person : null)

  const signIn = useCallback((next: Role = DEFAULT_DEMO_ROLE) => {
    window.localStorage.setItem(SESSION_KEY, next)
    setRole(next)
  }, [])

  const signOut = useCallback(() => {
    window.localStorage.removeItem(SESSION_KEY)
    setRole(null)
  }, [])

  const value = useMemo<Session>(
    () => ({ current: role ? demoSession(role) : null, status: 'ready', theme, signIn, signOut, setTheme }),
    [role, theme, signIn, signOut, setTheme],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
