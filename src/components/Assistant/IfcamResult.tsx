import { useMemo } from 'react'
import { useSyncDownload } from '../../hooks/useSyncDownload'
import { useI18n } from '../../i18n/useI18n'
import type { I18n } from '../../i18n/context'
import { SyncProblemText } from '../../pages/training/sync/SyncProblemText'
import { exceptionText } from '../../services/sync-text'
import type { AnswerChart, IfcamSyncReport, SyncSnapshot } from '../../services/types/ask'
import { useSession } from '../../session/useSession'
import { Button } from '../Button/Button'
import { DataChart } from '../Charts/DataChart'
import { StatTile } from '../Charts/StatTile'
import { Icon } from '../Icon/Icon'
import { Grid, Stack } from '../Layout/Blocks'
import styles from './AnswerContent.module.css'

function comparison({ current, previous, historyComplete }: IfcamSyncReport, { t, fmt }: I18n): AnswerChart {
  const date = (run: SyncSnapshot) => fmt.date(run.createdAt) + ' ' + fmt.time(run.createdAt)
  const metrics = [
    ['added', t('Added')], ['removed', t('Removed')], ['modifiedRecords', t('Modified')],
    ['exceptions', t('Exceptions')], ['quarantined', t('Quarantined')],
  ] as const
  const x = t('IFCAM sync')
  const y = previous ? [t('Previous'), t('This run')] : [t('This run')]
  const context = previous ? t('Previous run on {0}', date(previous)) : historyComplete ? t('First run for this scenario') : t('IFCAM history unavailable')
  return {
    id: 'ifcam-' + current.id,
    type: 'bar',
    title: t('IFCAM sync') + ' · ' + date(current),
    note: context + ' · ' + t('Data as of {0}', fmt.date(current.referenceDate)),
    unit: 'count', x, y, series: null, columns: [x, ...y], truncated: false,
    rows: metrics.map(([key, label]) => previous ? [label, previous[key], current[key]] : [label, current[key]]),
  }
}

function Downloads({ id }: { id: string }) {
  const { t } = useI18n()
  const files = useSyncDownload(id)
  return (
    <>
      <div className={styles.tableActions}>
        <Button size="sm" disabled={files.busy} onClick={() => void files.download('directory')}>
          <Icon name="download" />{t('Directory CSV (28 columns)')}
        </Button>
        <Button size="sm" kind="out" disabled={files.busy} onClick={() => void files.download('changeReport')}>
          <Icon name="download" />{t('Change Report')} · CSV
        </Button>
      </div>
      {files.problem && <SyncProblemText problem={files.problem} subject="download" />}
    </>
  )
}

export function IfcamResult({ report }: { report: IfcamSyncReport }) {
  const { current } = useSession()
  const i18n = useI18n()
  const { t, fmt } = i18n
  const chart = useMemo(() => comparison(report, i18n), [report, i18n])
  if (current?.role !== 'Training') return null
  const exceptions = Object.entries(report.exceptionsByCode ?? {}).sort((a, b) => b[1] - a[1])
  const metrics = [
    ['kept', t('Kept')], ['fieldChanges', t('Field changes')], ['exceptions', t('Exceptions')], ['quarantined', t('Quarantined')],
  ] as const
  return (
    <Stack gap={12}>
      <Grid min={150} gap={12}>
        {metrics.map(([key, label]) => (
          <StatTile key={key} label={label} value={fmt.integer(report.current[key])}
            note={report.previous && t('Previous') + ' · ' + fmt.integer(report.previous[key])} />
        ))}
      </Grid>
      <DataChart chart={chart} />
      {exceptions.length > 0 && (
        <details className={styles.more}>
          <summary className={styles.moreSummary}>{t('Exceptions')} · {fmt.integer(report.current.exceptions)}</summary>
          <div className={styles.moreBody}>
            {exceptions.map(([code, count]) => {
              const { kind, outcome } = exceptionText(code)
              return <p key={code}><strong>{fmt.integer(count)} · {t(kind)}</strong> — {t(outcome)}</p>
            })}
          </div>
        </details>
      )}
      {report.exceptionsByCode === null && <span>{t('Exception details unavailable')}</span>}
      <Downloads key={report.current.id} id={report.current.id} />
    </Stack>
  )
}
