import { useMemo } from 'react'
import { paths } from '../../../app/paths'
import { CellLink, CellOpen, DataTable, useTableState } from '../../../components/DataTable'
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
        width: 26,
        sortValue: (row) => textSortValue(row.name),
        render: (row) => <CellLink to={paths.employee.certification(row.id)}>{row.name}</CellLink>,
      },
      { id: 'issuer', label: t('Issuer'), width: 15, sortValue: (row) => textSortValue(row.issuer), render: (row) => row.issuer },
      { id: 'obtained', label: t('Obtained'), width: 11, sortValue: (row) => row.obtainedOn, render: (row) => fmt.date(row.obtainedOn) },
      {
        id: 'expires',
        label: t('Expires'),
        width: 15,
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
        width: 16,
        sortValue: (row) => textSortValue(row.validationLabel),
        render: (row) => <StateBadge state={row.state} label={t(row.validationLabel)} />,
      },
      {
        id: 'evidence',
        label: t('Evidence'),
        width: 17,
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
  return <DataTable table={table} columns={columns} minWidth={820} caption={t('Your certificates')} rowTarget={(row) => ({ href: paths.employee.certification(row.id) })} />
}
