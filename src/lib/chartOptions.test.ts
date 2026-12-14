import { describe, expect, it } from 'vitest'
import type { DefaultLabelFormatterCallbackParams, TooltipComponentFormatterCallbackParams } from 'echarts'
import type { AnswerChart } from '../services/types/ask'
import { cellText, chartOption, chartSize, colorsFor, escapeHtml, labelOn } from './chartOptions'
import type { ChartOption, ChartTheme, ChartText } from './chartOptions'

const theme: ChartTheme = {
  categorical: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  sequential: ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'],
  status: { good: '#2f4fb5', warning: '#8a5a00', bad: '#a31d38', neutral: '#506874', active: '#1b3a4b' },
  ink: '#1b3a4b',
  muted: '#506874',
  grid: '#e6eef0',
  axis: '#c3d7dc',
  surface: '#ffffff',
  border: '#d9e5e9',
  labelLight: '#ffffff',
  labelDark: '#0b0b0b',
  font: 'Hanken Grotesk',
  animate: false,
}

const STATUS: Record<string, 'good' | 'warning' | 'bad'> = { COMPLIANT: 'good', AT_RISK: 'warning', NON_COMPLIANT: 'bad' }

const text: ChartText = {
  label: (key) => (key === 'COMPLIANT' ? 'Compliant' : key === 'AT_RISK' ? 'At risk' : key === 'NON_COMPLIANT' ? 'Non-compliant' : key),
  value: (value) => (value === null ? '—' : `${value} u`),
  axis: (value) => `${value}`,
  number: (value) => `#${value}`,
  share: (part) => `${Math.round(part * 100)}%`,
  status: (key) => STATUS[key] ?? null,
}

function chart(change: Partial<AnswerChart>): AnswerChart {
  return { id: 'c1', type: 'bar', title: 'Overdue', unit: 'count', x: 'unit', y: ['overdue'], series: null, columns: ['unit', 'overdue'], rows: [['Sales', 3], ['IT', 5]], truncated: false, ...change }
}

type Formatter = (params: TooltipComponentFormatterCallbackParams) => string

function tooltipOf(option: ChartOption): Formatter {
  const tooltip = option.tooltip
  if (!tooltip || Array.isArray(tooltip) || typeof tooltip.formatter !== 'function') throw new Error('no tooltip formatter')
  return tooltip.formatter as Formatter
}

function seriesOf(option: ChartOption): Record<string, unknown>[] {
  return (Array.isArray(option.series) ? option.series : [option.series]) as Record<string, unknown>[]
}

function params(change: Record<string, unknown>): DefaultLabelFormatterCallbackParams {
  return { componentType: 'series', componentSubType: 'bar', componentIndex: 0, name: '', dataIndex: 0, data: null, value: null, $vars: [], ...change } as DefaultLabelFormatterCallbackParams
}

