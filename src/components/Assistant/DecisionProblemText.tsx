import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import styles from './RequestDecisions.module.css'

export function DecisionProblemText({ problem }: { problem: DecisionProblem }) {
  const { t } = useI18n()
  const texts = {
    changed: t('This request changed since the answer. Ask again to get the current list.'),
    forbidden: t('You cannot decide this request.'),
    notFound: t('This request is no longer available to you.'),
    invalid: t('The decision was refused. Check the note and try again.'),
    wait: t('Too many attempts. You can try again in {0} seconds.', problem.kind === 'wait' ? problem.seconds : 0),
    failed: t('The decision was not saved. Try again.'),
  }
  return <p role="alert" className={styles.failure}>{texts[problem.kind]}</p>
}
