import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Lines } from '../../components/Layout/Blocks'
import { Modal } from '../../components/Modal/Modal'
import { TextArea } from '../../components/Form/TextArea'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import type { ApprovalDetailRecord, ApprovalDetailView } from '../../services/types/manager'
import { DecisionProblemText } from '../training/DecisionProblemText'
import styles from './ApprovalDetail.module.css'

export interface ApprovalDecisionModalsProps {
  view: ApprovalDetailView
  record: ApprovalDetailRecord
  modal: 'approve' | 'reject' | null
  reason: string
  setReason: (reason: string) => void
  busy: boolean
  problem: DecisionProblem | null
  onClose: () => void
  onApprove: (note: string) => void
  onReject: () => void
}

export function ApprovalDecisionModals({ view, record, modal, reason, setReason, busy, problem, onClose, onApprove, onReject }: ApprovalDecisionModalsProps) {
  const { t, fmt } = useI18n()
  const [tried, setTried] = useState(false)
  const [note, setNote] = useState('')
  const { request } = view
  const empty = reason.trim() === ''
  const reject = () => (empty ? setTried(true) : onReject())
  const cost = record.catalogueCost
    ? t('{0}, catalogue price {1}', fmt.money(request.cost.amount, request.cost.currency), fmt.money(record.catalogueCost.amount, record.catalogueCost.currency))
    : fmt.money(request.cost.amount, request.cost.currency)
  const cancel = <Button kind="out" onClick={onClose}>{t('Cancel')}</Button>
  return (
    <>
      <Modal
        open={modal === 'approve'}
        onClose={onClose}
        title={t('Approve {0}?', request.id)}
        footer={
          <>
            {cancel}
            <Button busy={busy} onClick={() => onApprove(note)}>{t('Approve request')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('{0} goes to Training next, then to Finance because it costs {1}.', request.id, fmt.money(request.cost.amount, request.cost.currency))}</p>
        <Lines
          items={[
            { label: t('Person'), value: request.person },
            { label: t('Course'), value: request.subject },
            { label: t('Cost'), value: cost },
          ]}
        />
        <TextArea label={t('Note for Training (optional)')} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        {problem && <DecisionProblemText problem={problem} subject="teamRequest" />}
      </Modal>
      <Modal
        open={modal === 'reject'}
        onClose={() => {
          setTried(false)
          onClose()
        }}
        title={t('Reject {0}?', request.id)}
        footer={
          <>
            {cancel}
            <Button kind="danger" busy={busy} onClick={reject}>{t('Reject request')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Rejecting ends the request. Training and Finance do not review it, and {0} is notified.', request.person)}</p>
        <div className={styles.reasons}>
          <div className={styles.reasonsLabel}>{t('Reasons from the brief')}</div>
          <div className={styles.reasonChips}>
            {record.rejectReasons.map((text) => (
              <Button
                key={text}
                kind="pill"
                size="sm"
                onClick={() => {
                  setReason(t(text))
                  setTried(false)
                }}
              >
                {t(text)}
              </Button>
            ))}
          </div>
        </div>
        <TextArea
          label={t('Reason')}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value)
            setTried(false)
          }}
          error={tried && empty ? t('Write a reason. {0} sees it.', request.person) : undefined}
        />
        {problem && <DecisionProblemText problem={problem} subject="teamRequest" />}
      </Modal>
    </>
  )
}
