import { getRequestDetail } from '../services/request-detail'
import { useResource } from './useResource'

export function useRequestDetail(requestId: string) {
  return useResource(() => getRequestDetail(requestId), `request-detail:${requestId}`)
}
