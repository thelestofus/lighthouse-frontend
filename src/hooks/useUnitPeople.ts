import { getPeople, getUnitPeople } from '../services/people'
import type { PeopleScope } from '../services/people'
import type { UnitPerson } from '../services/types/people'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

const NOBODY: UnitPerson[] = []

export function useUnitPeople(businessUnit: string) {
  const { scenarioId } = useSelectedScenario()
  return useResource(() => getUnitPeople(businessUnit), `unit-people:${scenarioId ?? 'baseline'}:${businessUnit}`)
}

export function useScopePeople(scope: PeopleScope | null) {
  const { scenarioId } = useSelectedScenario()
  const key = scope === null ? 'scope-people:idle' : `scope-people:${scenarioId ?? 'baseline'}:${scope.businessUnit ?? '*'}:${scope.category ?? '*'}`
  return useResource(() => (scope === null ? Promise.resolve(NOBODY) : getPeople(scope)), key)
}
