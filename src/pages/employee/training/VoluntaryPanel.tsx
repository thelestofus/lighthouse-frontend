import { paths } from '../../../app/paths'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column } from '../../../components/DataTable'
import { Tag } from '../../../components/Tag/Tag'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import type { VoluntaryEnrolment } from '../../../services/types/employee-learning'
import styles from './MyTraining.module.css'

const SEARCH_KEYS = ['title', 'provider'] as const

export function VoluntaryPanel({ rows }: { rows: readonly VoluntaryEnrolment[] }) {
  const { t, fmt } = useI18n()
  const columns: Column<VoluntaryEnrolment>[] = [
    {
      id: 'title',
      label: t('Training'),
      width: 48,
      render: (row) => (
        <>
          <CellLink to={paths.employee.course(row.courseId)}>{row.title}</CellLink>
          <CellSub>{row.provider}</CellSub>
        </>
      ),
      sortValue: (row) => textSortValue(row.title),
    },
    { id: 'enrolledOn', label: t('Enrolled on'), width: 18, render: (row) => fmt.date(row.enrolledOn), sortValue: (row) => row.enrolledOn },
    {
      id: 'duration',
      label: t('Duration'),
      width: 16,
      render: (row) => (row.durationHours === null ? <CellMuted>{t('missing')}</CellMuted> : fmt.duration(row.durationHours)),
      sortValue: (row) => row.durationHours,
    },
    { id: 'type', label: t('Type'), width: 18, render: () => <Tag>{t('Voluntary')}</Tag>, sortable: false },
  ]
  const table = useTableState(rows, { columns, searchKeys: SEARCH_KEYS, filters: [], sortKey: 'enrolledOn', direction: -1, pageSize: Math.max(rows.length, 1) })
  return (
    <div className={styles.stack12}>
      <h2 className={styles.pathListTitle}>{t('Voluntary enrolments')}</h2>
      <p className={styles.footnote}>{t('Free courses you joined yourself. They do not count for your compliance.')}</p>
      <DataTable table={table} columns={columns} caption={t('Voluntary enrolments')} searchPlaceholder={t('Search trainings')} />
    </div>
  )
}
