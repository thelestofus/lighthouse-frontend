import { useRef, useState } from 'react'
import { unitsReference } from '../../lib/rate'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { BarList } from '../../components/Charts/BarList'
import { ChartCard } from '../../components/Charts/ChartCard'
import { SplitBar } from '../../components/Charts/SplitBar'
import { StatTile } from '../../components/Charts/StatTile'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Grid, Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { DetailSkeleton } from '../../components/Skeleton/Composed'
import { prefersReducedMotion } from '../../hooks/motion'
import { COMPANY_SCOPE } from '../../lib/dashboardScope'
import { useDashboard } from '../../hooks/useDashboard'
import { useUnitPeople } from '../../hooks/useUnitPeople'
import { useI18n } from '../../i18n/useI18n'
import type { BusinessUnitRow, DashboardData } from '../../services/types/training-ops'
import { byHoursPerPerson, byRate, unitTotals } from '../../lib/businessUnits'
import { CONFORMING, UNDETERMINED } from '../../lib/unitPeople'
import type { PeopleStateFilter } from '../../lib/unitPeople'
import { DashboardPanels } from './dashboard/DashboardPanels'
import type { DashboardPanel } from './dashboard/DashboardPanels'
import { PeopleSection } from './people/PeopleSection'
import { STATE_FILTER, usePeopleTable } from './people/usePeopleTable'

function Charts({ data, unit }: { data: DashboardData; unit: BusinessUnitRow }) {
  const { t, fmt } = useI18n()
  const totals = unitTotals(data.businessUnits)
  return (
    <Grid min={300} gap={16}>
      <ChartCard title={t('Employees compliant, compared with the other business units')} note={t('The dashed line is the rate of all business units together.')}>
        <BarList
          caption={t('Employees compliant, compared with the other business units')}
          labelHeader={t('Business unit')}
          valueLabel={t('Employees compliant')}
          highlight={unit.id}
          items={byRate(data.businessUnits).map((row) => ({ key: row.id, label: t(row.name), value: row.compliantRate ?? 0, display: fmt.percent(row.compliantRate ?? 0), href: paths.training.businessUnit(row.id) }))}
          reference={unitsReference(totals.rate, fmt, t)}
        />
      </ChartCard>
      <ChartCard title={t('Hours per Non-Compliant person, compared with the other business units')} note={t('Fewest hours first: the closest to compliant.')}>
        <BarList
          caption={t('Hours per Non-Compliant person, compared with the other business units')}
          labelHeader={t('Business unit')}
          valueLabel={t('Per Non-Compliant person')}
          highlight={unit.id}
          items={byHoursPerPerson(data.businessUnits).map((row) => ({ key: row.id, label: t(row.name), value: row.hoursPerNonCompliant ?? 0, display: fmt.duration(row.hoursPerNonCompliant ?? 0), href: paths.training.businessUnit(row.id) }))}
        />
      </ChartCard>
    </Grid>
  )
}

function Content({ data, unit }: { data: DashboardData; unit: BusinessUnitRow }) {
  const { t, fmt } = useI18n()
  const [panel, setPanel] = useState<DashboardPanel | null>(null)
  const people = useUnitPeople(unit.name)
  const peopleTable = usePeopleTable(people.data ?? [], { unitIdOf: () => unit.id, withUnit: false })
  const peopleRef = useRef<HTMLDivElement>(null)
  const na = t('N/A')
  const nonCompliant = unit.determinable - unit.compliant
  const unknown = unit.activePeople - unit.determinable
  const showPeople = (filter: PeopleStateFilter) => () => {
    peopleTable.table.setFilter(STATE_FILTER, filter)
    peopleRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }
  return (
    <>
      <Stack gap={32}>
        <BackLink to={paths.training.businessUnits}>{t('Business units')}</BackLink>
        <PageHeader title={t(unit.name)} subtitle={t('{0} active people. Reference date {1}.', fmt.integer(unit.activePeople), fmt.date(data.referenceDate))} />
        <Grid min={200} gap={16}>
          <StatTile
            label={t('Employees compliant')}
            value={unit.compliantRate === null ? na : <NumButton onClick={() => setPanel({ kind: 'unit', unit })}>{fmt.percent(unit.compliantRate)}</NumButton>}
            note={t('{0} of {1}', fmt.integer(unit.compliant), fmt.integer(unit.determinable))}
          />
          <StatTile label={t('Active people')} value={fmt.integer(unit.activePeople)} />
          <StatTile label={t('Hours to clear')} value={unit.hoursToClear === null ? na : `${fmt.integer(Math.round(unit.hoursToClear))} h`} />
          <StatTile label={t('Per Non-Compliant person')} value={unit.hoursPerNonCompliant === null ? na : fmt.duration(unit.hoursPerNonCompliant)} />
        </Grid>
        <ChartCard title={t('People by compliance')} note={t('{0} active people, {1} with a compliance state that can be determined.', fmt.integer(unit.activePeople), fmt.integer(unit.determinable))}>
          <SplitBar
            label={t('People by compliance')}
            parts={[
              { key: 'compliant', label: t('Employees compliant'), legend: <StateBadge state="Compliant" label={t('Employees compliant')} />, value: unit.compliant, display: fmt.integer(unit.compliant), tone: 'compliant', onSelect: showPeople(CONFORMING) },
              { key: 'nonCompliant', label: t('Non-Compliant'), legend: <StateBadge state="Non-Compliant" />, value: nonCompliant, display: fmt.integer(nonCompliant), tone: 'nonCompliant', onSelect: showPeople('Non-Compliant') },
              { key: 'unknown', label: t('Not determinable'), legend: <StateBadge state="Unresolved" label={t('Not determinable')} />, value: unknown, display: fmt.integer(unknown), tone: 'unknown', onSelect: showPeople(UNDETERMINED) },
            ]}
          />
        </ChartCard>
        <PeopleSection
          anchorRef={peopleRef}
          people={people}
          model={peopleTable}
          minWidth={720}
          caption={t('People of {0}', t(unit.name))}
          note={t('Active people of the business unit. Select a person for their mandatory trainings and where each deadline comes from.')}
          emptyText={t('No active people in this business unit.')}
        />
        <Charts data={data} unit={unit} />
      </Stack>
      <DashboardPanels panel={panel} scope={COMPANY_SCOPE} interval={data.interval} referenceDate={data.referenceDate} onClose={() => setPanel(null)} />
    </>
  )
}

function unitOf(units: readonly BusinessUnitRow[], unitId: string): BusinessUnitRow | undefined {
  return units.find((row) => row.id === unitId) ?? units.find((row) => row.name === unitId)
}

export default function BusinessUnitDetail() {
  const { t } = useI18n()
  const { unitId = '' } = useParams()
  const dashboard = useDashboard()
  const unit = dashboard.data ? unitOf(dashboard.data.businessUnits, unitId) : undefined
  return (
    <Page title={t('Lighthouse · {0}', unit ? t(unit.name) : t('Business units'))} width="wide">
      <AsyncContent resource={dashboard} skeleton={<DetailSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => {
          const found = unitOf(data.businessUnits, unitId)
          if (!found) {
            return (
              <Stack gap={24}>
                <BackLink to={paths.training.businessUnits}>{t('Business units')}</BackLink>
                <EmptyState title={t('Business unit not found')} text={t('This business unit is not in the data.')} />
              </Stack>
            )
          }
          return <Content data={data} unit={found} />
        }}
      </AsyncContent>
    </Page>
  )
}
