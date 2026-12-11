import { createContext } from 'react'
import type { DemoSession, Role } from '../services/session'

export type Theme = 'light' | 'dark'

export type SessionStatus = 'loading' | 'ready' | 'error'

export interface Session {
  current: DemoSession | null
  status: SessionStatus
  theme: Theme
  signIn: (role?: Role) => void
  signOut: () => void
  setTheme: (theme: Theme) => void
}

export const DEFAULT_DEMO_ROLE: Role = 'Employee'

export const SessionContext = createContext<Session | null>(null)
