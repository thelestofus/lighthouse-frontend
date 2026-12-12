import { getRules } from '../services/rules'
import { useResource } from './useResource'
import { useSelectedScenario } from './useSelectedScenario'

export function useRules() {
  const { scenarioId } = useSelectedScenario()
  return useResource(getRules, `rules:${scenarioId ?? 'baseline'}`)
}
