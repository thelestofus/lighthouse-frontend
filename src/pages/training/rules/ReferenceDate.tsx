import { Icon } from '../../../components/Icon/Icon'
import { TextField } from '../../../components/Form/TextField'
import { useI18n } from '../../../i18n/useI18n'
import styles from './Rules.module.css'

interface ReferenceDateProps {
  date: string
  disabled: boolean
  stepping: boolean
  canGoEarlier: boolean
  canGoLater: boolean
  onDate: (date: string) => void
  onEarlier: () => void
  onLater: () => void
}

export function ReferenceDate({ date, disabled, stepping, canGoEarlier, canGoLater, onDate, onEarlier, onLater }: ReferenceDateProps) {
  const { t, fmt } = useI18n()
  return (
    <div className={styles.dateBox}>
      <div className={styles.dateMain}>
        <div className={styles.dateLabel}>{t('Reference date')}</div>
        <div className={styles.dateValue}>{date ? fmt.date(date) : ''}</div>
      </div>
      <TextField type="date" label={t('Change the reference date')} hiddenLabel value={date} disabled={disabled} onChange={(event) => onDate(event.target.value)} />
      {stepping && (
        <div className={styles.dateArrows}>
          <button type="button" className={styles.arrow} disabled={!canGoEarlier} onClick={onEarlier} aria-label={t('Earlier date')}>
            <Icon name="chevronLeftLarge" size={18} />
          </button>
          <button type="button" className={styles.arrow} disabled={!canGoLater} onClick={onLater} aria-label={t('Later date')}>
            <Icon name="chevronRightLarge" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
