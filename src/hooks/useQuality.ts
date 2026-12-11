import { getQuality } from '../services/quality'
import { useResource } from './useResource'

export function useQuality() {
  return useResource(getQuality, 'quality')
}
