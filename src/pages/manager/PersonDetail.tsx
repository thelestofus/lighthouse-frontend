import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button, ButtonLink } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Facts, Lines, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Icon } from '../../components/Icon/Icon'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { DetailSkeleton, PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Toast } from '../../components/Toast/Toast'
import { useDocumentDownload } from '../../hooks/useDocumentDownload'
import { useManagerActions } from '../../hooks/useManagerActions'
import { usePersonDetail } from '../../hooks/usePersonDetail'
import { useI18n } from '../../i18n/useI18n'
import type { DirectReportDetail, ManagerActions, OutsideTeamNotice, PersonCertification, PersonDetailRecord } from '../../services/types/manager'
import { ActionModals } from './ActionModals'
import type { ActionKind } from './ActionModals'
import { EvidenceModal } from './EvidenceModal'
import { timeToFinish } from './managerText'
import { Certifications, ObligationsTable, PlatformAccessFacts, Recommendations, RecoveryPlan, RequestCard } from './PersonSections'
import styles from './PersonDetail.module.css'

type Panel = 'plan' | 'obl'

function Outside({ notice }: { notice: OutsideTeamNotice }) {
  const { t } = useI18n()
  return (
    <>
      <BackLink to={paths.manager.team}>{t('My team')}</BackLink>
      <PageHeader title={t('This person is not in your team')} subtitle={t('You can see your {0} direct reports. To see anyone else, ask Training.', notice.directReports)} />
      <div className={styles.notice}>
        <Icon name="lock" size={22} strokeWidth={1.5} tone="muted" />
        <div>
          <div className={styles.noticeName}>{notice.personName}</div>
          <div className={styles.muted}>{t('Not a direct report of {0}. Nothing about this person is shown, and the assistant gives the same answer.', notice.manager)}</div>
        </div>
      </div>
      <div>
        <ButtonLink to={paths.manager.team}>{t('Back to my team')}</ButtonLink>
      </div>
    </>
  )
}

function ObligationPanel({ record, id, reference }: { record: PersonDetailRecord; id: string; reference: string }) {
  const { t, fmt } = useI18n()
  const item = record.obligations.find((candidate) => candidate.id === id) ?? record.obligations[0]
  if (!item) return null
  return (
    <div className={styles.obligation}>
      <div className={styles.obligationTitle}>{item.title}</div>
      <div>
        <StateBadge state={item.state} />
      </div>
      <Lines
        items={[
          { label: t('Kind'), value: t(item.kind) },
          { label: t('Provider'), value: item.provider },
          { label: t('Duration'), value: item.durationHours === null ? t('missing') : fmt.duration(item.durationHours) },
          { label: t('Due'), value: fmt.date(item.dueDate) },
          { label: t('Deadline from'), value: t(item.deadlineOrigin) },
        ]}
      />
      <div>
        <div className={styles.label}>{t('How it is calculated')}</div>
        <div>{t(item.explanation)}</div>
      </div>
      <div>
        <div className={styles.label}>{t('Source')}</div>
        <div>{t(item.source)}</div>
      </div>
      <p className={styles.small}>{t('Reference date {0}', reference)}</p>
    </div>
  )
}

function Panels({ view, record, panel, pick, close }: { view: DirectReportDetail; record: PersonDetailRecord; panel: Panel | null; pick: string; close: () => void }) {
  const { t, fmt } = useI18n()
  const reference = fmt.date(view.referenceDate)
  const firstThree = record.recoveryPlan.filter((step) => step.rank !== null)
  const missing = record.recoveryPlan.find((step) => step.durationHours === null)
  return (
    <Drawer open={panel !== null} onClose={close} title={panel === 'obl' ? t('Where this deadline comes from') : t('Where this comes from')}>
      {panel === 'plan' && (
        <EvidencePanel
          big={fmt.hours(record.headline.shortestThreeHours)}
          how={t('Sum of the catalogue duration of the three shortest overdue trainings. {0} has no duration and is not counted.', missing?.title ?? '')}
          extra={<Lines items={firstThree.map((step) => ({ label: step.title, value: <span className={styles.planDuration}>{fmt.hours(step.durationHours ?? 0)}</span> }))} />}
          source={[t('Training_Catalogue.csv, C00012, C00010 and C00013'), t('Reference date {0}', reference)]}
        />
      )}
      {panel === 'obl' && <ObligationPanel record={record} id={pick} reference={reference} />}
    </Drawer>
  )
}

