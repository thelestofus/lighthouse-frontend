import { getQualityRun } from '../services/quality'
import { useResource } from './useResource'

export function useQualityRun() {
  return useResource(getQualityRun, 'quality-run')
}
