import { TablePageSkeleton } from '../components/Skeleton/Composed'
import pageStyles from '../components/Page/Page.module.css'
import styles from './RouteFallback.module.css'

export function RouteFallback() {
  return (
    <div aria-busy="true" className={`${pageStyles.page} ${pageStyles.wide} ${styles.delayed}`}>
      <TablePageSkeleton />
    </div>
  )
}
