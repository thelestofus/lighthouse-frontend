import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { LearningProblemText } from '../../components/Async/LearningProblemText'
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
import { TabPanel, Tabs } from '../../components/Tabs/Tabs'
import { Toast } from '../../components/Toast/Toast'
import { useDocumentDownload } from '../../hooks/useDocumentDownload'
import { useEvidenceDownload } from '../../hooks/useEvidenceDownload'
import { useManagerActions } from '../../hooks/useManagerActions'
import { usePersonDetail } from '../../hooks/usePersonDetail'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import type { DirectReportDetail, ManagerActions, OutsideTeamNotice, PersonCertification, PersonDetailRecord } from '../../services/types/manager'
import { ActionModals } from './ActionModals'
import type { ActionKind } from './ActionModals'
import { EvidenceModal } from './EvidenceModal'
import { PersonReminderModal } from './PersonReminderModal'
import { translateExplanation, translateSource } from './obligationText'
import { timeToFinish } from './managerText'
import { Certifications, ObligationsTable, PlatformAccessFacts, Recommendations, RecoveryPlan, RequestCard } from './PersonSections'
import styles from './PersonDetail.module.css'

type Panel = 'plan' | 'obl'
type PersonTab = 'mandatory' | 'certifications' | 'requests' | 'recommendations'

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
        <div>{translateExplanation(item.explanation, t)}</div>
      </div>
      <div>
        <div className={styles.label}>{t('Source')}</div>
        <div>{translateSource(item.source, t)}</div>
      </div>
      <p className={styles.small}>{t('Reference date {0}', reference)}</p>
    </div>
  )
}

function Panels({ view, record, panel, pick, close }: { view: DirectReportDetail; record: PersonDetailRecord; panel: Panel | null; pick: string; close: () => void }) {
  const { t, fmt } = useI18n()
  const reference = fmt.date(view.referenceDate)
  const ranked = record.recoveryPlan.filter((step) => step.rank !== null)
  const missing = record.recoveryPlan.find((step) => step.durationHours === null)
  const how = missing
    ? t('Sum of the catalogue duration of the three shortest overdue trainings. {0} has no duration and is not counted.', missing.title)
    : t('Sum of the catalogue duration of the three courses.')
  return (
    <Drawer open={panel !== null} onClose={close} title={panel === 'obl' ? t('Where this deadline comes from') : t('Where this comes from')}>
      {panel === 'plan' && (
        <EvidencePanel
          big={fmt.hours(record.headline.shortestThreeHours)}
          how={how}
          extra={<Lines items={ranked.map((step) => ({ label: step.title, value: <span className={styles.planDuration}>{fmt.hours(step.durationHours ?? 0)}</span> }))} />}
          source={[t('Training_Catalogue.csv, {0}, {1} and {2}', ...ranked.map((step) => step.courseId)), t('Reference date {0}', reference)]}
        />
      )}
      {panel === 'obl' && <ObligationPanel record={record} id={pick} reference={reference} />}
    </Drawer>
  )
}

function Headline({ record, onOpenPlan }: { record: PersonDetailRecord; onOpenPlan: () => void }) {
  const { t, fmt } = useI18n()
  const { overdue, dueSoon, shortestThree, shortestThreeHours } = record.headline
  if (shortestThree >= 3) {
    const text =
      dueSoon.count > 0
        ? t('{0} trainings overdue and {1} due in {2} days. The three shortest take', overdue, dueSoon.count, dueSoon.inDays)
        : t('{0} trainings overdue. The three shortest take', overdue)
    return (
      <>
        {`${text} `}
        <NumButton onClick={onOpenPlan}>{fmt.duration(shortestThreeHours)}</NumButton>
        {'.'}
      </>
    )
  }
  const overdueText = overdue === 0 ? `${t('Nothing overdue')}.` : overdue === 1 ? t('1 training overdue.') : t('{0} trainings overdue.', overdue)
  return dueSoon.count > 0 ? `${overdueText} ${t('{0} due in {1} days.', dueSoon.count, dueSoon.inDays)}` : overdueText
}