describe('axis charts', () => {
  it('draws a single horizontal bar series with the first row on top, a 24px cap, rounded data end and direct labels', () => {
    const option = chartOption(chart({}), theme, text)
    expect(option.yAxis).toMatchObject({ type: 'category', data: ['Sales', 'IT'], inverse: true })
    expect(option.xAxis).toMatchObject({ type: 'value', splitLine: { lineStyle: { color: '#e6eef0', width: 1 } } })
    expect(option.legend).toBeUndefined()
    expect(option.color).toEqual(['#257de0'])
    const [bar] = seriesOf(option)
    expect(bar).toMatchObject({ type: 'bar', name: 'overdue', barMaxWidth: 24, itemStyle: { borderRadius: [0, 4, 4, 0] }, data: [3, 5], label: { show: true, position: 'right', color: '#1b3a4b' } })
  })

  it('keeps room on the right for the direct labels of horizontal bars and hides overlapping ticks', () => {
    const labelled = chartOption(chart({ rows: [['Sales', 14900], ['IT', 3800]] }), theme, text)
    expect(labelled.grid).toMatchObject({ right: 57 })
    expect(labelled.xAxis).toMatchObject({ axisLabel: { hideOverlap: true } })
    const columns = chartOption(chart({ type: 'column' }), theme, text)
    expect(columns.grid).toMatchObject({ right: 24 })
    const stacked = chartOption(chart({ type: 'stacked_bar', series: 'state', columns: ['unit', 'state', 'overdue'], rows: [['Sales', 'OPEN', 14900], ['Sales', 'LATE', 1]] }), theme, text)
    expect(stacked.grid).toMatchObject({ right: 24 })
  })

  it('shows a legend, stacks and rounds only the last segment of stacked bars', () => {
    const stacked = chart({ type: 'stacked_bar', series: 'state', columns: ['unit', 'state', 'overdue'], rows: [['Sales', 'OPEN', 3], ['Sales', 'LATE', 1], ['IT', 'OPEN', 2]] })
    const option = chartOption(stacked, theme, text)
    expect(option.legend).toMatchObject({ type: 'scroll', top: 0 })
    const series = seriesOf(option)
    expect(series.map((item) => [item.name, item.stack, (item.itemStyle as { borderRadius: unknown }).borderRadius])).toEqual([
      ['OPEN', 'total', 0],
      ['LATE', 'total', [0, 4, 4, 0]],
    ])
    expect(series[1].data).toEqual([1, null])
    expect(option.color).toEqual(['#257de0', '#f47230'])
  })

  it('stacks vertical columns and wraps every label of short category axes', () => {
    const option = chartOption(chart({ type: 'stacked_column', x: 'month', series: 'state', columns: ['month', 'state', 'overdue'], rows: [['2026-10', 'OPEN', 3], ['2026-10', 'LATE', 1], ['2026-11', 'OPEN', 2]] }), theme, text)
    expect(option.xAxis).toMatchObject({ type: 'category', inverse: false, axisLabel: { interval: 0, overflow: 'break', width: 88, hideOverlap: false } })
    expect(seriesOf(option).map((item) => [item.stack, (item.itemStyle as { borderRadius: unknown }).borderRadius])).toEqual([
      ['total', 0],
      ['total', [4, 4, 0, 0]],
    ])
    const long = chartOption(chart({ type: 'column', rows: Array.from({ length: 13 }, (_, index) => [`2026-${index}`, index]) }), theme, text)
    expect(long.xAxis).toMatchObject({ axisLabel: { overflow: 'truncate', hideOverlap: true } })
  })

  it('colors status categories with the status colors and keeps their labels', () => {
    const option = chartOption(chart({ type: 'column', x: 'state', columns: ['state', 'overdue'], rows: [['COMPLIANT', 10], ['AT_RISK', 4], ['NON_COMPLIANT', 2]] }), theme, text)
    expect(option.xAxis).toMatchObject({ type: 'category', data: ['Compliant', 'At risk', 'Non-compliant'], inverse: false })
    expect(seriesOf(option)[0]).toMatchObject({
      itemStyle: { borderRadius: [4, 4, 0, 0] },
      data: [{ value: 10, itemStyle: { color: '#2f4fb5' } }, { value: 4, itemStyle: { color: '#8a5a00' } }, { value: 2, itemStyle: { color: '#a31d38' } }],
    })
  })

  it('draws lines 2px wide with 8px markers and a 10% wash for areas', () => {
    const area = chartOption(chart({ type: 'area', x: 'month', columns: ['month', 'overdue'], rows: [['2026-10', 1], ['2026-11', 2]] }), theme, text)
    expect(seriesOf(area)[0]).toMatchObject({ type: 'line', lineStyle: { width: 2 }, symbolSize: 8, showSymbol: true, areaStyle: { opacity: 0.1 } })
    expect(seriesOf(chartOption(chart({ type: 'line' }), theme, text))[0].areaStyle).toBeUndefined()
  })

  it('escapes every text in the axis tooltip', () => {
    const option = chartOption(chart({ rows: [['<img src=x onerror=alert(1)>', 3]] }), theme, text)
    const html = tooltipOf(option)([params({ dataIndex: 0, seriesIndex: 0, marker: '<span></span>' })])
    expect(html).toBe('<b>&lt;img src=x onerror=alert(1)&gt;</b><br/><span></span>overdue: <b>3 u</b>')
  })
})

