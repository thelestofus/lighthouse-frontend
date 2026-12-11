import { getAudit } from '../services/audit'
import { useResource } from './useResource'

export function useAudit() {
  return useResource(getAudit, 'audit')
}