function Content({ view, record, actions }: { view: DirectReportDetail; record: PersonDetailRecord; actions: ManagerActions }) {
  const { t, fmt } = useI18n()
  const { person } = view
  const [panel, setPanel] = useState<Panel | null>(null)
  const [pick, setPick] = useState('o12')
  const [modal, setModal] = useState<ActionKind | null>(null)
  const [certificate, setCertificate] = useState<PersonCertification | null>(null)
  const [toast, setToast] = useState('')
  const [tab, setTab] = useState<PersonTab>('mandatory')
  const { download, notice } = useDocumentDownload()
  const evidence = useEvidenceDownload(download)
  const { headline } = record
  const liveReminder = dataSource() === 'api'
  const tabItems = [
    { key: 'mandatory', label: t('Mandatory'), count: record.obligations.length },
    { key: 'certifications', label: t('Certifications'), count: record.certifications.length },
    { key: 'requests', label: t('Requests'), count: record.request ? 1 : 0 },
    { key: 'recommendations', label: t('Recommendations'), count: record.recommendations.length },
  ]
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
        subtitle={<Headline record={record} onOpenPlan={() => setPanel('plan')} />}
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
          <div className={styles.tabbed}>
            <Tabs items={tabItems} active={tab} onSelect={(key) => setTab(key as PersonTab)} />
            <TabPanel>
              {tab === 'mandatory' && (
                <>
                  {record.recoveryPlan.length > 0 && (
                    <Section title={t('Overdue trainings, shortest first')}>
                      <RecoveryPlan steps={record.recoveryPlan} hours={headline.shortestThreeHours} ranked={headline.shortestThree} onOpenHours={() => setPanel('plan')} />
                    </Section>
                  )}
                  <Section
                    title={t('Mandatory trainings')}
                    note={t('{0} mandatory trainings: {1} completed, {2} overdue, {3} At Risk, {4} Compliant', record.obligations.length, counts('Completed'), counts('Non-Compliant'), counts('At Risk'), counts('Compliant'))}
                  >
                    {record.obligations.length === 0 ? (
                      <EmptyState title={t('Mandatory trainings')} text={t('{0} has no mandatory trainings in the demo data.', person.name)} />
                    ) : (
                      <ObligationsTable
                        rows={record.obligations}
                        name={person.name}
                        onOpen={(id) => {
                          setPick(id)
                          setPanel('obl')
                        }}
                      />
                    )}
                  </Section>
                </>
              )}
              {tab === 'certifications' && (
                <>
                  <Certifications
                    record={record}
                    name={person.name}
                    referenceDate={view.referenceDate}
                    onView={(index) => setCertificate(record.certifications[index] ?? null)}
                    onDownload={(item) => void evidence.download(item.id, item.document.fileName)}
                  />
                  {evidence.problem && <LearningProblemText problem={evidence.problem} subject="evidence" />}
                </>
              )}
              {tab === 'requests' && (
                <>
                  {record.request ? <RequestCard request={record.request} /> : <EmptyState title={t('No requests yet')} text={t('{0} has not sent any training request.', person.name)} />}
                  <div>
                    <ButtonLink to={paths.manager.approvals} kind="out" size="sm">
                      {t('Open approvals')}
                    </ButtonLink>
                  </div>
                </>
              )}
              {tab === 'recommendations' && <Recommendations name={person.name} items={record.recommendations} onRecommend={() => setModal('rec')} />}
            </TabPanel>
          </div>
        }
        side={
          <>
            <SideCard title={t('Details')}>
              <Facts
                items={[
                  { label: t('Business unit'), value: person.businessUnit ?? t('missing') },
                  { label: t('Team'), value: record.profile.team ?? t('missing') },
                  { label: t('Employee type'), value: t(person.employeeType) },
                  { label: t('Job title'), value: person.jobTitle },
                  { label: t('Entry date'), value: record.profile.entryDate ? fmt.date(record.profile.entryDate) : t('missing') },
                  { label: t('Manager'), value: record.profile.manager },
                ]}
              />
            </SideCard>
            <SideCard title={t('Platform access')}>
              <PlatformAccessFacts access={record.platformAccess} name={person.name} note={record.platformNote} />
            </SideCard>
          </>
        }
      />
      <Panels view={view} record={record} panel={panel} pick={pick} close={() => setPanel(null)} />
      <ActionModals kind={liveReminder && modal === 'remind' ? null : modal} targets={[{ id: person.id, name: person.name, time: '' }]} showTargets={false} actions={actions} message={message} onClose={() => setModal(null)} onDone={done} />
      {liveReminder && (
        <PersonReminderModal
          open={modal === 'remind'}
          person={{ personId: person.id, name: person.name }}
          obligations={record.obligations}
          referenceDate={view.referenceDate}
          message={message}
          onClose={() => setModal(null)}
          onDone={done}
        />
      )}
      <EvidenceModal
        document={certificate?.document ?? null}
        note={certificate ? (certificate.state === 'Pending' ? t('Pending validation by Training. Evidence reference {0}.', certificate.document.evidenceRef) : null) : undefined}
        onDownload={(fileName) => (certificate ? void evidence.download(certificate.id, fileName) : download(fileName))}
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
