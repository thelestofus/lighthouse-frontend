import { getImports } from '../services/imports'
import { useResource } from './useResource'

export function useImports() {
  return useResource(getImports, 'imports')
}
