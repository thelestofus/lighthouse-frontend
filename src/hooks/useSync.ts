import { getSync } from '../services/sync'
import { useResource } from './useResource'

export function useSync() {
  return useResource(getSync, 'sync')
}
