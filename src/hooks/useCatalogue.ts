import { getCatalogue } from '../services/catalogue'
import { useResource } from './useResource'

export function useCatalogue() {
  return useResource(getCatalogue, 'catalogue')
}
