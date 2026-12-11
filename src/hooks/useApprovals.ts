import { getApprovals } from '../services/approvals'
import { useResource } from './useResource'

export function useApprovals() {
  return useResource(getApprovals, 'approvals')
}
