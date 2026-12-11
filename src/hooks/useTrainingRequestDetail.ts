import { getTrainingRequestDetail } from '../services/training-request-detail'
import { useResource } from './useResource'

export function useTrainingRequestDetail(requestId: string) {
  return useResource(() => getTrainingRequestDetail(requestId), `training-request-detail:${requestId}`)
}
