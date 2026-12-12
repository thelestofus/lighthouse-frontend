import { useId, useState } from 'react'
import { useI18n } from '../../../i18n/useI18n'
import { checkPeriod } from '../../../lib/dashboardPeriod'
import type { PeriodProblem } from '../../../lib/dashboardPeriod'
import type { DateRange } from '../../../services/types/training-ops'
import styles from './Dashboard.module.css'

interface PeriodFieldsProps {
  applied: DateRange
  referenceDate: string
  onPeriod: (period: DateRange) => void
}

export function PeriodFields({ applied, referenceDate, onPeriod }: PeriodFieldsProps) {
  const { t, fmt } = useI18n()
  const fromId = useId()
  const toId = useId()
  const problemId = useId()
  const [draft, setDraft] = useState<DateRange>(applied)
  const [problem, setProblem] = useState<PeriodProblem | null>(null)
  const update = (next: DateRange) => {
    setDraft(next)
    if (next.from === '' || next.to === '') return
    const found = checkPeriod(next, referenceDate)
    setProblem(found)
    if (found === null && (next.from !== applied.from || next.to !== applied.to)) onPeriod(next)
  }
  const texts: Record<PeriodProblem, string> = {
    order: t('The start date must be on or before the end date.'),
    future: t('The end date can be {0} at the latest.', fmt.date(referenceDate)),
    tooLong: t('Choose a period of up to 5 years.'),
  }
  return (
    <div className={styles.periodGroup}>
      <div className={styles.periodBox} role="group" aria-label={t('Activity period')} aria-describedby={problem ? problemId : undefined}>
        <label htmlFor={fromId} className={styles.periodLabel}>
          {t('Activity from')}
        </label>
        <input id={fromId} type="date" value={draft.from} max={draft.to || referenceDate} aria-invalid={problem !== null || undefined} onChange={(event) => update({ ...draft, from: event.target.value })} className={styles.periodInput} />
        <label htmlFor={toId} className={styles.periodLabel}>
          {t('to')}
        </label>
        <input id={toId} type="date" value={draft.to} min={draft.from || undefined} max={referenceDate} aria-invalid={problem !== null || undefined} onChange={(event) => update({ ...draft, to: event.target.value })} className={styles.periodInput} />
      </div>
      {problem && (
        <p id={problemId} role="alert" className={styles.periodProblem}>
          {texts[problem]}
        </p>
      )}
    </div>
  )
}
