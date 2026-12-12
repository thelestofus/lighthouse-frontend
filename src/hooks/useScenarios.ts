import { fetchScenarios } from '../services/scenarios-api'
import { useResource } from './useResource'

export function useScenarios(scenarioId: string) {
  return useResource(fetchScenarios, `scenarios:${scenarioId}`)
}
