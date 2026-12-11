import { fromFixture } from './client'
import type { RulesData } from './types/training-ops'

export function getRules(): Promise<RulesData> {
  return fromFixture<RulesData>(() => import('./fixtures/training/rules.json') as Promise<{ default: RulesData }>)
}

export function isWholeNumberText(text: string): boolean {
  return /^\d+$/.test(text)
}
