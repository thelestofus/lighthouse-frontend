import { paths } from '../../app/paths'
import { Button, ButtonLink } from '../../components/Button/Button'
import { CourseCover } from '../../components/Cover/CourseCover'
import { Modal } from '../../components/Modal/Modal'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useI18n } from '../../i18n/useI18n'
import { providerLabel } from '../../services/types/employee-records'
import type { CatalogueCourse } from '../../services/types/employee-records'
import { CourseMeta } from './CourseDetailParts'
import styles from './CourseDetail.module.css'

export interface CourseEnrolModalProps {
  course: CatalogueCourse | undefined
  done: boolean
  open: boolean
  onClose: () => void
  onConfirm: () => void
}

function ConfirmBody({ course }: { course: CatalogueCourse }) {
  const { t } = useI18n()
  return (
    <div className={styles.enrolBody}>
      <div className={styles.enrolCourse}>
        <div className={styles.miniCover}>
          <CourseCover course={course} radius={8} />
        </div>
        <div className={styles.enrolText}>
          <div className={styles.enrolTitle}>{course.title}</div>
          <CourseMeta course={course} />
        </div>
      </div>
      <ul className={styles.enrolList}>
        <li>{t('It is free, so it needs no approval.')}</li>
        <li>{t('It shows in My training as voluntary.')}</li>
        <li>{t('It does not change your compliance or your deadlines.')}</li>
      </ul>
    </div>
  )
}

function DoneBody({ course }: { course: CatalogueCourse }) {
  const { t } = useI18n()
  return (
    <div className={styles.enrolDone}>
      <OkMessage>{t('You are enrolled in {0}.', course.title)}</OkMessage>
      <p>{t('It shows in My training as voluntary. Open it on {0} whenever you like.', providerLabel(course.provider))}</p>
    </div>
  )
}

export function CourseEnrolModal({ course, done, open, onClose, onConfirm }: CourseEnrolModalProps) {
  const { t } = useI18n()
  const footer = done ? (
    <>
      <ButtonLink kind="out" to={paths.employee.training()}>
        {t('Go to My training')}
      </ButtonLink>
      <Button onClick={onClose}>{t('Done')}</Button>
    </>
  ) : (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button onClick={onConfirm}>{t('Confirm enrolment')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={done ? t('You are enrolled') : t('Enrol in this course?')} footer={footer}>
      {course && (done ? <DoneBody course={course} /> : <ConfirmBody course={course} />)}
    </Modal>
  )
}
