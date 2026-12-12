import { Grid } from '../../../components/Layout/Blocks'
import { Subheading } from '../../../components/Layout/Section'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import type { StateKey } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import type { DashboardKpi, KpiKey, TrainingStatusCounts } from '../../../services/types/training-ops'
import { tileText } from './kpiText'
import styles from './Dashboard.module.css'

const TILES: readonly { key: KpiKey; label: string }[] = [
  { key: 'req', label: 'Training requests' },
  { key: 'impl', label: 'Implemented trainings' },
  { key: 'rate', label: 'Implementation rate, of approved requests' },
  { key: 'hours', label: 'Total training hours, observed' },
  { key: 'avg', label: 'Average training hours, per active person' },
  { key: 'dist', label: 'Distinct courses' },
  { key: 'part', label: 'Individual participations' },
]

interface DashboardTilesProps {
  kpis: readonly DashboardKpi[]
  status: TrainingStatusCounts | null
  onOpen: (key: KpiKey) => void
}

export function DashboardTiles({ kpis, status, onOpen }: DashboardTilesProps) {
  const { t, fmt } = useI18n()
  const find = (key: KpiKey) => kpis.find((kpi) => kpi.key === key)
  const statusRows: readonly [StateKey, number | null][] = status
    ? [
        ['Completed', status.completed],
        ['Not Completed', status.notCompleted],
        ['In Progress', status.inProgress],
        ['Not Started', status.notStarted],
      ]
    : []
  const statusKpi = find('status')
  return (
    <section className={styles.activity}>
      <Subheading title={t('Training activity')} note={kpis.length > 0 ? t('Select a number to see how it is calculated') : undefined} />
      {kpis.length === 0 ? (
        <p className={styles.status}>{t('Training activity is calculated for the whole company, one business unit, or internal or external people, not for a mix of them.')}</p>
      ) : (
        <Grid min={220} gap={12}>
          {TILES.map(({ key, label }) => {
            const kpi = find(key)
            return (
              <div key={key} className={styles.tile}>
                <div className={styles.tileLabel}>{t(label)}</div>
                <div className={styles.tileValue}>{kpi && <NumButton onClick={() => onOpen(key)}>{tileText(kpi, fmt, t)}</NumButton>}</div>
              </div>
            )
          })}
          <div className={styles.tile}>
            <div className={styles.tileLabel}>
              {`${t('Training status')}, `}
              {statusKpi && <NumButton onClick={() => onOpen('status')}>{tileText(statusKpi, fmt, t)}</NumButton>}
            </div>
            <div className={styles.statusList}>
              {statusRows.map(([state, count]) => (
                <span key={state} className={styles.statusRow}>
                  <StateBadge state={state} />
                  <b className={styles.statusCount}>{count === null ? 'N/A' : fmt.integer(count)}</b>
                </span>
              ))}
            </div>
          </div>
        </Grid>
      )}
      {status && (
        <p className={styles.coverage}>
          {t('Coverage: IFCAM extract of 18/11/2026 · LinkedIn 30/09/2026 – 31/10/2026 · Pluralsight 10/2026. {0} records have missing hours.', fmt.integer(status.missingHours))}
        </p>
      )}
    </section>
  )
}
