import { useState } from 'react'
import { AsyncContent } from '../../../components/Async/AsyncContent'
import { ErrorState } from '../../../components/Async/ErrorState'
import { StatTile } from '../../../components/Charts/StatTile'
import { StaticTable } from '../../../components/DataTable'
import { EmptyState } from '../../../components/EmptyState/EmptyState'
import { Grid, Stack } from '../../../components/Layout/Blocks'
import { Section } from '../../../components/Layout/Section'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { Tag } from '../../../components/Tag/Tag'
import { useResource } from '../../../hooks/useResource'
import { useI18n } from '../../../i18n/useI18n'
import { periodRange } from '../../../lib/usagePeriod'
import type { UsagePeriod } from '../../../lib/usagePeriod'
import { aiFeedback } from '../../../services/administration'
import type { FeedbackCounts, FeedbackItem, FeedbackReport, FeedbackVersion } from '../../../services/administration'
import { todayIso } from '../../../services/api-pages'
import { PeriodPicker } from '../usage/PeriodPicker'
import { roleText, tierText } from '../usage/UsageParts'
import type { Translate } from '../usage/UsageParts'
import styles from './RealAnswers.module.css'

const REASONS: Record<string, string> = {
  wrong_data: 'Wrong data',
  misunderstood: 'Did not understand',
  incomplete: 'Incomplete',
  slow: 'Too slow',
}

function rated(counts: FeedbackCounts): number {
  return counts.up + counts.down
}

function approval(counts: FeedbackCounts, t: Translate, percent: (value: number, digits?: number) => string): string {
  return rated(counts) === 0 ? t('No ratings') : percent((counts.up / rated(counts)) * 100, 0)
}

function versionText(promptRevision: number | null, policyRevision: number | null, t: Translate): string {
  return t('Prompt v{0} · role v{1}', promptRevision ?? '—', policyRevision ?? '—')
}

function verdictOf(item: FeedbackItem, t: Translate) {
  if (item.verdict === 'down') return <Tag tone="warn">{item.reason && REASONS[item.reason] ? t('Wrong · {0}', t(REASONS[item.reason])) : t('Wrong')}</Tag>
  return <Tag>{item.outcome === 'refused' ? t('Refused') : t('Failed')}</Tag>
}

function Totals({ totals }: { totals: FeedbackCounts }) {
  const { t, fmt } = useI18n()
  return (
    <Grid min={200} gap={12}>
      <StatTile label={t('Answers')} value={fmt.integer(totals.answered)} note={t('{0} rated', fmt.integer(rated(totals)))} />
      <StatTile label={t('Rated right')} value={approval(totals, t, fmt.percent)} note={t('{0} 👍', fmt.integer(totals.up))} />
      <StatTile label={t('Rated wrong')} value={fmt.integer(totals.down)} />
      <StatTile label={t('Failed or refused')} value={fmt.integer(totals.failed)} />
    </Grid>
  )
}

function Versions({ versions }: { versions: readonly FeedbackVersion[] }) {
  const { t, fmt } = useI18n()
  return (
    <Section title={t('By role and prompt version')} note={t('Compare the versions to see whether a prompt change helped.')}>
      <StaticTable
        minWidth={720}
        columns={[{ label: t('Role'), width: 18 }, { label: t('Version'), width: 22 }, { label: t('Answers'), width: 12, align: 'right' }, { label: t('Rated right'), width: 16, align: 'right' }, { label: t('Rated wrong'), width: 16, align: 'right' }, { label: t('Failed or refused'), width: 16, align: 'right' }]}
        rows={versions.map((row) => [roleText(row.role, t), versionText(row.promptRevision, row.policyRevision, t), fmt.integer(row.answered), approval(row, t, fmt.percent), fmt.integer(row.down), fmt.integer(row.failed)])}
      />
    </Section>
  )
}

function Misses({ items }: { items: readonly FeedbackItem[] }) {
  const { t, fmt } = useI18n()
  if (items.length === 0) return <EmptyState title={t('No wrong or failed answers')} text={t('Answers rated wrong and questions that failed appear here.')} />
  return (
    <Section title={t('Wrong and failed answers')} note={t('The latest 20. Only the start of the question and of the answer, with no name or email of who asked.')}>
      <StaticTable
        minWidth={1000}
        columns={[{ label: t('When'), width: 12 }, { label: t('Role'), width: 9 }, { label: t('Result'), width: 13 }, { label: t('Question'), width: 22 }, { label: t('Answer'), width: 28 }, { label: t('Route'), width: 8 }, { label: t('Version'), width: 8 }]}
        rows={items.map((item) => [
          `${fmt.date(item.askedAt)} ${fmt.time(item.askedAt)}`,
          roleText(item.role, t),
          verdictOf(item, t),
          <span key="question" className={styles.text}>{item.questionPreview}</span>,
          <span key="answer" className={styles.text}>{item.answerPreview ?? '—'}</span>,
          tierText(item.tier, t),
          versionText(item.promptRevision, item.policyRevision, t),
        ])}
      />
    </Section>
  )
}

function Report({ report }: { report: FeedbackReport }) {
  return (
    <Stack gap={24}>
      <Totals totals={report.totals} />
      {report.byVersion.length > 0 && <Versions versions={report.byVersion} />}
      <Misses items={report.items} />
    </Stack>
  )
}

export function RealAnswers() {
  const { t } = useI18n()
  const [period, setPeriod] = useState<UsagePeriod>('week')
  const { from, to } = periodRange(period, todayIso())
  const report = useResource(() => aiFeedback(from, to), `feedback:${from}:${to}`)
  return (
    <Section title={t('Real answers')} note={t('What people asked and how they rated the answers with 👍 and 👎.')}>
      <Stack gap={16}>
        <PeriodPicker value={period} onChange={setPeriod} />
        <AsyncContent
          resource={report}
          skeleton={<Skeleton><TableSkeleton /></Skeleton>}
          error={(retry) => <ErrorState onRetry={retry} />}
          isEmpty={(data) => data.totals.answered + data.totals.failed === 0}
          empty={<EmptyState title={t('No questions in this period')} text={t('Each answer of the assistant can be rated by the person who asked.')} />}
        >
          {(data) => <Report report={data} />}
        </AsyncContent>
      </Stack>
    </Section>
  )
}
