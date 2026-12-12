import { useEffect, useRef, useState } from 'react'
import { useCoverImage } from '../../hooks/useCoverImage'
import { ApiError } from '../../services/api'
import { dataSource } from '../../services/client'
import { generateCover, isCoverFile, removeCover, uploadCover } from '../../services/course-cover'
import type { CoverFacts } from '../../services/course-cover'

export type CoverOrigin = 'saved' | 'upload' | 'generated'
export type CoverChange = 'none' | 'replaced' | 'removed'
export type CoverGeneration = 'off' | 'incomplete' | 'ready'

export interface CoverPreview {
  url: string
  name: string
  origin: CoverOrigin
}

export interface CourseCoverState {
  image: CoverPreview | null
  change: CoverChange
  invalid: boolean
  generation: CoverGeneration
  generating: boolean
  busySeconds: number | null
  failed: boolean
  pick: (files: FileList | null) => void
  remove: () => void
  generate: () => void
  persist: (courseId: string) => Promise<void>
  reset: () => void
}

function generationOf(facts: CoverFacts | null): CoverGeneration {
  if (dataSource() !== 'api') return 'off'
  return facts === null ? 'incomplete' : 'ready'
}

type Draft = { kind: 'file'; file: File; url: string; origin: 'upload' | 'generated' } | { kind: 'removed' }

export function useCourseCover(courseId: string | null, savedToken: string | undefined, facts: CoverFacts | null, draftId: string): CourseCoverState {
  const savedUrl = useCoverImage(courseId ?? '', courseId ? savedToken : undefined)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [invalid, setInvalid] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busySeconds, setBusySeconds] = useState<number | null>(null)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    if (draft?.kind !== 'file') return undefined
    return () => URL.revokeObjectURL(draft.url)
  }, [draft])

  useEffect(() => () => abort.current?.abort(), [])

  const cancelGeneration = () => {
    abort.current?.abort()
    setGenerating(false)
  }

  const applyFile = (file: File, origin: 'upload' | 'generated') => {
    setDraft({ kind: 'file', file, url: URL.createObjectURL(file), origin })
    setInvalid(false)
    setFailed(false)
    setBusySeconds(null)
  }

  const pick = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    if (!isCoverFile(file)) {
      setInvalid(true)
      return
    }
    cancelGeneration()
    applyFile(file, 'upload')
  }

  const generate = () => {
    if (!facts || generating || dataSource() !== 'api') return
    const controller = new AbortController()
    abort.current = controller
    setGenerating(true)
    setFailed(false)
    setBusySeconds(null)
    generateCover(facts, draftId, controller.signal)
      .then((file) => {
        if (!controller.signal.aborted) applyFile(file, 'generated')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 429) setBusySeconds(error.retryAfterSeconds ?? 60)
        else setFailed(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setGenerating(false)
      })
  }

  const change: CoverChange = (() => {
    if (draft?.kind === 'file') return 'replaced'
    if (draft?.kind === 'removed' && savedToken) return 'removed'
    return 'none'
  })()

  const image: CoverPreview | null = (() => {
    if (draft?.kind === 'file') return { url: draft.url, name: draft.file.name, origin: draft.origin }
    if (draft?.kind === 'removed' || !savedUrl) return null
    return { url: savedUrl, name: '', origin: 'saved' }
  })()

  const persist = async (target: string) => {
    if (dataSource() !== 'api') return
    if (draft?.kind === 'file') await uploadCover(target, draft.file)
    else if (change === 'removed') await removeCover(target)
  }

  return {
    image,
    change,
    invalid,
    generation: generationOf(facts),
    generating,
    busySeconds,
    failed,
    pick,
    remove: () => {
      cancelGeneration()
      setDraft({ kind: 'removed' })
      setInvalid(false)
    },
    generate,
    persist,
    reset: () => {
      cancelGeneration()
      setDraft(null)
      setInvalid(false)
      setFailed(false)
      setBusySeconds(null)
    },
  }
}
