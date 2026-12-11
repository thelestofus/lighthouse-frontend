import { useContext } from 'react'
import { SessionContext } from './types'
import type { Session } from './types'

export function useSession(): Session {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}
