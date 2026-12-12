import { useCallback, useEffect, useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import { duplicateCandidates } from '../lib/courseForm'
import type { DuplicateMatch } from '../lib/courseForm'
import { dataSource } from '../services/client'
import { requestInsight } from '../services/insights'
import type { CourseDescriptionFacts } from '../services/types/insights'
import type { DuplicateCandidate } from '../services/types/training-admin'

const SETTLE_MS = 600
const MAX_CANDIDATES = 30

interface AiDuplicates {
  title: string
  matches: DuplicateMatch[]
}

export function useAiDuplicates(title: string, candidates: readonly DuplicateCandidate[], selfId: string | null): DuplicateMatch[] | null {
  const { lang } = useI18n()
  const [found, setFound] = useState<AiDuplicates | null>(null)
  const api = dataSource() === 'api'

  useEffect(() => {
    if (!api) return
    const pool = duplicateCandidates(title, candidates, selfId, MAX_CANDIDATES)
    if (pool.length === 0) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      const facts = { title, candidates: pool.map(({ id, title: name, provider }) => ({ id, title: name, provider: provider || null })) }
      requestInsight('course-duplicates', facts, lang, controller.signal)
        .then((result) => {
          const byId = new Map(pool.map((candidate) => [candidate.id, candidate]))
          const matches = result.duplicates.flatMap(({ courseId, kind }) => {
            const candidate = byId.get(courseId)
            return candidate ? [{ ...candidate, kind }] : []
          })
          setFound({ title, matches })
        })
        .catch(() => undefined)
    }, SETTLE_MS)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [api, title, candidates, selfId, lang])

  return found !== null && found.title === title ? found.matches : null
}

export function useDescriptionSuggestion() {
  const { lang } = useI18n()
  const [pending, setPending] = useState(false)

  const suggest = useCallback(
    async (facts: CourseDescriptionFacts): Promise<string | null> => {
      if (dataSource() !== 'api') return null
      setPending(true)
      try {
        const { description } = await requestInsight('course-description', facts, lang)
        return description.trim() || null
      } catch {
        return null
      } finally {
        setPending(false)
      }
    },
    [lang],
  )

  return { pending, suggest }
}
