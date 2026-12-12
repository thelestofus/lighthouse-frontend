import { useMemo } from 'react'
import { paths } from '../../../app/paths'
import { CellLink, CellOpen, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column } from '../../../components/DataTable'
import { Icon } from '../../../components/Icon/Icon'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { textSortValue } from '../../../lib/sort'
import type { Certificate } from '../../../services/types/employee-records'
import styles from '../Certifications.module.css'

export function CertificationsTable({ certificates, onViewFile }: { certificates: readonly Certificate[]; onViewFile: (certificate: Certificate) => void }) {
  const { t, fmt } = useI18n()
  const columns: Column<Certificate>[] = useMemo(
    () => [
      {
        id: 'name',
        label: t('Certificate'),
        width: 22,
        sortValue: (row) => textSortValue(row.name),
        render: (row) => (
          <>
            <CellLink to={paths.employee.certification(row.id)}>{row.name}</CellLink>
            {row.renews && <CellSub>{t('Renews {0}', row.renews)}</CellSub>}
            {row.renewedBy && <CellSub>{t('Renewed by {0}', row.renewedBy)}</CellSub>}
          </>
        ),
      },
      { id: 'issuer', label: t('Issuer'), width: 13, sortValue: (row) => textSortValue(row.issuer), render: (row) => row.issuer },
      { id: 'obtained', label: t('Obtained'), width: 10, sortValue: (row) => row.obtainedOn, render: (row) => fmt.date(row.obtainedOn) },
      {
        id: 'expires',
        label: t('Expires'),
        width: 13,
        sortValue: (row) => row.expiresOn,
        render: (row) => (
          <>
            <div className={styles.expiryDate}>{fmt.date(row.expiresOn)}</div>
            {row.daysSinceExpiry !== null && <div className={styles.expiryNote}>{t('expired {0} days ago', row.daysSinceExpiry)}</div>}
          </>
        ),
      },
      {
        id: 'validation',
        label: t('Validation'),
        width: 14,
        sortValue: (row) => textSortValue(row.validationLabel),
        render: (row) => <StateBadge state={row.state} label={t(row.validationLabel)} />,
      },
      {
        id: 'request',
        label: t('Budget request'),
        width: 15,
        sortValue: (row) => textSortValue(row.request?.id ?? ''),
        render: (row) =>
          row.request ? (
            <>
              <CellLink to={paths.employee.request(row.request.id)}>{row.request.id}</CellLink>
              <CellSub>{row.request.stage ? t('{0} · {1}', t(row.request.stateLabel), t(row.request.stage)) : t(row.request.stateLabel)}</CellSub>
            </>
          ) : null,
      },
      {
        id: 'evidence',
        label: t('Evidence'),
        width: 13,
        sortable: false,
        render: (row) => (
          <CellOpen onClick={() => onViewFile(row)}>
            <span className={styles.fileLink}>
              <Icon name="file" strokeWidth={1.5} />
              {t('View file')}
            </span>
          </CellOpen>
        ),
      },
    ],
    [t, fmt, onViewFile],
  )
  const table = useTableState(certificates, { columns })
  return <DataTable table={table} columns={columns} minWidth={980} caption={t('Your certificates')} rowTarget={(row) => ({ href: paths.employee.certification(row.id) })} />
}
