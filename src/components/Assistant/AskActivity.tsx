import { useI18n } from '../../i18n/useI18n'
import type { AskActivityLog } from '../../hooks/useAskAssistant'
import { useElapsed } from '../../hooks/useElapsed'
import { groupActivity } from '../../lib/askActivity'
import type { ActivityGroup } from '../../lib/askActivity'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './AskActivity.module.css'

type Phase = 'running' | 'writing' | 'done' | 'failed'

function useStepLabel() {
  const { t } = useI18n()
  const labels = {
    list_views: { success: t('Sources identified'), rejected: t('Source lookup refused'), failed: t('Source lookup failed') },
    describe_view: { success: t('Structure checked'), rejected: t('Structure lookup refused'), failed: t('Structure lookup failed') },
    run_sql: { success: t('Query finished'), rejected: t('Query refused'), failed: t('Query failed') },
    build_chart: { success: t('Chart built'), rejected: t('Chart refused'), failed: t('Chart failed') },
    build_report: { success: t('Report built'), rejected: t('Report refused'), failed: t('Report failed') },
    review_certification_files: { success: t('File review finished'), rejected: t('File review refused'), failed: t('File review unavailable') },
    get_ifcam_sync: { success: t('IFCAM history checked'), rejected: t('IFCAM history unavailable'), failed: t('IFCAM history unavailable') },
    run_ifcam_sync: { success: t('IFCAM sync completed'), rejected: t('IFCAM sync refused'), failed: t('IFCAM sync unconfirmed') },
    other: { success: t('Step finished'), rejected: t('Step refused'), failed: t('Step failed') },
  }
  return (group: ActivityGroup) => labels[group.activity][group.outcome]
}

function useSeconds() {
  const { t, fmt } = useI18n()
  return (ms: number) => t('{0} s', fmt.number(ms / 1000, 1))
}

function Timer({ startedAt }: { startedAt: number | null }) {
  const seconds = useSeconds()
  const elapsed = useElapsed(startedAt)
  if (elapsed === null) return null
  return (
    <span aria-hidden="true" className={styles.timer}>
      {seconds(elapsed)}
    </span>
  )
}

function Steps({ log, pending = false }: { log: AskActivityLog; pending?: boolean }) {
  const { t } = useI18n()
  const label = useStepLabel()
  const seconds = useSeconds()
  return (
    <ol className={styles.steps} aria-label={t('Assistant activity')}>
      <li className={styles.step}>
        <Icon name="check" size={14} strokeWidth={2} className={styles.ok} />
        <span>{t('Question sent')}</span>
      </li>
      {groupActivity(log.steps).map((group, index) => (
        <li key={index} className={cx(styles.step, group.outcome !== 'success' && styles.stepProblem)}>
          <Icon name={group.outcome === 'success' ? 'check' : 'bang'} size={14} strokeWidth={2} className={cx(group.outcome === 'success' && styles.ok)} />
          <span>{label(group)}</span>
          {group.count > 1 && <span className={styles.count}>{t('×{0}', group.count)}</span>}
          <span className={styles.time}>{seconds(group.elapsedMs)}</span>
        </li>
      ))}
      {pending && (
        <li className={styles.step}>
          <span aria-hidden="true" className={styles.pending}>
            <span className={styles.dot} />
          </span>
          <span>{t('Working…')}</span>
        </li>
      )}
    </ol>
  )
}

function Summary({ log, durationMs }: { log: AskActivityLog; durationMs: number }) {
  const { t } = useI18n()
  const seconds = useSeconds()
  const time = seconds(durationMs)
  const count = log.steps.length
  const text = count === 0 ? t('Answered in {0}', time) : count === 1 ? t('Answered in {0} · 1 step', time) : t('Answered in {0} · {1} steps', time, count)
  return (
    <details className={styles.summary}>
      <summary className={styles.summaryLine}>
        <span aria-hidden="true" className={styles.doneMark}>
          <Icon name="check" size={11} strokeWidth={2.4} />
        </span>
        {text}
        <Icon name="chevronDown" size={12} strokeWidth={1.8} className={styles.chevron} />
      </summary>
      <Steps log={log} />
    </details>
  )
}

export function AskActivity({ log, phase }: { log: AskActivityLog; phase: Phase }) {
  const { t } = useI18n()
  if (phase === 'running' || phase === 'writing') {
    return (
      <div role="status" aria-live="polite" className={styles.thinking}>
        <div className={styles.head}>
          <span aria-hidden="true" className={styles.avatar}>
            <Icon name="rocky" size={16} strokeWidth={1.6} />
          </span>
          <span className={styles.message}>{phase === 'writing' ? t('Writing the answer') : t('Looking through your data')}</span>
          <Timer startedAt={log.startedAt} />
        </div>
        <Steps log={log} pending={phase === 'running'} />
      </div>
    )
  }
  if (phase === 'failed') return <Steps log={log} />
  if (log.durationMs === null) return null
  return <Summary log={log} durationMs={log.durationMs} />
}
