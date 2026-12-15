import type { I18n } from '../../i18n/context'
import { chartGrid } from '../../lib/answerCharts'
import { answerBlocks, plainCell } from '../../lib/answerMarkdown'
import { cellText } from '../../lib/chartOptions'
import type { Report } from '../../services/types/analytics'
import type { AnswerChart, AskReply } from '../../services/types/ask'
import { chartText } from '../Charts/chartText'

export type Source = { report: Report } | { question: string; reply: AskReply }
export type Theme = 'executive' | 'review' | 'risk'

export interface Exhibit {
  headings: string[]
  rows: string[][]
  plot?: { values: number[]; maximum: number; format: string }
  kpi?: boolean
}

export interface Slide {
  title: string
  lines: string[]
  exhibit?: Exhibit
  note: string
}

export interface Deck {
  title: string
  date: string
  sources: string[]
  slides: Slide[]
}

type Labels = Pick<I18n, 'fmt' | 't' | 'has'>

function pages<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))
}

function tablePages(headings: string[], rows: string[][]): Exhibit[] {
  const columns = headings.map((_, index) => index)
  const groups = columns.length > 5 ? pages(columns.slice(1), 4).map((part) => [0, ...part]) : [columns]
  return groups.flatMap((group) => {
    const pick = (row: string[]) => group.map((index) => plainCell(row[index] ?? ''))
    const head = pick(headings)
    const body = rows.map(pick)
    const large = body.some((row) => row.some((value) => value.length > 65))
    return pages(body, large ? 3 : 6).map((part) => ({ headings: head, rows: part }))
  })
}

const FORMATS = { percent: '0.##"%"', currency: '#,##0.00" EUR"', hours: '0.##" h"', count: '#,##0', none: '#,##0.##' }

function exhibits(chart: AnswerChart, labels: Labels): Exhibit[] {
  const text = chartText(labels, chart.unit)
  const column = (name: string) => {
    const words = name.replaceAll('_', ' ')
    const label = name === 'bu' ? 'Business unit' : words.charAt(0).toUpperCase() + words.slice(1)
    return labels.has(label) ? labels.t(label) : label
  }
  const grid = chartGrid(chart)
  const simple = ['bar', 'column', 'line', 'area', 'segmented', 'kpi', 'funnel', 'treemap'].includes(chart.type)
  const values = grid.series[0]?.values
  if (simple && grid.series.length === 1 && values?.length === chart.rows.length && values.every((n): n is number => n !== null && Number.isFinite(n) && n >= 0)) {
    const maximum = Math.max(chart.unit === 'percent' ? 100 : 1, ...values)
    const kpi = chart.type === 'kpi'
    const limit = kpi ? 4 : grid.categories.some((name) => name.length > 65) ? 4 : 8
    return pages(values, limit).map((part, page) => ({
      headings: [column(chart.x), column(chart.y[0])],
      rows: part.map((value, i) => [text.label(grid.categories[page * limit + i]), text.value(value)]),
      ...(kpi ? { kpi } : { plot: { values: part, maximum, format: FORMATS[chart.unit] } }),
    }))
  }
  const pairs = new Set(chart.rows.map((row) => JSON.stringify([row[chart.columns.indexOf(chart.x)], row[chart.columns.indexOf(chart.series ?? '')]])))
  if (chart.series && pairs.size === chart.rows.length && grid.series.length <= 8 && !['scatter', 'sankey'].includes(chart.type) && chart.y.length === 1) {
    return tablePages([column(chart.x), ...grid.series.map((s) => text.label(s.name))],
      grid.categories.map((name, i) => [text.label(name), ...grid.series.map((s) => text.value(s.values[i]))]))
  }
  return tablePages(chart.columns.map(column), chart.rows.map((row) => row.map((cell, i) => cellText(chart, i, cell, text))))
}

function chunks(line: string): string[] {
  const result: string[] = []
  let rest = plainCell(line)
  while (rest.length > 185) {
    const space = rest.lastIndexOf(' ', 185)
    const end = space > 90 ? space : 185
    result.push(rest.slice(0, end))
    rest = rest.slice(end).trim()
  }
  if (rest) result.push(rest)
  return result
}

export function buildDeck(source: Source, labels: Labels): Deck {
  const { t, fmt, has } = labels
  const known = (value: string) => has(value) ? t(value) : value
  const report = 'report' in source ? source.report : undefined
  const reply = 'reply' in source ? source.reply : undefined
  const date = report?.dataAsOf ?? reply?.dataAsOf
  const charts = report?.charts ?? reply?.charts ?? []
  const blocks = answerBlocks(reply?.paragraphs ?? [])
  let title = 'question' in source ? source.question : known(source.report.title)
  if (blocks[0]?.kind === 'heading' && /^#\s/.test(reply?.paragraphs[0]?.trim() ?? '')) {
    title = plainCell(blocks[0].text)
    blocks.shift()
  }
  if (title.length > 180) title = title.slice(0, 177).trimEnd() + '…'
  const sources = reply?.evidence.map((entry) => entry.label) ?? [title]
  const slides: Slide[] = []
  const seen = new Set<string>()
  let heading = ''
  let lines: string[] = []
  const flush = () => {
    if (lines.length) slides.push({ title: heading || t('Key findings'), lines, note: '' })
    lines = []
  }
  const add = (items: Exhibit[], fallback: string, note: string) => {
    if (lines.join(' ').length > 160 || lines.length > 2) flush()
    items.forEach((exhibit, index) => {
      const part = items.length > 1 ? ' (' + (index + 1) + '/' + items.length + ')' : ''
      slides.push({ title: (heading || fallback) + part, lines: index ? [] : lines, exhibit, note })
    })
    lines = []
    heading = ''
  }
  const addChart = (chart: AnswerChart) => {
    if (seen.has(chart.id)) return
    seen.add(chart.id)
    const notes = [chart.note && known(chart.note), chart.truncated && t('Showing the first {0} rows of a longer result.', chart.rows.length)]
    if (report?.from && report.to) notes.push(t('Date filter where applicable: {0} to {1}', fmt.date(report.from), fmt.date(report.to)))
    const chartTitle = known(chart.title)
    if (heading && heading !== chartTitle) notes.unshift(chartTitle)
    add(exhibits(chart, labels), chartTitle || title, notes.filter(Boolean).join(' '))
  }
  for (const block of blocks) {
    if (block.kind === 'heading') {
      flush()
      heading = plainCell(block.text)
    } else if (block.kind === 'chart') {
      const chart = charts.find((entry) => entry.id === block.id)
      if (chart) addChart(chart)
    } else if (block.kind === 'table') {
      add(tablePages(block.head, block.rows), t('Details'), '')
    } else {
      for (const text of (block.kind === 'list' ? block.items : [block.text]).flatMap(chunks)) {
        if (lines.length >= 3 || lines.join(' ').length + text.length > 360) flush()
        lines.push(text)
      }
    }
  }
  flush()
  charts.forEach(addChart)
  return { title, date: date ? t('Data as of {0}', fmt.date(date)) : t('Data date not available'), sources, slides }
}
