import { getTeam } from '../services/team'
import { useResource } from './useResource'

export function useTeam() {
  return useResource(getTeam, 'team')
}
