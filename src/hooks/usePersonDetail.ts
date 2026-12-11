import { getPersonDetail } from '../services/person-detail'
import { useResource } from './useResource'

export function usePersonDetail(personId: string) {
  return useResource(() => getPersonDetail(personId), `person-detail:${personId}`)
}
