import { describe, expect, it } from 'vitest'
import { groupConversations, groupOf, matchesQuery } from './conversationGroups'

const now = new Date(2026, 11, 12, 15, 30)

function at(day: number, hour = 10): string {
  return new Date(2026, 11, day, hour, 0).toISOString()
}

describe('conversation groups', () => {
  it('places each update in today, yesterday, the previous seven days or older', () => {
    expect(groupOf(at(12, 0), now)).toBe('today')
    expect(groupOf(at(11, 23), now)).toBe('yesterday')
    expect(groupOf(at(6), now)).toBe('week')
    expect(groupOf(at(5), now)).toBe('older')
    expect(groupOf('not a date', now)).toBe('older')
  })

  it('keeps the newest first order inside each group and skips empty groups', () => {
    const items = [
      { id: 'a', title: 'Pending approvals', updatedAt: at(12, 14) },
      { id: 'b', title: 'Finance queue', updatedAt: at(12, 9) },
      { id: 'c', title: 'Units', updatedAt: at(1) },
    ]
    expect(groupConversations(items, '', now)).toEqual([
      { key: 'today', items: [items[0], items[1]] },
      { key: 'older', items: [items[2]] },
    ])
  })

  it('filters by title ignoring case and accents', () => {
    expect(matchesQuery('Quais pedidos aguardam a Formação?', 'formacao')).toBe(true)
    expect(matchesQuery('Quais pedidos aguardam a Formação?', '  ')).toBe(true)
    expect(matchesQuery('Units', 'finance')).toBe(false)
    const items = [{ id: 'a', title: 'Finanças', updatedAt: at(12) }, { id: 'b', title: 'Gestor', updatedAt: at(12) }]
    expect(groupConversations(items, 'financas', now)).toEqual([{ key: 'today', items: [items[0]] }])
  })
})
