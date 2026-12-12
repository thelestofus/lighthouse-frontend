export interface ReturnState {
  from: string
}

export function returnState(pathname: string, search: string): ReturnState {
  return { from: `${pathname}${search}` }
}

export function returnPath(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) return null
  const { from } = state
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return null
  return from
}
