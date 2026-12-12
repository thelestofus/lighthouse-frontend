import { useMemo } from 'react'
import { paths } from '../../app/paths'
import { CellLink, CellStrong, CellSub, DataTable, useTableState } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { useI18n } from '../../i18n/useI18n'
import { textSortValue } from '../../lib/sort'
import type { EmployeeRequest } from '../../services/types/employee-records'

export function RequestsTable({ requests }: { requests: readonly EmployeeRequest[] }) {
  const { t, fmt } = useI18n()
  const columns: Column<EmployeeRequest>[] = useMemo(
    () => [
      { id: 'req', label: t('Request'), width: 11, sortValue: (row) => textSortValue(row.id), render: (row) => <CellLink to={paths.employee.request(row.id)}>{row.id}</CellLink> },
      { id: 'course', label: t('Course or certification'), width: 47, sortValue: (row) => textSortValue(row.course), render: (row) => <CellLink to={paths.employee.request(row.id)}><RequestSubject title={row.course} certification={row.certification} /></CellLink> },
      { id: 'cost', label: t('Cost'), width: 10, align: 'right', sortValue: (row) => row.costEur, render: (row) => `${fmt.integer(row.costEur)} EUR` },
      { id: 'sent', label: t('Sent'), width: 13, sortValue: (row) => row.sentOn, render: (row) => fmt.date(row.sentOn) },
      {
        id: 'step',
        label: t('Current step'),
        width: 15,
        sortValue: (row) => textSortValue(row.currentStep ?? ''),
        render: (row) => (
          <>
            {row.currentStep && <CellStrong>{t(row.currentStep)}</CellStrong>}
            {row.afterApprover && <CellSub>{t('after {0}', row.afterApprover)}</CellSub>}
          </>
        ),
      },
      { id: 'status', label: t('Status'), width: 20, sortValue: (row) => textSortValue(row.state), render: (row) => <StateBadge state={row.state} label={t(row.statusLabel)} /> },
    ],
    [t, fmt],
  )
  const table = useTableState(requests, { columns })
  return <DataTable table={table} columns={columns} minWidth={760} caption={t('Your requests')} rowTarget={(row) => ({ href: paths.employee.request(row.id) })} />
}
