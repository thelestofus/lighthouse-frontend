import { useEffect, useState } from 'react'
import { prefersReducedMotion } from './motion'

export interface Presence {
  mounted: boolean
  closing: boolean
}

export function usePresence(open: boolean, exitMs: number): Presence {
  const [closings, setClosings] = useState(0)
  const [lingering, setLingering] = useState(false)
  const [previous, setPrevious] = useState(open)

  if (previous !== open) {
    setPrevious(open)
    if (!open) {
      setLingering(true)
      setClosings((n) => n + 1)
    }
  }

  useEffect(() => {
    if (!lingering) return
    const id = window.setTimeout(() => setLingering(false), prefersReducedMotion() ? 0 : exitMs)
    return () => window.clearTimeout(id)
  }, [lingering, closings, exitMs])

  return { mounted: open || lingering, closing: !open && lingering }
}
