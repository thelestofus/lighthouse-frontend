import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import styles from './Notifications.module.css'

export interface SegmentedFilterProps {
  active: 'all' | 'unread'
  allLabel: string
  unreadLabel: string
  onSelect: (filter: 'all' | 'unread') => void
}

export function SegmentedFilter({ active, allLabel, unreadLabel, onSelect }: SegmentedFilterProps) {
  const { t } = useI18n()
  const options = [
    { key: 'all', label: allLabel },
    { key: 'unread', label: unreadLabel },
  ] as const
  return (
    <div role="group" aria-label={t('Show')} className={styles.segments}>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={active === option.key}
          className={cx(styles.segment, active === option.key ? styles.segmentOn : cx(styles.segmentOff, 'quiet'))}
          onClick={() => onSelect(option.key)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
