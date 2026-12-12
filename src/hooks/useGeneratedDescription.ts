import { useI18n } from '../i18n/useI18n'
import { generateCourseDescription } from '../services/course-about'
import type { CourseDescriptionFacts } from '../services/types/insights'
import { useResource } from './useResource'

export interface GeneratedDescription {
  loading: boolean
  text: string | null
}

export function useGeneratedDescription(facts: CourseDescriptionFacts | null): GeneratedDescription {
  const { lang } = useI18n()
  const key = facts ? `generated-description:${lang}:${JSON.stringify(facts)}` : 'generated-description:none'
  const resource = useResource<string | null>(() => (facts ? generateCourseDescription(facts, lang) : Promise.resolve(null)), key)
  if (!facts) return { loading: false, text: null }
  return { loading: resource.phase === 'waiting' || resource.phase === 'skeleton', text: resource.data ?? null }
}
