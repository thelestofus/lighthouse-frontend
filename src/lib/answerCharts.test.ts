import { describe, expect, it } from 'vitest'
import type { AnswerChart } from '../services/types/ask'
import { chartGrid, chartLinks, chartOf, chartPoints, drawable, hasCycle, numberOf } from './answerCharts'

function chart(change: Partial<AnswerChart>): AnswerChart {
  return { id: 'c1', type: 'bar', title: 'T', unit: 'count', x: 'unit', y: ['overdue'], series: null, columns: ['unit', 'overdue'], rows: [['Sales', 3], ['IT', '5']], truncated: false, ...change }
}

describe('chartOf', () => {
  it('keeps the note of the chart when it has one', () => {
    expect(chartOf({ id: 'c1', type: 'bar', title: 'T', note: '  Last 12 months  ', unit: 'count', x: 'unit', y: ['total'], rows: [{ unit: 'IT', total: 1 }] })?.note).toBe('Last 12 months')
    expect(chartOf({ id: 'c1', type: 'bar', title: 'T', note: ' ', unit: 'count', x: 'unit', y: ['total'], rows: [{ unit: 'IT', total: 1 }] })).not.toHaveProperty('note')
  })

  it('derives the columns from the mapping and the first object row', () => {
    expect(chartOf({ id: 'c1', type: 'scatter', title: 'Cost', unit: 'currency', x: 'hours', y: ['cost'], series: 'unit', rows: [{ hours: 2, cost: 100, unit: 'IT', person: 'Ana' }] })).toEqual({
      id: 'c1',
      type: 'scatter',
      title: 'Cost',
      unit: 'currency',
      x: 'hours',
      y: ['cost'],
      series: 'unit',
      columns: ['hours', 'cost', 'unit', 'person'],
      rows: [[2, 100, 'IT', 'Ana']],
      truncated: false,
    })
  })

  it('refuses charts without values, with an unknown series column or with nested cells', () => {
    expect(chartOf({ id: 'c1', type: 'bar', title: 'T', unit: 'count', x: 'a', y: [], rows: [{ a: 1 }] })).toBeNull()
    expect(chartOf({ id: 'c1', type: 'bar', title: 'T', unit: 'count', x: 'a', y: ['b'], series: 'z', columns: ['a', 'b'], rows: [[1, 2]] })).toBeNull()
    expect(chartOf({ id: 'c1', type: 'bar', title: 'T', unit: 'count', x: 'a', y: ['b'], rows: [{ a: { nested: true }, b: Infinity }] })?.rows).toEqual([[null, null]])
    expect(chartOf('c1')).toBeNull()
  })
})

describe('numberOf', () => {
  it('reads numbers and numeric text from the database and nothing else', () => {
    expect([numberOf(3), numberOf('12'), numberOf(' -4.5 '), numberOf('1e3'), numberOf('12 h'), numberOf(true), numberOf(null), numberOf(Number.NaN)]).toEqual([3, 12, -4.5, 1000, null, null, null, null])
  })
})

describe('chartGrid', () => {
  it('uses each value column as a series when no series column is given', () => {
    expect(chartGrid(chart({ y: ['overdue', 'done'], columns: ['unit', 'overdue', 'done'], rows: [['Sales', 3, '7'], ['IT', null, 2]] }))).toEqual({
      categories: ['Sales', 'IT'],
      series: [
        { name: 'overdue', values: [3, null] },
        { name: 'done', values: [7, 2] },
      ],
    })
  })

  it('pivots long rows by the series column and leaves gaps empty', () => {
    const long = chart({ type: 'stacked_bar', series: 'state', columns: ['unit', 'state', 'overdue'], rows: [['Sales', 'OVERDUE', 3], ['Sales', 'DUE_SOON', 1], ['IT', 'OVERDUE', 2]] })
    expect(chartGrid(long)).toEqual({
      categories: ['Sales', 'IT'],
      series: [
        { name: 'OVERDUE', values: [3, 2] },
        { name: 'DUE_SOON', values: [1, null] },
      ],
    })
  })
})

describe('flows and points', () => {
  const flow = chart({ type: 'sankey', x: 'from', series: 'to', y: ['people'], columns: ['from', 'to', 'people'], rows: [['Requested', 'Approved', 5], ['Approved', 'Completed', '3'], ['Approved', 'Approved', 1], ['Requested', 'Rejected', 0]] })

  it('keeps only positive links between different nodes', () => {
    expect(chartLinks(flow)).toEqual([
      { source: 'Requested', target: 'Approved', value: 5 },
      { source: 'Approved', target: 'Completed', value: 3 },
    ])
  })

  it('detects cycles so a flow that loops is shown as a table', () => {
    expect(hasCycle(chartLinks(flow))).toBe(false)
    expect(hasCycle([{ source: 'A', target: 'B', value: 1 }, { source: 'B', target: 'C', value: 1 }, { source: 'C', target: 'A', value: 1 }])).toBe(true)
    expect(drawable(flow)).toBe(true)
    expect(drawable(chart({ ...flow, rows: [['A', 'B', 1], ['B', 'A', 1]] }))).toBe(false)
  })

  it('keeps the row of each scatter point and skips rows without numbers', () => {
    const scatter = chart({ type: 'scatter', x: 'hours', y: ['cost'], series: 'unit', columns: ['hours', 'cost', 'unit'], rows: [[2, '100', 'IT'], ['n/a', 5, 'HR'], [4, 50, 'HR']] })
    expect(chartPoints(scatter)).toEqual([
      { group: 'IT', x: 2, y: 100, row: 0 },
      { group: 'HR', x: 4, y: 50, row: 2 },
    ])
    expect(drawable(chart({ rows: [['Sales', null]] }))).toBe(false)
  })
})
