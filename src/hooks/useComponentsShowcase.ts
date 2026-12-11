import { getComponentsShowcase } from '../services/components-showcase'
import { useResource } from './useResource'

export function useComponentsShowcase() {
  return useResource(getComponentsShowcase, 'components-showcase')
}
