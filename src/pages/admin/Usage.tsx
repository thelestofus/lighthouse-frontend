import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Stack } from '../../components/Layout/Blocks'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../components/Skeleton/Composed'
import { useResource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { periodRange } from '../../lib/usagePeriod'
import type { UsagePeriod } from '../../lib/usagePeriod'
import { PeriodPicker } from './usage/PeriodPicker'
import { aiUsage } from '../../services/administration'
import type { UsageReport } from '../../services/administration'
import { todayIso } from '../../services/api-pages'
import { AdminView } from './AdminView'
import { DailyTokens, PriceNote, TopQuestions, UsageGroups, UsageTiles } from './usage/UsageParts'
import styles from './usage/Usage.module.css'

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
  const [period, setPeriod] = useState<UsagePeriod>('week')
  const { from, to } = periodRange(period, todayIso())
  const report = useResource(() => aiUsage(from, to), `${from}:${to}`)
  return (
    <Stack gap={24}>
      <PeriodPicker value={period} onChange={setPeriod} />
      <AsyncContent
        resource={report}
        skeleton={<Skeleton><TableSkeleton /></Skeleton>}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(data) => data.totals.questions === 0}
        empty={<EmptyState title={t('No questions in this period')} text={t('Each question to the assistant appears here with its tokens, time and route.')} />}
      >
        {(data) => <UsageContent report={data} />}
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
