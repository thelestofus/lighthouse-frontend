import type { DefaultLabelFormatterCallbackParams, TooltipComponentFormatterCallbackParams } from 'echarts'
import type { BarSeriesOption, FunnelSeriesOption, HeatmapSeriesOption, LineSeriesOption, SankeySeriesOption, ScatterSeriesOption, TreemapSeriesOption } from 'echarts/charts'
import type { GridComponentOption, LegendComponentOption, TooltipComponentOption, VisualMapComponentOption } from 'echarts/components'
import type { ComposeOption } from 'echarts/core'
import type { AnswerChart, ChartCell, ChartType } from '../services/types/ask'
import { chartGrid, chartLinks, chartPoints, keyOf, numberOf } from './answerCharts'
import type { ChartGrid } from './answerCharts'

export type ChartOption = ComposeOption<
  | BarSeriesOption
  | LineSeriesOption
  | HeatmapSeriesOption
  | ScatterSeriesOption
  | FunnelSeriesOption
  | TreemapSeriesOption
  | SankeySeriesOption
  | GridComponentOption
  | LegendComponentOption
  | TooltipComponentOption
  | VisualMapComponentOption
>

export type StatusTone = 'good' | 'warning' | 'bad' | 'neutral' | 'active'

export interface ChartTheme {
  categorical: readonly string[]
  sequential: readonly string[]
  status: Readonly<Record<StatusTone, string>>
  ink: string
  muted: string
  grid: string
  axis: string
  surface: string
  border: string
  labelLight: string
  labelDark: string
  font: string
  animate: boolean
}

export interface ChartText {
  label: (key: string) => string
  value: (value: number | null) => string
  axis: (value: number) => string
  number: (value: number) => string
  share: (part: number) => string
  status: (key: string) => StatusTone | null
}

export type ChartSize = 'short' | 'medium' | 'tall' | 'extraTall'

const BAR_WIDTH = 24
const SEGMENT_WIDTH = 32
const RADIUS = 4
const MARKER = 8
const DIRECT_LABEL_LIMIT = 15
const SYMBOL_LIMIT = 24
const SEGMENT_LABEL_SHARE = 0.08
const PLOT_RIGHT = 24
const LABEL_CHAR_WIDTH = 7
const LABEL_GAP = 8
const MAX_LABEL_ROOM = 120
const TOOLTIP_CSS = 'box-shadow: var(--shadow-menu); border-radius: var(--radius-8);'
const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character)
}

