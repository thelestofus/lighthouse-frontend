import type { LearningProblem } from '../../hooks/learningProblem'
import { useI18n } from '../../i18n/useI18n'
import styles from './LearningProblemText.module.css'

export type LearningSubject = 'certificate' | 'accept' | 'assignment' | 'evidence'

export function LearningProblemText({ problem, subject }: { problem: LearningProblem; subject: LearningSubject }) {
  const { t } = useI18n()
  const seconds = problem.kind === 'wait' ? problem.seconds : 0
  const subjects = {
    certificate: {
      invalid: t('The certificate was refused. Check the fields and the file.'),
      forbidden: t('You cannot register certificates.'),
      notFound: t('The certificate you want to renew was not found.'),
      conflict: t('The certificate was refused. Check the fields and the file.'),
      failed: t('The certificate was not sent. Try again.'),
    },
    evidence: {
      invalid: t('The file could not be downloaded. Try again.'),
      forbidden: t('You cannot download this file.'),
      notFound: t('This file is no longer available.'),
      conflict: t('The file could not be downloaded. Try again.'),
      failed: t('The file could not be downloaded. Try again.'),
    },
    accept: {
      invalid: t('The recommendation could not be accepted.'),
      forbidden: t('You cannot accept this recommendation.'),
      notFound: t('This recommendation is no longer available. Reload the page.'),
      conflict: t('Only open recommendations can be accepted. Reload the page.'),
      failed: t('The recommendation was not accepted. Try again.'),
    },
    assignment: {
      invalid: t('The request was refused. Check the course and the target date.'),
      forbidden: t('You can only recommend or assign to your direct reports.'),
      notFound: t('The course was not found.'),
      conflict: t('The course does not exist or is not active. Choose another course.'),
      failed: t('Nothing was saved. Try again.'),
    },
  }[subject]
  const shared = {
    tooLarge: t('The file is larger than 10 MB. Choose a smaller file.'),
    wait: t('Too many attempts. You can try again in {0} seconds.', seconds),
    timeout: t('The server did not answer in time. Try again.'),
  }
  const text = { ...subjects, ...shared }[problem.kind]
  return (
    <p role="alert" className={styles.failure}>
      {text}
      {problem.kind === 'invalid' && problem.detail ? ` ${problem.detail}` : ''}
    </p>
  )
}
