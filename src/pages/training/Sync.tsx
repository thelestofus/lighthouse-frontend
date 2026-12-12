import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useSync } from '../../hooks/useSync'
import { useSyncRun } from '../../hooks/useSyncRun'
import { useI18n } from '../../i18n/useI18n'
import { syncRunsLive } from '../../services/sync'
import type { SyncData, SyncStep } from '../../services/types/training-ops'
import { SyncDone } from './sync/SyncDone'
import { SyncReady } from './sync/SyncReady'
import { SyncRunning } from './sync/SyncRunning'

function SyncSkeleton() {
  return (
    <Skeleton>
      <PageHeaderSkeleton />
    </Skeleton>
  )
}

function SyncFlow({ data }: { data: SyncData }) {
  const [step, setStep] = useState<SyncStep>(data.initial.step)
  const live = useSyncRun()
  if (live.result) return <SyncDone data={live.result} />
  if (step === 'running') return <SyncRunning step={data.run.steps[0]} onDone={() => setStep('done')} />
  if (step === 'done') return <SyncDone data={data} />
  const run = syncRunsLive() ? live.run : () => setStep('running')
  return <SyncReady inputs={data.inputs} onRun={run} busy={live.busy} problem={live.problem} />
}

export default function Sync() {
  const { t } = useI18n()
  const sync = useSync()
  return (
    <Page title={t('Lighthouse · IFCAM sync')} width="wide">
      <AsyncContent resource={sync} skeleton={<SyncSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <SyncFlow data={data} />}
      </AsyncContent>
    </Page>
  )
}
