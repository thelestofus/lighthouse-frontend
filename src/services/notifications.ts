import { dataSource, loadData } from './client'
import { markReadInApi, notificationsFromApi } from './notifications-api'
import type { NotificationItem, NotificationsView } from './types/employee-learning'

export function countUnread(items: NotificationItem[], read: string[]): number {
  return items.filter((item) => item.unread && !read.includes(item.id)).length
}

export function getNotifications(): Promise<NotificationsView> {
  if (dataSource() === 'api') return notificationsFromApi()
  return loadData<NotificationsView>('employee/notifications')
}

export function markNotificationRead(id: string): Promise<void> {
  if (dataSource() === 'api') return markReadInApi(id)
  return Promise.resolve()
}
