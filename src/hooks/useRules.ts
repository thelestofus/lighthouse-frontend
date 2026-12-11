import { getRules } from '../services/rules'
import { useResource } from './useResource'

export function useRules() {
  return useResource(getRules, 'rules')
}
