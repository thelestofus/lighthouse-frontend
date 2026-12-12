import { useState } from 'react'
import { useFinanceDecision } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import type { FinanceDecisionKind } from '../../services/types/finance'
import type { DecisionRequest } from '../../services/types/ask'
import { Button } from '../Button/Button'
import { DecisionProblemText } from './DecisionProblemText'
import { RejectModal } from './RejectModal'
import styles from './RequestDecisions.module.css'

const noop = () => undefined

export function DecisionActions({ request }: { request: DecisionRequest }) {
  const { t } = useI18n()
  const decision = useFinanceDecision({ requestId: request.requestId, target: request.target, onChanged: noop })
  const [decided, setDecided] = useState<FinanceDecisionKind | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const locked = decision.problem !== null && decision.problem.kind !== 'failed'

  const submit = async (kind: FinanceDecisionKind, comment: string) => {
    if (!(await decision.submit(kind, comment))) return
    setDecided(kind)
    setRejecting(false)
  }

  if (decided !== null) return <span role="status" className={styles.decided}>{decided === 'APPROVE' ? t('Approved') : t('Rejected')}</span>

  return (
    <div className={styles.actions}>
      <div className={styles.buttons}>
        <Button size="sm" aria-label={t('Approve {0} · {1}', request.personName, request.courseTitle)} busy={decision.busy} disabled={locked} onClick={() => void submit('APPROVE', '')}>
          {t('Approve')}
        </Button>
        <Button kind="out" size="sm" aria-label={t('Reject {0} · {1}', request.personName, request.courseTitle)} disabled={decision.busy || locked} onClick={() => setRejecting(true)}>
          {t('Reject')}
        </Button>
      </div>
      {!rejecting && decision.problem && <DecisionProblemText problem={decision.problem} />}
      <RejectModal request={request} open={rejecting} busy={decision.busy} problem={decision.problem} onClose={() => setRejecting(false)} onReject={(reason) => void submit('REJECT', reason)} />
    </div>
  )
}
