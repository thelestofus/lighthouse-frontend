import { Icon } from '../../../components/Icon/Icon'
import { Skeleton, SkeletonBar } from '../../../components/Skeleton/Skeleton'
import { useKpiNarrative } from '../../../hooks/useKpiNarrative'
import { useI18n } from '../../../i18n/useI18n'
import type { DashboardKpi, DashboardScope } from '../../../services/types/training-ops'
import styles from './Dashboard.module.css'

export function KpiNarrative({ kpi, scope, period }: { kpi: DashboardKpi; scope: DashboardScope; period: string }) {
  const { t } = useI18n()
  const { narrative, active } = useKpiNarrative(kpi, scope, period)
  const text = kpi.narrative ? t(kpi.narrative) : active && narrative.phase === 'ready' ? (narrative.data?.narrative ?? null) : null
  if (text)
    return (
      <div className={styles.narrative}>
        <Icon name="spark" size={16} strokeWidth={1.5} />
        <span>{text}</span>
      </div>
    )
  if (active && (narrative.phase === 'waiting' || narrative.phase === 'skeleton'))
    return (
      <Skeleton>
        <SkeletonBar width={90} />
        <SkeletonBar width={60} />
      </Skeleton>
    )
  return null
}
