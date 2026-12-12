import { useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { rateAnswer, VERDICT_REASONS } from '../../services/answer-feedback'
import type { Verdict, VerdictReason } from '../../services/answer-feedback'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import styles from './AnswerFeedback.module.css'

const REASONS: Record<VerdictReason, string> = {
  wrong_data: 'Wrong data',
  misunderstood: 'Did not understand',
  incomplete: 'Incomplete',
  slow: 'Too slow',
}

type Rating = { verdict: Verdict; reason?: VerdictReason }

export function AnswerFeedback({ turnId }: { turnId: string }) {
  const { t } = useI18n()
  const [rating, setRating] = useState<Rating | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const send = async (next: Rating) => {
    setBusy(true)
    setFailed(false)
    try {
      await rateAnswer(turnId, next.verdict, next.reason)
      setRating(next)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.feedback}>
      <div role="group" aria-label={t('Was this answer right?')} className={styles.verdicts}>
        <button type="button" className={styles.verdict} aria-pressed={rating?.verdict === 'up'} aria-label={t('Right answer')} disabled={busy} onClick={() => send({ verdict: 'up' })}>
          <Icon name="thumbUp" />
        </button>
        <button type="button" className={styles.verdict} aria-pressed={rating?.verdict === 'down'} aria-label={t('Wrong answer')} disabled={busy} onClick={() => send({ verdict: 'down' })}>
          <Icon name="thumbDown" />
        </button>
      </div>
      {rating?.verdict === 'down' && (
        <div role="group" aria-label={t('What went wrong?')} className={styles.reasons}>
          {VERDICT_REASONS.map((reason) => (
            <Button key={reason} kind="pill" aria-pressed={rating.reason === reason} disabled={busy} onClick={() => send({ verdict: 'down', reason })}>{t(REASONS[reason])}</Button>
          ))}
        </div>
      )}
      {rating && !failed && <span role="status" className={styles.thanks}>{t('Thanks. This helps improve the assistant.')}</span>}
      {failed && <span role="alert" className={styles.failed}>{t('The rating was not saved. Try again.')}</span>}
    </div>
  )
}
