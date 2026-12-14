import type { UsageDay, UsageGroup, UsageReport } from '../services/administration'
import type { AnswerChart, ChartUnit } from '../services/types/ask'

type Translate = (text: string, ...values: (string | number)[]) => string
type GroupName = (key: string | null) => string

export interface GroupNames {
  model: GroupName
  route: GroupName
  role: GroupName
}

function share(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0
}

export function usageTrends(report: UsageReport, t: Translate, names: GroupNames): AnswerChart[] {
  const day = t('Day')
  const shareLabel = t('Share of questions')
  const daily = (id: string, title: string, unit: ChartUnit, label: string, value: (item: UsageDay) => number | null): AnswerChart => ({
    id,
    type: 'line',
    title,
    unit,
    x: day,
    y: [label],
    series: null,
    columns: [day, label],
    rows: report.daily.map((item) => [item.date, value(item)]),
    truncated: false,
  })
  const shares = (id: string, title: string, label: string, groups: readonly UsageGroup[], name: GroupName): AnswerChart => ({
    id,
    type: 'bar',
    title,
    unit: 'percent',
    x: label,
    y: [shareLabel],
    series: null,
    columns: [label, shareLabel],
    rows: groups.map((group) => [name(group.key), share(group.questions, report.totals.questions)]),
    truncated: false,
  })
  const priced = report.daily.some((item) => item.costUsd !== null)
  return [
    daily('questions_per_day', t('Questions per day'), 'count', t('Questions'), (item) => item.questions),
    ...(priced ? [daily('cost_per_day', t('Estimated cost per day (US$)'), 'none', t('Estimated cost'), (item) => item.costUsd)] : []),
    daily('output_tokens_per_day', t('Output tokens per day'), 'count', t('Output tokens'), (item) => item.outputTokens),
    shares('questions_by_model', t('Share of questions by model'), t('Model'), report.byModel, names.model),
    shares('questions_by_route', t('Share of questions by Auto route'), t('Route'), report.byTier, names.route),
    shares('questions_by_role', t('Share of questions by role'), t('Role'), report.byRole, names.role),
  ]
}
