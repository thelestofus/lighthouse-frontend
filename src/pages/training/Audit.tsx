import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { DataTable } from '../../components/DataTable'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { saveBlob } from '../../lib/fileDownload'
import { useAudit } from '../../hooks/useAudit'
import { useI18n } from '../../i18n/useI18n'
import type { AuditData } from '../../services/types/training-ops'
import { EntryDialog, ExportDialog } from './audit/AuditDialogs'
import { auditCsv } from './audit/auditCsv'
import { useAuditTable } from './audit/useAuditTable'

type Overlay = 'entry' | 'export'

function AuditSkeleton() {
  return (
    <Skeleton>
      <TablePageSkeleton />
    </Skeleton>
  )
}

function AuditContent({ data }: { data: AuditData }) {
  const { t, fmt } = useI18n()
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [entryId, setEntryId] = useState(data.initial.entryId)
  const [downloaded, setDownloaded] = useState(false)
  const openEntry = (id: string) => {
    setEntryId(id)
    setOverlay('entry')
  }
  const { table, columns, filters } = useAuditTable(data.entries, openEntry)
  const entry = data.entries.find((item) => item.id === entryId) ?? data.entries[0]
  const close = () => setOverlay(null)
  const download = () => {
    saveBlob(auditCsv(table.matching, data.exportColumns, t, fmt), `audit-trail-${data.referenceDate}.csv`)
    setDownloaded(true)
  }
  return (
    <>
      <PageHeader
        title={t('Audit trail')}
        subtitle={t('Every change, who made it and where the data came from.')}
        actions={
          <Button
            kind="out"
            onClick={() => {
              setDownloaded(false)
              setOverlay('export')
            }}
          >
            {t('Export CSV')}
          </Button>
        }
      />
      <DataTable table={table} columns={columns} filters={filters} minWidth={820} searchPlaceholder={t('Search actor, event, source or value')} rowTarget={(entry) => ({ onOpen: () => openEntry(entry.id) })} />
      <EntryDialog entry={entry} open={overlay === 'entry'} onClose={close} />
      <ExportDialog
        open={overlay === 'export'}
        total={table.total}
        columns={data.exportColumns}
        downloaded={downloaded}
        onDownload={download}
        onClose={close}
      />
    </>
  )
}

export default function Audit() {
  const { t } = useI18n()
  const audit = useAudit()
  return (
    <Page title={t('Lighthouse · Audit trail')} width="wide">
      <AsyncContent resource={audit} skeleton={<AuditSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <AuditContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
