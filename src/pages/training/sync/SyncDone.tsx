import { useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Grid, Stack } from '../../../components/Layout/Blocks'
import { PageHeader } from '../../../components/Layout/PageHeader'
import { Section } from '../../../components/Layout/Section'
import { Skeleton, SkeletonBar } from '../../../components/Skeleton/Skeleton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { TabPanel, Tabs } from '../../../components/Tabs/Tabs'
import type { StateKey } from '../../../components/StateBadge/StateBadge'
import { useSyncDownload } from '../../../hooks/useSyncDownload'
import { useSyncSummary } from '../../../hooks/useSyncSummary'
import { useI18n } from '../../../i18n/useI18n'
import type { SyncFile } from '../../../services/sync'
import type { SyncData } from '../../../services/types/training-ops'
import { DownloadModal, ExceptionModal, LinePanel } from './SyncPanels'
import { ChangesSections, ExceptionsTable } from './SyncTables'
import { SyncTraceList } from './SyncTraceList'
import styles from './Sync.module.css'

type Modal = SyncFile | 'exception' | null
type ResultTab = 'changes' | 'exceptions'
type Downloaded = SyncFile | null

function Counter({ value, label, state }: { value: string; label: string; state?: StateKey }) {
  return (
    <div className={styles.counter}>
      <div className={styles.counterValue}>{value}</div>
      <div className={styles.counterLabel}>{state ? <StateBadge state={state} label={label} /> : label}</div>
    </div>
  )
}

export function SyncDone({ data }: { data: SyncData }) {
  const { t, fmt } = useI18n()
  const { result } = data
  const [lineId, setLineId] = useState(data.initial.lineId)
  const [linePanel, setLinePanel] = useState(false)
  const [exceptionId, setExceptionId] = useState(data.initial.exceptionId)
  const [modal, setModal] = useState<Modal>(null)
  const [downloaded, setDownloaded] = useState<Downloaded>(null)
  const [tab, setTab] = useState<ResultTab>('changes')
  const files = useSyncDownload(data.syncId)
  const { summary, active } = useSyncSummary(data)
  const written = active && summary.phase === 'ready' ? summary.data : null
  const writing = active && (summary.phase === 'waiting' || summary.phase === 'skeleton')
  const change = result.changes.find((c) => c.id === lineId) ?? result.changes[0]
  const exception = result.exceptionList.find((x) => x.id === exceptionId) ?? result.exceptionList[0]
  const openModal = (next: Modal) => {
    setDownloaded(null)
    files.reset()
    setModal(next)
  }
  const download = (file: SyncFile) => {
    setDownloaded(null)
    void files.download(file).then((ok) => ok && setDownloaded(file))
  }
  return (
    <>
      <Stack gap={32}>
        <PageHeader
          title={t('{0} people kept, {1} added, {2} removed', fmt.integer(result.kept), fmt.integer(result.added), fmt.integer(result.removed))}
          subtitle={result.insight === null ? written?.subtitle : t('Most of the {0} field changes come from one cause: real job titles.', fmt.integer(result.fieldChanges))}
          actions={
            <>
              <Button onClick={() => openModal('directory')}>{t('Directory CSV (28 columns)')}</Button>
              <Button kind="out" onClick={() => openModal('changeReport')}>
                {t('Change Report')}
              </Button>
            </>
          }
        />
        <Grid min={160} gap={12}>
          <Counter value={fmt.integer(result.added)} label={t('Added')} state="Added" />
          <Counter value={fmt.integer(result.removed)} label={t('Removed')} state="Removed" />
          <Counter value={fmt.integer(result.kept)} label={t('Kept')} />
          <Counter value={fmt.integer(result.exceptions)} label={t('Exceptions')} />
        </Grid>
        {result.insight !== null && (
          <div className={styles.insight}>
            <Icon name="rocky" size={16} strokeWidth={1.5} />
            <span>{t(result.insight)}</span>
          </div>
        )}
        {written && (
          <div className={styles.insight}>
            <Icon name="rocky" size={16} strokeWidth={1.5} />
            <span>{written.insight}</span>
          </div>
        )}
        {writing && (
          <Skeleton>
            <SkeletonBar width={90} />
            <SkeletonBar width={70} />
          </Skeleton>
        )}
        <div className={styles.results}>
          <Tabs
            items={[
              { key: 'changes', label: t('Field changes'), count: fmt.integer(result.fieldChanges) },
              { key: 'exceptions', label: t('Exceptions'), count: fmt.integer(result.exceptions) },
            ]}
            active={tab}
            onSelect={(key) => setTab(key === 'exceptions' ? 'exceptions' : 'changes')}
          />
          <TabPanel>
            {tab === 'changes' && data.syncId === undefined && (
              <ChangesSections
                changes={result.changes}
                causes={result.causes}
                fieldChangeTotal={result.fieldChanges}
                onOpen={(id) => {
                  setLineId(id)
                  setLinePanel(true)
                }}
              />
            )}
            {tab === 'changes' && data.syncId !== undefined && <SyncTraceList syncId={data.syncId} />}
            {tab === 'exceptions' && (
              <Section title={t('Exceptions')} note={t('People and records that need a look. Select an exception for the rule applied.')}>
                <ExceptionsTable
                  exceptions={result.exceptionList}
                  onOpen={(id) => {
                    setExceptionId(id)
                    openModal('exception')
                  }}
                />
              </Section>
            )}
          </TabPanel>
        </div>
      </Stack>
      {change && <LinePanel change={change} data={data} open={linePanel} onClose={() => setLinePanel(false)} />}
      <DownloadModal
        open={modal === 'directory'}
        title={t('Download the directory CSV')}
        intro={t('The new IFCAM directory, ready to import. It lists the people who are kept or added. The {0} removed people are not in the file.', fmt.integer(result.removed))}
        spec={data.downloads.directory}
        min={200}
        width={680}
        done={downloaded === 'directory'}
        doneText={t('Directory CSV downloaded.')}
        onClose={() => setModal(null)}
        busy={files.busy}
        problem={files.problem}
        onDownload={() => download('directory')}
      />
      <DownloadModal
        open={modal === 'changeReport'}
        title={t('Download the Change Report')}
        intro={t('One row for every field that changed between the previous directory and the new one. Unchanged people have no row.')}
        spec={data.downloads.changeReport}
        min={150}
        width={600}
        done={downloaded === 'changeReport'}
        doneText={t('Change Report downloaded.')}
        onClose={() => setModal(null)}
        busy={files.busy}
        problem={files.problem}
        onDownload={() => download('changeReport')}
      />
      {exception && <ExceptionModal exception={exception} open={modal === 'exception'} onClose={() => setModal(null)} />}
    </>
  )
}
