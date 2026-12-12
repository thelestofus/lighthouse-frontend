import { useEffect, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { TextArea } from '../../components/Form/TextArea'
import { Lines } from '../../components/Layout/Blocks'
import { Modal } from '../../components/Modal/Modal'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { FinanceDecisionKind, FinanceRow } from '../../services/types/finance'
import styles from './DecisionModals.module.css'

export interface DecisionModalsProps {
  row: FinanceRow
  decidable: boolean
  modal: 'approve' | 'reject' | null
  busy: boolean
  problem: DecisionProblem | null
  onClose: () => void
  onSubmit: (decision: FinanceDecisionKind, comment: string) => void
}

function ProblemText({ problem }: { problem: DecisionProblem }) {
  const { t } = useI18n()
  const texts = {
    changed: t('The request changed while you were reading it. The page now shows its current state. Review it and decide again.'),
    forbidden: t('You cannot decide this request.'),
    notFound: t('This request is no longer available to Finance.'),
    invalid: t('The decision was refused. Check the note and try again.'),
    wait: t('Too many attempts. You can try again in {0} seconds.', problem.kind === 'wait' ? problem.seconds : 0),
    failed: t('The decision was not saved. Try again.'),
  }
  return (
    <p role="alert" className={styles.failure}>
      {texts[problem.kind]}
    </p>
  )
}

export function DecisionModals({ row, decidable, modal, busy, problem, onClose, onSubmit }: DecisionModalsProps) {
  const { t, fmt } = useI18n()
  const [comment, setComment] = useState('')
  const [tried, setTried] = useState(false)
  useEffect(() => {
    if (modal === null) setComment('')
  }, [modal])
  const waiting = problem?.kind === 'wait'
  const disabled = !decidable || waiting
  const close = () => {
    setTried(false)
    onClose()
  }
  const reject = () => (comment.trim() === '' ? setTried(true) : onSubmit('REJECT', comment.trim()))
  const cancel = <Button kind="out" onClick={close}>{t('Cancel')}</Button>
  return (
    <>
      <Modal
        open={modal === 'approve'}
        onClose={close}
        title={t('Approve {0}?', row.id)}
        footer={
          <>
            {cancel}
            <Button busy={busy} disabled={disabled} onClick={() => onSubmit('APPROVE', comment.trim())}>{t('Approve request')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Finance is the last approval. {0} is notified when you approve.', row.person)}</p>
        <Lines
          items={[
            { label: t('Person'), value: row.person },
            { label: t('Course or certification'), value: subjectText(row.course, row.certification, t) },
            { label: t('Cost'), value: fmt.money(row.cost.amount, row.cost.currency) },
          ]}
        />
        <TextArea label={t('Note for {0} (optional)', row.person)} rows={3} value={comment} onChange={(event) => setComment(event.target.value)} />
        {problem && <ProblemText problem={problem} />}
      </Modal>
      <Modal
        open={modal === 'reject'}
        onClose={close}
        title={t('Reject {0}?', row.id)}
        footer={
          <>
            {cancel}
            <Button kind="danger" busy={busy} disabled={disabled} onClick={reject}>{t('Reject request')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Rejecting ends the request, and {0} is notified.', row.person)}</p>
        <TextArea
          label={t('Reason')}
          value={comment}
          onChange={(event) => {
            setComment(event.target.value)
            setTried(false)
          }}
          error={tried && comment.trim() === '' ? t('Write a reason. {0} sees it.', row.person) : undefined}
        />
        {problem && <ProblemText problem={problem} />}
      </Modal>
    </>
  )
}
