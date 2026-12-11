import { paths } from '../../../app/paths'
import { Button, ButtonLink } from '../../../components/Button/Button'
import { CellLink, CellMuted, CellSub, StaticTable } from '../../../components/DataTable'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import type { Recommendation } from '../../../services/types/employee-learning'
import { NoteBox } from '../learning/NoteBox'
import styles from './MyTraining.module.css'

export interface RecommendedPanelProps {
  rows: readonly Recommendation[]
  accepted: readonly string[]
  manager: string
  referenceDate: string
  onAccept: (id: string) => void
}

export function RecommendedPanel({ rows, accepted, manager, referenceDate, onAccept }: RecommendedPanelProps) {
  const { t, fmt } = useI18n()
  const tableRows = rows.map((row) => {
    const done = accepted.includes(row.id)
    return [
      <>
        <CellLink to={paths.employee.course(row.id)}>{row.title}</CellLink>
        <CellSub>{t('Recommended by {0} on {1}', manager, fmt.date(referenceDate))}</CellSub>
      </>,
      row.provider,
      row.durationHours === null ? <CellMuted>{t('missing')}</CellMuted> : fmt.duration(row.durationHours),
      done ? <StateBadge state="Approved" label={t('Accepted')} /> : <StateBadge state="Not Started" label={t('Not accepted')} />,
      done ? (
        <ButtonLink to={paths.employee.course(row.id)} kind="out" size="sm" ariaLabel={t('Open {0}', row.title)}>
          {t('Open')}
        </ButtonLink>
      ) : (
        <Button kind="out" size="sm" aria-label={t('Accept {0}', row.title)} onClick={() => onAccept(row.id)}>
          {t('Accept')}
        </Button>
      ),
    ]
  })
  return (
    <div className={styles.stack12}>
      <StaticTable
        variant="plain"
        columns={[
          { label: t('Course'), width: 44 },
          { label: t('Provider'), width: 17 },
          { label: t('Duration'), width: 11 },
          { label: t('State'), width: 16 },
          { label: '', width: 12, align: 'right' },
        ]}
        rows={tableRows}
      />
      {accepted.length === rows.length && <OkMessage>{t('Both recommendations accepted. They stay listed here as optional courses.')}</OkMessage>}
      <NoteBox icon="dash" tone="muted">
        {t('Recommendations are optional. Accepting one, or all, never adds a mandatory training and never changes your compliance.')}
      </NoteBox>
    </div>
  )
}
