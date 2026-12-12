import { useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Select } from '../../../components/Form/Select'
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
  const scopeUnit = data.businessUnits.find((row) => row.name.toLowerCase() === 'cacib')
  const unitOptions = [{ value: 'all', label: t('All business units') }, ...(scopeUnit ? [{ value: 'cacib', label: t(scopeUnit.name) }] : [])]
  return (
    <div className={styles.filterBar}>
      <div className={styles.filterRow}>
        <form
          className={styles.nlBox}
          onSubmit={(event) => {
            event.preventDefault()
            apply(text)
          }}
        >
          <Icon name="spark" size={16} strokeWidth={1.5} />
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
          <Button kind="out" size="sm" type="submit">
            {t('Apply')}
          </Button>
        </form>
        <Select label={t('Business unit')} options={unitOptions} value={scope} onChange={(value) => (value === 'cacib' ? onScope('cacib') : reset())} minWidth={210} />
        {scope !== 'all' && (
          <Button kind="ghost" size="sm" onClick={reset}>
            {t('Clear')}
          </Button>
        )}
      </div>
      <div className={styles.filterMeta}>
        <span>{t('People: Internal and external')}</span>
        <span aria-hidden="true">·</span>
        <span>{t('Interval: {0} – {1}', fmt.date(data.interval.from), fmt.date(data.interval.to))}</span>
        {scope === 'all' && (
          <Button kind="pill" onClick={() => apply(data.filterExample)}>
            {t('Try: CACIB people this year')}
          </Button>
        )}
      </div>
      {missed && (
        <div role="status" className={styles.status}>
          {t('I could not turn that into a filter. Try a business unit, internal or external, or a period.')}
        </div>
      )}
    </div>
  )
}
