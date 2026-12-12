import { Link } from 'react-router'
import { Button, ButtonLink } from '../../../components/Button/Button'
import { VisuallyHidden } from '../../../components/Layout/Blocks'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import { useSession } from '../../../session/useSession'
import type { NotificationItem } from '../../../services/types/employee-learning'
import { useRenderValue } from '../learning/useRenderValue'
import { targetPath } from './targetPath'
import styles from './Notifications.module.css'

export function NotificationRow({ item, unread, busy, onMarkRead }: { item: NotificationItem; unread: boolean; busy: boolean; onMarkRead: () => void }) {
  const { t, fmt } = useI18n()
  const { current } = useSession()
  const render = useRenderValue()
  const title = render(item.title)
  const to = targetPath(item.target, current?.role ?? 'Employee')
  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        {unread ? (
          <>
            <span aria-hidden="true" className={styles.dot} />
            <VisuallyHidden>{t('Unread')}</VisuallyHidden>
          </>
        ) : (
          <span aria-hidden="true" className={styles.spacer} />
        )}
        <div className={styles.rowText}>
          <Link to={to} className={cx(unread && styles.unreadTitle)}>
            {title}
          </Link>
          <div className={styles.meta}>{t('{0} · {1}', fmt.date(item.date), t(item.kind))}</div>
        </div>
      </div>
      <div className={styles.badge}>
        {item.badge && <StateBadge state={item.badge.state} label={item.badge.label ? t(item.badge.label) : undefined} />}
      </div>
      <div className={styles.actions}>
        {unread && (
          <Button kind="ghost" size="sm" busy={busy} aria-label={t('Mark as read: {0}', String(title))} onClick={onMarkRead}>
            {t('Mark as read')}
          </Button>
        )}
        <ButtonLink to={to} kind="out" size="sm" ariaLabel={String(render(item.openLabel))}>
          {t('Open')}
        </ButtonLink>
      </div>
    </li>
  )
}
