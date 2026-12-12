import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { NumButton } from '../../components/NumButton/NumButton'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { TabPanel, Tabs } from '../../components/Tabs/Tabs'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useImports } from '../../hooks/useImports'
import { useImportUpload } from '../../hooks/useImportUpload'
import { useI18n } from '../../i18n/useI18n'
import { UNRESOLVED_PERSON } from '../../services/imports-api'
import type { ImportsData } from '../../services/types/training-ops'
import { DIAGNOSTIC_TYPE_FILTER, DiagnosticsTable, useDiagnosticsTable } from './imports/DiagnosticsTable'
import { DiagnosticDialog, FileDialog, UploadDialog } from './imports/ImportDialogs'
import { FilesTable } from './imports/FilesTable'
import styles from './imports/Imports.module.css'

type Overlay = 'file' | 'diagnostic' | 'upload' | 'unresolved'

function ImportsSkeleton() {
  return (
    <Skeleton>
      <TablePageSkeleton />
    </Skeleton>
  )
}

function ImportsContent({ data, onImported }: { data: ImportsData; onImported: () => void }) {
  const { t, tr, fmt } = useI18n()
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [fileId, setFileId] = useState(data.initial.fileId)
  const [diagnosticId, setDiagnosticId] = useState(data.initial.diagnosticId)
  const [tab, setTab] = useState<'files' | 'diagnostics'>('files')
  const upload = useImportUpload(onImported)
  const file = data.files.find((item) => item.id === fileId) ?? data.files.at(0)
  const diagnostic = data.diagnostics.find((item) => item.id === diagnosticId) ?? data.diagnostics.at(0)
  const { unresolved } = data
  const close = () => setOverlay(null)
  const open = (id: string, setId: (id: string) => void, next: Overlay) => {
    setId(id)
    setOverlay(next)
  }
  const sampleRows = `${unresolved.sampleRows.join(', ')} and ${unresolved.moreRows} more`
  const diagnosticsTable = useDiagnosticsTable(data.diagnostics, (id) => open(id, setDiagnosticId, 'diagnostic'))
  const listed = data.diagnostics.some((item) => item.type === UNRESOLVED_PERSON)
  const showUnresolved = () => {
    diagnosticsTable.table.setFilter(DIAGNOSTIC_TYPE_FILTER, UNRESOLVED_PERSON)
    setTab('diagnostics')
    close()
  }
  return (
    <>
      <PageHeader
        title={
          listed
            ? tr('{0} files loaded, {1} rows need a person', data.files.length, <NumButton onClick={showUnresolved}>{unresolved.count}</NumButton>)
            : t('{0} files loaded, {1} rows need a person', data.files.length, unresolved.count)
        }
        subtitle={t('Importing the same files again adds nothing.')}
        actions={
          <Button
            onClick={() => {
              upload.reset()
              setOverlay('upload')
            }}
          >
            {t('Import files')}
          </Button>
        }
      />
      <div className={styles.tabbed}>
        <Tabs
          items={[
            { key: 'files', label: t('Files'), count: data.files.length },
            { key: 'diagnostics', label: t('Diagnostics'), count: data.diagnostics.length },
          ]}
          active={tab}
          onSelect={(key) => setTab(key === 'diagnostics' ? 'diagnostics' : 'files')}
        />
        <TabPanel>
          {tab === 'files' && (
            <Section title={t('Files')} note={t('Select a file for its counts and source. Second import is shown on the right.')}>
              <FilesTable files={data.files} onOpen={(id) => open(id, setFileId, 'file')} />
            </Section>
          )}
          {tab === 'diagnostics' && (
            <Section title={t('Diagnostics')} note={t('Every row links to its file and row. Select one for the rule applied and what happens next.')}>
              <DiagnosticsTable model={diagnosticsTable} onOpen={(id) => open(id, setDiagnosticId, 'diagnostic')} />
            </Section>
          )}
        </TabPanel>
      </div>
      {file && <FileDialog file={file} open={overlay === 'file'} onClose={close} onShowUnresolved={() => setOverlay('unresolved')} />}
      {diagnostic && <DiagnosticDialog item={diagnostic} open={overlay === 'diagnostic'} onClose={close} />}
      <UploadDialog open={overlay === 'upload'} hints={data.uploadHints} upload={upload} onClose={close} />
      <Drawer open={overlay === 'unresolved'} onClose={close} title={t('Unresolved people')}>
        <EvidencePanel
          big={t('{0} rows', fmt.integer(unresolved.count))}
          how={t(unresolved.how)}
          source={[unresolved.sampleRows.length > 0 ? t(`${unresolved.file}, rows ${sampleRows}`) : unresolved.file]}
          extra={
            listed && (
              <Button kind="out" onClick={showUnresolved}>
                {t('Show them in Diagnostics')}
              </Button>
            )
          }
        />
      </Drawer>
    </>
  )
}

export default function Imports() {
  const { t } = useI18n()
  const imports = useImports()
  return (
    <Page title={t('Lighthouse · Imports')} width="wide">
      <AsyncContent resource={imports} skeleton={<ImportsSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <ImportsContent data={data} onImported={imports.reload} />}
      </AsyncContent>
    </Page>
  )
}
