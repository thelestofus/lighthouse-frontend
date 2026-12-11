import { fromFixture } from './client'
import type { NotificationItem, NotificationsView } from './types/employee-learning'

export function countUnread(items: NotificationItem[], read: string[]): number {
  return items.filter((item) => item.unread && !read.includes(item.id)).length
}

export function getNotifications(): Promise<NotificationsView> {
  return fromFixture<NotificationsView>(() => import('./fixtures/employee/notifications.json') as Promise<{ default: NotificationsView }>)
}
