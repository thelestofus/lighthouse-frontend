import { downloadAcceptanceReport } from '../services/acceptance-report'
import { useLearningAction } from './useLearningAction'

export function useAcceptanceReport() {
  const action = useLearningAction(downloadAcceptanceReport)
  return { busy: action.busy, failed: action.problem !== null, download: action.submit, reset: action.reset }
}
