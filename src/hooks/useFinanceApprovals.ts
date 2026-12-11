import { getFinanceApprovals } from '../services/finance-approvals'
import { useResource } from './useResource'

export function useFinanceApprovals() {
  return useResource(getFinanceApprovals, 'finance-approvals')
}
