import { useEffect, useRef } from 'react'

const NEAR_BOTTOM_PX = 160

function nearBottom(): boolean {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - NEAR_BOTTOM_PX
}

export function useFollowBottom(content: unknown, count: number) {
  const end = useRef<HTMLDivElement>(null)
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
    end.current?.scrollIntoView?.({ block: 'end' })
  }, [content, count])

  return end
}
