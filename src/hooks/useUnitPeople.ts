import { getUnitPeople } from '../services/people'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export function useUnitPeople(businessUnit: string) {
  const { scenarioId } = useSelectedScenario()
  return useResource(() => getUnitPeople(businessUnit), `unit-people:${scenarioId ?? 'baseline'}:${businessUnit}`)
}
