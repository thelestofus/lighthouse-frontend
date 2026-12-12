import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import styles from './DecisionProblemText.module.css'

export function CourseProblemText({ problem, adding }: { problem: DecisionProblem; adding: boolean }) {
  const { t } = useI18n()
  const texts = {
    changed: adding ? t('A course with this ID already exists. Reload the page to get a new ID.') : t('The course changed since you opened it. Reload the page to see its current version.'),
    forbidden: t('You cannot change the catalogue.'),
    notFound: t('This course no longer exists.'),
    invalid: t('The course was refused. Check the fields and try again.'),
    wait: t('Too many attempts. You can try again in {0} seconds.', problem.kind === 'wait' ? problem.seconds : 0),
    failed: t('The course was not saved. Try again.'),
  }
  return (
    <p role="alert" className={styles.failure}>
      {texts[problem.kind]}
    </p>
  )
}
