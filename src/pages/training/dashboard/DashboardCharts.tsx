import { paths } from '../../../app/paths'
import { ButtonLink } from '../../../components/Button/Button'
import { BarList } from '../../../components/Charts/BarList'
import { ChartCard } from '../../../components/Charts/ChartCard'
import { Grid, Stack } from '../../../components/Layout/Blocks'
import { Subheading } from '../../../components/Layout/Section'
import { useI18n } from '../../../i18n/useI18n'
import { byHours, byRate, unitTotals } from '../../../lib/businessUnits'
import type { BusinessUnitRow, DashboardScope } from '../../../services/types/training-ops'

export function DashboardCharts({ rows, scope }: { rows: readonly BusinessUnitRow[]; scope: DashboardScope }) {
  const { t, fmt } = useI18n()
  const totals = unitTotals(rows)
  const highlight = rows.find((row) => row.name.toLowerCase() === scope)?.id
  return (
    <Stack gap={16}>
      <Subheading title={t('Business units')} note={t('Select a business unit for its details.')} />
      <Grid min={300} gap={16}>
        <ChartCard title={t('Employees compliant by business unit')} note={t('Highest rate first. The dashed line is the rate of all business units together.')}>
          <BarList
            caption={t('Employees compliant by business unit')}
            labelHeader={t('Business unit')}
            valueLabel={t('Employees compliant')}
            highlight={highlight}
            items={byRate(rows).map((row) => ({ key: row.id, label: t(row.name), value: row.compliantRate ?? 0, display: fmt.percent(row.compliantRate ?? 0), href: paths.training.businessUnit(row.id) }))}
            reference={{ value: totals.rate, label: t('All business units: {0}', fmt.percent(totals.rate)) }}
          />
        </ChartCard>
        <ChartCard title={t('Hours to clear by business unit')} note={t('Most hours first. {0} in total.', `${fmt.integer(Math.round(totals.hours))} h`)}>
          <BarList
            caption={t('Hours to clear by business unit')}
            labelHeader={t('Business unit')}
            valueLabel={t('Hours to clear')}
            highlight={highlight}
            items={byHours(rows).map((row) => ({ key: row.id, label: t(row.name), value: row.hoursToClear ?? 0, display: `${fmt.integer(Math.round(row.hoursToClear ?? 0))} h`, href: paths.training.businessUnit(row.id) }))}
          />
        </ChartCard>
      </Grid>
      <div>
        <ButtonLink kind="out" to={paths.training.businessUnits}>
          {t('Open business units')}
        </ButtonLink>
      </div>
    </Stack>
  )
}
