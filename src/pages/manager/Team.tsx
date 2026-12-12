import { useState } from 'react'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Toast } from '../../components/Toast/Toast'
import { useManagerActions } from '../../hooks/useManagerActions'
import { useTeam } from '../../hooks/useTeam'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import type { ManagerActions, Team as TeamData } from '../../services/types/manager'
import { ActionModals } from './ActionModals'
import type { ActionKind, ActionTarget } from './ActionModals'
import { timeToFinish } from './managerText'
import { TeamPanels } from './TeamPanels'
import type { TeamPanel } from './TeamPanels'
import { BulkBar, StateChips, TeamTable, useTeamTable } from './TeamTable'
import styles from './Team.module.css'

type Target = 'eight' | 'sel'

function TeamContent({ team, actions }: { team: TeamData; actions: ManagerActions }) {
  const { t, fmt } = useI18n()
  const { table, columns } = useTeamTable(team)
  const [panel, setPanel] = useState<TeamPanel | null>(null)
  const [modal, setModal] = useState<ActionKind | null>(null)
  const [target, setTarget] = useState<Target>('eight')
  const [toast, setToast] = useState('')
  const nonCompliant = team.stateCounts[0]?.count ?? 0
  const remindUnavailable = dataSource() === 'api'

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
        actions={<Button disabled={remindUnavailable} aria-describedby={remindUnavailable ? 'remind-unavailable' : undefined} onClick={() => openFor('remind', 'eight')}>{t('Remind the {0} fastest', team.fastest.length)}</Button>}
      />
      {remindUnavailable && (
        <p id="remind-unavailable" className={styles.unavailable}>
          {t('Reminders to several people are not available yet. Open a person to remind them.')}
        </p>
      )}
      <section aria-label={t('Direct reports')} className={styles.section}>
        <StateChips team={team} table={table} />
        <TeamTable team={team} table={table} columns={columns} />
        {table.selectedCount > 0 && !modal && (
          <BulkBar table={table} remindUnavailable={remindUnavailable} onRemind={() => openFor('remind', 'sel')} onRecommend={() => openFor('rec', 'sel')} onAssign={() => openFor('assign', 'sel')} />
        )}
        <div className={styles.elsewhere}>
          <Link to={paths.manager.person('outside')} className={styles.elsewhereLink}>
            {t('Looking for someone else?')}
          </Link>
        </div>
      </section>
      <TeamPanels team={team} panel={panel} close={() => setPanel(null)} />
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
