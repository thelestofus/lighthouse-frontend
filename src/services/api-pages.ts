import { apiJson } from './api'
import type { ApiPage } from './types/learning-api'

const PAGE_SIZE = 100
const PAGE_CAP = 10

function pagePath(path: string, page: number): string {
  const separator = path.includes('?') ? '&' : '?'
  return `${path}${separator}page=${page}&size=${PAGE_SIZE}`
}

export async function fetchAllPages<T>(path: string, pageCap: number = PAGE_CAP): Promise<T[]> {
  const first = await apiJson<ApiPage<T>>(pagePath(path, 0))
  const remaining = Math.min(first.totalPages, pageCap) - 1
  const rest = await Promise.all(Array.from({ length: Math.max(0, remaining) }, (_, index) => apiJson<ApiPage<T>>(pagePath(path, index + 1))))
  return [first, ...rest].flatMap((page) => page.items)
}

export function dayOf(instant: string | null): string | null {
  return instant === null ? null : instant.slice(0, 10)
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}
