import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useImports } from '../../hooks/useImports'
import { useI18n } from '../../i18n/useI18n'
import type { ImportsData } from '../../services/types/training-ops'
import { DiagnosticsTable } from './imports/DiagnosticsTable'
import { DiagnosticDialog, FileDialog, UploadDialog } from './imports/ImportDialogs'
import { FilesTable } from './imports/FilesTable'

type Overlay = 'file' | 'diagnostic' | 'upload' | 'unresolved'

function ImportsSkeleton() {
  return (
    <Skeleton>
      <TablePageSkeleton />
    </Skeleton>
  )
}

function ImportsContent({ data }: { data: ImportsData }) {
  const { t, fmt } = useI18n()
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [fileId, setFileId] = useState(data.initial.fileId)
  const [diagnosticId, setDiagnosticId] = useState(data.initial.diagnosticId)
  const [finished, setFinished] = useState(false)
  const file = data.files.find((item) => item.id === fileId) ?? data.files[0]
  const diagnostic = data.diagnostics.find((item) => item.id === diagnosticId) ?? data.diagnostics[0]
  const { unresolved } = data
  const close = () => setOverlay(null)
  const open = (id: string, setId: (id: string) => void, next: Overlay) => {
    setId(id)
    setOverlay(next)
  }
  const sampleRows = `${unresolved.sampleRows.join(', ')} and ${unresolved.moreRows} more`
  return (
    <>
      <PageHeader
        title={t('{0} files loaded, {1} rows need a person', data.files.length, unresolved.count)}
        subtitle={t('Importing the same files again adds nothing.')}
        actions={
          <Button
            onClick={() => {
              setFinished(false)
              setOverlay('upload')
            }}
          >
            {t('Import files')}
          </Button>
        }
      />
      <Section title={t('Files')} note={t('Select a file for its counts and source. Second import is shown on the right.')}>
        <FilesTable files={data.files} onOpen={(id) => open(id, setFileId, 'file')} />
      </Section>
      <Section title={t('Diagnostics')} note={t('Every row links to its file and row. Select one for the rule applied and what happens next.')}>
        <DiagnosticsTable diagnostics={data.diagnostics} onOpen={(id) => open(id, setDiagnosticId, 'diagnostic')} />
      </Section>
      <FileDialog file={file} open={overlay === 'file'} onClose={close} onShowUnresolved={() => setOverlay('unresolved')} />
      <DiagnosticDialog item={diagnostic} open={overlay === 'diagnostic'} onClose={close} />
      <UploadDialog open={overlay === 'upload'} hints={data.uploadHints} finished={finished} onStart={() => setFinished(true)} onClose={close} />
      <Drawer open={overlay === 'unresolved'} onClose={close} title={t('Unresolved people')}>
        <EvidencePanel big={t('{0} rows', fmt.integer(unresolved.count))} how={t(unresolved.how)} source={[t(`${unresolved.file}, rows ${sampleRows}`)]} />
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
        {(data) => <ImportsContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
