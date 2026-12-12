import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Stack } from '../../components/Layout/Blocks'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton, TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useDashboard } from '../../hooks/useDashboard'
import { useI18n } from '../../i18n/useI18n'
import { COMPANY_SCOPE } from '../../lib/dashboardScope'
import type { DashboardData, DashboardScope } from '../../services/types/training-ops'
import { DashboardCharts } from './dashboard/DashboardCharts'
import { DashboardFilter } from './dashboard/DashboardFilter'
import { DashboardHeadline } from './dashboard/DashboardHeadline'
import { DashboardPanels } from './dashboard/DashboardPanels'
import { DashboardPeople } from './dashboard/DashboardPeople'
import { useDashboardPeople } from './dashboard/useDashboardPeople'
import type { DashboardPanel } from './dashboard/DashboardPanels'
import { DashboardTiles } from './dashboard/DashboardTiles'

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

export default function Dashboard() {
  const { t } = useI18n()
  const [scope, setScope] = useState<DashboardScope>(COMPANY_SCOPE)
  const dashboard = useDashboard(scope)
  return (
    <Page title={t('Lighthouse · Dashboard')} width="wide">
      <AsyncContent resource={dashboard} skeleton={<DashboardSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <DashboardContent data={data} scope={scope} onScope={setScope} />}
      </AsyncContent>
    </Page>
  )
}
