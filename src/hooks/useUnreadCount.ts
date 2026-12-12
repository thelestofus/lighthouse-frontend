import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { getUnreadCount, NOTIFICATIONS_CHANGED } from '../services/notifications'
import { useResource } from './useResource'

const REFRESH_MS = 60_000

export function useUnreadCount() {
  const resource = useResource(getUnreadCount, 'notifications:unread')
  const { pathname } = useLocation()
  const { reload } = resource

  useEffect(() => {
    reload()
  }, [pathname, reload])

  useEffect(() => {
    window.addEventListener(NOTIFICATIONS_CHANGED, reload)
    const timer = window.setInterval(reload, REFRESH_MS)
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED, reload)
      window.clearInterval(timer)
    }
  }, [reload])

  return resource.data ?? 0
}
