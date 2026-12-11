import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useSync } from '../../hooks/useSync'
import { useI18n } from '../../i18n/useI18n'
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
  if (step === 'running') return <SyncRunning step={data.run.steps[0]} onDone={() => setStep('done')} />
  if (step === 'done') return <SyncDone data={data} />
  return <SyncReady inputs={data.inputs} onRun={() => setStep('running')} />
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
