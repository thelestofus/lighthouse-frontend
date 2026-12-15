import { AsyncContent } from '../Async/AsyncContent'
import { ErrorState } from '../Async/ErrorState'
import { PrintButton } from '../Button/PrintButton'
import { ChartGrid } from '../Charts/ChartGrid'
import { EmptyState } from '../EmptyState/EmptyState'
import { Grid, Stack } from '../Layout/Blocks'
import { Section } from '../Layout/Section'
import { Presentation } from '../Presentation/Presentation'
import { PeriodPresets } from '../Period/PeriodPresets'
import { Skeleton, SkeletonBar, SkeletonBox } from '../Skeleton/Skeleton'
import { useAnalyticsReports } from '../../hooks/useAnalyticsReports'
import { useI18n } from '../../i18n/useI18n'
import type { ReportPeriod } from '../../lib/reportPeriod'
import type { Report, ReportId } from '../../services/types/analytics'
import { useReportPeriod } from './useReportPeriod'
import styles from './ReportsTab.module.css'

const PERIODS: readonly (readonly [ReportPeriod, string])[] = [['all', 'All time'], ['year', 'Last 12 months'], ['quarter', 'Last 90 days']]

function ReportsSkeleton() {
  return (
    <Skeleton>
      <Stack gap={16}>
        <SkeletonBar size="title" width={40} />
        <SkeletonBar width={60} />
        <SkeletonBox height={120} />
        <Grid min={300} gap={16}>
          <SkeletonBox height={240} />
          <SkeletonBox height={240} />
        </Grid>
      </Stack>
    </Skeleton>
  )
}

function ReportNote({ report }: { report: Report }) {
  const { t, fmt } = useI18n()
  const date = report.dataAsOf ? t('Data as of {0}', fmt.date(report.dataAsOf)) : t('Data date not available')
  const period = report.from && report.to ? t('{0} to {1}', fmt.date(report.from), fmt.date(report.to)) : null
  return (
    <>
      {report.description && <p className={styles.line}>{t(report.description)}</p>}
      <p className={styles.line}>{period ? `${date} · ${period}` : date}</p>
    </>
  )
}

function ReportSection({ report }: { report: Report }) {
  const { t } = useI18n()
  return (
    <Section title={t(report.title)} note={<ReportNote report={report} />} actions={<Presentation report={report} />}>
      {report.charts.length === 0 ? <EmptyState title={t('No data for this period')} text={t('Try a longer period, or check again after the next data load.')} /> : <ChartGrid charts={report.charts} />}
    </Section>
  )
}

export function ReportsTab({ ids }: { ids: readonly ReportId[] }) {
  const { t } = useI18n()
  const period = useReportPeriod()
  const reports = useAnalyticsReports(ids, period.range)
  return (
    <div className={styles.tab}>
      <div className={styles.toolbar}>
        <PeriodPresets options={PERIODS.map(([key, label]) => ({ key, label: t(label) }))} value={period.period} onSelect={period.setPeriod} />
        <PrintButton kind="out" />
      </div>
      <AsyncContent
        resource={reports}
        skeleton={<ReportsSkeleton />}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(list) => list.length === 0}
        empty={<EmptyState title={t('These reports are not available')} text={t('They are not offered to your role, or they no longer exist.')} />}
      >
        {(list) => (
          <div className={styles.reports}>
            {list.map((report) => (
              <ReportSection key={report.id} report={report} />
            ))}
          </div>
        )}
      </AsyncContent>
    </div>
  )
}
