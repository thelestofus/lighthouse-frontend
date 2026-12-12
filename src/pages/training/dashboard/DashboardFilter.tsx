import { useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Select } from '../../../components/Form/Select'
import { Icon } from '../../../components/Icon/Icon'
import { useDashboardFilterAi } from '../../../hooks/useDashboardFilterAi'
import { useI18n } from '../../../i18n/useI18n'
import { COMPANY_SCOPE, isCompany, isUnfiltered, readScope } from '../../../lib/dashboardScope'
import type { ScopeReading } from '../../../lib/dashboardScope'
import type { UnitPerson } from '../../../services/types/people'
import type { DashboardData, DashboardScope, DateRange, PopulationCategory } from '../../../services/types/training-ops'
import { PeriodFields } from './PeriodFields'
import { PersonFilter } from './PersonFilter'
import { peopleText } from './scopeText'
import styles from './Dashboard.module.css'

interface DashboardFilterProps {
  data: DashboardData
  scope: DashboardScope
  onScope: (scope: DashboardScope) => void
}

type Missed = 'unknown' | 'period' | 'periodUnavailable'

const ALL = 'all'

function categoryFrom(value: string): PopulationCategory | null {
  if (value === 'KLx_Int' || value === 'KLx_Ext') return value
  return null
}

function MissedText({ missed, referenceDate }: { missed: Missed; referenceDate: string }) {
  const { t, fmt } = useI18n()
  const texts: Record<Missed, string> = {
    unknown: t('I could not turn that into a filter. Try a business unit, internal or external people, or a period such as last year.'),
    period: t('I could not use that period. Try a year such as 2025, last year or the last 6 months, up to {0}.', fmt.date(referenceDate)),
    periodUnavailable: t('Periods are not available in the demo data.'),
  }
  return (
    <div role="status" className={styles.status}>
      {texts[missed]}
    </div>
  )
}

export function DashboardFilter({ data, scope, onScope }: DashboardFilterProps) {
  const { t, fmt } = useI18n()
  const [text, setText] = useState('')
  const [missed, setMissed] = useState<Missed | null>(null)
  const { businessUnits, population, period } = data.filterable
  const ai = useDashboardFilterAi()
  const use = (value: string, reading: ScopeReading) => {
    if (reading.kind !== 'scope') {
      setMissed(reading.kind === 'period' ? 'period' : 'unknown')
      return
    }
    if (reading.scope.category !== null && !population) return setMissed('unknown')
    if (reading.scope.period !== null && !period) return setMissed('periodUnavailable')
    setMissed(null)
    setText(value)
    onScope(reading.scope)
  }
  const apply = (value: string) => {
    if (ai.pending) return
    if (!ai.enabled) return use(value, readScope(value, businessUnits, data.referenceDate))
    void ai.read(value, businessUnits, data.referenceDate).then((reading) => use(value, reading ?? readScope(value, businessUnits, data.referenceDate)))
  }
  const change = (next: DashboardScope) => {
    setMissed(null)
    if (isUnfiltered(next)) setText('')
    onScope(next)
  }
  const choosePerson = (picked: UnitPerson) => {
    change({ businessUnit: null, category: null, period: scope.period, personId: picked.id, personName: picked.name ?? picked.id })
  }
  const choosePeriod = (next: DateRange) => {
    const reporting = next.from === data.reportingInterval.from && next.to === data.reportingInterval.to
    change({ ...scope, period: reporting ? null : next })
  }
  const unitOptions = [{ value: ALL, label: t('All business units') }, ...businessUnits.map((name) => ({ value: name, label: t(name) }))]
  const populationOptions = [
    { value: ALL, label: t('Internal and external') },
    { value: 'KLx_Int', label: t('Internal') },
    { value: 'KLx_Ext', label: t('External') },
  ]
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
          <Icon name="rocky" size={16} strokeWidth={1.5} />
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
          <Button kind="out" size="sm" type="submit" busy={ai.pending}>
            {t('Apply')}
          </Button>
        </form>
        <Select label={t('Business unit')} options={unitOptions} value={scope.businessUnit ?? ALL} onChange={(value) => change({ ...scope, personId: undefined, personName: undefined, businessUnit: value === ALL ? null : value })} minWidth={210} />
        {population && (
          <Select label={t('People')} options={populationOptions} value={scope.category ?? ALL} onChange={(value) => change({ ...scope, personId: undefined, personName: undefined, category: categoryFrom(value) })} minWidth={190} />
        )}
        {population && <PersonFilter onPick={choosePerson} />}
        {period && <PeriodFields key={`${data.interval.from}..${data.interval.to}`} applied={data.interval} referenceDate={data.referenceDate} onPeriod={choosePeriod} />}
        {!isUnfiltered(scope) && (
          <Button kind="ghost" size="sm" onClick={() => change(COMPANY_SCOPE)}>
            {t('Clear')}
          </Button>
        )}
      </div>
      <div className={styles.filterMeta}>
        <span>{peopleText(scope, t)}</span>
        <span aria-hidden="true">·</span>
        <span>{t('Activity: {0} – {1}', fmt.date(data.interval.from), fmt.date(data.interval.to))}</span>
        <span aria-hidden="true">·</span>
        <span>{t('Compliance on {0}', fmt.date(data.referenceDate))}</span>
        {isCompany(scope) && scope.period === null && (
          <Button kind="pill" onClick={() => apply(data.filterExample)}>
            {t('Try: CACIB people this year')}
          </Button>
        )}
      </div>
      {missed && <MissedText missed={missed} referenceDate={data.referenceDate} />}
    </div>
  )
}