function luminance(hex: string): number | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const channel = (offset: number) => {
    const value = parseInt(match[1].slice(offset, offset + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
}

function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export function labelOn(fill: string, theme: ChartTheme): string {
  const background = luminance(fill)
  const light = luminance(theme.labelLight)
  const dark = luminance(theme.labelDark)
  if (background === null || light === null || dark === null) return theme.labelLight
  return contrast(background, dark) > contrast(background, light) ? theme.labelDark : theme.labelLight
}

export function colorsFor(keys: readonly string[], theme: ChartTheme, text: ChartText): string[] {
  const tones = keys.map(text.status)
  if (tones.length > 0 && tones.every((tone) => tone !== null)) return tones.map((tone) => theme.status[tone ?? 'neutral'])
  return keys.map((_, index) => theme.categorical[index % theme.categorical.length])
}

export function cellText(chart: AnswerChart, column: number, cell: ChartCell, text: ChartText): string {
  const name = chart.columns[column]
  const value = numberOf(cell)
  if (chart.y.includes(name)) return text.value(value)
  if (value !== null && typeof cell === 'number') return text.number(value)
  return text.label(keyOf(cell))
}

export function chartSize(chart: AnswerChart): ChartSize {
  if (chart.type === 'segmented' || chart.type === 'kpi') return 'short'
  if (chart.type === 'treemap' || chart.type === 'sankey') return 'tall'
  const grid = chartGrid(chart)
  const count = chart.type === 'heatmap' ? grid.series.length : grid.categories.length
  const sized = chart.type === 'bar' || chart.type === 'stacked_bar' || chart.type === 'heatmap'
  if (!sized || count <= 8) return 'medium'
  return count <= 16 ? 'tall' : 'extraTall'
}

function line(label: string, value: string, marker = ''): string {
  return `${marker}${escapeHtml(label)}: <b>${escapeHtml(value)}</b>`
}

function tooltip(title: string, lines: readonly string[]): string {
  return [`<b>${escapeHtml(title)}</b>`, ...lines].join('<br/>')
}

function markerOf(params: DefaultLabelFormatterCallbackParams | undefined): string {
  return typeof params?.marker === 'string' ? params.marker : ''
}

function asList(params: TooltipComponentFormatterCallbackParams): DefaultLabelFormatterCallbackParams[] {
  return Array.isArray(params) ? params : [params]
}

function base(theme: ChartTheme, formatter: (params: TooltipComponentFormatterCallbackParams) => string, trigger: 'axis' | 'item'): ChartOption {
  return {
    animation: theme.animate,
    textStyle: { fontFamily: theme.font, color: theme.ink },
    tooltip: {
      trigger,
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.border,
      borderWidth: 1,
      textStyle: { color: theme.ink, fontFamily: theme.font, fontSize: 13 },
      extraCssText: TOOLTIP_CSS,
      formatter,
    },
  }
}

function legend(names: readonly string[], theme: ChartTheme): LegendComponentOption | undefined {
  if (names.length < 2) return undefined
  return { type: 'scroll', top: 0, left: 0, icon: 'roundRect', itemWidth: 12, itemHeight: 12, itemGap: 16, textStyle: { color: theme.muted, fontFamily: theme.font } }
}

function plotArea(top: number, bottom = 8): GridComponentOption {
  return { left: 8, right: PLOT_RIGHT, top, bottom, outerBoundsMode: 'same', outerBoundsContain: 'axisLabel' }
}

function categoryLabel(theme: ChartTheme, count: number, horizontal: boolean) {
  if (horizontal || count > WRAPPED_CATEGORIES) return { color: theme.muted, width: 160, overflow: 'truncate' as const, hideOverlap: true }
  return { color: theme.muted, width: WRAPPED_WIDTH, overflow: 'break' as const, interval: 0, hideOverlap: false }
}

function axes(theme: ChartTheme, text: ChartText, categories: readonly string[], horizontal: boolean) {
  const category = {
    type: 'category' as const,
    data: categories.map(text.label),
    inverse: horizontal,
    axisLine: { lineStyle: { color: theme.axis } },
    axisTick: { show: false },
    axisLabel: categoryLabel(theme, categories.length, horizontal),
  }
  const value = {
    type: 'value' as const,
    axisLine: { show: false },
    splitLine: { lineStyle: { color: theme.grid, width: 1 } },
    axisLabel: { color: theme.muted, hideOverlap: true, formatter: (tick: number) => text.axis(tick) },
  }
  return horizontal ? { xAxis: value, yAxis: category } : { xAxis: category, yAxis: value }
}

const BARS: ReadonlySet<ChartType> = new Set(['bar', 'column', 'stacked_bar', 'stacked_column'])
const VERTICAL: ReadonlySet<ChartType> = new Set(['column', 'stacked_column'])
const STACKED: ReadonlySet<ChartType> = new Set(['stacked_bar', 'stacked_column'])
const WRAPPED_CATEGORIES = 12
const WRAPPED_WIDTH = 88

function radius(horizontal: boolean): number[] {
  return horizontal ? [0, RADIUS, RADIUS, 0] : [RADIUS, RADIUS, 0, 0]
}

function barSeries(chart: AnswerChart, grid: ChartGrid, theme: ChartTheme, text: ChartText): BarSeriesOption[] {
  const horizontal = !VERTICAL.has(chart.type)
  const stacked = STACKED.has(chart.type)
  const single = grid.series.length === 1
  const statusColors = single && grid.categories.every((category) => text.status(category) !== null) ? colorsFor(grid.categories, theme, text) : null
  return grid.series.map((series, index) => ({
    type: 'bar',
    name: text.label(series.name),
    stack: stacked ? 'total' : undefined,
    barMaxWidth: BAR_WIDTH,
    itemStyle: { borderRadius: !stacked || index === grid.series.length - 1 ? radius(horizontal) : 0 },
    emphasis: { focus: 'series' },
    label: {
      show: directLabels(grid),
      position: horizontal ? 'right' : 'top',
      color: theme.ink,
      formatter: (params: DefaultLabelFormatterCallbackParams) => text.value(series.values[params.dataIndex] ?? null),
    },
    data: series.values.map((value, position) => (statusColors ? { value: value ?? 0, itemStyle: { color: statusColors[position] } } : value)),
  }))
}

function lineSeries(chart: AnswerChart, grid: ChartGrid, text: ChartText): LineSeriesOption[] {
  return grid.series.map((series) => ({
    type: 'line',
    name: text.label(series.name),
    data: series.values,
    lineStyle: { width: 2 },
    symbol: 'circle',
    symbolSize: MARKER,
    showSymbol: grid.categories.length <= SYMBOL_LIMIT,
    connectNulls: false,
    emphasis: { focus: 'series' },
    areaStyle: chart.type === 'area' ? { opacity: 0.1 } : undefined,
  }))
}

function axisTooltip(grid: ChartGrid, text: ChartText) {
  return (params: TooltipComponentFormatterCallbackParams) => {
    const items = asList(params)
    const index = items[0]?.dataIndex ?? 0
    const lines = items.map((item) => line(text.label(grid.series[item.seriesIndex ?? 0]?.name ?? ''), text.value(grid.series[item.seriesIndex ?? 0]?.values[index] ?? null), markerOf(item)))
    return tooltip(text.label(grid.categories[index] ?? ''), lines)
  }
}

function directLabels(grid: ChartGrid): boolean {
  return grid.series.length === 1 && grid.categories.length <= DIRECT_LABEL_LIMIT
}

function labelRoom(grid: ChartGrid, text: ChartText): number {
  const longest = Math.max(0, ...grid.series.flatMap((series) => series.values.map((value) => text.value(value).length)))
  return Math.min(MAX_LABEL_ROOM, Math.max(PLOT_RIGHT, longest * LABEL_CHAR_WIDTH + LABEL_GAP))
}

function axisChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const grid = chartGrid(chart)
  const bars = BARS.has(chart.type)
  const horizontal = bars && !VERTICAL.has(chart.type)
  const names = grid.series.map((series) => text.label(series.name))
  const shownLegend = legend(names, theme)
  return {
    ...base(theme, axisTooltip(grid, text), 'axis'),
    color: colorsFor(grid.series.map((series) => series.name), theme, text),
    legend: shownLegend,
    grid: { ...plotArea(shownLegend ? 40 : 16), right: horizontal && directLabels(grid) ? labelRoom(grid, text) : PLOT_RIGHT },
    ...axes(theme, text, grid.categories, horizontal),
    series: bars ? barSeries(chart, grid, theme, text) : lineSeries(chart, grid, text),
  }
}

function heatmapChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const grid = chartGrid(chart)
  const values = grid.series.flatMap((series) => series.values).filter((value): value is number => value !== null)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const formatter = (params: TooltipComponentFormatterCallbackParams) => {
    const [item] = asList(params)
    const [column, row] = Array.isArray(item?.value) ? item.value : [0, 0]
    const series = grid.series[Number(row)]
    return tooltip(`${text.label(grid.categories[Number(column)] ?? '')} · ${text.label(series?.name ?? '')}`, [line(chart.y[0], text.value(series?.values[Number(column)] ?? null))])
  }
  const shape = axes(theme, text, grid.categories, false)
  return {
    ...base(theme, formatter, 'item'),
    grid: plotArea(8, 56),
    xAxis: { ...shape.xAxis, splitArea: { show: false } },
    yAxis: { type: 'category', inverse: true, data: grid.series.map((series) => text.label(series.name)), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: theme.muted, width: 160, overflow: 'truncate' } },
    visualMap: {
      type: 'continuous',
      min,
      max: max > min ? max : min + 1,
      calculable: false,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemHeight: 160,
      inRange: { color: [...theme.sequential] },
      text: [text.axis(max), text.axis(min)],
      textGap: 8,
      textStyle: { color: theme.muted },
    },
    series: [{
      type: 'heatmap',
      name: chart.y[0],
      itemStyle: { borderColor: theme.surface, borderWidth: 1 },
      data: grid.series.flatMap((series, row) => series.values.map((value, column) => [column, row, value ?? '-'])),
    }],
  }
}

function scatterChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const points = chartPoints(chart)
  const groups = [...new Set(points.map((point) => point.group))]
  const formatter = (params: TooltipComponentFormatterCallbackParams) => {
    const [item] = asList(params)
    const row = chart.rows[Array.isArray(item?.value) ? Number(item.value[2]) : 0] ?? []
    const group = groups[item?.seriesIndex ?? 0] ?? ''
    return tooltip(group === '' ? chart.title : text.label(group), row.map((cell, column) => line(chart.columns[column], cellText(chart, column, cell, text))))
  }
  const names = groups.map(text.label)
  const shownLegend = legend(names, theme)
  const valueAxis = (name: string, format: (value: number) => string) => ({
    type: 'value' as const,
    name,
    nameLocation: 'middle' as const,
    nameGap: 32,
    nameTextStyle: { color: theme.muted },
    scale: true,
    axisLine: { lineStyle: { color: theme.axis } },
    splitLine: { lineStyle: { color: theme.grid, width: 1 } },
    axisLabel: { color: theme.muted, formatter: format },
  })
  return {
    ...base(theme, formatter, 'item'),
    color: colorsFor(groups, theme, text),
    legend: shownLegend,
    grid: { ...plotArea(shownLegend ? 40 : 16, 32), left: 40, outerBoundsContain: 'all' },
    xAxis: valueAxis(chart.x, text.number),
    yAxis: valueAxis(chart.y[0], text.axis),
    series: groups.map((group, index) => ({
      type: 'scatter',
      name: names[index],
      symbolSize: MARKER + 2,
      itemStyle: { opacity: 0.85 },
      data: points.filter((point) => point.group === group).map((point) => [point.x, point.y, point.row]),
    })),
  }
}

