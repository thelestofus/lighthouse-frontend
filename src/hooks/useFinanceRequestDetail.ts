import { getFinanceRequestDetail } from '../services/finance-request-detail'
import { useResource } from './useResource'

export function useFinanceRequestDetail(requestId: string) {
  return useResource(() => getFinanceRequestDetail(requestId), `finance-request-detail:${requestId}`)
}
