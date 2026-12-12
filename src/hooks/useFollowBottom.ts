import { useEffect, useRef } from 'react'

const NEAR_BOTTOM_PX = 160

function bottomTop(): number {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}

function nearBottom(): boolean {
  return window.scrollY >= bottomTop() - NEAR_BOTTOM_PX
}

export function useFollowBottom(content: unknown, count: number) {
  const following = useRef(true)
  const lastCount = useRef(count)

  useEffect(() => {
    const update = () => {
      following.current = nearBottom()
    }
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    const added = count > lastCount.current
    lastCount.current = count
    if (!added && !following.current) return
    following.current = true
    const top = bottomTop()
    if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top })
  }, [content, count])
}
