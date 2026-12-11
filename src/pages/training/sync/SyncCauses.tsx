import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import type { SyncCause } from '../../../services/types/training-ops'
import styles from './Sync.module.css'

interface SyncCausesProps {
  causes: readonly SyncCause[]
  selected: string
  onPick: (title: string) => void
}

export function SyncCauses({ causes, selected, onPick }: SyncCausesProps) {
  const { t, fmt } = useI18n()
  return (
    <ul className={styles.causes}>
      {causes.map((cause) => {
        const on = selected === cause.title
        return (
          <li key={cause.key} className={styles.cause}>
            <button
              type="button"
              aria-pressed={on || undefined}
              onClick={() => onPick(cause.title)}
              className={cx(styles.causeButton, on ? styles.causeOn : 'quiet')}
            >
              <span>
                <b className={styles.causeTitle}>{t(cause.title)}</b>
                <br />
                <span className={styles.causeWhy}>{t(cause.why)}</span>
              </span>
              <span className={cx(styles.causeCount, on && styles.causeCountOn)}>{fmt.integer(cause.count)}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
