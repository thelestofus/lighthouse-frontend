import { describe, expect, it } from 'vitest'
import { countUnread, getNotifications } from './notifications'

describe('getNotifications', () => {
  it('matches the Notifications board', async () => {
    const data = await getNotifications()
    expect(data.initial).toEqual({ filter: 'all', read: [], openModal: null, toast: null })
    expect(data.items.map((item) => item.id)).toEqual(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'])
    expect(data.items[0]).toMatchObject({ date: '2026-12-10', kind: 'Recommendation', badge: { state: 'Added', label: 'Recommended' }, unread: true })
    expect(data.items[4]).toMatchObject({ target: { screen: 'RequestDetail', id: 'R055' }, unread: false })
    expect(countUnread(data.items, [])).toBe(4)
    expect(countUnread(data.items, ['n1', 'n5'])).toBe(3)
  })
})
