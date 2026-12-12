import { useI18n } from '../i18n/useI18n'
import { requestInsight } from '../services/insights'
import type { InsightFacts, InsightKind, InsightResults } from '../services/types/insights'
import { useResource } from './useResource'
import type { Resource } from './useResource'

export function useInsight<K extends InsightKind>(kind: K, facts: InsightFacts[K] | null, key: string): Resource<InsightResults[K] | null> {
  const { lang } = useI18n()
  return useResource(() => (facts === null ? Promise.resolve(null) : requestInsight(kind, facts, lang)), facts === null ? `insight:${kind}:idle` : `insight:${kind}:${lang}:${key}`)
}
