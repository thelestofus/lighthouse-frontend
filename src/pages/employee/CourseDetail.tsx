import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button, buttonClass } from '../../components/Button/Button'
import { CourseCover } from '../../components/Cover/CourseCover'
import { Drawer } from '../../components/Drawer/Drawer'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Icon } from '../../components/Icon/Icon'
import { Facts, Grid, Lines, TwoColumns, VisuallyHidden } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useCourseBack } from '../../hooks/useCourseBack'
import { useCourseDetail } from '../../hooks/useCourseDetail'
import { useEnrolment } from '../../hooks/useEnrolment'
import type { Enrolment } from '../../hooks/useEnrolment'
import { useI18n } from '../../i18n/useI18n'
import { providerLabel } from '../../services/types/employee-records'
import type { CourseDetail as CourseDetailData, CoursePersonalRecord, Evidence } from '../../services/types/employee-records'
import { CourseEnrolModal } from './CourseEnrolModal'
import { CourseRequestModal } from './CourseRequestModal'
import { AboutSection, AccessCard, CatalogueAboutSection, CourseMeta, FactsCard, ObligationSection, ProgressSection, SimilarCard } from './CourseDetailParts'
import type { CoursePanel } from './CourseDetailParts'
import { enrolmentFailureText } from './enrolmentText'
import { formatFactValue } from './formatFact'
import { obligationLabel } from './catalogue/obligationLabel'
import styles from './CourseDetail.module.css'

function OpenButton({ detail }: { detail: CourseDetailData }) {
  const { t } = useI18n()
  const { externalUrl, provider, obligation } = detail.course
  if (!externalUrl) return null
  const label = obligation && obligation.state !== 'Completed' ? t('Access or enrol in {0}', providerLabel(provider)) : t('Open in {0}', providerLabel(provider))
  return (
    <a href={externalUrl} className={buttonClass({ kind: 'main' })} target="_blank" rel="noopener noreferrer">
      {label}
      <Icon name="external" strokeWidth={1.6} />
      <VisuallyHidden>{` ${t('(opens in a new tab)')}`}</VisuallyHidden>
    </a>
  )
}

function RequestButton({ onRequest }: { onRequest: () => void }) {
  const { t } = useI18n()
  return <Button onClick={onRequest}>{t('Request this course')}</Button>
}

function EnrolButton({ enrolment }: { enrolment: Enrolment }) {
  const { t } = useI18n()
  return (
    <Button onClick={enrolment.enrol} busy={enrolment.busy}>
      {t('Enrol in this course')}
    </Button>
  )
}

function Header({ detail, enrolment, onRequest }: { detail: CourseDetailData; enrolment: Enrolment; onRequest: () => void }) {
  const i18n = useI18n()
  const { t } = i18n
  const { course, record } = detail
  const provider = providerLabel(course.provider)
  let subtitle = provider
  if (record) subtitle = t('{0} · Mandatory, due in {1} days', provider, record.obligation.daysLeft)
  else if (course.obligation) subtitle = obligationLabel(course.obligation, i18n)
  return (
    <div className={styles.top}>
      <div className={styles.cover}>
        <CourseCover course={course} radius={12} />
      </div>
      <div className={styles.headline}>
        <PageHeader
          title={course.title}
          subtitle={subtitle}
          status={record?.obligation.status ?? course.obligation?.state ?? undefined}
          actions={
            <>
              {detail.requestable && <RequestButton onRequest={onRequest} />}
              {detail.enrolment === 'available' && <EnrolButton enrolment={enrolment} />}
              {detail.enrolment === 'enrolled' && <StateBadge state="Approved" label={t('Enrolled')} />}
              <OpenButton detail={detail} />
            </>
          }
        />
      </div>
    </div>
  )
}

function EvidenceView({ evidence }: { evidence: Evidence }) {
  const { t, fmt } = useI18n()
  const format = (value: Evidence['value']) => formatFactValue(value, { t, fmt })
  return (
    <EvidencePanel
      big={format(evidence.value)}
      how={t(evidence.how)}
      extra={<Lines items={evidence.lines.map((line) => ({ label: t(line.label), value: format(line.value) }))} />}
      source={evidence.sources.map((source) => t(source))}
    />
  )
}

function Panels({ record, panel, close }: { record: CoursePersonalRecord | null; panel: CoursePanel | null; close: () => void }) {
  const { t } = useI18n()
  return (
    <Drawer open={panel !== null && record !== null} onClose={close} title={t('Where this comes from')}>
      {record && panel === 'due' && <EvidenceView evidence={record.dueEvidence} />}
      {record && panel === 'progress' && <EvidenceView evidence={record.progressEvidence} />}
    </Drawer>
  )
}

