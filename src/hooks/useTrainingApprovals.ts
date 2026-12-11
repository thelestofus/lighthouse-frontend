import { getTrainingApprovals } from '../services/training-approvals'
import { useResource } from './useResource'

export function useTrainingApprovals() {
  return useResource(getTrainingApprovals, 'training-approvals')
}
