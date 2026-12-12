import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { sameQuery } from '../lib/catalogueSearch'
import type { IndexedCourse } from '../lib/catalogueSearch'
import { dataSource } from '../services/client'
import { requestInsight } from '../services/insights'
import { providerLabel } from '../services/types/employee-records'
import type { CourseSuggestion } from '../services/types/employee-records'
import type { InsightCourse } from '../services/types/insights'

export interface CatalogueAnswer {
  query: string
  note: string
  suggestions: CourseSuggestion[]
}

export interface CatalogueAi {
  enabled: boolean
  pending: boolean
  answer: CatalogueAnswer | null
  ask: (query: string) => void
}

export function useCatalogueAi(index: readonly IndexedCourse[], query: string): CatalogueAi {
  const { lang, fmt } = useI18n()
  const enabled = dataSource() === 'api'
  const [answer, setAnswer] = useState<CatalogueAnswer | null>(null)
  const [pendingQuery, setPendingQuery] = useState<string | null>(null)
  const controller = useRef<AbortController | null>(null)

  const courses = useMemo<InsightCourse[]>(
    () =>
      index.map(({ course }) => ({
        id: course.id,
        title: course.title,
        provider: providerLabel(course.provider) || null,
        category: course.category || null,
        duration: course.durationHours === null ? null : fmt.duration(course.durationHours),
      })),
    [index, fmt],
  )

  const ask = useCallback(
    (text: string) => {
      const asked = text.trim()
      if (!enabled || asked === '') return
      controller.current?.abort()
      const current = new AbortController()
      controller.current = current
      setPendingQuery(asked)
      requestInsight('catalogue-search', { query: asked, courses }, lang, current.signal)
        .then((result) => {
          const known = new Set(courses.map((course) => course.id))
          const suggestions = result.results.filter((item) => known.has(item.courseId)).map(({ courseId, why }) => ({ courseId, why }))
          setAnswer({ query: asked, note: result.note, suggestions })
        })
        .catch(() => setAnswer(null))
        .finally(() => {
          if (controller.current === current) setPendingQuery(null)
        })
    },
    [enabled, courses, lang],
  )

  const answered = answer !== null && sameQuery(answer.query, query)
  const waiting = pendingQuery !== null && sameQuery(pendingQuery, query)
  useEffect(() => () => controller.current?.abort(), [])

  return { enabled, pending: waiting, answer: answered ? answer : null, ask }
}
