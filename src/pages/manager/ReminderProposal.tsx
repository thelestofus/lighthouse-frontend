import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { TextArea } from '../../components/Form/TextArea'
import { Icon } from '../../components/Icon/Icon'
import { Modal } from '../../components/Modal/Modal'
import { useReminderSend } from '../../hooks/useReminderSend'
import { useI18n } from '../../i18n/useI18n'
import type { ReminderDifference } from '../../services/reminder-differences'
import type { ReminderDraft, ReminderRecipient } from '../../services/types/ask'
import { ReminderProblemText } from './ReminderProblemText'
import styles from './ReminderProposal.module.css'

const MAX_MESSAGE = 1000
const MAX_RECIPIENTS = 50

function Recipients({ recipients, onRemove }: { recipients: readonly ReminderRecipient[]; onRemove: (personId: string) => void }) {
  const { t } = useI18n()
  return (
    <ul aria-label={t('People')} className={styles.people}>
      {recipients.map((recipient) => (
        <li key={recipient.personId} className={styles.person}>
          <span>
            <b>{recipient.name}</b>
            <span className={styles.courses}>{recipient.courses.map((course) => course.title).join(', ')}</span>
          </span>
          <Button kind="ghost" size="sm" aria-label={t('Remove {0}', recipient.name)} onClick={() => onRemove(recipient.personId)}>
            {t('Remove')}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function differenceLabel(recipients: readonly ReminderRecipient[], difference: ReminderDifference): string {
  const recipient = recipients.find((item) => item.personId === difference.personId)
  const course = recipient?.courses.find((item) => item.courseId === difference.courseId)
  return `${recipient?.name ?? difference.personId} · ${course?.title ?? difference.courseId}`
}

export function ReminderProposal({ draft }: { draft: ReminderDraft }) {
  const { t, fmt } = useI18n()
  const sender = useReminderSend()
  const [open, setOpen] = useState(false)
  const [sentTo, setSentTo] = useState<number | null>(null)
  const [recipients, setRecipients] = useState(draft.recipients)
  const [message, setMessage] = useState(draft.message)
  const tooMany = recipients.length > MAX_RECIPIENTS
  const canSend = recipients.length > 0 && !tooMany && message.trim() !== ''

  const send = async () => {
    const count = recipients.length
    if (await sender.submit({ ...draft, message: message.trim(), recipients })) {
      setSentTo(count)
      setOpen(false)
    }
  }

  if (sentTo !== null) {
    return <p role="status" className={styles.sent}>{t('Reminder sent to {0}. Recorded in the audit trail.', t('{0} people', sentTo))}</p>
  }

  return (
    <>
      <div className={styles.action}>
        <span className={styles.intro}>
          <span className={styles.prepared}>
            <Icon name="rocky" size={14} strokeWidth={1.5} />
            {t('Prepared by Rocky · nothing is sent until you confirm')}
          </span>
          <b className={styles.title}>{t('Remind these {0} people', draft.recipients.length)}</b>
        </span>
        <Button onClick={() => setOpen(true)}>{t('Review and send')}</Button>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('Send a reminder')}
        footer={
          <>
            <Button kind="out" onClick={() => setOpen(false)}>
              {t('Cancel')}
            </Button>
            <Button busy={sender.busy} disabled={!canSend} onClick={() => void send()}>
              {t('Send reminder')}
            </Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Due by {0}. Lighthouse sends an in-app reminder to each person listed.', fmt.date(draft.dueBy))}</p>
        <Recipients recipients={recipients} onRemove={(personId) => setRecipients(recipients.filter((item) => item.personId !== personId))} />
        <TextArea label={t('Message')} rows={4} maxLength={MAX_MESSAGE} value={message} onChange={(event) => setMessage(event.target.value)} note={t('You can edit the message before sending it.')} />
        {tooMany && <p role="alert" className={styles.failure}>{t('A reminder can go to at most {0} people. Remove some people to send it.', MAX_RECIPIENTS)}</p>}
        {sender.problem && <ReminderProblemText problem={sender.problem} differences={sender.differences} labelOf={(difference) => differenceLabel(recipients, difference)} />}
      </Modal>
    </>
  )
}
