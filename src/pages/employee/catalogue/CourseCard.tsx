import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { paths } from '../../../app/paths'
import { CourseCover } from '../../../components/Cover/CourseCover'
import { useReturnState } from '../../../hooks/useReturnState'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import { providerLabel } from '../../../services/types/employee-records'
import type { CatalogueCourse } from '../../../services/types/employee-records'
import { obligationLabel } from './obligationLabel'
import styles from './CourseCard.module.css'

export function CourseMeta({ course }: { course: CatalogueCourse }) {
  const { t, fmt } = useI18n()
  const duration = course.durationHours === null ? t('missing') : fmt.duration(course.durationHours)
  const cost = course.costEur === 0 ? t('Free') : `${fmt.integer(course.costEur)} EUR`
  return (
    <div className={styles.meta}>
      <span>{providerLabel(course.provider)}</span>
      <span aria-hidden="true">·</span>
      <span>{duration}</span>
      <span aria-hidden="true">·</span>
      <span>{cost}</span>
    </div>
  )
}

export function CourseCard({ course, why }: { course: CatalogueCourse; why: string | null }) {
  const i18n = useI18n()
  const { t } = i18n
  const back = useReturnState()
  return (
    <Link to={paths.employee.course(course.id)} state={back} title={course.title} className={cx('quiet', styles.card)}>
      <CourseCover course={course} radius={0} />
      <div className={styles.body}>
        <h3 className={styles.title}>{course.title}</h3>
        {course.obligation && <p className={styles.why}>{obligationLabel(course.obligation, i18n)}</p>}
        {why !== null && <p className={styles.why}>{t('Why: {0}', why)}</p>}
        <div className={styles.metaSlot}>
          <CourseMeta course={course} />
        </div>
      </div>
    </Link>
  )
}

export function CourseGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>
}
