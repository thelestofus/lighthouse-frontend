import { useEffect, useState } from 'react'

const TICK_MS = 100

export function useElapsed(startedAt: number | null): number | null {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (startedAt === null) return
    setNow(performance.now())
    const timer = window.setInterval(() => setNow(performance.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [startedAt])
  return startedAt === null ? null : Math.max(0, now - startedAt)
}
