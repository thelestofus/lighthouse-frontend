import { useEffect, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { SkeletonBar } from '../Skeleton/Skeleton'
import styles from './AskThinking.module.css'

const STAGE_DELAYS_MS = [8000, 25000] as const

export function AskThinking() {
  const { t } = useI18n()
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const timers = STAGE_DELAYS_MS.map((delay, index) => window.setTimeout(() => setStage(index + 1), delay))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const texts = [t('Looking through your data'), t('Putting the answer together'), t('This one is taking longer than usual. Answers can take up to a minute.')]

  return (
    <div role="status" aria-live="polite" className={styles.thinking}>
      <div key={stage} className={styles.message}>
        <span aria-hidden="true" className={styles.dots}>
          <span className={styles.dot} />
          <span className={styles.dot} />
          <span className={styles.dot} />
        </span>
        {texts[stage]}
      </div>
      <div aria-hidden="true" className={styles.bars}>
        <SkeletonBar width={90} />
        <SkeletonBar width={75} />
        <SkeletonBar width={55} />
      </div>
    </div>
  )
}
