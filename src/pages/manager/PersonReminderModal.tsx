import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { DateField } from '../../components/Form/DateField'
import { TextArea } from '../../components/Form/TextArea'
import { Modal } from '../../components/Modal/Modal'
import { useReminderSend } from '../../hooks/useReminderSend'
import { useI18n } from '../../i18n/useI18n'
import { fromIsoDate, toIsoDate } from '../../lib/dayMonthYear'
import { defaultReminderDueBy, personReminderDraft, reminderCourses } from '../../services/person-reminder'
import type { ReminderPerson } from '../../services/person-reminder'
import type { ReminderDifference } from '../../services/reminder-differences'
import type { Obligation } from '../../services/types/manager'
import { reminderMessage } from './reminderMessage'
import { ReminderProblemText } from './ReminderProblemText'
import styles from './PersonReminderModal.module.css'

const MAX_MESSAGE = 1000

export interface PersonReminderModalProps {
  open: boolean
  person: ReminderPerson
  obligations: readonly Obligation[]
  referenceDate: string
  onClose: () => void
  onDone: (toast: string) => void
}

export function PersonReminderModal({ open, person, obligations, referenceDate, onClose, onDone }: PersonReminderModalProps) {
  const { t, fmt } = useI18n()
  const sender = useReminderSend()
  const [date, setDate] = useState(() => fromIsoDate(defaultReminderDueBy(obligations, referenceDate)))
  const [note, setNote] = useState<string | null>(null)
  const dueBy = toIsoDate(date)
  const courses = reminderCourses(obligations, dueBy)
  const text = note ?? reminderMessage(courses, dueBy, t, fmt)
  const canSend = courses.length > 0 && text.trim() !== ''
  const labelOf = (difference: ReminderDifference) => courses.find((course) => course.courseId === difference.courseId)?.title ?? difference.courseId

  const close = () => {
    sender.reset()
    setNote(null)
    onClose()
  }
  const send = async () => {
    if (!(await sender.submit(personReminderDraft(person, courses, dueBy, text.trim())))) return
    setNote(null)
    onDone(t('Reminder sent to {0}. Recorded in the audit trail.', person.name))
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('Send a reminder')}
      footer={
        <>
          <Button kind="out" onClick={close}>{t('Cancel')}</Button>
          <Button busy={sender.busy} disabled={!canSend} onClick={() => void send()}>{t('Send reminder')}</Button>
        </>
      }
    >
      <p className={styles.lead}>{t('Lighthouse sends an in-app reminder to {0}.', person.name)}</p>
      <DateField
        id="reminder-due-by"
        label={t('Due by')}
        value={date}
        onChange={setDate}
        note={t('Courses that are overdue or due by this date are included.')}
        error={dueBy === '' ? t('Choose a due date.') : undefined}
      />
      {courses.length > 0 ? (
        <ul aria-label={t('Courses')} className={styles.courses}>
          {courses.map((course) => (
            <li key={course.courseId} className={styles.course}>
              <span>{course.title}</span>
              <span className={styles.deadline}>{t('Due {0}', fmt.date(course.deadline))}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className={styles.note}>{t('Nothing is overdue or due by this date, so there is nothing to remind about.')}</p>
      )}
      <TextArea
        label={t('Message')}
        rows={4}
        maxLength={MAX_MESSAGE}
        value={text}
        onChange={(event) => setNote(event.target.value)}
        note={t('You can edit the message before sending it.')}
      />
      {sender.problem && <ReminderProblemText problem={sender.problem} differences={sender.differences} labelOf={labelOf} />}
    </Modal>
  )
}
