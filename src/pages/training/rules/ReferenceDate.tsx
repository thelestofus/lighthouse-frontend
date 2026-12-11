import { Icon } from '../../../components/Icon/Icon'
import { useI18n } from '../../../i18n/useI18n'
import styles from './Rules.module.css'

interface ReferenceDateProps {
  date: string
  canGoEarlier: boolean
  canGoLater: boolean
  onEarlier: () => void
  onLater: () => void
}

export function ReferenceDate({ date, canGoEarlier, canGoLater, onEarlier, onLater }: ReferenceDateProps) {
  const { t, fmt } = useI18n()
  return (
    <div className={styles.dateBox}>
      <div className={styles.dateMain}>
        <div className={styles.dateLabel}>{t('Reference date')}</div>
        <div className={styles.dateValue}>{fmt.date(date)}</div>
      </div>
      <div className={styles.dateArrows}>
        <button type="button" className={styles.arrow} disabled={!canGoEarlier} onClick={onEarlier} aria-label={t('Earlier date')}>
          <Icon name="chevronLeftLarge" size={18} />
        </button>
        <button type="button" className={styles.arrow} disabled={!canGoLater} onClick={onLater} aria-label={t('Later date')}>
          <Icon name="chevronRightLarge" size={18} />
        </button>
      </div>
    </div>
  )
}
