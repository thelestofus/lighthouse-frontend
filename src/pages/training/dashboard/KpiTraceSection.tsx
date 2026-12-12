import { AsyncContent } from '../../../components/Async/AsyncContent'
import { Lines } from '../../../components/Layout/Blocks'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { useKpiTrace } from '../../../hooks/useKpiTrace'
import type { TraceScope } from '../../../lib/dashboardScope'
import { useI18n } from '../../../i18n/useI18n'
import type { DateRange, KpiTrace, TraceRecord } from '../../../services/types/training-ops'
import styles from './Dashboard.module.css'

function RecordRow({ record }: { record: TraceRecord }) {
  const { t, fmt } = useI18n()
  const heading = [record.courseId, record.date ? fmt.date(record.date) : null, t(record.status)].filter(Boolean).join(' · ')
  return (
    <li className={styles.traceRow}>
      <div>{`${heading} · ${record.hours === null ? t('Hours missing') : fmt.duration(record.hours)}`}</div>
      {record.inNumerator !== null && <div className={styles.traceSource}>{record.inNumerator ? t('Counts in the numerator') : t('Does not count in the numerator')}</div>}
      {record.sources.map((source) => (
        <div key={`${source.fileName}:${source.rowNumber}`} className={styles.traceSource}>
          {t('{0}, row {1}', source.fileName, fmt.plain(source.rowNumber))}
        </div>
      ))}
    </li>
  )
}

function TraceBody({ trace }: { trace: KpiTrace }) {
  const { t, fmt } = useI18n()
  const totals =
    trace.numerator !== null && trace.denominator !== null
      ? [
          { label: t('Numerator'), value: fmt.integer(trace.numerator) },
          { label: t('Denominator'), value: fmt.integer(trace.denominator) },
        ]
      : []
  return (
    <div className={styles.trace}>
      <div className={styles.traceTitle}>{t('Records behind this number')}</div>
      {totals.length > 0 && <Lines items={totals} />}
      {trace.numerator !== null && trace.denominator !== null && (
        <div className={styles.traceSource}>{t('{0} of {1} records count in the numerator', fmt.integer(trace.numerator), fmt.integer(trace.denominator))}</div>
      )}
      <ul className={styles.traceList}>
        {trace.records.map((record) => (
          <RecordRow key={record.id} record={record} />
        ))}
      </ul>
      <div className={styles.traceSource}>{t('Showing {0}–{1} of {2}', 1, trace.records.length, fmt.integer(trace.total))}</div>
    </div>
  )
}

export function KpiTraceSection({ kpi, scope, period = null }: { kpi: string; scope: TraceScope | null; period?: DateRange | null }) {
  const { t } = useI18n()
  const trace = useKpiTrace(kpi, scope, period)
  return (
    <AsyncContent
      resource={trace}
      skeleton={
        <Skeleton>
          <TableSkeleton />
        </Skeleton>
      }
      error={() => <div className={styles.traceSource}>{t('The records behind this number are not available.')}</div>}
    >
      {(data) => <TraceBody trace={data} />}
    </AsyncContent>
  )
}
