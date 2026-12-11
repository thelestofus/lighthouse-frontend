import { getAcceptanceDetail } from '../services/acceptance-detail'
import { useResource } from './useResource'

export function useAcceptanceDetail(caseId: string) {
  return useResource(() => getAcceptanceDetail(caseId), `acceptance-detail:${caseId}`)
}
