import { CHART_TYPES, CHART_UNITS } from '../services/types/ask'
import type { AnswerChart, ChartCell, ChartType, ChartUnit } from '../services/types/ask'

const CHART_ID = /^[A-Za-z0-9_-]{1,40}$/
const NUMERIC_TEXT = /^-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?$/
const MAX_CHARTS = 12
const MAX_ROWS = 1000
const MAX_TITLE = 200
const MAX_NOTE = 300

export interface ChartSeries {
  name: string
  values: (number | null)[]
}

export interface ChartGrid {
  categories: string[]
  series: ChartSeries[]
}

type Row = Record<string, unknown>

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCell(value: unknown): value is ChartCell {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value)
}

function cellOf(value: unknown): ChartCell {
  if (isCell(value)) return typeof value === 'number' && !Number.isFinite(value) ? null : value
  return null
}

function names(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  const items = value.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
  return items.length === value.length ? items : null
}

function columnsOf(raw: Row, x: string, y: readonly string[], series: string | null): string[] {
  const declared = names(raw.columns)
  if (declared) return declared
  const first = Array.isArray(raw.rows) ? raw.rows.find(isRecord) : undefined
  const fromRow = first ? Object.keys(first) : []
  const required = [x, ...y, ...(series ? [series] : [])]
  return [...new Set([...required, ...fromRow])]
}

function rowsOf(value: unknown, columns: readonly string[]): ChartCell[][] {
  if (!Array.isArray(value)) return []
  return value.slice(0, MAX_ROWS).flatMap((row: unknown) => {
    if (Array.isArray(row)) return [columns.map((_, index) => cellOf(row[index]))]
    if (isRecord(row)) return [columns.map((column) => cellOf(row[column]))]
    return []
  })
}

function oneOf<T extends string>(options: readonly T[], value: unknown): T | undefined {
  return options.find((option) => option === value)
}

export function chartOf(raw: unknown): AnswerChart | null {
  if (!isRecord(raw)) return null
  const type: ChartType | undefined = oneOf(CHART_TYPES, raw.type)
  const y = names(raw.y)
  if (typeof raw.id !== 'string' || !CHART_ID.test(raw.id) || !type || typeof raw.x !== 'string' || raw.x === '' || !y || y.length === 0) return null
  const series = typeof raw.series === 'string' && raw.series !== '' ? raw.series : null
  const columns = columnsOf(raw, raw.x, y, series)
  if (![raw.x, ...y, ...(series ? [series] : [])].every((name) => columns.includes(name))) return null
  const rows = rowsOf(raw.rows, columns)
  if (rows.length === 0) return null
  const unit: ChartUnit = oneOf(CHART_UNITS, raw.unit) ?? 'none'
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, MAX_TITLE) : ''
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, MAX_NOTE) : ''
  return { id: raw.id, type, title, ...(note ? { note } : {}), unit, x: raw.x, y, series, columns, rows, truncated: raw.truncated === true }
}

export function chartsOf(value: unknown): AnswerChart[] {
  if (!Array.isArray(value)) return []
  const charts = value.map(chartOf).filter((chart): chart is AnswerChart => chart !== null)
  const unique = charts.filter((chart, index) => charts.findIndex((other) => other.id === chart.id) === index)
  return unique.slice(0, MAX_CHARTS)
}

export function numberOf(cell: ChartCell | undefined): number | null {
  if (typeof cell === 'number') return Number.isFinite(cell) ? cell : null
  if (typeof cell === 'string' && NUMERIC_TEXT.test(cell.trim())) return Number(cell.trim())
  return null
}

export function keyOf(cell: ChartCell | undefined): string {
  return cell === null || cell === undefined ? '' : String(cell)
}

function columnIndex(chart: AnswerChart, name: string): number {
  return chart.columns.indexOf(name)
}

function distinct(values: readonly string[]): string[] {
  return [...new Set(values)]
}

export function chartGrid(chart: AnswerChart): ChartGrid {
  const xIndex = columnIndex(chart, chart.x)
  const categories = distinct(chart.rows.map((row) => keyOf(row[xIndex])))
  if (chart.series === null) {
    return {
      categories,
      series: chart.y.map((name) => {
        const yIndex = columnIndex(chart, name)
        const byCategory = new Map(chart.rows.map((row) => [keyOf(row[xIndex]), numberOf(row[yIndex])]))
        return { name, values: categories.map((category) => byCategory.get(category) ?? null) }
      }),
    }
  }
  const seriesIndex = columnIndex(chart, chart.series)
  const valueIndex = columnIndex(chart, chart.y[0])
  const seriesNames = distinct(chart.rows.map((row) => keyOf(row[seriesIndex])))
  const cells = new Map(chart.rows.map((row) => [`${keyOf(row[seriesIndex])}\u0000${keyOf(row[xIndex])}`, numberOf(row[valueIndex])]))
  return {
    categories,
    series: seriesNames.map((name) => ({ name, values: categories.map((category) => cells.get(`${name}\u0000${category}`) ?? null) })),
  }
}

export interface ChartLink {
  source: string
  target: string
  value: number
}

export function chartLinks(chart: AnswerChart): ChartLink[] {
  if (chart.series === null) return []
  const sourceIndex = columnIndex(chart, chart.x)
  const targetIndex = columnIndex(chart, chart.series)
  const valueIndex = columnIndex(chart, chart.y[0])
  return chart.rows.flatMap((row) => {
    const source = keyOf(row[sourceIndex])
    const target = keyOf(row[targetIndex])
    const value = numberOf(row[valueIndex])
    return source !== '' && target !== '' && source !== target && value !== null && value > 0 ? [{ source, target, value }] : []
  })
}

export function hasCycle(links: readonly ChartLink[]): boolean {
  const next = new Map<string, string[]>()
  links.forEach((link) => next.set(link.source, [...(next.get(link.source) ?? []), link.target]))
  const done = new Set<string>()
  const visiting = new Set<string>()
  const visit = (node: string): boolean => {
    if (visiting.has(node)) return true
    if (done.has(node)) return false
    visiting.add(node)
    const cyclic = (next.get(node) ?? []).some(visit)
    visiting.delete(node)
    done.add(node)
    return cyclic
  }
  return [...next.keys()].some(visit)
}

export function chartPoints(chart: AnswerChart): { group: string; x: number; y: number; row: number }[] {
  const xIndex = columnIndex(chart, chart.x)
  const yIndex = columnIndex(chart, chart.y[0])
  const groupIndex = chart.series === null ? -1 : columnIndex(chart, chart.series)
  return chart.rows.flatMap((row, index) => {
    const x = numberOf(row[xIndex])
    const y = numberOf(row[yIndex])
    return x !== null && y !== null ? [{ group: groupIndex < 0 ? '' : keyOf(row[groupIndex]), x, y, row: index }] : []
  })
}

export function drawable(chart: AnswerChart): boolean {
  if (chart.type === 'sankey') {
    const links = chartLinks(chart)
    return links.length > 0 && !hasCycle(links)
  }
  if (chart.type === 'scatter') return chartPoints(chart).length > 0
  return chartGrid(chart).series.some((series) => series.values.some((value) => value !== null))
}
