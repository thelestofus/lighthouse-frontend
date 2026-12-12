import { useState } from 'react'
import type { FormEvent } from 'react'
import { AsyncContent } from '../../../components/Async/AsyncContent'
import { ErrorState } from '../../../components/Async/ErrorState'
import { Button } from '../../../components/Button/Button'
import { CellMuted, CellOpen, CellStrong, StaticTable } from '../../../components/DataTable'
import { EmptyState } from '../../../components/EmptyState/EmptyState'
import { TextField } from '../../../components/Form/TextField'
import { Section } from '../../../components/Layout/Section'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { useSyncChanges } from '../../../hooks/useSyncChanges'
import { useI18n } from '../../../i18n/useI18n'
import type { ChangeTrace, ChangeTraceFilter, ChangeTracePage } from '../../../services/types/training-ops'
import styles from './Sync.module.css'
import { SyncTracePanel } from './SyncTracePanel'

const NO_FILTER: ChangeTraceFilter = { externalId: '', field: '' }

function TraceFilter({ applied, onApply }: { applied: ChangeTraceFilter; onApply: (filter: ChangeTraceFilter) => void }) {
  const { t } = useI18n()
  const [draft, setDraft] = useState(applied)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onApply({ externalId: draft.externalId.trim(), field: draft.field.trim() })
  }
  return (
    <form className={styles.traceFilter} onSubmit={submit}>
      <TextField label={t('ExternalId')} value={draft.externalId} onChange={(event) => setDraft({ ...draft, externalId: event.target.value })} />
      <TextField label={t('Field')} value={draft.field} onChange={(event) => setDraft({ ...draft, field: event.target.value })} />
      <Button type="submit">{t('Apply')}</Button>
    </form>
  )
}

function TracePager({ data, onPage }: { data: ChangeTracePage; onPage: (page: number) => void }) {
  const { t, fmt } = useI18n()
  return (
    <div className={styles.tracePager}>
      <span className={styles.panelNote}>{t('Page {0} of {1}', data.page + 1, Math.max(data.totalPages, 1))}</span>
      <span className={styles.panelNote}>{t('{0} field changes', fmt.integer(data.total))}</span>
      <Button kind="out" size="sm" disabled={data.page === 0} onClick={() => onPage(data.page - 1)}>
        {t('Previous')}
      </Button>
      <Button kind="out" size="sm" disabled={data.page + 1 >= data.totalPages} onClick={() => onPage(data.page + 1)}>
        {t('Next')}
      </Button>
    </div>
  )
}

function TraceTable({ items, onOpen }: { items: readonly ChangeTrace[]; onOpen: (change: ChangeTrace) => void }) {
  const { t } = useI18n()
  return (
    <StaticTable
      minWidth={720}
      columns={[{ label: t('ExternalId') }, { label: t('Field') }, { label: t('Before') }, { label: t('After') }, { label: t('Cause') }]}
      rows={items.map((item) => [
        <CellStrong key="id">{item.externalId}</CellStrong>,
        <CellOpen key="field" onClick={() => onOpen(item)}>
          {t(item.field)}
        </CellOpen>,
        <CellMuted key="before">{t(item.before)}</CellMuted>,
        t(item.after),
        <CellMuted key="cause">{t(item.cause)}</CellMuted>,
      ])}
      rowTargets={items.map((item) => ({ onOpen: () => onOpen(item) }))}
    />
  )
}

export function SyncTraceList({ syncId }: { syncId: string }) {
  const { t } = useI18n()
  const [filter, setFilter] = useState(NO_FILTER)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<ChangeTrace | null>(null)
  const [open, setOpen] = useState(false)
  const changes = useSyncChanges(syncId, filter, page)
  const apply = (next: ChangeTraceFilter) => {
    setFilter(next)
    setPage(0)
  }
  return (
    <Section title={t('Trace a field change')} note={t('Filter by person and field, then select a change to see its movement and source row.')}>
      <TraceFilter applied={filter} onApply={apply} />
      <AsyncContent
        resource={changes}
        skeleton={
          <Skeleton>
            <TableSkeleton />
          </Skeleton>
        }
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data.items.length === 0}
        empty={<EmptyState title={t('No field changes found')} text={t('Try another ExternalId or field.')} />}
      >
        {(data) => (
          <>
            <TraceTable
              items={data.items}
              onOpen={(change) => {
                setSelected(change)
                setOpen(true)
              }}
            />
            <TracePager data={data} onPage={setPage} />
          </>
        )}
      </AsyncContent>
      {selected && <SyncTracePanel change={selected} open={open} onClose={() => setOpen(false)} />}
    </Section>
  )
}
