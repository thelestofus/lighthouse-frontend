import { getCatalogueAdmin } from '../services/catalogue-admin'
import { useResource } from './useResource'

export function useCatalogueAdmin() {
  return useResource(getCatalogueAdmin, 'catalogue-admin')
}
