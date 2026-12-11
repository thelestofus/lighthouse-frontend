import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { AIAnswer } from '../../components/Assistant/AIAnswer'
import { Composer } from '../../components/Assistant/Composer'
import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Lines } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Toast } from '../../components/Toast/Toast'
import { useManagerActions } from '../../hooks/useManagerActions'
import { useTeam } from '../../hooks/useTeam'
import { useI18n } from '../../i18n/useI18n'
import { createFormatter } from '../../lib/format'
import type { ManagerActions, Team as TeamData, TeamRow } from '../../services/types/manager'
import { ActionModals } from './ActionModals'
import type { ActionKind, ActionTarget } from './ActionModals'
import { timeToFinish } from './managerText'
import { BulkBar, StateChips, TeamTable, useTeamTable } from './TeamTable'
import styles from './Team.module.css'

type Panel = 'eight' | 'hours' | 'week'
type Target = 'eight' | 'sel'

const ENGLISH = createFormatter('en')

function Panels({ team, panel, open, close, onRemindEight }: { team: TeamData; panel: Panel | null; open: (panel: Panel) => void; close: () => void; onRemindEight: () => void }) {
  const { t, fmt } = useI18n()
  const { summary, fastest } = team
  const reference = fmt.date(team.referenceDate)
  const missing = (row: TeamRow) => (row.missingDurations > 0 ? t('{0} + 1 missing', fmt.hours(row.overdueHours)) : fmt.hours(row.overdueHours))
  const sources = [t('Obligations on {0}, direct reports of {1}', reference, team.manager), t('Training_Catalogue.csv, DurationHours')]
  const groupText = (group: (typeof summary.hoursGroups)[number]) => {
    if (group.kind === 'under') return t('under {0} h each', group.hours)
    if (group.kind === 'each') return t('{0} h each', ENGLISH.number(group.hours, 4))
    return t('{0} to {1} h each', ENGLISH.number(group.from, 4), ENGLISH.number(group.to, 4))
  }
  const peopleTotal = fastest.length
  const week = summary.weekAnswer
  const noDuration = team.rows.find((row) => row.id === week.noDurationPersonId)
  return (
    <Drawer open={panel !== null} onClose={close} title={panel === 'week' ? t('Who can be cleared this week?') : t('Where this comes from')}>
      {panel === 'eight' && (
        <EvidencePanel
          big={t('{0} people', peopleTotal)}
          how={t('Non-Compliant direct reports whose overdue trainings add up to less than {0} hours, using catalogue durations.', summary.fastestThresholdHours)}
          extra={<Lines items={fastest.map((row) => ({ label: row.name, value: <span className={styles.hoursLine}>{missing(row)}</span> }))} />}
          source={sources}
        />
      )}
      {panel === 'hours' && (
        <EvidencePanel
          big={fmt.hours(summary.totalOverdueHours)}
          how={t(
            'Sum of the catalogue duration of every overdue obligation of the {0} Non-Compliant direct reports. {1} obligations have no duration and are not counted.',
            team.stateCounts[0]?.count ?? 0,
            summary.obligationsWithoutDuration,
          )}
          extra={<Lines items={summary.hoursGroups.map((group) => ({ label: t('{0} people', group.people), value: <span className={styles.hoursLine}>{groupText(group)}</span> }))} />}
          source={sources}
        />
      )}
      {panel === 'week' && (
        <AIAnswer
          paragraphs={[
            <>
              <NumButton onClick={() => open('eight')}>{t('{0} people', peopleTotal)}</NumButton>
              {` ${t('can be compliant with less than 2 hours each. Four need only SI MOOC SECURITY - PASS, which takes 1 h 08 min.')}`}
            </>,
            noDuration ? t('{0} also has one course with no duration in the catalogue.', noDuration.name) : '',
          ]}
          blocks={
            <div className={styles.weekAction}>
              <b>{t('Remind these {0} people', peopleTotal)}</b>
              <Button onClick={onRemindEight}>{t('Review and send')}</Button>
            </div>
          }
          trace={[t('Obligations of the direct reports on {0}', reference), t('Catalogue durations'), t('Sorted by hours to clear')]}
          scope={t('Answering as Manager · {0} direct reports · reference date {1}', team.rows.length, reference)}
        />
      )}
    </Drawer>
  )
}

function TeamContent({ team, actions }: { team: TeamData; actions: ManagerActions }) {
  const { t, fmt } = useI18n()
  const { table, columns } = useTeamTable(team)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [modal, setModal] = useState<ActionKind | null>(null)
  const [target, setTarget] = useState<Target>('eight')
  const [toast, setToast] = useState('')
  const navigate = useNavigate()
  const nonCompliant = team.stateCounts[0]?.count ?? 0

  const chosen = target === 'eight' ? team.fastest : team.rows.filter((row) => table.isSelected(row.id))
  const targets: ActionTarget[] = chosen.map((row) => ({ id: row.id, name: row.name, time: timeToFinish(row, t, fmt) }))
  const openFor = (kind: ActionKind, who: Target) => {
    setTarget(who)
    setModal(kind)
  }
  const done = (text: string) => {
    setModal(null)
    setToast(text)
    if (target === 'sel') table.clearSelection()
  }

  return (
    <>
      <PageHeader
        title={t('My team')}
        subtitle={
          <>
            {`${t('{0} of {1} direct reports are Non-Compliant.', nonCompliant, team.rows.length)} `}
            <NumButton onClick={() => setPanel('eight')}>{fmt.integer(team.fastest.length)}</NumButton>
            {` ${t('can be compliant with less than 2 hours each, and the whole team needs')} `}
            <NumButton onClick={() => setPanel('hours')}>{`${fmt.integer(Math.round(team.summary.totalOverdueHours))} h`}</NumButton>
            {'.'}
          </>
        }
        actions={<Button onClick={() => openFor('remind', 'eight')}>{t('Remind the {0} fastest', team.fastest.length)}</Button>}
      />
      <section aria-label={t('Direct reports')} className={styles.section}>
        <StateChips team={team} table={table} />
        <TeamTable team={team} table={table} columns={columns} />
        {table.selectedCount > 0 && !modal && (
          <BulkBar table={table} onRemind={() => openFor('remind', 'sel')} onRecommend={() => openFor('rec', 'sel')} onAssign={() => openFor('assign', 'sel')} />
        )}
        <div className={styles.elsewhere}>
          <Link to={paths.manager.person('outside')} className={styles.elsewhereLink}>
            {t('Looking for someone else?')}
          </Link>
        </div>
      </section>
      <Composer
        placeholder={t('Ask about your team')}
        chips={[{ label: t('Which of my direct reports can be cleared this week?'), onSelect: () => setPanel('week') }]}
        onSubmit={() => navigate(paths.manager.team)}
      />
      <Panels team={team} panel={panel} open={setPanel} close={() => setPanel(null)} onRemindEight={() => { setPanel(null); openFor('remind', 'eight') }} />
      <ActionModals kind={modal} targets={targets} showTargets actions={actions} message={actions.teamReminderMessage} onClose={() => setModal(null)} onDone={done} />
      <Toast open={toast !== ''} dismissible onClose={() => setToast('')}>
        {toast}
      </Toast>
    </>
  )
}

export default function Team() {
  const { t } = useI18n()
  const team = useTeam()
  const actions = useManagerActions()
  return (
    <Page title={t('Lighthouse · My team')} width="wide">
      <AsyncContent resource={team} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => (
          <AsyncContent resource={actions} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
            {(loaded) => <TeamContent team={data} actions={loaded} />}
          </AsyncContent>
        )}
      </AsyncContent>
    </Page>
  )
}
