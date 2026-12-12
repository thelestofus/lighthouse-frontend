import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { buttonClass } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { Facts } from '../../components/Layout/Blocks'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../components/Skeleton/Composed'
import { useCourseSummary } from '../../hooks/useCourseSummary'
import { useI18n } from '../../i18n/useI18n'
import { providerLabel } from '../../services/types/employee-records'
import type { ApiCourse } from '../../services/types/learning-api'
import type { PersonRecommendation } from '../../services/types/manager'
import styles from './PersonDetail.module.css'

function CourseBody({ course, recommendation, name }: { course: ApiCourse | null; recommendation: PersonRecommendation; name: string }) {
  const { t, fmt } = useI18n()
  if (!course) return <p className={styles.small}>{t('This course is no longer in the catalogue.')}</p>
  const facts = [
    { label: t('Provider'), value: course.provider ? providerLabel(course.provider) : t('N/A') },
    { label: t('Duration'), value: course.durationHours === null ? t('missing') : fmt.duration(course.durationHours) },
    { label: t('Cost'), value: course.costEur === 0 ? t('Free') : fmt.money(course.costEur, 'EUR') },
    { label: t('Status'), value: recommendation.accepted ? t('{0} accepted it', name) : t('Waiting for {0} to accept', name) },
    ...(recommendation.recommendedOn ? [{ label: t('Recommended on'), value: fmt.date(recommendation.recommendedOn) }] : []),
  ]
  return (
    <div className={styles.obligation}>
      <div className={styles.obligationTitle}>{course.title}</div>
      {course.description && <p className={styles.small}>{course.description}</p>}
      <Facts items={facts} />
      {course.url && (
        <a href={course.url} className={buttonClass({ kind: 'out' })} target="_blank" rel="noopener noreferrer">
          {t('Open the course')}
        </a>
      )}
    </div>
  )
}

function CourseSection({ courseId, recommendation, name }: { courseId: string; recommendation: PersonRecommendation; name: string }) {
  const course = useCourseSummary(courseId)
  return (
    <AsyncContent
      resource={course}
      skeleton={
        <Skeleton>
          <TableSkeleton />
        </Skeleton>
      }
      error={(retry) => <ErrorState onRetry={retry} />}
    >
      {(loaded) => <CourseBody course={loaded} recommendation={recommendation} name={name} />}
    </AsyncContent>
  )
}

export function RecommendedCourseDrawer({ recommendation, name, onClose }: { recommendation: PersonRecommendation | null; name: string; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <Drawer open={recommendation !== null} onClose={onClose} title={t('Recommended course')}>
      {recommendation?.courseId && <CourseSection key={recommendation.courseId} courseId={recommendation.courseId} recommendation={recommendation} name={name} />}
    </Drawer>
  )
}
