import { PageHeader } from '../../../components/Layout/PageHeader'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import type { StateKey } from '../../../components/StateBadge/StateBadge'
import { rateText } from '../../../lib/rate'
import { useI18n } from '../../../i18n/useI18n'
import type { ComplianceHeadline, DashboardScope } from '../../../services/types/training-ops'
import { headlineTitle } from './scopeText'
import { englishFormat } from './useEnglishFormat'
import styles from './Dashboard.module.css'

interface CountProps {
  value: number
  display: string
  state: StateKey
  onSelect?: (state: StateKey) => void
}

function Count({ value, display, state, onSelect }: CountProps) {
  const { t } = useI18n()
  return (
    <span className={styles.count}>
      {onSelect && value > 0 ? (
        <NumButton aria-label={`${display} ${t(state)}`} className={styles.countValue} onClick={() => onSelect(state)}>
          {display}
        </NumButton>
      ) : (
        <b className={styles.countValue}>{display}</b>
      )}
      <StateBadge state={state} />
    </span>
  )
}

interface DashboardHeadlineProps {
  headline: ComplianceHeadline
  scope: DashboardScope
  onSelect?: (state: StateKey) => void
}

export function DashboardHeadline({ headline, scope, onSelect }: DashboardHeadlineProps) {
  const { t, fmt } = useI18n()
  const { obligations } = headline
  const rate = rateText(headline.rate, fmt, t('N/A'))
  const title = headlineTitle(scope, rate, t)
  const subtitle = t('{0} of {1} people. Clearing everyone takes {2}.', fmt.integer(headline.people), fmt.integer(headline.population), fmt.duration(headline.hoursToClear))
  const base = [rateText(obligations.rate, fmt, t('N/A')), fmt.integer(obligations.count), fmt.integer(obligations.total)]
  const also = obligations.courseRate
    ? t('{0} of obligations ({1} of {2}). By course, the rate goes from {3} to {4}', ...base, fmt.percent(obligations.courseRate.from), fmt.percent(obligations.courseRate.to))
    : t('{0} of training obligations ({1} of {2})', ...base)
  return (
    <div className={styles.headline}>
      <PageHeader title={title} subtitle={subtitle} />
      <div className={styles.counts}>
        <Count value={headline.nonCompliant} display={englishFormat.integer(headline.nonCompliant)} state="Non-Compliant" onSelect={onSelect} />
        <Count value={headline.atRisk} display={fmt.integer(headline.atRisk)} state="At Risk" onSelect={onSelect} />
        <Count value={headline.compliant} display={fmt.integer(headline.compliant)} state="Compliant" onSelect={onSelect} />
        <Count value={headline.unresolved} display={fmt.integer(headline.unresolved)} state="Unresolved" onSelect={onSelect} />
      </div>
      <div className={styles.also}>{t('Also {0}.', also)}</div>
    </div>
  )
}
