import { getCertifications } from '../services/certifications'
import { useResource } from './useResource'

export function useCertifications() {
  return useResource(getCertifications, 'certifications')
}
