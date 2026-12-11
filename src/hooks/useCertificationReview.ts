import { getCertificationReview } from '../services/certification-review'
import { useResource } from './useResource'

export function useCertificationReview(certificateId: string) {
  return useResource(() => getCertificationReview(certificateId), `certification-review:${certificateId}`)
}
