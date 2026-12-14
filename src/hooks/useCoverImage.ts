import { useEffect, useState } from 'react'
import { dataSource } from '../services/client'
import { coverImageUrl } from '../services/course-cover'

export function useCoverImage(courseId: string, token: string | undefined): string | null {
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null)
  const key = token ? `${courseId}\n${token}` : ''

  useEffect(() => {
    if (!token || dataSource() !== 'api') return undefined
    let live = true
    coverImageUrl(courseId, token)
      .then((url) => {
        if (live) setLoaded({ key: `${courseId}\n${token}`, url })
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [courseId, token])

  return loaded !== null && loaded.key === key ? loaded.url : null
}
