import { getNotifications } from '../services/notifications'
import { useResource } from './useResource'

export function useNotifications() {
  return useResource(getNotifications, 'notifications')
}
