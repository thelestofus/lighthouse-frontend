import { useState } from 'react'
import { paths } from '../../app/paths'
import { Button, ButtonLink } from '../../components/Button/Button'
import { TextArea } from '../../components/Form/TextArea'
import { Modal } from '../../components/Modal/Modal'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useSendRequest } from '../../hooks/useSendRequest'
import { useI18n } from '../../i18n/useI18n'
import type { CourseFacts } from '../../services/types/employee-records'
import { CourseMeta } from './CourseDetailParts'
import { justificationTooShort } from './newRequestForm'
import { failureText, serverFieldsOf } from './NewRequestModal'
import styles from './CourseDetail.module.css'

export interface CourseRequestModalProps {
  course: CourseFacts
  open: boolean
  onClose: () => void
  onConflict: () => void
}

export function CourseRequestModal({ course, open, onClose, onConflict }: CourseRequestModalProps) {
  const { t } = useI18n()
  const [justification, setJustification] = useState('')
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const sending = useSendRequest(onConflict)
  const tooShort = justificationTooShort(justification)
  const flagged = (tried && tooShort) || serverFieldsOf(sending.error).includes('justification')
  const failure = failureText(sending.error, t)

  const change = (value: string) => {
    setJustification(value)
    sending.renew()
  }
  const submit = async () => {
    setTried(true)
    if (tooShort) return
    setSent(await sending.send({ courseId: course.id, justification: justification.trim() }))
  }
  const close = () => {
    setJustification('')
    setTried(false)
    setSent(false)
    sending.renew()
    onClose()
  }

  const footer = sent ? (
    <>
      <ButtonLink kind="out" to={paths.employee.requests}>
        {t('Go to Requests')}
      </ButtonLink>
      <Button onClick={close}>{t('Done')}</Button>
    </>
  ) : (
    <>
      <Button kind="out" onClick={close}>
        {t('Cancel')}
      </Button>
      <Button onClick={submit} busy={sending.busy} disabled={sending.waiting}>
        {t('Send request')}
      </Button>
    </>
  )
  return (
    <Modal open={open} onClose={close} title={t('Request this course')} footer={footer}>
      {sent ? (
        <OkMessage>{t('Request sent. Your manager decides first.')}</OkMessage>
      ) : (
        <div className={styles.enrolBody}>
          <div className={styles.enrolText}>
            <div className={styles.enrolTitle}>{course.title}</div>
            <CourseMeta course={course} />
          </div>
          <TextArea
            label={t('Justification')}
            value={justification}
            onChange={(event) => change(event.target.value)}
            error={flagged ? t('Explain in at least 10 characters why you need it.') : undefined}
          />
          {course.costEur > 0 && <p>{t('A cost above 0 EUR adds a Finance step after Training.')}</p>}
          {failure && <p role="alert" className={styles.failure}>{failure}</p>}
        </div>
      )}
    </Modal>
  )
}
