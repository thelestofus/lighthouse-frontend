import { PageHeader } from '../../../components/Layout/PageHeader'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import type { StateKey } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import type { ComplianceHeadline, DashboardScope } from '../../../services/types/training-ops'
import { englishFormat } from './useEnglishFormat'
import styles from './Dashboard.module.css'

function Count({ value, state }: { value: string; state: StateKey }) {
  return (
    <span className={styles.count}>
      <b className={styles.countValue}>{value}</b>
      <StateBadge state={state} />
    </span>
  )
}

export function DashboardHeadline({ headline, scope }: { headline: ComplianceHeadline; scope: DashboardScope }) {
  const { t, fmt } = useI18n()
  const { obligations } = headline
  const title = scope === 'all' ? t('{0} of employees are compliant', fmt.percent(headline.rate)) : t('{0} of CACIB employees are compliant', fmt.percent(headline.rate))
  const subtitle = t('{0} of {1} people. Clearing everyone takes {2}.', fmt.integer(headline.people), fmt.integer(headline.population), fmt.duration(headline.hoursToClear))
  const base = [fmt.percent(obligations.rate), fmt.integer(obligations.count), fmt.integer(obligations.total)]
  const also = obligations.courseRate
    ? t('{0} of obligations ({1} of {2}). By course, the rate goes from {3} to {4}', ...base, fmt.percent(obligations.courseRate.from), fmt.percent(obligations.courseRate.to))
    : t('{0} of training obligations ({1} of {2})', ...base)
  return (
    <div className={styles.headline}>
      <PageHeader title={title} subtitle={subtitle} />
      <div className={styles.counts}>
        <Count value={englishFormat.integer(headline.nonCompliant)} state="Non-Compliant" />
        <Count value={fmt.integer(headline.atRisk)} state="At Risk" />
        <Count value={fmt.integer(headline.compliant)} state="Compliant" />
        <Count value={fmt.integer(headline.unresolved)} state="Unresolved" />
      </div>
      <div className={styles.also}>{t('Also {0}.', also)}</div>
    </div>
  )
}
