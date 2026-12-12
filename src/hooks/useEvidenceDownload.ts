import { saveEvidence } from '../services/certifications'
import { useLearningAction } from './useLearningAction'

export function useEvidenceDownload(onNotLive: (fileName: string) => void) {
  const action = useLearningAction(async (certificationId: string, fileName: string) => {
    if (!(await saveEvidence(certificationId, fileName))) onNotLive(fileName)
  })
  return { busy: action.busy, problem: action.problem, download: action.submit, reset: action.reset }
}
