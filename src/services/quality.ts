import { loadData } from './client'
import type { QualityData } from './types/training-ops'

export function getQuality(): Promise<QualityData> {
  return loadData<QualityData>('training/quality')
}
