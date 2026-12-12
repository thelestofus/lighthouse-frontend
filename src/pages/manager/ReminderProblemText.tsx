import type { DecisionProblem } from '../../hooks/useFinanceDecision'
import { useI18n } from '../../i18n/useI18n'
import type { ReminderDifference } from '../../services/reminder-differences'
import styles from './ReminderProblemText.module.css'

interface ReminderProblemTextProps {
  problem: DecisionProblem
  differences: readonly ReminderDifference[]
  labelOf: (difference: ReminderDifference) => string
}

function Differences({ differences, labelOf }: Pick<ReminderProblemTextProps, 'differences' | 'labelOf'>) {
  const { t, fmt } = useI18n()
  return (
    <>
      <p role="alert" className={styles.failure}>{t('These deadlines changed since the reminder was prepared. Nothing was sent.')}</p>
      <ul aria-label={t('Changed deadlines')} className={styles.differences}>
        {differences.map((difference) => (
          <li key={`${difference.personId}-${difference.courseId}`}>
            <b>{labelOf(difference)}</b>{' '}
            {difference.currentDeadline === null
              ? t('No longer due by this date.')
              : t('Was due {0}, now due {1}.', fmt.date(difference.expectedDeadline ?? difference.currentDeadline), fmt.date(difference.currentDeadline))}
          </li>
        ))}
      </ul>
    </>
  )
}

export function ReminderProblemText({ problem, differences, labelOf }: ReminderProblemTextProps) {
  const { t } = useI18n()
  if (problem.kind === 'changed' && differences.length > 0) return <Differences differences={differences} labelOf={labelOf} />
  const texts = {
    changed: t('Some deadlines changed since this reminder was prepared. Ask again to get the current ones.'),
    forbidden: t('You cannot send reminders.'),
    notFound: t('One of these people is not a direct report of yours. Nothing was sent.'),
    invalid: t('The reminder was refused. Check the message and the people, then try again.'),
    wait: t('You reached the limit of reminders per hour. You can try again in {0} seconds.', problem.kind === 'wait' ? problem.seconds : 0),
    failed: t('The reminder was not sent. Try again.'),
  }
  return <p role="alert" className={styles.failure}>{texts[problem.kind]}</p>
}