function Personal({ detail, open }: { detail: CourseDetailData; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { record, course } = detail
  const obligation = course.obligation
  if (!record && obligation) {
    const items = []
    if (obligation.due) items.push({ label: t('Due date'), value: fmt.date(obligation.due) })
    if (obligation.trainingStatus) items.push({ label: t('Training status'), value: t(obligation.trainingStatus) })
    if (obligation.completedOn) items.push({ label: t('Completed on'), value: fmt.date(obligation.completedOn) })
    return (
      <Section title={t('Your obligation')}>
        <Facts items={items} />
        {!course.externalUrl && course.status === 'Active' && obligation.state !== 'Completed' && course.provider && (
          <p>{t('To access or enrol in this course, search for {0} in {1}.', course.providerContentId || course.title, providerLabel(course.provider))}</p>
        )}
      </Section>
    )
  }
  if (!record && detail.enrolment === 'enrolled') {
    return (
      <Section title={t('Your enrolment')}>
        <p>{t('It shows in My training as voluntary. Open it on {0} whenever you like.', providerLabel(course.provider))}</p>
      </Section>
    )
  }
  if (!record) return <NoRecord />
  return (
    <>
      <AboutSection record={record} course={course} />
      <ObligationSection record={record} open={open} />
      <ProgressSection record={record} course={course} open={open} />
    </>
  )
}

function NoRecord() {
  const { t } = useI18n()
  return <EmptyState title={t('Nothing recorded for you')} text={t('Lighthouse has no assignment or progress for you on this course.')} />
}

interface ContentProps {
  detail: CourseDetailData
  open: (panel: CoursePanel) => void
  enrolled: ReadonlySet<string>
  enrol: (id: string) => void
  enrolment: Enrolment
  onRequest: () => void
}

function Content({ detail, open, enrolled, enrol, enrolment, onRequest }: ContentProps) {
  const { t } = useI18n()
  const back = useCourseBack()
  const failure = enrolmentFailureText(enrolment.error, t)
  const { course, record, similar } = detail
  const side = (
    <>
      <FactsCard course={course} />
      {record && <AccessCard record={record} course={course} />}
    </>
  )
  return (
    <>
      <BackLink to={back.to}>{back.label}</BackLink>
      <Header detail={detail} enrolment={enrolment} onRequest={onRequest} />
      {failure && <p role="alert" className={styles.failure}>{failure}</p>}
      <TwoColumns
        main={
          <>
            {!record && <CatalogueAboutSection course={course} catalogueDescription={detail.catalogueDescription} />}
            <Personal detail={detail} open={open} />
          </>
        }
        side={side}
      />
      {similar.length > 0 && (
        <Section title={t('Similar courses')} note={t('Voluntary and free. Enrolling needs no approval and does not change your obligations.')}>
          <Grid min={240} gap={16}>
            {similar.map((item) => (
              <SimilarCard key={item.id} course={item} enrolled={enrolled.has(item.id)} onEnrol={() => enrol(item.id)} />
            ))}
          </Grid>
        </Section>
      )}
    </>
  )
}

function NotFound() {
  const { t } = useI18n()
  return <EmptyState title={t('Course not found')} text={t('No course in the catalogue has this ID.')} />
}

export default function CourseDetail() {
  const { t } = useI18n()
  const { courseId = '' } = useParams()
  const resource = useCourseDetail(courseId)
  const enrolment = useEnrolment(courseId, resource.reload)
  const [panel, setPanel] = useState<CoursePanel | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [enrolOpen, setEnrolOpen] = useState(false)
  const [enrolled, setEnrolled] = useState<ReadonlySet<string>>(new Set())
  const [done, setDone] = useState(false)
  const [requestOpen, setRequestOpen] = useState(false)

  const detail = resource.data
  const similar = detail?.similar ?? []
  const picked = similar.find((course) => course.id === (pick ?? similar[0]?.id))

  const startEnrol = (id: string) => {
    setPick(id)
    setDone(false)
    setEnrolOpen(true)
  }
  const confirm = () => {
    if (picked) setEnrolled(new Set([...enrolled, picked.id]))
    setDone(true)
  }

  return (
    <Page title={t('Lighthouse · {0}', detail?.course.title ?? courseId)} width="wide">
      <AsyncContent resource={resource} skeleton={<DetailPageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(data) => data === null} empty={<NotFound />}>
        {(data) => data && <Content detail={data} open={setPanel} enrolled={enrolled} enrol={startEnrol} enrolment={enrolment} onRequest={() => setRequestOpen(true)} />}
      </AsyncContent>
      <Panels record={detail?.record ?? null} panel={panel} close={() => setPanel(null)} />
      {detail?.requestable && <CourseRequestModal key={detail.course.id} course={detail.course} open={requestOpen} onClose={() => setRequestOpen(false)} onConflict={resource.reload} />}
      <CourseEnrolModal course={picked} done={done} open={enrolOpen} onClose={() => setEnrolOpen(false)} onConfirm={confirm} />
    </Page>
  )
}
