import { useId, useState } from 'react'
import { useI18n } from '../../../i18n/useI18n'
import { MAX_USAGE_DAYS, checkUsageRange } from '../../../lib/usagePeriod'
import type { UsageRange, UsageRangeProblem } from '../../../lib/usagePeriod'
import styles from './Usage.module.css'

interface CustomRangeProps {
  applied: UsageRange
  today: string
  onRange: (range: UsageRange) => void
}

export function CustomRange({ applied, today, onRange }: CustomRangeProps) {
  const { t, fmt } = useI18n()
  const fromId = useId()
  const toId = useId()
  const problemId = useId()
  const [draft, setDraft] = useState<UsageRange>(applied)
  const [problem, setProblem] = useState<UsageRangeProblem | null>(null)
  const update = (next: UsageRange) => {
    setDraft(next)
    if (next.from === '' || next.to === '') return
    const found = checkUsageRange(next, today)
    setProblem(found)
    if (found === null && (next.from !== applied.from || next.to !== applied.to)) onRange(next)
  }
  const texts: Record<UsageRangeProblem, string> = {
    order: t('The start date must be on or before the end date.'),
    future: t('The end date can be {0} at the latest.', fmt.date(today)),
    tooLong: t('Choose a period of up to {0} days.', fmt.integer(MAX_USAGE_DAYS)),
  }
  return (
    <div className={styles.rangeGroup}>
      <div className={styles.rangeBox} role="group" aria-label={t('Custom period')} aria-describedby={problem ? problemId : undefined}>
        <label htmlFor={fromId} className={styles.rangeLabel}>
          {t('From')}
        </label>
        <input id={fromId} type="date" value={draft.from} max={draft.to || today} aria-invalid={problem !== null || undefined} onChange={(event) => update({ ...draft, from: event.target.value })} className={styles.rangeInput} />
        <label htmlFor={toId} className={styles.rangeLabel}>
          {t('to')}
        </label>
        <input id={toId} type="date" value={draft.to} min={draft.from || undefined} max={today} aria-invalid={problem !== null || undefined} onChange={(event) => update({ ...draft, to: event.target.value })} className={styles.rangeInput} />
      </div>
      {problem && (
        <p id={problemId} role="alert" className={styles.rangeProblem}>
          {texts[problem]}
        </p>
      )}
    </div>
  )
}
