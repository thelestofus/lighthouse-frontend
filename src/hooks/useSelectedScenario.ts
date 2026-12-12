import { useSyncExternalStore } from 'react'
import { selectScenario, selectedScenarioId, subscribeToScenarioSelection } from '../services/scenario-selection'

export function useSelectedScenario() {
  const scenarioId = useSyncExternalStore(subscribeToScenarioSelection, selectedScenarioId)
  return { scenarioId, select: selectScenario, clear: () => selectScenario(null) }
}
