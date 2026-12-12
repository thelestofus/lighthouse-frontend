import { BarList } from '../../../components/Charts/BarList'
import { StatTile } from '../../../components/Charts/StatTile'
import { StaticTable } from '../../../components/DataTable'
import { Icon } from '../../../components/Icon/Icon'
import { Grid } from '../../../components/Layout/Blocks'
import { Section } from '../../../components/Layout/Section'
import { useI18n } from '../../../i18n/useI18n'
import type { Formatter } from '../../../lib/format'
import { businessRoles } from '../../../services/administration'
import type { UsageDay, UsageGroup, UsageQuestion, UsageReport, UsageTotals } from '../../../services/administration'
import styles from './Usage.module.css'

export type Translate = (text: string, ...values: (string | number)[]) => string

const TIERS: Record<string, string> = { deterministic: 'Deterministic', light: 'Fast', standard: 'Standard', deep: 'Deep' }

function costText(value: number | null, t: Translate, fmt: Formatter): string {
  if (value === null) return t('No price')
  return `US$ ${fmt.number(value, value > 0 && value < 1 ? 4 : 2)}`
}

export function tierText(key: string | null, t: Translate): string {
  return key === null ? t('Fixed model') : t(TIERS[key] ?? key)
}

export function roleText(key: string | null, t: Translate): string {
  const role = businessRoles.find((name) => name.toLowerCase() === key)
  return role ? t(role) : (key ?? '—')
}

function seconds(ms: number | null, fmt: Formatter): string {
  return ms === null ? '—' : `${fmt.number(ms / 1000, 1)} s`
}

export function PriceNote({ report }: { report: UsageReport }) {
  const { t } = useI18n()
  const missing = report.byModel.map((group) => group.key).filter((key): key is string => key !== null && !report.pricesConfigured.includes(key))
  if (missing.length === 0) return null
  return (
    <p role="note" className={styles.warn}>
      <span className={styles.warnIcon}><Icon name="bang" /></span>
      <span>{t('No price configured for {0}. Set LIGHTHOUSE_AI_PRICES in US$ per million tokens (input, cached, output) to see the estimated cost. In local mode the questions use the ChatGPT subscription.', missing.join(', '))}</span>
    </p>
  )
}

export function UsageTiles({ totals }: { totals: UsageTotals }) {
  const { t, fmt } = useI18n()
  return (
    <Grid min={200} gap={12}>
      <StatTile label={t('Questions')} value={fmt.integer(totals.questions)} />
      <StatTile label={t('Input tokens')} value={fmt.integer(totals.inputTokens)} note={totals.cacheHitRate === null ? undefined : t('{0} read from the cache', fmt.percent(totals.cacheHitRate * 100, 0))} />
      <StatTile label={t('Output tokens')} value={fmt.integer(totals.outputTokens)} note={t('{0} of reasoning', fmt.integer(totals.reasoningOutputTokens))} />
      <StatTile label={t('Response time')} value={seconds(totals.medianDurationMs, fmt)} note={t('Slowest 5%: {0}', seconds(totals.p95DurationMs, fmt))} />
      <StatTile label={t('Estimated cost')} value={costText(totals.costUsd, t, fmt)} />
    </Grid>
  )
}

function GroupTable({ label, groups, name }: { label: string; groups: readonly UsageGroup[]; name: (key: string | null) => string }) {
  const { t, fmt } = useI18n()
  return (
    <StaticTable
      minWidth={560}
      columns={[{ label, width: 30 }, { label: t('Questions'), width: 14, align: 'right' }, { label: t('Input tokens'), width: 20, align: 'right' }, { label: t('Output tokens'), width: 18, align: 'right' }, { label: t('Cost'), width: 18, align: 'right' }]}
      rows={groups.map((group) => [name(group.key), fmt.integer(group.questions), fmt.integer(group.inputTokens), fmt.integer(group.outputTokens), costText(group.costUsd, t, fmt)])}
    />
  )
}

export function UsageGroups({ report }: { report: UsageReport }) {
  const { t } = useI18n()
  return (
    <>
      <Section title={t('By Auto route')}>
        <GroupTable label={t('Route')} groups={report.byTier} name={(key) => tierText(key, t)} />
      </Section>
      <Section title={t('By model')}>
        <GroupTable label={t('Model')} groups={report.byModel} name={(key) => key ?? t('No model')} />
      </Section>
      <Section title={t('By role')}>
        <GroupTable label={t('Role')} groups={report.byRole} name={(key) => roleText(key, t)} />
      </Section>
    </>
  )
}

export function DailyTokens({ days }: { days: readonly UsageDay[] }) {
  const { t, fmt } = useI18n()
  return (
    <Section title={t('Input tokens per day')}>
      <BarList
        caption={t('Input tokens per day')}
        labelHeader={t('Day')}
        valueLabel={t('Input tokens')}
        items={days.map((day) => ({ key: day.date, label: t('{0} · {1} questions', fmt.date(day.date), day.questions), value: day.inputTokens, display: fmt.integer(day.inputTokens) }))}
      />
    </Section>
  )
}

export function TopQuestions({ questions }: { questions: readonly UsageQuestion[] }) {
  const { t, fmt } = useI18n()
  const tokens = (value: number | null) => (value === null ? '—' : fmt.integer(value))
  return (
    <Section title={t('Most expensive questions')} note={t('Only the first 120 characters of each question, with no name or email of who asked.')}>
      <StaticTable
        minWidth={980}
        columns={[{ label: t('When'), width: 14 }, { label: t('Role'), width: 10 }, { label: t('Route'), width: 10 }, { label: t('Question'), width: 36 }, { label: t('Input tokens'), width: 11, align: 'right' }, { label: t('Output tokens'), width: 9, align: 'right' }, { label: t('Cost'), width: 10, align: 'right' }]}
        rows={questions.map((item) => [
          `${fmt.date(item.askedAt)} ${fmt.time(item.askedAt)}`,
          roleText(item.role, t),
          tierText(item.tier, t),
          <span key="question" className={styles.question}>{item.questionPreview}</span>,
          tokens(item.inputTokens),
          tokens(item.outputTokens),
          costText(item.costUsd, t, fmt),
        ])}
      />
    </Section>
  )
}
