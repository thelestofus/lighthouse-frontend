import { useState } from 'react'
import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import type { DecisionRequest } from '../../services/types/ask'
import { Button } from '../Button/Button'
import { TextArea } from '../Form/TextArea'
import { Modal } from '../Modal/Modal'
import { DecisionProblemText } from './DecisionProblemText'
import styles from './RequestDecisions.module.css'

export interface RejectModalProps {
  request: DecisionRequest
  open: boolean
  busy: boolean
  problem: DecisionProblem | null
  onClose: () => void
  onReject: (reason: string) => void
}

export function RejectModal({ request, open, busy, problem, onClose, onReject }: RejectModalProps) {
  const { t } = useI18n()
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const submit = () => (reason.trim() === '' ? setTried(true) : onReject(reason.trim()))
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Reject {0}?', request.requestId)}
      footer={
        <>
          <Button kind="out" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button kind="danger" busy={busy} disabled={problem?.kind === 'wait'} onClick={submit}>
            {t('Reject request')}
          </Button>
        </>
      }
    >
      <p className={styles.lead}>{t('Rejecting ends the request, and {0} is notified.', request.personName)}</p>
      <TextArea
        label={t('Reason')}
        value={reason}
        onChange={(event) => {
          setReason(event.target.value)
          setTried(false)
        }}
        error={tried && reason.trim() === '' ? t('Write a reason. {0} sees it.', request.personName) : undefined}
      />
      {problem && <DecisionProblemText problem={problem} />}
    </Modal>
  )
}
