import { useLocation } from 'react-router'
import { returnState } from '../lib/returnTo'
import type { ReturnState } from '../lib/returnTo'

export function useReturnState(): ReturnState {
  const { pathname, search } = useLocation()
  return returnState(pathname, search)
}
