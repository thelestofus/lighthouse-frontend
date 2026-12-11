import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Select } from '../../components/Form/Select'
import { TextField } from '../../components/Form/TextField'
import { Modal } from '../../components/Modal/Modal'
import { useI18n } from '../../i18n/useI18n'
import type { CourseOption, ManagerActions } from '../../services/types/manager'
import { courseOptionLabel } from './managerText'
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

function CourseSelect({ id, options, value, onChange }: { id: string; options: readonly CourseOption[]; value: string; onChange: (value: string) => void }) {
  const { t, fmt } = useI18n()
  return (
    <Select
      id={id}
      label={t('Course')}
      hideLabel={false}
      full
      options={options.map((course) => ({ value: course.id, label: courseOptionLabel(course, t, fmt) }))}
      value={value}
      onChange={onChange}
    />
  )
}

export function ActionModals({ kind, targets, showTargets, actions, message, onClose, onDone }: ActionModalsProps) {
  const { t } = useI18n()
  const [recCourse, setRecCourse] = useState(actions.recommendable[0]?.id ?? '')
  const [asgCourse, setAsgCourse] = useState(actions.assignable[0]?.id ?? '')
  const [date, setDate] = useState('')
  const [tried, setTried] = useState(false)
  const label = targets.length === 1 ? (targets[0]?.name ?? '') : t('{0} people', targets.length)
  const list = showTargets ? <TargetList targets={targets} /> : null
  const titleOf = (options: readonly CourseOption[], id: string) => options.find((course) => course.id === id)?.title ?? ''
  const targetDate = parseTargetDate(date, actions.referenceDate)

  const close = () => {
    setTried(false)
    setDate('')
    onClose()
  }
  const finish = (toast: string) => {
    setTried(false)
    setDate('')
    onDone(toast)
  }
  const assign = () => (targetDate ? finish(t('{0} assigned to {1}, due {2}.', titleOf(actions.assignable, asgCourse), label, date.trim())) : setTried(true))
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
            <Button onClick={() => finish(t('Reminder sent to {0}. Recorded in the audit trail.', label))}>{t('Send reminder')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Lighthouse sends an in-app reminder to {0}.', label)}</p>
        {list}
        <div className={styles.message}>
          <div className={styles.messageLabel}>{t('Message')}</div>
          <div className={styles.messageText}>{message}</div>
        </div>
        <p className={styles.note}>{t('Shown in the app only. Recorded in the audit trail.')}</p>
      </Modal>
      <Modal
        open={kind === 'rec'}
        onClose={close}
        title={t('Recommend a course')}
        footer={
          <>
            {cancel}
            <Button onClick={() => finish(t('{0} recommended to {1}.', titleOf(actions.recommendable, recCourse), label))}>{t('Send recommendation')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Recommend a course to {0}. Recommendations are optional and never change compliance.', label)}</p>
        {list}
        <CourseSelect id="rcourse" options={actions.recommendable} value={recCourse} onChange={setRecCourse} />
      </Modal>
      <Modal
        open={kind === 'assign'}
        onClose={close}
        title={t('Assign a mandatory course')}
        footer={
          <>
            {cancel}
            <Button onClick={assign}>{t('Assign course')}</Button>
          </>
        }
      >
        <p className={styles.lead}>{t('Assign a mandatory course to {0}. It creates one obligation per person, due on the target date.', label)}</p>
        {list}
        <CourseSelect id="acourse" options={actions.assignable} value={asgCourse} onChange={setAsgCourse} />
        <TextField
          id="adate"
          label={t('Target date')}
          placeholder={t('dd/mm/yyyy')}
          value={date}
          onChange={(event) => {
            setDate(event.target.value)
            setTried(false)
          }}
          error={tried && !targetDate ? t('Enter a target date after {0}, as dd/mm/yyyy.', '10/12/2026') : undefined}
        />
      </Modal>
    </>
  )
}
