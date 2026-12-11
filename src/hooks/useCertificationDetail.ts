import { getCertificationDetail } from '../services/certification-detail'
import { useResource } from './useResource'

export function useCertificationDetail(certificateId: string) {
  return useResource(() => getCertificationDetail(certificateId), `certification-detail:${certificateId}`)
}
