import { useNavigate } from 'react-router'
import { HOME } from '../app/paths'
import { authConfig } from '../services/auth/config'
import type { Role } from '../services/session'
import { DEFAULT_DEMO_ROLE } from './types'
import { useSession } from './useSession'

export function useEnter(): (role?: Role) => void {
  const { signIn } = useSession()
  const navigate = useNavigate()

  return (role) => {
    signIn(role)
    if (authConfig.mode === 'demo') navigate(HOME[role ?? DEFAULT_DEMO_ROLE])
  }
}
