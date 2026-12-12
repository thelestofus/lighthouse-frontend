import { getTrainingPerson } from '../services/people'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export function useTrainingPerson(personId: string) {
  const { scenarioId } = useSelectedScenario()
  return useResource(() => getTrainingPerson(personId), `training-person:${scenarioId ?? 'baseline'}:${personId}`)
}
