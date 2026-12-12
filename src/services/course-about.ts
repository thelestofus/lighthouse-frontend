import type { Lang } from '../i18n/languages'
import { requestInsight } from './insights'
import type { CourseDescriptionFacts } from './types/insights'

const generated = new Map<string, Promise<string>>()

export function generateCourseDescription(facts: CourseDescriptionFacts, language: Lang): Promise<string> {
  const key = `${language}:${JSON.stringify(facts)}`
  const known = generated.get(key)
  if (known) return known
  const pending = requestInsight('course-description', facts, language).then(({ description }) => {
    const text = description.trim()
    if (!text) throw new Error('The generated description is empty')
    return text
  })
  generated.set(key, pending)
  pending.catch(() => generated.delete(key))
  return pending
}
