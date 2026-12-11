import { useEffect, useRef } from 'react'
import { CellStrong, DataTable, useTableState } from '../../../components/DataTable'
import type { Column } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import type { BusinessUnitRow, DashboardScope } from '../../../services/types/training-ops'
import { englishFormat } from './useEnglishFormat'
import styles from './Dashboard.module.css'

interface BusinessUnitTableProps {
  rows: readonly BusinessUnitRow[]
  scope: DashboardScope
  onOpen: (name: string) => void
}

export function BusinessUnitTable({ rows, scope, onOpen }: BusinessUnitTableProps) {
  const { t, fmt } = useI18n()
  const na = 'N/A'
  const columns: Column<BusinessUnitRow>[] = [
    { id: 'name', label: t('Business unit'), width: 26, sortValue: (r) => textSortValue(t(r.name)), render: (r) => <CellStrong>{t(r.name)}</CellStrong> },
    {
      id: 'rate',
      label: t('Employees compliant'),
      width: 26,
      sortValue: (r) => r.compliantRate,
      render: (r) => (
        <>
          <NumButton onClick={() => onOpen(r.name)}>{r.compliantRate === null ? na : englishFormat.percent(r.compliantRate)}</NumButton>{' '}
          <span className={styles.rate}>{t('{0} of {1}', fmt.integer(r.compliant), fmt.integer(r.determinable))}</span>
        </>
      ),
    },
    { id: 'people', label: t('Active people'), width: 14, align: 'right', numeric: true, sortValue: (r) => r.activePeople, render: (r) => fmt.integer(r.activePeople) },
    { id: 'hours', label: t('Hours to clear'), width: 16, align: 'right', numeric: true, sortValue: (r) => r.hoursToClear, render: (r) => (r.hoursToClear === null ? na : englishFormat.duration(r.hoursToClear)) },
    { id: 'perPerson', label: t('Per Non-Compliant person'), width: 18, align: 'right', numeric: true, sortValue: (r) => r.hoursPerNonCompliant, render: (r) => (r.hoursPerNonCompliant === null ? na : fmt.duration(r.hoursPerNonCompliant)) },
  ]
  const table = useTableState(rows, { columns, searchKeys: ['name'], sortKey: 'perPerson', pageSize: 16 })
  const first = useRef(true)
  const setQuery = useRef(table.setQuery)
  setQuery.current = table.setQuery
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setQuery.current(scope === 'cacib' ? 'CACIB' : '')
  }, [scope])
  return <DataTable table={table} columns={columns} minWidth={640} searchPlaceholder={t('Search a business unit')} />
}
