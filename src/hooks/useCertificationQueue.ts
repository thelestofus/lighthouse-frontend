import { getCertificationQueue } from '../services/certification-queue'
import { useResource } from './useResource'

export function useCertificationQueue() {
  return useResource(getCertificationQueue, 'certification-queue')
}
