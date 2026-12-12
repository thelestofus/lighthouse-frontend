import { dataSource, loadData } from './client'
import { markReadInApi, notificationsFromApi, unreadCountFromApi } from './notifications-api'
import type { NotificationItem, NotificationsView } from './types/employee-learning'

export function countUnread(items: NotificationItem[], read: string[]): number {
  return items.filter((item) => item.unread && !read.includes(item.id)).length
}

export function getNotifications(): Promise<NotificationsView> {
  if (dataSource() === 'api') return notificationsFromApi()
  return loadData<NotificationsView>('employee/notifications')
}

export const NOTIFICATIONS_CHANGED = 'lighthouse:notifications-changed'

export async function getUnreadCount(): Promise<number> {
  if (dataSource() === 'api') return unreadCountFromApi()
  const view = await loadData<NotificationsView>('employee/notifications')
  return countUnread(view.items, [])
}

export async function markNotificationRead(id: string): Promise<void> {
  if (dataSource() === 'api') await markReadInApi(id)
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))
}
