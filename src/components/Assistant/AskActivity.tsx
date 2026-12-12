import { useI18n } from '../../i18n/useI18n'
import type { AskActivityLog } from '../../hooks/useAskAssistant'
import { groupActivity, wholeSeconds } from '../../lib/askActivity'
import type { ActivityGroup } from '../../lib/askActivity'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './AskActivity.module.css'

type Phase = 'running' | 'done' | 'failed'

function useStepLabel() {
  const { t } = useI18n()
  const labels = {
    list_views: { success: t('Sources identified'), rejected: t('Source lookup refused'), failed: t('Source lookup failed') },
    describe_view: { success: t('Structure checked'), rejected: t('Structure lookup refused'), failed: t('Structure lookup failed') },
    run_sql: { success: t('Query finished'), rejected: t('Query refused'), failed: t('Query failed') },
    build_chart: { success: t('Chart built'), rejected: t('Chart refused'), failed: t('Chart failed') },
    other: { success: t('Step finished'), rejected: t('Step refused'), failed: t('Step failed') },
  }
  return (group: ActivityGroup) => labels[group.activity][group.outcome]
}

function Steps({ log }: { log: AskActivityLog }) {
  const { t } = useI18n()
  const label = useStepLabel()
  return (
    <ol className={styles.steps} aria-label={t('Assistant activity')}>
      <li className={styles.step}>
        <Icon name="check" size={14} strokeWidth={2} />
        <span>{t('Question sent')}</span>
      </li>
      {groupActivity(log.steps).map((group, index) => (
        <li key={index} className={cx(styles.step, group.outcome !== 'success' && styles.stepProblem)}>
          <Icon name={group.outcome === 'success' ? 'check' : 'bang'} size={14} strokeWidth={2} />
          <span>{label(group)}</span>
          {group.count > 1 && <span className={styles.count}>{t('×{0}', group.count)}</span>}
          <span className={styles.time}>{t('{0} s', wholeSeconds(group.elapsedMs))}</span>
        </li>
      ))}
    </ol>
  )
}

export function AskActivity({ log, phase }: { log: AskActivityLog; phase: Phase }) {
  const { t } = useI18n()
  if (phase === 'running') {
    return (
      <div role="status" aria-live="polite" className={styles.thinking}>
        <div className={styles.head}>
          <span aria-hidden="true" className={styles.avatar}>
            <Icon name="rocky" size={16} strokeWidth={1.6} />
          </span>
          <span className={styles.message}>
            {t('Looking through your data')}
            <span aria-hidden="true" className={styles.dots}>
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.dot} />
            </span>
          </span>
        </div>
        <Steps log={log} />
      </div>
    )
  }
  if (phase === 'failed') return <Steps log={log} />
  if (log.durationMs === null) return null
  return (
    <details className={styles.summary}>
      <summary>{t('View activity · {0} s', wholeSeconds(log.durationMs))}</summary>
      <Steps log={log} />
    </details>
  )
}
