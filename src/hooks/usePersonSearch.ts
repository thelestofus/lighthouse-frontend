import { searchPeople } from '../services/people'
import type { UnitPerson } from '../services/types/people'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export const MIN_PERSON_QUERY = 2

export function usePersonSearch(query: string) {
  const { scenarioId } = useSelectedScenario()
  const term = query.trim()
  const load = (): Promise<UnitPerson[]> => (term.length < MIN_PERSON_QUERY ? Promise.resolve([]) : searchPeople(term))
  return useResource(load, `person-search:${scenarioId ?? 'baseline'}:${term}`)
}
