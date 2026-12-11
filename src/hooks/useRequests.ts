import { getRequests } from '../services/requests'
import { useResource } from './useResource'

export function useRequests() {
  return useResource(getRequests, 'requests')
}
