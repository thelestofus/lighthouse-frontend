import { useState } from 'react'
import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button, ButtonLink } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Drawer } from '../../components/Drawer/Drawer'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { PageHeaderSkeleton, TableSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { Toast } from '../../components/Toast/Toast'
import { useLearningAction } from '../../hooks/useLearningAction'
import { useMyTraining } from '../../hooks/useMyTraining'
import { useI18n } from '../../i18n/useI18n'
import { acceptRecommendations } from '../../services/recommendations'
import type { ReportId } from '../../services/types/analytics'
import type { MyTrainingView } from '../../services/types/employee-learning'
import { EvidenceBody } from './learning/EvidenceBody'
import { AccessPanel } from './training/AccessPanel'
import { CompletedPanel } from './training/CompletedPanel'
import { PathPanel } from './training/PathPanel'
import { RecommendedPanel } from './training/RecommendedPanel'
import { AcceptAllModal, AcceptOneModal } from './training/RecommendationModals'
import { TodoPanel } from './training/TodoPanel'
import { VoluntaryPanel } from './training/VoluntaryPanel'
import { TrainingTabs, tabFromRoute } from './training/TrainingTabs'
import styles from './training/MyTraining.module.css'

type Modals = 'one' | 'all' | null

const REPORTS: readonly ReportId[] = ['my_progress', 'certifications']

function MyTrainingSkeleton() {
  return (
    <Skeleton>
      <Stack gap={32}>
        <PageHeaderSkeleton />
        <TableSkeleton />
      </Stack>
    </Skeleton>
  )
}

function useRecommendationFlow(view: MyTrainingView) {
  const { t } = useI18n()
  const [accepted, setAccepted] = useState<string[]>(view.initial.acceptedRecommendations)
  const [modal, setModal] = useState<Modals>(null)
  const [pickId, setPickId] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const pending = view.recommendations.filter((row) => !accepted.includes(row.id))

  const action = useLearningAction(acceptRecommendations)

  const closeModal = () => {
    action.reset()
    setModal(null)
  }
  const accept = async (ids: string[], message: string) => {
    if (!(await action.submit(ids))) return
    setAccepted([...accepted, ...ids])
    setModal(null)
    setToast(message)
  }
  const confirmOne = () => accept([pickId], t('Recommendation accepted. Your compliance does not change.'))
  const confirmAll = () =>
    accept(
      pending.map((row) => row.id),
      pending.length === 1 ? t('1 recommendation accepted. Your compliance does not change.') : t('{0} recommendations accepted. Your compliance does not change.', pending.length),
    )
  const pick = (id: string) => {
    setPickId(id)
    action.reset()
    setModal('one')
  }
  return { accepted, modal, setModal, closeModal, busy: action.busy, problem: action.problem, pickId, pending, toast, setToast, confirmOne, confirmAll, pick }
}

function Intro({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className={styles.intro}>
      <p className={styles.introText}>{text}</p>
      {action}
    </div>
  )
}

function MyTrainingContent({ view }: { view: MyTrainingView }) {
  const { t } = useI18n()
  const route = useParams().tab
  const tab = tabFromRoute(route)
  const flow = useRecommendationFlow(view)
  const [panelId, setPanelId] = useState<string | null>(null)
  const [shownId, setShownId] = useState<string | null>(null)
  if (panelId && panelId !== shownId) setShownId(panelId)
  const evidence = view.evidence.find((item) => item.id === shownId)
  const { summary } = view
  const labels = { todo: t('Mandatory'), rec: t('Recommended'), vol: t('Voluntary enrolments'), path: t('Learning path'), done: t('Completed'), acc: t('Platform access') }

  return (
    <>
        <PageHeader
          title={t('My training')}
          subtitle={t('You have finished {0} of {1} trainings. {2} are overdue and {3} is due in {4} days.', summary.completed, summary.total, summary.overdue, summary.dueSoon, summary.dueSoonDays)}
          actions={
            <ButtonLink to={paths.employee.catalogue} kind="out">
              {t('Find a course')}
            </ButtonLink>
          }
        />
        <div className={styles.tabsAndPanel}>
          <TrainingTabs tabs={view.tabs} labels={labels} />
          <div className={styles.panel}>
            {tab === 'todo' && (
              <>
                <Intro text={t('Mandatory. Each one counts for your compliance.')} />
                <TodoPanel rows={view.todo} sort={view.initial.sorts.todo} pageSize={view.initial.pageSize} openEvidence={setPanelId} />
              </>
            )}
            {tab === 'rec' && (
              <>
                <Intro
                  text={t('Optional courses from your manager, {0}.', view.context.manager)}
                  action={
                    flow.pending.length > 0 && (
                      <Button kind="out" onClick={() => flow.setModal('all')}>
                        {t('Accept all')}
                      </Button>
                    )
                  }
                />
                {view.recommendations.length === 0 ? (
                  <EmptyState title={t('No recommendations yet')} text={t('Your manager has not recommended any course.')} />
                ) : (
                  <RecommendedPanel rows={view.recommendations} accepted={flow.accepted} manager={view.context.manager} referenceDate={view.context.referenceDate} onAccept={flow.pick} />
                )}
              </>
            )}
            {tab === 'vol' && (
              <>
                <Intro text={t('Free courses you joined yourself. They do not count for your compliance.')} />
                {view.voluntary.length === 0 ? (
                  <EmptyState title={t('No voluntary enrolments yet')} text={t('Free courses you enrol in from the catalogue appear here.')} />
                ) : (
                  <VoluntaryPanel rows={view.voluntary} pageSize={view.initial.pageSize} />
                )}
              </>
            )}
            {tab === 'path' && (
              <>
                <Intro text={t('Progress counts completed mandatory courses only.')} />
                {view.paths.length === 0 && <EmptyState title={t('No learning path')} text={t('No learning path is assigned to you.')} />}
                {view.paths.map((path) => (
                  <PathPanel key={path.id} path={path} openEvidence={setPanelId} />
                ))}
              </>
            )}
            {tab === 'done' && (
              <>
                <Intro text={t('Mandatory trainings you finished, with the IFCAM first completion date.')} />
                <CompletedPanel rows={view.completed} sort={view.initial.sorts.done} pageSize={view.initial.pageSize} openEvidence={setPanelId} />
              </>
            )}
            {tab === 'acc' && (
              <>
                <Intro text={t('Licence state and activity for each learning platform.')} />
                <AccessPanel rows={view.access} withoutLicence={view.openOnPlatformWithoutLicence} openEvidence={setPanelId} />
              </>
            )}
            {tab === 'progress' && <ReportsTab ids={REPORTS} />}
          </div>
        </div>
      <Drawer open={panelId !== null} onClose={() => setPanelId(null)} title={evidence ? t(evidence.heading) : ''}>
        {evidence && <EvidenceBody evidence={evidence} />}
      </Drawer>
      <AcceptOneModal
        open={flow.modal === 'one'}
        pick={view.recommendations.find((row) => row.id === flow.pickId)}
        manager={view.context.manager}
        compulsory={view.todo.length}
        busy={flow.busy}
        problem={flow.problem}
        onClose={flow.closeModal}
        onConfirm={flow.confirmOne}
      />
      <AcceptAllModal open={flow.modal === 'all'} pending={flow.pending} manager={view.context.manager} compulsory={view.todo.length} busy={flow.busy} problem={flow.problem} onClose={flow.closeModal} onConfirm={flow.confirmAll} />
      <Toast open={flow.toast !== null} dismissible onClose={() => flow.setToast(null)} autoHideMs={6000}>
        {flow.toast}
      </Toast>
    </>
  )
}

export default function MyTraining() {
  const { t } = useI18n()
  const resource = useMyTraining()
  return (
    <Page title={t('Lighthouse · My training')} width="wide">
      <AsyncContent resource={resource} skeleton={<MyTrainingSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(view) => <MyTrainingContent view={view} />}
      </AsyncContent>
    </Page>
  )
}
