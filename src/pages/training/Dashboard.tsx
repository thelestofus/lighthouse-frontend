import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Stack } from '../../components/Layout/Blocks'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton, TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useDashboard } from '../../hooks/useDashboard'
import { useI18n } from '../../i18n/useI18n'
import type { DashboardData, DashboardScope } from '../../services/types/training-ops'
import { BusinessUnitTable } from './dashboard/BusinessUnitTable'
import { DashboardFilter } from './dashboard/DashboardFilter'
import { DashboardHeadline } from './dashboard/DashboardHeadline'
import { DashboardPanels } from './dashboard/DashboardPanels'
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

function DashboardContent({ data }: { data: DashboardData }) {
  const { t } = useI18n()
  const [scope, setScope] = useState<DashboardScope>('all')
  const [panel, setPanel] = useState<DashboardPanel | null>(null)
  const current = data.scopes[scope]
  return (
    <>
      <Stack gap={36}>
        <DashboardFilter data={data} scope={scope} onScope={setScope} />
        <DashboardHeadline headline={current.headline} scope={scope} />
        <DashboardTiles
          kpis={current.kpis}
          status={current.status}
          onOpen={(key) => {
            const kpi = current.kpis.find((item) => item.key === key)
            if (kpi) setPanel({ kind: 'kpi', kpi })
          }}
        />
        <Section title={t('Compliance by business unit')} note={t('Closest to compliant first: fewest hours per Non-Compliant person. Select a rate to see how it is calculated.')}>
          <BusinessUnitTable
            rows={data.businessUnits}
            scope={scope}
            onOpen={(name) => {
              const unit = data.businessUnits.find((row) => row.name === name)
              if (unit) setPanel({ kind: 'unit', unit })
            }}
          />
        </Section>
      </Stack>
      <DashboardPanels panel={panel} onClose={() => setPanel(null)} />
    </>
  )
}

export default function Dashboard() {
  const { t } = useI18n()
  const dashboard = useDashboard()
  return (
    <Page title={t('Lighthouse · Dashboard')} width="wide">
      <AsyncContent resource={dashboard} skeleton={<DashboardSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <DashboardContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
