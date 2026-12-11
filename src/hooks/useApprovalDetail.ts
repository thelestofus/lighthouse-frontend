import { getApprovalDetail } from '../services/approval-detail'
import { useResource } from './useResource'

export function useApprovalDetail(requestId: string) {
  return useResource(() => getApprovalDetail(requestId), `approval-detail:${requestId}`)
}
