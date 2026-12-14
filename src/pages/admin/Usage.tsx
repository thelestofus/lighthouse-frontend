import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Stack } from '../../components/Layout/Blocks'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../components/Skeleton/Composed'
import { Tabs } from '../../components/Tabs/Tabs'
import { useResource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { PeriodPicker } from './usage/PeriodPicker'
import { usePeriodRange } from './usage/usePeriodRange'
import { aiUsage } from '../../services/administration'
import type { UsageReport } from '../../services/administration'
import { AdminView } from './AdminView'
import { DailyTokens, PriceNote, TopQuestions, UsageGroups, UsageTiles } from './usage/UsageParts'
import { UsageTrends } from './usage/UsageTrends'

type UsageTab = 'overview' | 'trends'

function UsageContent({ report }: { report: UsageReport }) {
  return (
    <Stack gap={24}>
      <PriceNote report={report} />
      <UsageTiles totals={report.totals} />
      <UsageGroups report={report} />
      <DailyTokens days={report.daily} />
      <TopQuestions questions={report.topQuestions} />
    </Stack>
  )
}

function UsageReportView() {
  const { t } = useI18n()
  const [tab, setTab] = useState<UsageTab>('overview')
  const period = usePeriodRange()
  const { from, to } = period.range
  const report = useResource(() => aiUsage(from, to), `${from}:${to}`)
  return (
    <Stack gap={24}>
      <Tabs items={[{ key: 'overview', label: t('Overview') }, { key: 'trends', label: t('Trends') }]} active={tab} onSelect={(key) => setTab(key === 'trends' ? 'trends' : 'overview')} />
      <PeriodPicker value={period} />
      <AsyncContent
        resource={report}
        skeleton={<Skeleton><TableSkeleton /></Skeleton>}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data.totals.questions === 0}
        empty={<EmptyState title={t('No questions in this period')} text={t('Each question to the assistant appears here with its tokens, time and route.')} />}
      >
        {(data) => (tab === 'trends' ? <UsageTrends report={data} /> : <UsageContent report={data} />)}
      </AsyncContent>
    </Stack>
  )
}

export default function Usage() {
  return (
    <AdminView title="AI usage and cost" subtitle="Tokens, time and estimated cost of each question to the assistant, by route, model and role." width="wide">
      <UsageReportView />
    </AdminView>
  )
}
