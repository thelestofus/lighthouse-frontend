import { useEffect, useState } from 'react'
import { PageHeader } from '../../../components/Layout/PageHeader'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import widths from '../../../styles/widths.module.css'
import type { SyncRunStep } from '../../../services/types/training-ops'
import styles from './Sync.module.css'

const TICK_MS = 100

function useRunProgress(step: SyncRunStep, onDone: () => void): number {
  const [percent, setPercent] = useState(0)
  useEffect(() => {
    const started = performance.now()
    const tick = window.setInterval(() => {
      const elapsed = performance.now() - started
      setPercent(Math.min(step.progressPercent, Math.round((elapsed / step.durationMs) * step.progressPercent)))
    }, TICK_MS)
    const finish = window.setTimeout(onDone, step.durationMs)
    return () => {
      window.clearInterval(tick)
      window.clearTimeout(finish)
    }
  }, [step, onDone])
  return percent
}

export function SyncRunning({ step, onDone }: { step: SyncRunStep; onDone: () => void }) {
  const { t, fmt } = useI18n()
  const percent = useRunProgress(step, onDone)
  return (
    <div role="status" className={styles.running}>
      <PageHeader title={t('Comparing {0} directory rows with HR…', fmt.integer(step.rowsCompared))} />
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t('Comparing {0} directory rows with HR…', fmt.integer(step.rowsCompared))}
        className={styles.track}
      >
        <div className={cx(styles.bar, widths[`w${percent}`])} />
      </div>
    </div>
  )
}
