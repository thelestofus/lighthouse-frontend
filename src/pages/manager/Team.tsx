import { useState } from 'react'
import { Link } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Tabs } from '../../components/Tabs/Tabs'
import { Toast } from '../../components/Toast/Toast'
import { useManagerActions } from '../../hooks/useManagerActions'
import { useTeam } from '../../hooks/useTeam'
import { useI18n } from '../../i18n/useI18n'
import type { ReportId } from '../../services/types/analytics'
import type { ManagerActions, Team as TeamData } from '../../services/types/manager'
import { ActionModals } from './ActionModals'
import type { ActionKind, ActionTarget } from './ActionModals'
import { timeToFinish } from './managerText'
import { TeamPanels } from './TeamPanels'
import type { TeamPanel } from './TeamPanels'
import { BulkBar, StateChips, TeamTable, useTeamTable } from './TeamTable'
import styles from './Team.module.css'

type TeamTab = 'reports' | 'analytics'

const REPORTS: readonly ReportId[] = ['team_overview', 'learning_activity']

function TeamContent({ team, actions }: { team: TeamData; actions: ManagerActions }) {
  const { t, fmt } = useI18n()
  const { table, columns } = useTeamTable(team)
  const [panel, setPanel] = useState<TeamPanel | null>(null)
  const [modal, setModal] = useState<ActionKind | null>(null)
  const [toast, setToast] = useState('')
  const [tab, setTab] = useState<TeamTab>('reports')
  const nonCompliant = team.stateCounts[0]?.count ?? 0

  const chosen = team.rows.filter((row) => table.isSelected(row.id))
  const targets: ActionTarget[] = chosen.map((row) => ({ id: row.id, name: row.name, time: timeToFinish(row, t, fmt) }))
  const done = (text: string) => {
    setModal(null)
    setToast(text)
    table.clearSelection()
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
      />
      <Stack gap={24}>
        <Tabs items={[{ key: 'reports', label: t('Direct reports') }, { key: 'analytics', label: t('Analytics') }]} active={tab} onSelect={(key) => setTab(key === 'analytics' ? 'analytics' : 'reports')} />
        {tab === 'analytics' ? (
          <ReportsTab ids={REPORTS} />
        ) : (
          <section aria-label={t('Direct reports')} className={styles.section}>
            <StateChips team={team} table={table} />
            <TeamTable team={team} table={table} columns={columns} />
            {table.selectedCount > 0 && !modal && (
              <BulkBar table={table} onRecommend={() => setModal('rec')} onAssign={() => setModal('assign')} />
            )}
            <div className={styles.elsewhere}>
              <Link to={paths.manager.person('outside')} className={styles.elsewhereLink}>
                {t('Looking for someone else?')}
              </Link>
            </div>
          </section>
        )}
      </Stack>
      <TeamPanels team={team} panel={panel} close={() => setPanel(null)} />
      <ActionModals kind={modal} targets={targets} showTargets actions={actions} onClose={() => setModal(null)} onDone={done} />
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
