import { useCallback, useEffect, useRef, useState } from 'react'
import { MOTION } from './motion'

export type ResourcePhase = 'waiting' | 'skeleton' | 'ready' | 'error'

export interface Resource<T> {
  phase: ResourcePhase
  data: T | undefined
  error: unknown
  refreshing: boolean
  reload: () => void
}

interface State<T> {
  key: string
  phase: ResourcePhase
  data: T | undefined
  error: unknown
  refreshing: boolean
}

function initial<T>(key: string): State<T> {
  return { key, phase: 'waiting', data: undefined, error: undefined, refreshing: false }
}

export function useResource<T>(load: () => Promise<T>, key: string): Resource<T> {
  const [state, setState] = useState<State<T>>(() => initial(key))
  const [attempt, setAttempt] = useState(0)
  const loadRef = useRef(load)
  loadRef.current = load
  const loaded = useRef<{ key: string; data: T } | null>(null)

  const current = state.key === key ? state : initial<T>(key)

  useEffect(() => {
    let alive = true
    let shownAt = 0
    const timers: number[] = []
    const kept = loaded.current?.key === key ? loaded.current.data : undefined

    if (kept !== undefined) setState((s) => ({ ...s, key, refreshing: true }))
    else {
      loaded.current = null
      setState(initial(key))
      timers.push(
        window.setTimeout(() => {
          if (!alive) return
          shownAt = performance.now()
          setState((s) => (s.key === key && s.phase === 'waiting' ? { ...s, phase: 'skeleton' } : s))
        }, MOTION.skeletonDelay),
      )
    }

    const settle = (next: State<T>) => {
      const wait = shownAt ? Math.max(0, shownAt + MOTION.skeletonMinimum - performance.now()) : 0
      const apply = () => {
        if (alive) setState(next)
      }
      if (wait > 0) timers.push(window.setTimeout(apply, wait))
      else apply()
    }

    loadRef
      .current()
      .then((data) => {
        if (!alive) return
        timers.forEach((id) => window.clearTimeout(id))
        loaded.current = { key, data }
        settle({ key, phase: 'ready', data, error: undefined, refreshing: false })
      })
      .catch((error: unknown) => {
        if (!alive) return
        timers.forEach((id) => window.clearTimeout(id))
        if (kept !== undefined) settle({ key, phase: 'ready', data: kept, error, refreshing: false })
        else settle({ key, phase: 'error', data: undefined, error, refreshing: false })
      })

    return () => {
      alive = false
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [key, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  return { phase: current.phase, data: current.data, error: current.error, refreshing: current.refreshing, reload }
}
