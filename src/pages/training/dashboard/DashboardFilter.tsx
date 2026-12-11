import { useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { useI18n } from '../../../i18n/useI18n'
import type { DashboardData, DashboardScope } from '../../../services/types/training-ops'
import { scopeFromText } from '../../../services/dashboard'
import styles from './Dashboard.module.css'

interface DashboardFilterProps {
  data: DashboardData
  scope: DashboardScope
  onScope: (scope: DashboardScope) => void
}

function Chip({ label, onRemove, removeLabel }: { label: string; onRemove?: () => void; removeLabel?: string }) {
  return (
    <span className={styles.chip}>
      {label}
      {onRemove && (
        <button type="button" className={styles.chipRemove} aria-label={removeLabel} onClick={onRemove}>
          <Icon name="clear" size={14} strokeWidth={1.6} />
        </button>
      )}
    </span>
  )
}

export function DashboardFilter({ data, scope, onScope }: DashboardFilterProps) {
  const { t, fmt } = useI18n()
  const [text, setText] = useState('')
  const [missed, setMissed] = useState(false)
  const apply = (value: string) => {
    const found = scopeFromText(value)
    setMissed(found === null)
    if (found) {
      setText(value)
      onScope(found)
    }
  }
  const reset = () => {
    setText('')
    setMissed(false)
    onScope('all')
  }
  const interval = t('Interval: {0} – {1}', fmt.date(data.interval.from), fmt.date(data.interval.to))
  return (
    <div className={styles.filterBar}>
      <div className={styles.nlRow}>
        <Icon name="spark" size={18} strokeWidth={1.5} />
        <label htmlFor="nl" className={styles.hidden}>
          {t('Filter in your own words')}
        </label>
        <input
          id="nl"
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('Filter in your own words, for example CACIB people this year')}
          className={styles.nlInput}
        />
        <Button kind="out" onClick={() => apply(text)}>
          {t('Apply')}
        </Button>
      </div>
      <div className={styles.chips}>
        {scope === 'all' ? (
          <>
            <Chip label={t('Business unit: All')} />
            <Chip label={t('People: Internal and external')} />
            <Button kind="pill" onClick={() => apply(data.filterExample)}>
              {t('Try: CACIB people this year')}
            </Button>
          </>
        ) : (
          <>
            <Chip label={t('Business unit: CACIB')} onRemove={reset} removeLabel={t('Remove Business unit: CACIB')} />
            <Chip label={t('People: Internal and external')} />
          </>
        )}
        <Chip label={interval} />
      </div>
      {missed && <div role="status" className={styles.status}>{t('I could not turn that into a filter. Try a business unit, internal or external, or a period.')}</div>}
    </div>
  )
}
