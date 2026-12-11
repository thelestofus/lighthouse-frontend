import { getDashboard } from '../services/dashboard'
import { useResource } from './useResource'

export function useDashboard() {
  return useResource(getDashboard, 'dashboard')
}
