import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { LearningPaths } from '../learningPaths/LearningPaths'
import { LearningProblemText } from '../../components/Async/LearningProblemText'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button, ButtonLink } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Facts, SideCard, Stack, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Icon } from '../../components/Icon/Icon'
import { Page } from '../../components/Page/Page'
import { DetailSkeleton, PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { TabPanel, Tabs } from '../../components/Tabs/Tabs'
import { Toast } from '../../components/Toast/Toast'
import { useDocumentDownload } from '../../hooks/useDocumentDownload'
import { useEvidenceDownload } from '../../hooks/useEvidenceDownload'
import { useManagerActions } from '../../hooks/useManagerActions'
import { usePersonDetail } from '../../hooks/usePersonDetail'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import type { DirectReportDetail, ManagerActions, OutsideTeamNotice, PersonCertification, PersonDetailRecord, PersonRecommendation } from '../../services/types/manager'
import { ActionModals } from './ActionModals'
import type { ActionKind } from './ActionModals'
import { EvidenceModal } from './EvidenceModal'
import { CompliancePanels, PersonHeadline } from './PersonCompliancePanels'
import type { CompliancePanel } from './PersonCompliancePanels'
import { PersonReminderModal } from './PersonReminderModal'
import { timeToFinish } from './managerText'
import { Certifications, ObligationsTable, PlatformAccessFacts, Recommendations, RecoveryPlan, RequestCard } from './PersonSections'
import { RecommendedCourseDrawer } from './RecommendedCourseDrawer'
import styles from './PersonDetail.module.css'

type PersonTab = 'mandatory' | 'certifications' | 'requests' | 'recommendations' | 'paths'

function Outside({ notice }: { notice: OutsideTeamNotice }) {
  const { t } = useI18n()
  return (
    <>
      <BackLink to={paths.manager.team}>{t('My team')}</BackLink>
      <PageHeader title={t('Person not found or not in your team')} subtitle={t('You can see your {0} direct reports. To see anyone else, ask Training.', notice.directReports)} />
      <div className={styles.notice}>
        <Icon name="lock" size={22} strokeWidth={1.5} tone="muted" />
        <div>
          <div className={styles.muted}>{t('Not a direct report of {0}. Nothing about this person is shown, and the assistant gives the same answer.', notice.manager)}</div>
        </div>
      </div>
      <div>
        <ButtonLink to={paths.manager.team}>{t('Back to my team')}</ButtonLink>
      </div>
    </>
  )
}

function Content({ view, record, actions, onChanged }: { view: DirectReportDetail; record: PersonDetailRecord; actions: ManagerActions; onChanged: () => void }) {
  const { t, fmt } = useI18n()
  const { person } = view
  const [panel, setPanel] = useState<CompliancePanel | null>(null)
  const [pick, setPick] = useState('o12')
  const [modal, setModal] = useState<ActionKind | 'remind' | null>(null)
  const [certificate, setCertificate] = useState<PersonCertification | null>(null)
  const [toast, setToast] = useState('')
  const [course, setCourse] = useState<PersonRecommendation | null>(null)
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
    ...(dataSource() === 'api' ? [{ key: 'paths', label: t('Learning paths') }] : []),
  ]
  const counts = (state: string) => record.obligations.filter((item) => item.state === state).length
  const done = (text: string) => {
    setModal(null)
    setToast(text)
    onChanged()
  }
  return (
    <>
      <BackLink to={paths.manager.team}>{t('My team')}</BackLink>
      <PageHeader
        status={person.state}
        title={person.name}
        subtitle={<PersonHeadline record={record} onOpenPlan={() => setPanel('plan')} />}
        actions={
          <>
            <Button kind="out" onClick={() => setModal('rec')}>{t('Recommend')}</Button>
            <Button kind="out" onClick={() => setModal('assign')}>{t('Assign mandatory')}</Button>
            {liveReminder && <Button onClick={() => setModal('remind')}>{t('Remind')}</Button>}
          </>
        }
      />
      <TwoColumns
        main={
          <div className={styles.tabbed}>
            <Tabs items={tabItems} active={tab} onSelect={(key) => setTab(key as PersonTab)} />
            <TabPanel>
              {tab === 'paths' && <LearningPaths key={person.id} person={person} />}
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
                <Stack gap={16}>
                  <Certifications
                    record={record}
                    name={person.name}
                    referenceDate={view.referenceDate}
                    onView={(index) => setCertificate(record.certifications[index] ?? null)}
                    onDownload={(item) => void evidence.download(item.id, item.document.fileName)}
                  />
                  {evidence.problem && <LearningProblemText problem={evidence.problem} subject="evidence" />}
                </Stack>
              )}
              {tab === 'requests' && (
                <Stack gap={16}>
                  {record.request ? <RequestCard request={record.request} /> : <EmptyState title={t('No requests yet')} text={t('{0} has not sent any training request.', person.name)} />}
                  <div>
                    <ButtonLink to={paths.manager.approvals} kind="out" size="sm">
                      {t('Open approvals')}
                    </ButtonLink>
                  </div>
                </Stack>
              )}
              {tab === 'recommendations' && <Recommendations name={person.name} items={record.recommendations} onRecommend={() => setModal('rec')} onOpen={setCourse} />}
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
      <CompliancePanels record={record} referenceDate={view.referenceDate} panel={panel} pick={pick} close={() => setPanel(null)} />
      <ActionModals kind={modal === 'remind' ? null : modal} targets={[{ id: person.id, name: person.name, time: '' }]} showTargets={false} actions={actions} onClose={() => setModal(null)} onDone={done} />
      {liveReminder && (
        <PersonReminderModal
          open={modal === 'remind'}
          person={{ personId: person.id, name: person.name }}
          obligations={record.obligations}
          referenceDate={view.referenceDate}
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
      <RecommendedCourseDrawer recommendation={course} name={person.name} onClose={() => setCourse(null)} />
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
              {(loaded) => <Content view={view} record={record} actions={loaded} onChanged={person.reload} />}
            </AsyncContent>
          )
        }}
      </AsyncContent>
    </Page>
  )
}
