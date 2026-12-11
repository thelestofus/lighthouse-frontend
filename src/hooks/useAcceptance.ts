import { getAcceptance } from '../services/acceptance'
import { useResource } from './useResource'

export function useAcceptance() {
  return useResource(getAcceptance, 'acceptance')
}
