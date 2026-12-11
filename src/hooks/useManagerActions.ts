import { getManagerActions } from '../services/manager-actions'
import { useResource } from './useResource'

export function useManagerActions() {
  return useResource(getManagerActions, 'manager-actions')
}
