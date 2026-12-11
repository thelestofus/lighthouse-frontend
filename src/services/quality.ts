import { fromFixture } from './client'
import type { QualityData } from './types/training-ops'

export function getQuality(): Promise<QualityData> {
  return fromFixture<QualityData>(() => import('./fixtures/training/quality.json') as Promise<{ default: QualityData }>)
}