describe('other forms', () => {
  it('maps a heatmap onto the sequential ramp and marks empty cells', () => {
    const option = chartOption(chart({ type: 'heatmap', x: 'month', series: 'unit', columns: ['month', 'unit', 'hours'], y: ['hours'], rows: [['2026-11', 'IT', 2], ['2026-12', 'IT', 6], ['2026-11', 'HR', 4]] }), theme, text)
    expect(option.visualMap).toMatchObject({ min: 2, max: 6, text: ['6', '2'], inRange: { color: theme.sequential } })
    expect(seriesOf(option)[0].data).toEqual([[0, 0, 2], [1, 0, 6], [0, 1, 4], [1, 1, '-']])
    expect(tooltipOf(option)(params({ value: [1, 0, 6] }))).toBe('<b>2026-12 · IT</b><br/>hours: <b>6 u</b>')
  })

  it('lists every column of the row in a scatter tooltip', () => {
    const scatter = chart({ type: 'scatter', unit: 'currency', x: 'hours', y: ['cost'], series: null, columns: ['hours', 'cost', 'person'], rows: [[2, 100, 'Ana & Bo']] })
    const option = chartOption(scatter, theme, text)
    expect(seriesOf(option)[0]).toMatchObject({ type: 'scatter', data: [[2, 100, 0]] })
    expect(tooltipOf(option)(params({ seriesIndex: 0, value: [2, 100, 0] }))).toBe('<b>Overdue</b><br/>hours: <b>#2</b><br/>cost: <b>100 u</b><br/>person: <b>Ana &amp; Bo</b>')
  })

  it('keeps the funnel order and labels each stage outside the shape', () => {
    const option = chartOption(chart({ type: 'funnel', x: 'stage', columns: ['stage', 'people'], y: ['people'], rows: [['Requested', 9], ['Approved', 6], ['Completed', 4]] }), theme, text)
    expect(seriesOf(option)[0]).toMatchObject({ type: 'funnel', sort: 'none', label: { position: 'right', color: '#1b3a4b' }, data: [{ name: 'Requested', value: 9 }, { name: 'Approved', value: 6 }, { name: 'Completed', value: 4 }] })
  })

  it('groups treemap tiles by the series column and picks a readable label color', () => {
    const option = chartOption(chart({ type: 'treemap', x: 'course', series: 'unit', columns: ['course', 'unit', 'hours'], y: ['hours'], rows: [['Java', 'IT', 4], ['SQL', 'IT', 2], ['Ethics', 'HR', 3], ['Zero', 'HR', 0]] }), theme, text)
    const [treemap] = seriesOf(option)
    expect(treemap.data).toEqual([
      { name: 'IT', value: 6, itemStyle: { color: '#257de0' }, label: { color: '#0b0b0b' }, children: [{ name: 'Java', value: 4, itemStyle: { color: '#257de0' }, label: { color: '#0b0b0b' } }, { name: 'SQL', value: 2, itemStyle: { color: '#257de0' }, label: { color: '#0b0b0b' } }] },
      { name: 'HR', value: 3, itemStyle: { color: '#f47230' }, label: { color: '#0b0b0b' }, children: [{ name: 'Ethics', value: 3, itemStyle: { color: '#f47230' }, label: { color: '#0b0b0b' } }] },
    ])
  })

  it('builds sankey nodes and links and escapes the edge tooltip', () => {
    const option = chartOption(chart({ type: 'sankey', x: 'from', series: 'to', columns: ['from', 'to', 'people'], y: ['people'], rows: [['Requested', 'Approved', 5], ['Approved', '<b>Done</b>', 3]] }), theme, text)
    const [sankey] = seriesOf(option)
    expect(sankey.data).toEqual([{ name: 'Requested', itemStyle: { color: '#257de0' } }, { name: 'Approved', itemStyle: { color: '#f47230' } }, { name: '<b>Done</b>', itemStyle: { color: '#00b894' } }])
    expect(sankey.links).toEqual([{ source: 'Requested', target: 'Approved', value: 5 }, { source: 'Approved', target: '<b>Done</b>', value: 3 }])
    expect(tooltipOf(option)(params({ dataType: 'edge', value: 3, data: { source: 'Approved', target: '<b>Done</b>' } }))).toBe('<b>Approved → &lt;b&gt;Done&lt;/b&gt;</b><br/>people: <b>3 u</b>')
  })

  it('splits one tall bar into labelled parts and hides labels on slivers', () => {
    const option = chartOption(chart({ type: 'segmented', x: 'state', columns: ['state', 'people'], y: ['people'], rows: [['COMPLIANT', 93], ['AT_RISK', 5], ['NON_COMPLIANT', 2], ['UNKNOWN', 0]] }), theme, text)
    const series = seriesOf(option)
    expect(series.map((item) => item.name)).toEqual(['Compliant', 'At risk', 'Non-compliant'])
    expect(option.color).toEqual(['#2f4fb5', '#8a5a00', '#a31d38'])
    expect(series.map((item) => (item.label as { show: boolean }).show)).toEqual([true, false, false])
    expect(series.map((item) => (item.itemStyle as { borderRadius: number[] }).borderRadius)).toEqual([[4, 0, 0, 4], [0, 0, 0, 0], [0, 4, 4, 0]])
    expect(tooltipOf(option)(params({ seriesIndex: 1, marker: '' }))).toBe('<b>At risk</b><br/>people: <b>5 u (5%)</b>')
  })
})

describe('helpers', () => {
  it('sizes the chart by its form and number of rows', () => {
    const rows = (count: number) => Array.from({ length: count }, (_, index) => [`U${index}`, index])
    expect([chartSize(chart({ rows: rows(8) })), chartSize(chart({ rows: rows(12) })), chartSize(chart({ rows: rows(30) })), chartSize(chart({ type: 'column', rows: rows(30) })), chartSize(chart({ type: 'segmented' })), chartSize(chart({ type: 'sankey' }))]).toEqual(['medium', 'tall', 'extraTall', 'medium', 'short', 'tall'])
  })

  it('formats cells by their role in the chart', () => {
    const scatter = chart({ columns: ['unit', 'overdue', 'people'], rows: [['COMPLIANT', '4', 7]] })
    expect([0, 1, 2].map((column) => cellText(scatter, column, scatter.rows[0][column], text))).toEqual(['Compliant', '4 u', '#7'])
  })

  it('uses status colors only when every key is a status', () => {
    expect(colorsFor(['COMPLIANT', 'AT_RISK'], theme, text)).toEqual(['#2f4fb5', '#8a5a00'])
    expect(colorsFor(['COMPLIANT', 'Sales'], theme, text)).toEqual(['#257de0', '#f47230'])
  })

  it('picks the label color with the higher contrast on a fill', () => {
    expect([labelOn('#6a4ce2', theme), labelOn('#257de0', theme), labelOn('#f2a600', theme), labelOn('var(--x)', theme)]).toEqual(['#ffffff', '#0b0b0b', '#0b0b0b', '#ffffff'])
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;')
  })
})
