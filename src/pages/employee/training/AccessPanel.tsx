import { CellMuted, CellSub, StaticTable } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import type { PlatformAccess } from '../../../services/types/employee-learning'
import { NoteBox } from '../learning/NoteBox'
import styles from './MyTraining.module.css'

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
  if (!row.seenInExports || row.recordsEvidenceId === null || row.records === null) return <>{t('No')}</>
  const recordsEvidenceId = row.recordsEvidenceId
  return (
    <>
      <NumButton onClick={() => openEvidence(recordsEvidenceId)}>{t('Yes · {0} records', row.records)}</NumButton>
      {row.lastAccess && <CellSub>{t('Last access {0}', fmt.date(row.lastAccess))}</CellSub>}
    </>
  )
}

export function AccessPanel({ rows, withoutLicence, openEvidence }: AccessPanelProps) {
  const { t, fmt } = useI18n()
  const tableRows = rows.map((row) => {
    const licenceId = row.licenceEvidenceId
    return [
      row.platform,
      <StateBadge state={row.licenceState} />,
      row.renewal && licenceId ? <NumButton onClick={() => openEvidence(licenceId)}>{fmt.date(row.renewal)}</NumButton> : <CellMuted>{t('missing')}</CellMuted>,
      <SeenCell row={row} openEvidence={openEvidence} />,
      <MandatoryCell row={row} />,
    ]
  })
  return (
    <div className={styles.stack12}>
      <StaticTable
        minWidth={720}
        columns={[
          { label: t('Platform'), width: 18 },
          { label: t('Licence'), width: 14 },
          { label: t('Renewal'), width: 14 },
          { label: t('Seen in provider exports'), width: 28 },
          { label: t('Your mandatory trainings there'), width: 26 },
        ]}
        rows={tableRows}
      />
      <NoteBox icon="bang" tone="amber">
        {t('{0} of your open trainings are on LinkedIn Learning, where no licence record exists for you.', withoutLicence.count)}
      </NoteBox>
      <p className={styles.footnote}>{t('A licence and activity are separate facts. Activity never grants access. Unknown means no licence record exists.')}</p>
    </div>
  )
}
