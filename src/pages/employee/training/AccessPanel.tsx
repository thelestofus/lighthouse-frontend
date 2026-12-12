import { CellMuted, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { distinctValues, toOptions } from '../../../lib/options'
import { textSortValue } from '../../../lib/sort'
import type { PlatformAccess } from '../../../services/types/employee-learning'
import { NoteBox } from '../learning/NoteBox'
import styles from './MyTraining.module.css'

type AccessRow = PlatformAccess & { id: string }

const SEARCH_KEYS = ['platform'] as const

interface AccessPanelProps {
  rows: readonly PlatformAccess[]
  withoutLicence: { platform: string; count: number }
  openEvidence: (evidenceId: string) => void
}

function MandatoryCell({ row }: { row: PlatformAccess }) {
  const { t } = useI18n()
  const { total, completed, open } = row.mandatory
  if (total === 0) return <CellMuted>{t('None')}</CellMuted>
  return (
    <>
      {total}
      <CellSub>{completed === 0 ? t('All open') : t('{0} completed, {1} open', completed, open)}</CellSub>
    </>
  )
}

function SeenCell({ row, openEvidence }: { row: PlatformAccess; openEvidence: (evidenceId: string) => void }) {
  const { t, fmt } = useI18n()
  if (row.activity) {
    const { records, lastActivityOn, hours } = row.activity
    return (
      <>
        {t('Yes · {0} records', records)}
        {lastActivityOn && <CellSub>{t('Last activity {0}', fmt.date(lastActivityOn))}</CellSub>}
        {hours !== null && <CellSub>{t('{0} observed', fmt.duration(hours))}</CellSub>}
        {row.licenceState === 'Unknown' && <CellSub>{t('Activity observed, access unknown')}</CellSub>}
      </>
    )
  }
  if (row.seenInExports === null) return <CellMuted>{t('missing')}</CellMuted>
  if (!row.seenInExports || row.recordsEvidenceId === null || row.records === null) return <>{t('No')}</>
  const recordsEvidenceId = row.recordsEvidenceId
  return (
    <>
      <NumButton onClick={() => openEvidence(recordsEvidenceId)}>{t('Yes · {0} records', row.records)}</NumButton>
      {row.lastAccess && <CellSub>{t('Last access {0}', fmt.date(row.lastAccess))}</CellSub>}
    </>
  )
}

function RenewalCell({ row, openEvidence }: { row: PlatformAccess; openEvidence: (evidenceId: string) => void }) {
  const { t, fmt } = useI18n()
  const licenceId = row.licenceEvidenceId
  if (!row.renewal || !licenceId) return <CellMuted>{t('missing')}</CellMuted>
  return <NumButton onClick={() => openEvidence(licenceId)}>{fmt.date(row.renewal)}</NumButton>
}

export function AccessPanel({ rows, withoutLicence, openEvidence }: AccessPanelProps) {
  const { t } = useI18n()
  const columns: Column<AccessRow>[] = [
    { id: 'platform', label: t('Platform'), width: 18, render: (row) => row.platform, sortValue: (row) => textSortValue(row.platform) },
    { id: 'licence', label: t('Licence'), width: 14, render: (row) => <StateBadge state={row.licenceState} />, sortValue: (row) => textSortValue(row.licenceState) },
    { id: 'renewal', label: t('Renewal'), width: 14, render: (row) => <RenewalCell row={row} openEvidence={openEvidence} />, sortValue: (row) => row.renewal },
    { id: 'seen', label: t('Seen in provider exports'), width: 28, render: (row) => <SeenCell row={row} openEvidence={openEvidence} />, sortValue: (row) => row.records },
    { id: 'mandatory', label: t('Your mandatory trainings there'), width: 26, render: (row) => <MandatoryCell row={row} />, sortValue: (row) => row.mandatory.total },
  ]
  const filters: FilterControl[] = [
    { id: 'licence', label: t('Licence'), allLabel: t('All licence states'), options: toOptions(distinctValues(rows, (row) => row.licenceState), t), minWidth: 190 },
  ]
  const table = useTableState(
    rows.map((row) => ({ ...row, id: row.platform })),
    { columns, searchKeys: SEARCH_KEYS, filters: [{ id: 'licence', value: (row) => row.licenceState }], pageSize: Math.max(rows.length, 1) },
  )
  return (
    <div className={styles.stack12}>
      <DataTable table={table} columns={columns} caption={t('Platform access')} searchPlaceholder={t('Search platforms')} filters={filters} />
      {withoutLicence.count > 0 && (
        <NoteBox icon="bang" tone="amber">
          {t('{0} of your open trainings are on LinkedIn Learning, where no licence record exists for you.', withoutLicence.count)}
        </NoteBox>
      )}
      <p className={styles.footnote}>{t('A licence and activity are separate facts. Activity never grants access. Unknown means no licence record exists.')}</p>
    </div>
  )
}