function funnelTooltip(chart: AnswerChart, grid: ChartGrid, text: ChartText) {
  return (params: TooltipComponentFormatterCallbackParams) => {
    const [item] = asList(params)
    const index = item?.dataIndex ?? 0
    return tooltip(text.label(grid.categories[index] ?? ''), [line(chart.y[0], text.value(grid.series[0]?.values[index] ?? null), markerOf(item))])
  }
}

function funnelChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const grid = chartGrid(chart)
  const values = grid.series[0]?.values ?? []
  return {
    ...base(theme, funnelTooltip(chart, grid, text), 'item'),
    series: [{
      type: 'funnel',
      name: chart.y[0],
      sort: 'none',
      gap: 2,
      left: '4%',
      top: 16,
      bottom: 16,
      width: '56%',
      minSize: '8%',
      itemStyle: { color: theme.categorical[0], borderColor: theme.surface, borderWidth: 1 },
      label: { show: true, position: 'right', color: theme.ink, formatter: (params: DefaultLabelFormatterCallbackParams) => `${params.name} · ${text.value(values[params.dataIndex] ?? null)}` },
      labelLine: { lineStyle: { color: theme.axis } },
      data: grid.categories.map((category, index) => ({ name: text.label(category), value: values[index] ?? 0 })),
    }],
  }
}

interface TreeNode {
  name: string
  value: number
  itemStyle: { color: string }
  label: { color: string }
  children?: TreeNode[]
}

function treeNodes(chart: AnswerChart, theme: ChartTheme, text: ChartText): TreeNode[] {
  const grid = chartGrid(chart)
  const leaf = (name: string, value: number | null, color: string): TreeNode[] => (value !== null && value > 0 ? [{ name: text.label(name), value, itemStyle: { color }, label: { color: labelOn(color, theme) } }] : [])
  if (chart.series === null) {
    const values = grid.series[0]?.values ?? []
    const colors = grid.categories.length <= theme.categorical.length ? colorsFor(grid.categories, theme, text) : grid.categories.map(() => theme.categorical[0])
    return grid.categories.flatMap((category, index) => leaf(category, values[index] ?? null, colors[index]))
  }
  const colors = grid.series.length <= theme.categorical.length ? colorsFor(grid.series.map((series) => series.name), theme, text) : grid.series.map(() => theme.categorical[0])
  return grid.series.flatMap((series, index) => {
    const children = grid.categories.flatMap((category, position) => leaf(category, series.values[position] ?? null, colors[index]))
    const value = children.reduce((sum, child) => sum + child.value, 0)
    return children.length > 0 ? [{ name: text.label(series.name), value, itemStyle: { color: colors[index] }, label: { color: labelOn(colors[index], theme) }, children }] : []
  })
}

function treemapChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const formatter = (params: TooltipComponentFormatterCallbackParams) => {
    const [item] = asList(params)
    return tooltip(item?.name ?? '', [line(chart.y[0], text.value(typeof item?.value === 'number' ? item.value : null))])
  }
  return {
    ...base(theme, formatter, 'item'),
    series: [{
      type: 'treemap',
      name: chart.y[0],
      roam: false,
      nodeClick: false,
      breadcrumb: { show: false },
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      itemStyle: { borderColor: theme.surface, borderWidth: 2, gapWidth: 2 },
      upperLabel: { show: chart.series !== null, height: 24, color: theme.ink, backgroundColor: theme.surface, formatter: (params: DefaultLabelFormatterCallbackParams) => params.name },
      levels: [{ upperLabel: { show: false } }],
      label: { show: true, formatter: (params: DefaultLabelFormatterCallbackParams) => `${params.name}\n${text.value(typeof params.value === 'number' ? params.value : null)}` },
      data: treeNodes(chart, theme, text),
    }],
  }
}

function recordOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

function sankeyChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const links = chartLinks(chart)
  const nodes = [...new Set(links.flatMap((link) => [link.source, link.target]))]
  const colors = nodes.length <= theme.categorical.length ? colorsFor(nodes, theme, text) : nodes.map(() => theme.categorical[0])
  const formatter = (params: TooltipComponentFormatterCallbackParams) => {
    const [item] = asList(params)
    const data = recordOf(item?.data)
    const value = typeof item?.value === 'number' ? item.value : null
    if (item?.dataType === 'edge') return tooltip(`${text.label(String(data.source))} → ${text.label(String(data.target))}`, [line(chart.y[0], text.value(value))])
    return tooltip(text.label(item?.name ?? ''), [line(chart.y[0], text.value(value))])
  }
  return {
    ...base(theme, formatter, 'item'),
    series: [{
      type: 'sankey',
      left: 8,
      right: 160,
      top: 8,
      bottom: 8,
      nodeGap: 12,
      nodeWidth: 12,
      draggable: false,
      emphasis: { focus: 'adjacency' },
      label: { color: theme.ink, formatter: (params: DefaultLabelFormatterCallbackParams) => text.label(params.name) },
      lineStyle: { color: 'source', opacity: 0.3, curveness: 0.5 },
      data: nodes.map((name, index) => ({ name, itemStyle: { color: colors[index] } })),
      links,
    }],
  }
}

function segmentedChart(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  const grid = chartGrid(chart)
  const values = grid.series[0]?.values ?? []
  const parts = grid.categories.map((category, index) => ({ category, value: Math.max(0, values[index] ?? 0) })).filter((part) => part.value > 0)
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const colors = colorsFor(parts.map((part) => part.category), theme, text)
  const shownLegend = legend(parts.map((part) => part.category), theme)
  const formatter = (params: TooltipComponentFormatterCallbackParams) => {
    const [item] = asList(params)
    const part = parts[item?.seriesIndex ?? 0]
    return tooltip(text.label(part?.category ?? ''), [line(chart.y[0], `${text.value(part?.value ?? null)} (${text.share(total > 0 ? (part?.value ?? 0) / total : 0)})`, markerOf(item))])
  }
  const edge = (index: number): number[] => [index === 0 ? RADIUS : 0, index === parts.length - 1 ? RADIUS : 0, index === parts.length - 1 ? RADIUS : 0, index === 0 ? RADIUS : 0]
  return {
    ...base(theme, formatter, 'item'),
    color: colors,
    legend: shownLegend,
    grid: { left: 0, right: 0, top: shownLegend ? 40 : 8, bottom: 8 },
    xAxis: { type: 'value', show: false, max: total > 0 ? total : 1 },
    yAxis: { type: 'category', show: false, data: [chart.title] },
    series: parts.map((part, index) => ({
      type: 'bar',
      name: text.label(part.category),
      stack: 'total',
      barWidth: SEGMENT_WIDTH,
      itemStyle: { borderRadius: edge(index), borderColor: theme.surface, borderWidth: 1 },
      label: { show: total > 0 && part.value / total >= SEGMENT_LABEL_SHARE, position: 'inside', color: labelOn(colors[index], theme), formatter: () => text.share(part.value / total) },
      data: [part.value],
    })),
  }
}

export function chartOption(chart: AnswerChart, theme: ChartTheme, text: ChartText): ChartOption {
  if (chart.type === 'heatmap') return heatmapChart(chart, theme, text)
  if (chart.type === 'scatter') return scatterChart(chart, theme, text)
  if (chart.type === 'funnel') return funnelChart(chart, theme, text)
  if (chart.type === 'treemap') return treemapChart(chart, theme, text)
  if (chart.type === 'sankey') return sankeyChart(chart, theme, text)
  if (chart.type === 'segmented') return segmentedChart(chart, theme, text)
  return axisChart(chart, theme, text)
}
