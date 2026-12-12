import { dataSource } from '../services/client'
import { useSession } from '../session/useSession'

export function useReviewer(fixtureReviewer: string): string {
  const { current } = useSession()
  return dataSource() === 'api' ? (current?.person ?? '') : fixtureReviewer
}
