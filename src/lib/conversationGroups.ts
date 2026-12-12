export type ConversationGroupKey = 'today' | 'yesterday' | 'week' | 'older'

export interface Dated {
  title: string
  updatedAt: string
}

export interface ConversationGroup<T extends Dated> {
  key: ConversationGroupKey
  items: T[]
}

const ORDER: readonly ConversationGroupKey[] = ['today', 'yesterday', 'week', 'older']
const DAY_MS = 86_400_000

function startOfDay(value: Date): number {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
}

export function groupOf(updatedAt: string, now: Date): ConversationGroupKey {
  const updated = new Date(updatedAt)
  if (Number.isNaN(updated.getTime())) return 'older'
  const days = Math.round((startOfDay(now) - startOfDay(updated)) / DAY_MS)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return 'week'
  return 'older'
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function matchesQuery(title: string, query: string): boolean {
  const needle = normalize(query)
  return needle === '' || normalize(title).includes(needle)
}

export function groupConversations<T extends Dated>(items: readonly T[], query: string, now: Date): ConversationGroup<T>[] {
  const buckets = new Map<ConversationGroupKey, T[]>()
  for (const item of items) {
    if (!matchesQuery(item.title, query)) continue
    const key = groupOf(item.updatedAt, now)
    buckets.set(key, [...(buckets.get(key) ?? []), item])
  }
  return ORDER.flatMap((key) => {
    const grouped = buckets.get(key)
    return grouped ? [{ key, items: grouped }] : []
  })
}
