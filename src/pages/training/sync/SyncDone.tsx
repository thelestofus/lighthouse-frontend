import { useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Grid, Stack } from '../../../components/Layout/Blocks'
import { PageHeader } from '../../../components/Layout/PageHeader'
import { Section } from '../../../components/Layout/Section'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import type { StateKey } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import type { SyncData } from '../../../services/types/training-ops'
import { DownloadModal, ExceptionModal, LinePanel } from './SyncPanels'
import { ChangesSections, ExceptionsTable } from './SyncTables'
import styles from './Sync.module.css'

type Modal = 'directory' | 'report' | 'exception' | null
type Downloaded = 'directory' | 'report' | null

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
  const change = result.changes.find((c) => c.id === lineId) ?? result.changes[0]
  const exception = result.exceptionList.find((x) => x.id === exceptionId) ?? result.exceptionList[0]
  const openModal = (next: Modal) => {
    setDownloaded(null)
    setModal(next)
  }
  return (
    <>
      <Stack gap={32}>
        <PageHeader
          title={t('{0} people kept, {1} added, {2} removed', fmt.integer(result.kept), fmt.integer(result.added), fmt.integer(result.removed))}
          subtitle={t('Most of the {0} field changes come from one cause: real job titles.', fmt.integer(result.fieldChanges))}
          actions={
            <>
              <Button onClick={() => openModal('directory')}>{t('Directory CSV (28 columns)')}</Button>
              <Button kind="out" onClick={() => openModal('report')}>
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
        <div className={styles.insight}>
          <Icon name="spark" size={16} strokeWidth={1.5} />
          <span>{t(result.insight)}</span>
        </div>
        <ChangesSections
          changes={result.changes}
          causes={result.causes}
          fieldChangeTotal={result.fieldChanges}
          onOpen={(id) => {
            setLineId(id)
            setLinePanel(true)
          }}
        />
        <Section title={t('Exceptions')} note={t('People and records that need a look. Select an exception for the rule applied.')}>
          <ExceptionsTable
            exceptions={result.exceptionList}
            onOpen={(id) => {
              setExceptionId(id)
              openModal('exception')
            }}
          />
        </Section>
      </Stack>
      <LinePanel change={change} data={data} open={linePanel} onClose={() => setLinePanel(false)} />
      <DownloadModal
        open={modal === 'directory'}
        title={t('Download the directory CSV')}
        intro={t('The new IFCAM directory, ready to import. It lists the people who are kept or added. The 24 removed people are not in the file.')}
        spec={data.downloads.directory}
        min={200}
        width={680}
        done={downloaded === 'directory'}
        doneText={t('Directory CSV downloaded.')}
        onClose={() => setModal(null)}
        onDownload={() => setDownloaded('directory')}
      />
      <DownloadModal
        open={modal === 'report'}
        title={t('Download the Change Report')}
        intro={t('One row for every field that changed between the previous directory and the new one. Unchanged people have no row.')}
        spec={data.downloads.changeReport}
        min={150}
        width={600}
        done={downloaded === 'report'}
        doneText={t('Change Report downloaded.')}
        onClose={() => setModal(null)}
        onDownload={() => setDownloaded('report')}
      />
      <ExceptionModal exception={exception} open={modal === 'exception'} onClose={() => setModal(null)} />
    </>
  )
}
