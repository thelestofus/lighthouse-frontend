import { getMyTraining } from '../services/my-training'
import { useResource } from './useResource'

export function useMyTraining() {
  return useResource(getMyTraining, 'my-training')
}
