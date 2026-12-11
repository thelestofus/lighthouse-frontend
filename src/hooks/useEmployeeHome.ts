import { getEmployeeHome } from '../services/home'
import { useResource } from './useResource'

export function useEmployeeHome() {
  return useResource(getEmployeeHome, 'employee-home')
}
