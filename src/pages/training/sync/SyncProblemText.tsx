import type { SyncProblem } from '../../../hooks/syncProblem'
import { useI18n } from '../../../i18n/useI18n'
import styles from './Sync.module.css'

export function SyncProblemText({ problem, subject }: { problem: SyncProblem; subject: 'run' | 'download' }) {
  const { t } = useI18n()
  const seconds = problem.kind === 'wait' ? problem.seconds : 0
  const texts = {
    run: {
      forbidden: t('You cannot run the synchronisation.'),
      notFound: t('The synchronisation did not run. Nothing was changed.'),
      failed: t('The synchronisation did not run. Nothing was changed.'),
    },
    download: {
      forbidden: t('You cannot download this file.'),
      notFound: t('This file is no longer available.'),
      failed: t('The file could not be downloaded. Try again.'),
    },
  }[subject]
  const text = { ...texts, changed: texts.failed, invalid: texts.failed, timeout: t('The server did not answer in time. Check the result before trying again.'), wait: t('Too many attempts. You can try again in {0} seconds.', seconds) }[problem.kind]
  return (
    <p role="alert" className={styles.failure}>
      {text}
    </p>
  )
}
