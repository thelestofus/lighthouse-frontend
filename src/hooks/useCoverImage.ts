import { useEffect, useState } from 'react'
import { dataSource } from '../services/client'
import { downloadCover } from '../services/course-cover'

export function useCoverImage(courseId: string, token: string | undefined): string | null {
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null)
  const key = token ? `${courseId}\n${token}` : ''

  useEffect(() => {
    if (!token || dataSource() !== 'api') return undefined
    const controller = new AbortController()
    let url: string | undefined
    downloadCover(courseId, token, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return
        url = URL.createObjectURL(blob)
        setLoaded({ key, url })
      })
      .catch(() => undefined)
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [courseId, token, key])

  return loaded !== null && loaded.key === key ? loaded.url : null
}
