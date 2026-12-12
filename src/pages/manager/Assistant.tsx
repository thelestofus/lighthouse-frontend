import { useState } from 'react'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { AIAnswer } from '../../components/Assistant/AIAnswer'
import { AskConversation } from '../../components/Assistant/AskConversation'
import type { AskTopic } from '../../components/Assistant/AskConversation'
import { Button } from '../../components/Button/Button'
import { Lines } from '../../components/Layout/Blocks'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Toast } from '../../components/Toast/Toast'
import { useManagerActions } from '../../hooks/useManagerActions'
import { dataSource } from '../../services/client'
import { useTeam } from '../../hooks/useTeam'
import { useI18n } from '../../i18n/useI18n'
import type { ManagerActions, Team } from '../../services/types/manager'
import { LiveAssistantPage } from '../assistant/LiveAssistantPage'
import { ActionModals } from './ActionModals'
import { ReminderProposal } from './ReminderProposal'
import { timeToFinish } from './managerText'
import { TeamPanels } from './TeamPanels'
import type { TeamPanel } from './TeamPanels'
import styles from './Team.module.css'

function useTopics(team: Team, open: (panel: TeamPanel) => void, remind: () => void): AskTopic[] {
  const { t, tr, fmt } = useI18n()
  const reference = fmt.date(team.referenceDate)
  const scope = t('Answering as Manager · {0} direct reports · reference date {1}', team.rows.length, reference)
  const sources = [t('Obligations of the direct reports on {0}', reference), t('Catalogue durations')]
  const people = team.fastest.length
  const noDuration = team.rows.find((row) => row.id === team.summary.weekAnswer.noDurationPersonId)
  const nonCompliant = team.stateCounts[0]?.count ?? 0
  const mostOverdue = team.rows
    .filter((row) => row.overdueCount > 0)
    .sort((a, b) => b.overdueCount - a.overdueCount || a.name.localeCompare(b.name))
    .slice(0, 5)
  const week = [
    <>
      <NumButton onClick={() => open('eight')}>{t('{0} people', people)}</NumButton>
      {` ${t('can be compliant with less than 2 hours each. Four need only SI MOOC SECURITY - PASS, which takes 1 h 08 min.')}`}
    </>,
    ...(noDuration ? [t('{0} also has one course with no duration in the catalogue.', noDuration.name)] : []),
  ]
  return [
    {
      key: 'week',
      question: t('Which of my direct reports can be cleared this week?'),
      answer: (
        <AIAnswer
          paragraphs={week}
          blocks={
            <div className={styles.weekAction}>
              <b>{t('Remind these {0} people', people)}</b>
              <Button onClick={remind}>{t('Review and send')}</Button>
            </div>
          }
          trace={[...sources, t('Sorted by hours to clear')]}
          scope={scope}
        />
      ),
    },
    {
      key: 'hours',
      question: t('How many hours does my team need to be compliant?'),
      answer: (
        <AIAnswer
          paragraphs={[
            tr(
              'Your {0} Non-Compliant direct reports need {1} in total. {2} obligations have no duration and are not counted.',
              nonCompliant,
              <NumButton onClick={() => open('hours')}>{`${fmt.integer(Math.round(team.summary.totalOverdueHours))} h`}</NumButton>,
              team.summary.obligationsWithoutDuration,
            ),
          ]}
          trace={sources}
          scope={scope}
        />
      ),
    },
    {
      key: 'overdue',
      question: t('Who has the most overdue trainings?'),
      answer: (
        <AIAnswer
          paragraphs={[t('These {0} direct reports have the most overdue trainings.', mostOverdue.length)]}
          blocks={<Lines items={mostOverdue.map((row) => ({ label: <Link to={paths.manager.person(row.id)}>{row.name}</Link>, value: t('{0} overdue · {1}', row.overdueCount, timeToFinish(row, t, fmt)) }))} />}
          trace={sources}
          scope={scope}
        />
      ),
    },
  ]
}

function Content({ team, actions }: { team: Team; actions: ManagerActions }) {
  const { t, fmt } = useI18n()
  const [panel, setPanel] = useState<TeamPanel | null>(null)
  const [reminding, setReminding] = useState(false)
  const [toast, setToast] = useState('')
  const topics = useTopics(team, setPanel, () => setReminding(true))
  const scope = t('Answering as Manager · {0} direct reports · reference date {1}', team.rows.length, fmt.date(team.referenceDate))
  return (
    <>
      <AskConversation
        title={t('Ask about your team')}
        placeholder={t('Ask about your team')}
        topics={topics}
        fallback={<AIAnswer paragraphs={[t('I answer from the compliance data of your direct reports only. Try one of the suggested questions.')]} scope={scope} />}
      />
      <TeamPanels team={team} panel={panel} close={() => setPanel(null)} />
      <ActionModals
        kind={reminding ? 'remind' : null}
        targets={team.fastest.map((row) => ({ id: row.id, name: row.name, time: timeToFinish(row, t, fmt) }))}
        showTargets
        actions={actions}
        message={actions.teamReminderMessage}
        onClose={() => setReminding(false)}
        onDone={(text) => {
          setReminding(false)
          setToast(text)
        }}
      />
      <Toast open={toast !== ''} dismissible onClose={() => setToast('')}>
        {toast}
      </Toast>
    </>
  )
}

function FixtureAssistant() {
  const { t } = useI18n()
  const team = useTeam()
  const actions = useManagerActions()
  return (
    <Page title={t('Lighthouse · Assistant')}>
      <AsyncContent resource={team} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => (
          <AsyncContent resource={actions} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
            {(loaded) => <Content team={data} actions={loaded} />}
          </AsyncContent>
        )}
      </AsyncContent>
    </Page>
  )
}

export default function Assistant() {
  const { t } = useI18n()
  if (dataSource() !== 'api') return <FixtureAssistant />
  return (
    <LiveAssistantPage
      title={t('Ask about your team')}
      placeholder={t('Ask about your team')}
      suggestions={[t('Who has the most overdue trainings?'), t('Remind who has a course due by Friday')]}
      proposal={(reply) => reply.reminder && <ReminderProposal key={reply.reminder.message} draft={reply.reminder} />}
    />
  )
}
