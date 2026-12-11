import type { ReactNode } from 'react'
import type { Resource } from '../../hooks/useResource'
import { cx } from '../../lib/cx'
import styles from './AsyncContent.module.css'

export interface AsyncContentProps<T> {
  resource: Resource<T>
  skeleton: ReactNode
  error: (retry: () => void) => ReactNode
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  children: (data: T) => ReactNode
}

export function AsyncContent<T>({ resource, skeleton, error, isEmpty, empty, children }: AsyncContentProps<T>) {
  const { phase, data, refreshing, reload } = resource

  if (phase === 'waiting' || phase === 'skeleton') {
    return (
      <div aria-busy="true" className={cx(styles.skeleton, phase === 'skeleton' && styles.visible)}>
        {skeleton}
      </div>
    )
  }

  if (phase === 'error' || data === undefined) {
    return <div className={styles.enter}>{error(reload)}</div>
  }

  const content = isEmpty && empty !== undefined && isEmpty(data) ? empty : children(data)
  return (
    <div className={cx(styles.enter, styles.content)} aria-busy={refreshing || undefined}>
      {content}
    </div>
  )
}
