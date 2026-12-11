import { useMemo } from 'react'
import { paths } from '../../app/paths'
import { ButtonLink } from '../../components/Button/Button'
import { CellLink, CellStrong, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import { textSortValue } from '../../lib/sort'
import type { EmployeeRequest } from '../../services/types/employee-records'

export function RequestsTable({ requests }: { requests: readonly EmployeeRequest[] }) {
  const { t, fmt } = useI18n()
  const columns: Column<EmployeeRequest>[] = useMemo(
    () => [
      { id: 'req', label: t('Request'), width: 11, sortValue: (row) => textSortValue(row.id), render: (row) => <CellLink to={paths.employee.request(row.id)}>{row.id}</CellLink> },
      { id: 'course', label: t('Course'), width: 37, sortValue: (row) => textSortValue(row.course), render: (row) => <CellLink to={paths.employee.request(row.id)}>{row.course}</CellLink> },
      { id: 'cost', label: t('Cost'), width: 10, align: 'right', sortValue: (row) => row.costEur, render: (row) => `${fmt.integer(row.costEur)} EUR` },
      { id: 'sent', label: t('Sent'), width: 13, sortValue: (row) => row.sentOn, render: (row) => fmt.date(row.sentOn) },
      {
        id: 'step',
        label: t('Current step'),
        width: 15,
        sortValue: (row) => textSortValue(row.currentStep),
        render: (row) => (
          <>
            <CellStrong>{t(row.currentStep)}</CellStrong>
            {row.afterApprover && <CellSub>{t('after {0}', row.afterApprover)}</CellSub>}
          </>
        ),
      },
      { id: 'status', label: t('Status'), width: 20, sortValue: (row) => textSortValue(row.state), render: (row) => <StateBadge state={row.state} label={t(row.statusLabel)} /> },
      {
        id: 'go',
        label: '',
        width: 10,
        align: 'right',
        sortable: false,
        render: (row) => (
          <ButtonLink kind="out" size="sm" to={paths.employee.request(row.id)}>
            {t('Open')}
          </ButtonLink>
        ),
      },
    ],
    [t, fmt],
  )
  const table = useTableState(requests, { columns })
  return <DataTable table={table} columns={columns} minWidth={760} caption={t('Your requests')} />
}
