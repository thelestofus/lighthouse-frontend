import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { PageHeaderSkeleton, TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { Tabs } from '../../components/Tabs/Tabs'
import { useDashboard } from '../../hooks/useDashboard'
import { useI18n } from '../../i18n/useI18n'
import { COMPANY_SCOPE } from '../../lib/dashboardScope'
import type { ReportId } from '../../services/types/analytics'
import type { DashboardData, DashboardScope } from '../../services/types/training-ops'
import { DashboardCharts } from './dashboard/DashboardCharts'
import { DashboardFilter } from './dashboard/DashboardFilter'
import { DashboardHeadline } from './dashboard/DashboardHeadline'
import { DashboardPanels } from './dashboard/DashboardPanels'
import { DashboardPeople } from './dashboard/DashboardPeople'
import { useDashboardPeople } from './dashboard/useDashboardPeople'
import type { DashboardPanel } from './dashboard/DashboardPanels'
import { DashboardTiles } from './dashboard/DashboardTiles'

type DashboardTab = 'overview' | 'analytics'

const REPORTS: readonly ReportId[] = ['compliance_overview', 'learning_activity']

function DashboardSkeleton() {
  return (
    <Skeleton>
      <Stack gap={36}>
        <PageHeaderSkeleton />
        <TablePageSkeleton />
      </Stack>
    </Skeleton>
  )
}

function DashboardContent({ data, scope, onScope }: { data: DashboardData; scope: DashboardScope; onScope: (scope: DashboardScope) => void }) {
  const [panel, setPanel] = useState<DashboardPanel | null>(null)
  const people = useDashboardPeople(scope, data.businessUnits)
  const current = data.scope
  return (
    <>
      <Stack gap={36}>
        <DashboardFilter data={data} scope={scope} onScope={onScope} />
        <DashboardHeadline headline={current.headline} scope={scope} onSelect={people.available ? people.show : undefined} />
        <DashboardPeople people={people} />
        <DashboardTiles
          kpis={current.kpis}
          status={current.status}
          onOpen={(key) => {
            const kpi = current.kpis.find((item) => item.key === key)
            if (kpi) setPanel({ kind: 'kpi', kpi })
          }}
        />
        <DashboardCharts rows={data.businessUnits} scope={scope} />
      </Stack>
      <DashboardPanels panel={panel} scope={scope} interval={data.interval} referenceDate={data.referenceDate} onClose={() => setPanel(null)} />
    </>
  )
}

function DashboardOverview({ scope, onScope }: { scope: DashboardScope; onScope: (scope: DashboardScope) => void }) {
  const dashboard = useDashboard(scope)
  return (
    <AsyncContent resource={dashboard} skeleton={<DashboardSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
      {(data) => <DashboardContent data={data} scope={scope} onScope={onScope} />}
    </AsyncContent>
  )
}

export default function Dashboard() {
  const { t } = useI18n()
  const [tab, setTab] = useState<DashboardTab>('overview')
  const [scope, setScope] = useState<DashboardScope>(COMPANY_SCOPE)
  return (
    <Page title={t('Lighthouse · Dashboard')} width="wide">
      <Tabs items={[{ key: 'overview', label: t('Overview') }, { key: 'analytics', label: t('Analytics') }]} active={tab} onSelect={(key) => setTab(key === 'analytics' ? 'analytics' : 'overview')} />
      {tab === 'overview' ? (
        <DashboardOverview scope={scope} onScope={setScope} />
      ) : (
        <Stack gap={24}>
          <PageHeader title={t('Dashboard')} />
          <ReportsTab ids={REPORTS} />
        </Stack>
      )}
    </Page>
  )
}
