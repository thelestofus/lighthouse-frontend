import { useRef, useState } from 'react'
import { LearningProblemText } from '../../components/Async/LearningProblemText'
import { Button } from '../../components/Button/Button'
import { DateField } from '../../components/Form/DateField'
import { SearchPicker } from '../../components/Form/SearchPicker'
import { TextArea } from '../../components/Form/TextArea'
import { Modal } from '../../components/Modal/Modal'
import { useLearningAction } from '../../hooks/useLearningAction'
import { useI18n } from '../../i18n/useI18n'
import { assignCourse } from '../../services/manager-assignments'
import type { AssignmentCommand, AssignmentOutcome } from '../../services/manager-assignments'
import type { CourseOption, ManagerActions } from '../../services/types/manager'
import { sourceText } from './managerText'
import styles from './ActionModals.module.css'

export type ActionKind = 'remind' | 'rec' | 'assign'

export interface ActionTarget {
  id: string
  name: string
  time: string
}

export interface ActionModalsProps {
  kind: ActionKind | null
  targets: readonly ActionTarget[]
  showTargets: boolean
  actions: ManagerActions
  message: string
  onClose: () => void
  onDone: (toast: string) => void
}

const DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/

export function parseTargetDate(text: string, referenceDate: string): string | null {
  const match = DATE_PATTERN.exec(text.trim())
  if (!match) return null
  const [, day, month, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  const real = date.getMonth() === Number(month) - 1 && date.getDate() === Number(day)
  const iso = `${year}-${month}-${day}`
  return real && iso > referenceDate ? iso : null
}

function TargetList({ targets }: { targets: readonly ActionTarget[] }) {
  const { t } = useI18n()
  return (
    <ul aria-label={t('People')} tabIndex={0} className={styles.people}>
      {targets.map((target) => (
        <li key={target.id} className={styles.person}>
          <span>{target.name}</span>
          <span className={styles.time}>{target.time}</span>
        </li>
      ))}
    </ul>
  )
}

function CoursePicker({ options, value, onChange }: { options: readonly CourseOption[]; value: string; onChange: (value: string) => void }) {
  const { t, fmt } = useI18n()
  return (
    <SearchPicker
      label={t('Course')}
      placeholder={t('Search by title, provider or code')}
      options={options.map((course) => ({ value: course.id, label: course.title, meta: `${course.id} · ${sourceText(course.provider, course.durationHours, t, fmt)}`, keywords: course.provider }))}
      value={value}
      onChange={onChange}
    />
  )
}

function nextDay(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}

export function ActionModals({ kind, targets, showTargets, actions, message, onClose, onDone }: ActionModalsProps) {
  const { t, fmt } = useI18n()
  const [recCourse, setRecCourse] = useState(actions.recommendable[0]?.id ?? '')
  const [asgCourse, setAsgCourse] = useState(actions.assignable[0]?.id ?? '')
  const [date, setDate] = useState('')
  const [tried, setTried] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [nothingNew, setNothingNew] = useState(false)
  const outcome = useRef<AssignmentOutcome>({ created: 0, skipped: 0 })
  const saving = useLearningAction(async (command: AssignmentCommand) => {
    outcome.current = await assignCourse(command)
  })
  const reminder = note ?? message
  const label = targets.length === 1 ? (targets[0]?.name ?? '') : t('{0} people', targets.length)
  const list = showTargets ? <TargetList targets={targets} /> : null
  const titleOf = (options: readonly CourseOption[], id: string) => options.find((course) => course.id === id)?.title ?? ''
  const targetDate = parseTargetDate(date, actions.referenceDate)

  const reset = () => {
    setTried(false)
    setDate('')
    setNote(null)
    setNothingNew(false)
    saving.reset()
  }
  const close = () => {
    reset()
    onClose()
  }
  const finish = (toast: string) => {
    reset()
    onDone(toast)
  }
  const send = async (type: AssignmentCommand['type'], courseId: string, date: string | null, toast: string) => {
    setNothingNew(false)
    if (!(await saving.submit({ personIds: targets.map((target) => target.id), courseId, type, targetDate: date }))) return
    const { created, skipped } = outcome.current
    if (created === 0) setNothingNew(true)
    else finish(skipped > 0 ? `${toast} ${t('{0} already had it and were skipped.', skipped)}` : toast)
  }
  const remind = () => (reminder.trim() ? finish(t('Reminder sent to {0}. Recorded in the audit trail.', label)) : setTried(true))
  const recommend = () => send('RECOMMENDED', recCourse, null, t('{0} recommended to {1}.', titleOf(actions.recommendable, recCourse), label))
  const assign = () =>
    targetDate ? send('MANDATORY', asgCourse, targetDate, t('{0} assigned to {1}, due {2}.', titleOf(actions.assignable, asgCourse), label, date.trim())) : setTried(true)
  const problem = (
    <>
      {saving.problem && <LearningProblemText problem={saving.problem} subject="assignment" />}
      {nothingNew && <p role="alert" className={styles.failure}>{t('Everyone selected already has this course. Nothing changed.')}</p>}
    </>
  )
  const cancel = <Button kind="out" onClick={close}>{t('Cancel')}</Button>

  return (
    <>
      <Modal
        open={kind === 'remind'}
        onClose={close}
        title={t('Send a reminder')}
        footer={
          <>
            {cancel}
            <Button onClick={remind}>{t('Send reminder')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Lighthouse sends an in-app reminder to {0}.', label)}</p>
        {list}
        <TextArea
          label={t('Message')}
          rows={4}
          value={reminder}
          onChange={(event) => {
            setNote(event.target.value)
            setTried(false)
          }}
          note={t('You can edit the message before sending it.')}
          error={tried && !reminder.trim() ? t('Write a message.') : undefined}
        />
        <p className={styles.note}>{t('Shown in the app only. Recorded in the audit trail.')}</p>
      </Modal>
      <Modal
        open={kind === 'rec'}
        onClose={close}
        title={t('Recommend a course')}
        footer={
          <>
            {cancel}
            <Button busy={saving.busy} onClick={recommend}>{t('Send recommendation')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Recommend a course to {0}. Recommendations are optional and never change compliance.', label)}</p>
        {list}
        <CoursePicker options={actions.recommendable} value={recCourse} onChange={setRecCourse} />
        {problem}
      </Modal>
      <Modal
        open={kind === 'assign'}
        onClose={close}
        title={t('Assign a mandatory course')}
        footer={
          <>
            {cancel}
            <Button busy={saving.busy} onClick={assign}>{t('Assign course')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Assign a mandatory course to {0}. It creates one obligation per person, due on the target date.', label)}</p>
        {list}
        <CoursePicker options={actions.assignable} value={asgCourse} onChange={setAsgCourse} />
        <DateField
          id="adate"
          label={t('Target date')}
          value={date}
          min={nextDay(actions.referenceDate)}
          onChange={(value) => {
            setDate(value)
            setTried(false)
          }}
          error={tried && !targetDate ? t('Choose a target date after {0}.', fmt.date(actions.referenceDate)) : undefined}
        />
        {problem}
      </Modal>
    </>
  )
}
