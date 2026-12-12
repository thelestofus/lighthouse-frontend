import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import styles from './DecisionProblemText.module.css'

export function DecisionProblemText({ problem, subject }: { problem: DecisionProblem; subject: 'request' | 'certificate' | 'teamRequest' }) {
  const { t } = useI18n()
  const seconds = problem.kind === 'wait' ? problem.seconds : 0
  const request = {
    changed: t('The request changed while you were reading it. The page now shows its current state. Review it and decide again.'),
    forbidden: t('You cannot decide this request.'),
    notFound: t('This request is no longer available to Training.'),
  }
  const texts = {
    request,
    teamRequest: { ...request, notFound: t('This request is no longer available to you.') },
    certificate: {
      changed: t('The certificate changed while you were reading it. The page now shows its current state. Review it and decide again.'),
      forbidden: t('You cannot decide this certificate.'),
      notFound: t('This certificate is no longer available.'),
    },
  }[subject]
  const shared = {
    invalid: t('The decision was refused. Check the note and try again.'),
    wait: t('Too many attempts. You can try again in {0} seconds.', seconds),
    failed: t('The decision was not saved. Try again.'),
  }
  const text = { ...texts, ...shared }[problem.kind]
  return <p role="alert" className={styles.failure}>{text}</p>
}