function Content({ view, record, actions }: { view: DirectReportDetail; record: PersonDetailRecord; actions: ManagerActions }) {
  const { t, fmt } = useI18n()
  const { person } = view
  const [panel, setPanel] = useState<Panel | null>(null)
  const [pick, setPick] = useState('o12')
  const [modal, setModal] = useState<ActionKind | null>(null)
  const [certificate, setCertificate] = useState<PersonCertification | null>(null)
  const [toast, setToast] = useState('')
  const { download, notice } = useDocumentDownload()
  const { headline } = record
  const counts = (state: string) => record.obligations.filter((item) => item.state === state).length
  const first = record.recoveryPlan.filter((step) => step.rank !== null).map((step) => step.title)
  const message = t(
    'You have {0} overdue trainings. Start with {1}, {2} and {3}: {4} in total.',
    headline.overdue,
    first[0] ?? '',
    first[1] ?? '',
    first[2] ?? '',
    fmt.duration(headline.shortestThreeHours),
  )
  const done = (text: string) => {
    setModal(null)
    setToast(text)
  }
  return (
    <>
      <BackLink to={paths.manager.team}>{t('My team')}</BackLink>
      <PageHeader
        status={person.state}
        title={person.name}
        subtitle={
          <>
            {`${t('{0} trainings overdue and {1} due in {2} days. The three shortest take', headline.overdue, headline.dueSoon.count, headline.dueSoon.inDays)} `}
            <NumButton onClick={() => setPanel('plan')}>{fmt.duration(headline.shortestThreeHours)}</NumButton>
            {'.'}
          </>
        }
        actions={
          <>
            <Button kind="out" onClick={() => setModal('rec')}>{t('Recommend')}</Button>
            <Button kind="out" onClick={() => setModal('assign')}>{t('Assign mandatory')}</Button>
            <Button onClick={() => setModal('remind')}>{t('Remind')}</Button>
          </>
        }
      />
      <TwoColumns
        main={
          <>
            <Section title={t('Fastest way back')} note={t('Shortest overdue trainings first')}>
              <RecoveryPlan steps={record.recoveryPlan} hours={headline.shortestThreeHours} onOpenHours={() => setPanel('plan')} />
            </Section>
            <Section
              title={t('Obligations')}
              note={t('{0} obligations: {1} completed, {2} overdue, {3} At Risk, {4} Compliant', record.obligations.length, counts('Completed'), counts('Non-Compliant'), counts('At Risk'), counts('Compliant'))}
            >
              <ObligationsTable
                rows={record.obligations}
                name={person.name}
                onOpen={(id) => {
                  setPick(id)
                  setPanel('obl')
                }}
              />
            </Section>
            <Section title={t('Certifications')}>
              <Certifications record={record} onView={(index) => setCertificate(record.certifications[index] ?? null)} onDownload={download} />
            </Section>
            <Section title={t('Recommendations')}>
              <Recommendations name={person.name} onRecommend={() => setModal('rec')} />
            </Section>
            <Section
              title={t('Requests')}
              actions={
                <ButtonLink to={paths.manager.approvals} kind="out" size="sm">
                  {t('Open approvals')}
                </ButtonLink>
              }
            >
              <RequestCard request={record.request} />
            </Section>
          </>
        }
        side={
          <>
            <SideCard title={t('Details')}>
              <Facts
                items={[
                  { label: t('Business unit'), value: person.businessUnit ?? t('missing') },
                  { label: t('Team'), value: record.profile.team },
                  { label: t('Employee type'), value: t(person.employeeType) },
                  { label: t('Job title'), value: person.jobTitle },
                  { label: t('Entry date'), value: fmt.date(record.profile.entryDate) },
                  { label: t('Manager'), value: record.profile.manager },
                ]}
              />
            </SideCard>
            <SideCard title={t('Platform access')}>
              <PlatformAccessFacts access={record.platformAccess} name={person.name} />
            </SideCard>
          </>
        }
      />
      <Panels view={view} record={record} panel={panel} pick={pick} close={() => setPanel(null)} />
      <ActionModals kind={modal} targets={[{ id: person.id, name: person.name, time: '' }]} showTargets={false} actions={actions} message={message} onClose={() => setModal(null)} onDone={done} />
      <EvidenceModal
        document={certificate?.document ?? null}
        note={certificate ? t('Pending validation by Training. Evidence reference {0}.', certificate.document.evidenceRef) : undefined}
        onDownload={download}
        onClose={() => setCertificate(null)}
      />
      {notice}
      <Toast open={toast !== ''} dismissible onClose={() => setToast('')}>
        {toast}
      </Toast>
    </>
  )
}

function Unknown({ view }: { view: DirectReportDetail }) {
  const { t, fmt } = useI18n()
  const { person } = view
  return (
    <>
      <BackLink to={paths.manager.team}>{t('My team')}</BackLink>
      <PageHeader status={person.state} title={person.name} />
      <TwoColumns
        main={<EmptyState title={t('Details')} text={t('Obligations, certificates and requests for this person are not in the demo data.')} />}
        side={
          <SideCard title={t('Details')}>
            <Facts
              items={[
                { label: t('Business unit'), value: person.businessUnit ?? t('missing') },
                { label: t('Employee type'), value: t(person.employeeType) },
                { label: t('Job title'), value: person.jobTitle },
                { label: t('Overdue'), value: person.overdueCount },
                { label: t('Time to finish'), value: timeToFinish(person, t, fmt) },
              ]}
            />
          </SideCard>
        }
      />
    </>
  )
}

function PersonSkeleton() {
  return (
    <Skeleton>
      <PageHeaderSkeleton />
      <DetailSkeleton />
    </Skeleton>
  )
}

export default function PersonDetail() {
  const { t } = useI18n()
  const { personId = '' } = useParams()
  const person = usePersonDetail(personId)
  const actions = useManagerActions()
  const title = person.data?.kind === 'direct-report' ? t('Lighthouse · {0}', person.data.person.name) : t('Lighthouse · Outside your team')
  return (
    <Page title={title} width="wide">
      <AsyncContent resource={person} skeleton={<PersonSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(view) => {
          if (view.kind === 'outside-team') return <Outside notice={view} />
          if (!view.detail) return <Unknown view={view} />
          const record = view.detail
          return (
            <AsyncContent resource={actions} skeleton={<PersonSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
              {(loaded) => <Content view={view} record={record} actions={loaded} />}
            </AsyncContent>
          )
        }}
      </AsyncContent>
    </Page>
  )
}
