import { paths } from '../../app/paths'
import { rateText, unitsReference } from '../../lib/rate'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BarList } from '../../components/Charts/BarList'
import { ChartCard } from '../../components/Charts/ChartCard'
import { StatTile } from '../../components/Charts/StatTile'
import { CellLink, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl } from '../../components/DataTable'
import { Grid, Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { useDashboard } from '../../hooks/useDashboard'
import { useI18n } from '../../i18n/useI18n'
import { textSortValue } from '../../lib/sort'
import type { BusinessUnitRow, DashboardData } from '../../services/types/training-ops'
import { byRate, rateBand, unitTotals } from '../../lib/businessUnits'

const SEARCH_KEYS = ['name'] as const

function UnitsTable({ rows }: { rows: readonly BusinessUnitRow[] }) {
  const { t, fmt } = useI18n()
  const na = t('N/A')
  const columns: Column<BusinessUnitRow>[] = [
    { id: 'name', label: t('Business unit'), width: 28, sortValue: (row) => textSortValue(row.name), render: (row) => <CellLink to={paths.training.businessUnit(row.id)}>{t(row.name)}</CellLink> },
    {
      id: 'rate',
      label: t('Employees compliant'),
      width: 22,
      sortValue: (row) => row.compliantRate,
      render: (row) => (
        <>
          {row.compliantRate === null ? na : fmt.percent(row.compliantRate)}
          <CellSub>{t('{0} of {1}', fmt.integer(row.compliant), fmt.integer(row.determinable))}</CellSub>
        </>
      ),
    },
    { id: 'people', label: t('Active people'), width: 14, align: 'right', numeric: true, sortValue: (row) => row.activePeople, render: (row) => fmt.integer(row.activePeople) },
    { id: 'hours', label: t('Hours to clear'), width: 16, align: 'right', numeric: true, sortValue: (row) => row.hoursToClear, render: (row) => (row.hoursToClear === null ? na : `${fmt.integer(Math.round(row.hoursToClear))} h`) },
    {
      id: 'perPerson',
      label: t('Per Non-Compliant person'),
      width: 20,
      align: 'right',
      numeric: true,
      sortValue: (row) => row.hoursPerNonCompliant,
      render: (row) => (row.hoursPerNonCompliant === null ? na : fmt.duration(row.hoursPerNonCompliant)),
    },
  ]
  const filters: FilterControl[] = [
    {
      id: 'band',
      label: t('Employees compliant'),
      allLabel: t('All rates'),
      minWidth: 210,
      options: [
        { value: 'none', label: t('Nobody compliant') },
        { value: 'under5', label: t('Under {0}', fmt.percent(5, 0)) },
        { value: 'from5', label: t('{0} or more', fmt.percent(5, 0)) },
        { value: 'unknown', label: t('Rate unknown') },
      ],
    },
  ]
  const table = useTableState(rows, { columns, searchKeys: SEARCH_KEYS, filters: [{ id: 'band', value: rateBand }], sortKey: 'rate', direction: -1, pageSize: 20 })
  return (
    <DataTable
      table={table}
      columns={columns}
      minWidth={720}
      caption={t('Compliance by business unit')}
      searchPlaceholder={t('Search a business unit')}
      filters={filters}
      rowTarget={(row) => ({ href: paths.training.businessUnit(row.id) })}
    />
  )
}

function Content({ data }: { data: DashboardData }) {
  const { t, fmt } = useI18n()
  const totals = unitTotals(data.businessUnits)
  return (
    <Stack gap={32}>
      <PageHeader
        title={t('Compliance by business unit')}
        subtitle={t('{0} business units and {1} active people on {2}. Select a business unit for its details.', totals.units, fmt.integer(totals.people), fmt.date(data.referenceDate))}
      />
      <Grid min={200} gap={16}>
        <StatTile label={t('Business units')} value={fmt.integer(totals.units)} />
        <StatTile label={t('Active people')} value={fmt.integer(totals.people)} />
        <StatTile label={t('Employees compliant')} value={rateText(totals.rate, fmt, t('N/A'))} note={t('{0} of {1}', fmt.integer(totals.compliant), fmt.integer(totals.determinable))} />
        <StatTile label={t('Hours to clear')} value={`${fmt.integer(Math.round(totals.hours))} h`} />
      </Grid>
      <ChartCard title={t('Employees compliant by business unit')} note={t('Highest rate first. The dashed line is the rate of all business units together.')}>
        <BarList
          caption={t('Employees compliant by business unit')}
          labelHeader={t('Business unit')}
          valueLabel={t('Employees compliant')}
          items={byRate(data.businessUnits).map((row) => ({ key: row.id, label: t(row.name), value: row.compliantRate ?? 0, display: fmt.percent(row.compliantRate ?? 0), href: paths.training.businessUnit(row.id) }))}
          reference={unitsReference(totals.rate, fmt, t)}
        />
      </ChartCard>
      <Section title={t('All business units')}>
        <UnitsTable rows={data.businessUnits} />
      </Section>
    </Stack>
  )
}

export default function BusinessUnits() {
  const { t } = useI18n()
  const dashboard = useDashboard()
  return (
    <Page title={t('Lighthouse · Business units')} width="wide">
      <AsyncContent resource={dashboard} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <Content data={data} />}
      </AsyncContent>
    </Page>
  )
}
