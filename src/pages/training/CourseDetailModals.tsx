import type { ReactNode } from 'react'
import { Button } from '../../components/Button/Button'
import { TextArea } from '../../components/Form/TextArea'
import { Modal } from '../../components/Modal/Modal'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import type { StateKey } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import type { CourseAdminDetail } from '../../services/types/training-admin'
import { CourseProblemText } from './CourseProblemText'
import type { CourseAdminState } from './useCourseAdminState'
import styles from './CourseDetail.module.css'

interface ModalsProps {
  detail: CourseAdminDetail
  state: CourseAdminState
}

function Outcome({ state, label, text }: { state: StateKey; label: string; text: string }) {
  return (
    <div role="status" className={styles.outcome}>
      <div className={styles.outcomeBadge}>
        <StateBadge state={state} label={label} />
      </div>
      <p className={styles.paragraph}>{text}</p>
    </div>
  )
}

function Footer({ done, confirm, state }: { done: boolean; confirm: ReactNode; state: CourseAdminState }) {
  const { t } = useI18n()
  if (done) return <Button onClick={state.close}>{t('Close')}</Button>
  return (
    <>
      <Button kind="out" onClick={state.close}>
        {t('Cancel')}
      </Button>
      {confirm}
    </>
  )
}

function Bullets({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={styles.soft}>
      <div className={styles.softTitle}>{title}</div>
      <ul className={styles.bullets}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function DeactivateModal({ detail, state }: ModalsProps) {
  const { t, fmt } = useI18n()
  const { course, obligations } = detail
  const total = fmt.integer(obligations?.total ?? 0)
  const code = obligations?.pifor?.code
  const done = !state.active
  const confirm = (
    <Button kind="danger" busy={state.busy} onClick={state.deactivate}>
      {t('Deactivate course')}
    </Button>
  )
  return (
    <Modal open={state.modal === 'deact'} onClose={state.close} title={t('Deactivate {0}?', course.title)} width={640} footer={<Footer done={done} confirm={confirm} state={state} />}>
      {done ? (
        <Outcome state="Inactive" label={t('Deactivated')} text={t('{0} is inactive from {1}. The {2} existing obligations are unchanged and can still be completed.', course.title, fmt.date(detail.referenceDate), total)} />
      ) : (
        <div className={styles.dialogBody}>
          <p className={styles.paragraph}>{t('Nothing is deleted and you can activate it again.')}</p>
          <div className={styles.columns}>
            <Bullets title={t('Stops now')} items={[t('New enrolments'), code ? t('New assignments, including PIFOR {0} for people who join a training group', code) : t('Assignments')]} />
            <Bullets
              title={t('Stays in force')}
              items={[t('{0} existing obligations, with their target dates and compliance impact', total), t('Completion: people can still complete it and evidence is still recorded'), t('History and reports')]}
            />
          </div>
          <TextArea label={t('Reason')} rows={3} value={state.reason} onChange={(event) => state.setReason(event.target.value)} />
          {state.problem && <CourseProblemText problem={state.problem} adding={false} />}
        </div>
      )}
    </Modal>
  )
}

function ActivateModal({ detail, state }: ModalsProps) {
  const { t, fmt } = useI18n()
  const done = state.active
  const confirm = (
    <Button busy={state.busy} onClick={state.activate}>
      {t('Activate')}
    </Button>
  )
  return (
    <Modal open={state.modal === 'act'} onClose={state.close} title={t('Activate {0} again?', detail.course.title)} footer={<Footer done={done} confirm={confirm} state={state} />}>
      {done ? (
        <Outcome state="Active" label={t('Active again')} text={t('New enrolments and assignments are open again from {0}.', fmt.date(detail.referenceDate))} />
      ) : (
        <>
          <p className={styles.paragraph}>{t('New enrolments and assignments are open again from {0}.', fmt.date(detail.referenceDate))}</p>
          {state.problem && <CourseProblemText problem={state.problem} adding={false} />}
        </>
      )}
    </Modal>
  )
}

function ApproveModal({ state }: { state: CourseAdminState }) {
  const { t } = useI18n()
  const done = state.description?.status === 'approved'
  const confirm = (
    <Button onClick={state.approveDescription} busy={state.busy}>
      {t('Approve')}
    </Button>
  )
  const text = state.description?.text ?? ''
  const shown = state.description?.source === 'ai' ? t(text) : text
  return (
    <Modal open={state.modal === 'appr'} onClose={state.close} title={t('Approve the description?')} footer={<Footer done={done} confirm={confirm} state={state} />}>
      {done ? (
        <Outcome state="Approved" label={t('Description approved')} text={t('Employees see it in the catalogue from now.')} />
      ) : (
        <div className={styles.dialogBody}>
          <p className={styles.paragraph}>{t('Employees will see this text in the catalogue.')}</p>
          <blockquote className={styles.quote}>{shown}</blockquote>
          {state.problem && <CourseProblemText problem={state.problem} adding={false} />}
        </div>
      )}
    </Modal>
  )
}

function EditDescriptionModal({ state }: { state: CourseAdminState }) {
  const { t } = useI18n()
  const confirm = (
    <Button onClick={state.saveDescription} busy={state.busy}>
      {t('Save')}
    </Button>
  )
  const removed = state.description?.status === 'none'
  return (
    <Modal open={state.modal === 'desc'} onClose={state.close} title={t('Edit the description')} width={640} footer={<Footer done={state.draftSaved} confirm={confirm} state={state} />}>
      {state.draftSaved ? (
        removed ? (
          <Outcome state="Inactive" label={t('Description removed')} text={t('Employees see only the title and the facts.')} />
        ) : (
          <Outcome state="Approved" label={t('Description saved')} text={t('Employees see the new text from now.')} />
        )
      ) : (
        <>
          <TextArea label={t('Description')} rows={5} value={state.draft} onChange={(event) => state.setDraft(event.target.value)} note={t('Leave it empty to show no description.')} />
          {state.problem && <CourseProblemText problem={state.problem} adding={false} />}
        </>
      )}
    </Modal>
  )
}

export function CourseDetailModals({ detail, state }: ModalsProps) {
  return (
    <>
      <DeactivateModal detail={detail} state={state} />
      <ActivateModal detail={detail} state={state} />
      <ApproveModal state={state} />
      <EditDescriptionModal state={state} />
    </>
  )
}
