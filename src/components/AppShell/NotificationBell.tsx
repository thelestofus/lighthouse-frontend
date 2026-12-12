import { Link } from 'react-router'
import { useUnreadCount } from '../../hooks/useUnreadCount'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './AppShell.module.css'

const MAX_SHOWN = 9

export function NotificationBell({ to }: { to: string }) {
  const { t } = useI18n()
  const unread = useUnreadCount()
  const label = unread === 0 ? t('Notifications') : unread === 1 ? t('Notifications, 1 unread') : t('Notifications, {0} unread', unread)
  return (
    <Link to={to} aria-label={label} className={cx(styles.bell, 'quiet')}>
      <Icon name="bell" size={20} strokeWidth={1.5} />
      {unread > 0 && (
        <span aria-hidden="true" className={styles.bellCount}>
          {unread > MAX_SHOWN ? `${MAX_SHOWN}+` : unread}
        </span>
      )}
    </Link>
  )
}
