import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button, ButtonLink } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Icon } from '../../components/Icon/Icon'
import { Facts, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useCourseAdminDetail } from '../../hooks/useCourseAdminDetail'
import { useI18n } from '../../i18n/useI18n'
import type { CourseAdminDetail } from '../../services/types/training-admin'
import { CourseDetailModals } from './CourseDetailModals'
import { CourseDetailPanels } from './CourseDetailPanels'
import { ActivitySection, DescriptionSection, HistorySection, ObligationsSection, UsageSection } from './CourseDetailSections'
import type { CoursePanel } from './CourseDetailSections'
import { useCourseAdminState } from './useCourseAdminState'
import type { CourseAdminState } from './useCourseAdminState'
import styles from './CourseDetail.module.css'

function InactiveNotice({ detail }: { detail: CourseAdminDetail }) {
  const { t, fmt } = useI18n()
  return (
    <div role="status" className={styles.offBox}>
      <div className={styles.offTitle}>{t('Inactive since {0}', fmt.date(detail.referenceDate))}</div>
      <div>
        {t('Nobody can enrol in it or be assigned it, including through PIFOR {0}. The {1} existing obligations keep their target dates and can still be completed.', detail.obligations?.code ?? '', fmt.integer(detail.obligations?.total ?? 0))}
      </div>
    </div>
  )
}

function DetailsCard({ detail, active, open }: { detail: CourseAdminDetail; active: boolean; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { course, warningWindow } = detail
  const duration =
    course.durationHours === null ? t('missing') : <NumButton onClick={() => open('dur')}>{fmt.duration(course.durationHours)}</NumButton>
  return (
    <SideCard title={t('Details')}>
      <Facts
        items={[
          { label: t('Course ID'), value: course.id },
          { label: t('Provider'), value: course.provider },
          { label: t('Provider content ID'), value: course.providerContentId },
          { label: t('Category'), value: course.category },
          { label: t('Duration'), value: duration },
          { label: t('Warning window'), value: t(warningWindow.kind === 'short' ? '15 days, short course' : '30 days, long course') },
          { label: t('Cost'), value: t('{0} EUR', fmt.integer(course.costEur)) },
          { label: t('State'), value: <StateBadge state={active ? 'Active' : 'Inactive'} /> },
        ]}
      />
    </SideCard>
  )
}

function LinkCard({ url, fixture }: { url: string; fixture: boolean }) {
  const { t } = useI18n()
  return (
    <SideCard title={t('Link')}>
      <a href={url} className={styles.link}>
        <span className={styles.linkIcon}>
          <Icon name="external" size={16} strokeWidth={1.6} />
        </span>
        {url}
      </a>
      {fixture && <p className={styles.note}>{t('Navigation fixture from the catalogue file. It opens no live content.')}</p>}
    </SideCard>
  )
}

function HeaderActions({ detail, state }: { detail: CourseAdminDetail; state: CourseAdminState }) {
  const { t } = useI18n()
  return (
    <>
      {state.active ? (
        <Button kind="danger" size="sm" onClick={() => state.open('deact')}>
          {t('Deactivate')}
        </Button>
      ) : (
        <Button kind="out" size="sm" onClick={() => state.open('act')}>
          {t('Activate')}
        </Button>
      )}
      <ButtonLink to={paths.training.editCourse(detail.course.id)}>
        <Icon name="edit" size={16} strokeWidth={1.6} />
        {t('Edit course')}
      </ButtonLink>
    </>
  )
}

function CourseDetailContent({ detail }: { detail: CourseAdminDetail }) {
  const { t, fmt } = useI18n()
  const [panel, setPanel] = useState<CoursePanel | null>(null)
  const state = useCourseAdminState(detail)
  const { course } = detail
  const duration = course.durationHours === null ? 'missing' : fmt.duration(course.durationHours)
  const subtitle = t([course.id, course.provider, course.category, duration].join(' · '))
  const main = (
    <>
      {!state.active && <InactiveNotice detail={detail} />}
      <DescriptionSection state={state} reviewer={detail.reviewer} referenceDate={detail.referenceDate} />
      <ObligationsSection detail={detail} open={setPanel} />
      <UsageSection detail={detail} open={setPanel} />
      <ActivitySection detail={detail} />
      <HistorySection detail={detail} events={state.events} />
    </>
  )
  const side = (
    <>
      <DetailsCard detail={detail} active={state.active} open={setPanel} />
      {detail.url && <LinkCard url={detail.url} fixture={detail.course.line !== null} />}
    </>
  )
  return (
    <>
      <BackLink to={paths.training.catalogue}>{t('Catalogue')}</BackLink>
      <PageHeader title={course.title} subtitle={subtitle} status={state.active ? 'Active' : 'Inactive'} actions={<HeaderActions detail={detail} state={state} />} centerActions />
      <TwoColumns main={main} side={side} />
      <CourseDetailPanels detail={detail} panel={panel} onClose={() => setPanel(null)} />
      <CourseDetailModals detail={detail} state={state} />
    </>
  )
}

function UnknownCourse() {
  const { t } = useI18n()
  return (
    <>
      <BackLink to={paths.training.catalogue}>{t('Catalogue')}</BackLink>
      <EmptyState title={t('None recorded')} text={t('This information is not available in the data. Lighthouse holds training, certification and access records only.')} />
    </>
  )
}

export default function CourseDetail() {
  const { t } = useI18n()
  const { courseId = '' } = useParams()
  const detail = useCourseAdminDetail(courseId)
  return (
    <Page title={t('Lighthouse · {0}', detail.data?.course.title ?? t('Catalogue'))} width="wide">
      <AsyncContent resource={detail} skeleton={<DetailPageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(data) => data === null} empty={<UnknownCourse />}>
        {(data) => (data ? <CourseDetailContent detail={data} /> : null)}
      </AsyncContent>
    </Page>
  )
}
