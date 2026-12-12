import { useCallback, useEffect, useRef, useState } from 'react'
import { getImportProgress, startImport } from '../services/imports'
import type { ImportProgress } from '../services/types/training-ops'

export type UploadPhase = 'idle' | 'running' | 'finished' | 'failed'

export interface ImportUpload {
  phase: UploadPhase
  progress: ImportProgress | null
  error: unknown
  start: (files: readonly File[]) => void
  reset: () => void
}

const POLL_MS = 1000

export function useImportUpload(onFinished: () => void): ImportUpload {
  const [phase, setPhase] = useState<UploadPhase>('idle')
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [error, setError] = useState<unknown>(null)
  const finishedRef = useRef(onFinished)
  finishedRef.current = onFinished

  const settle = useCallback((next: ImportProgress) => {
    setProgress(next)
    if (next.status === 'COMPLETED') {
      setPhase('finished')
      finishedRef.current()
    } else if (next.status === 'FAILED') {
      setPhase('failed')
    }
  }, [])

  const fail = useCallback((caught: unknown) => {
    setError(caught)
    setPhase('failed')
  }, [])

  useEffect(() => {
    if (phase !== 'running' || progress === null) return
    const { batchId } = progress
    let alive = true
    const timer = window.setTimeout(() => {
      getImportProgress(batchId).then(
        (next) => alive && settle(next),
        (caught: unknown) => alive && fail(caught),
      )
    }, POLL_MS)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [phase, progress, settle, fail])

  const start = useCallback(
    (files: readonly File[]) => {
      setPhase('running')
      setProgress(null)
      setError(null)
      startImport(files).then(settle, fail)
    },
    [settle, fail],
  )

  const reset = useCallback(() => {
    setPhase('idle')
    setProgress(null)
    setError(null)
  }, [])

  return { phase, progress, error, start, reset }
}
