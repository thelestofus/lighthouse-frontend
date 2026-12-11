import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { useCourseForm } from '../../hooks/useCourseForm'
import { useI18n } from '../../i18n/useI18n'
import { CourseFormView } from './CourseFormView'

function UnknownCourse() {
  const { t } = useI18n()
  return (
    <>
      <BackLink to={paths.training.catalogue}>{t('Catalogue')}</BackLink>
      <EmptyState title={t('None recorded')} text={t('This information is not available in the data. Lighthouse holds training, certification and access records only.')} />
    </>
  )
}

export function CourseFormPage({ courseId }: { courseId: string | null }) {
  const { t } = useI18n()
  const form = useCourseForm(courseId)
  const title = courseId === null ? t('Lighthouse · Add course') : t('Lighthouse · Edit course')
  return (
    <Page title={title}>
      <AsyncContent resource={form} skeleton={<DetailPageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(data) => data === null} empty={<UnknownCourse />}>
        {(data) => (data ? <CourseFormView key={data.courseId ?? 'new'} form={data} /> : null)}
      </AsyncContent>
    </Page>
  )
}
