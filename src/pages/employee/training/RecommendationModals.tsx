import { Button } from '../../../components/Button/Button'
import { LearningProblemText } from '../../../components/Async/LearningProblemText'
import { Modal } from '../../../components/Modal/Modal'
import type { LearningProblem } from '../../../hooks/learningProblem'
import { useI18n } from '../../../i18n/useI18n'
import type { Recommendation } from '../../../services/types/employee-learning'
import styles from './MyTraining.module.css'

interface Common {
  manager: string
  compulsory: number
  busy: boolean
  problem: LearningProblem | null
  onClose: () => void
}

function describe(row: Recommendation, fmtDuration: (hours: number) => string, missing: string): string {
  return `${row.provider} · ${row.durationHours === null ? missing : fmtDuration(row.durationHours)}`
}

export function AcceptOneModal({ pick, open, manager, compulsory, busy, problem, onClose, onConfirm }: Common & { pick: Recommendation | undefined; open: boolean; onConfirm: () => void }) {
  const { t, fmt } = useI18n()
  const meta = pick ? `${describe(pick, fmt.duration, t('missing'))} ${t('· recommended by {0}', manager)}` : ''
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Accept this recommendation?')}
      footer={
        <>
          <Button kind="out" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button aria-label={t('Accept the recommendation')} busy={busy} onClick={onConfirm}>
            {t('Accept')}
          </Button>
        </>
      }
    >
      <div className={styles.pickCard}>
        <div className={styles.pickTitle}>{pick?.title}</div>
        <div className={styles.pickMeta}>{meta}</div>
      </div>
      <p className={styles.modalText}>{t('{0} Your {1} mandatory trainings and your compliance do not change.', t('It is added to your training as an optional course from {0}.', manager), compulsory)}</p>
      {problem && <LearningProblemText problem={problem} subject="accept" />}
    </Modal>
  )
}

export function AcceptAllModal({ pending, open, manager, compulsory, busy, problem, onClose, onConfirm }: Common & { pending: readonly Recommendation[]; open: boolean; onConfirm: () => void }) {
  const { t, fmt } = useI18n()
  const single = pending.length === 1
  const intro = single
    ? t('It is added to your training as an optional course from {0}.', manager)
    : t('They are added to your training as optional courses from {0}.', manager)
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={single ? t('Accept 1 recommendation?') : t('Accept {0} recommendations?', pending.length)}
      footer={
        <>
          <Button kind="out" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button aria-label={t('Accept all recommendations')} busy={busy} onClick={onConfirm}>
            {t('Accept all')}
          </Button>
        </>
      }
    >
      <ul className={styles.openList}>
        {pending.map((row) => (
          <li key={row.id} className={styles.openItem}>
            <div className={styles.pickTitle}>{row.title}</div>
            <div className={styles.pickMeta}>{describe(row, fmt.duration, t('missing'))}</div>
          </li>
        ))}
      </ul>
      <p className={styles.modalText}>{t('{0} Your {1} mandatory trainings and your compliance do not change.', intro, compulsory)}</p>
      {problem && <LearningProblemText problem={problem} subject="accept" />}
    </Modal>
  )
}
