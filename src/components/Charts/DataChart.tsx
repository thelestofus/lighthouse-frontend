import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ECharts } from 'echarts/core'
import { useI18n } from '../../i18n/useI18n'
import type { I18n } from '../../i18n/context'
import { drawable, keyOf, numberOf } from '../../lib/answerCharts'
import { CHART_LABELS, TERMS } from '../../lib/answerTerms'
import { cellText, chartOption, chartSize } from '../../lib/chartOptions'
import type { ChartTheme, ChartText, StatusTone } from '../../lib/chartOptions'
import { csvBlob, toCsv } from '../../lib/csv'
import { cx } from '../../lib/cx'
import { saveBlob } from '../../lib/fileDownload'
import type { AnswerChart as Chart, ChartUnit } from '../../services/types/ask'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { VisuallyHidden } from '../Layout/Blocks'
import { isStateKey, STATES } from '../StateBadge/StateBadge'
import type { StateKey, StateTone } from '../StateBadge/StateBadge'
import { StatTile } from './StatTile'
import styles from './DataChart.module.css'

const NO_VALUE = '—'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?$/
const TONES: Record<StateTone, StatusTone> = { blue: 'good', amber: 'warning', red: 'bad', muted: 'neutral', ink: 'active' }
const CURRENCY = 'EUR'
const MAX_KPIS = 8
const PRINT_WIDTH = 600

const loadRuntime = () => import('./echartsRuntime')

function stateOf(key: string): StateKey | null {
  if (isStateKey(key)) return key
  return TERMS[key]?.state ?? null
}

function digits(value: number): number {
  if (Number.isInteger(value)) return 0
  return Math.abs(value) < 10 ? 2 : 1
}

function chartText({ t, fmt }: Pick<I18n, 't' | 'fmt'>, unit: ChartUnit): ChartText {
  const format = (value: number, axis: boolean): string => {
    if (unit === 'percent') return fmt.percent(value, Number.isInteger(value) ? 0 : 1)
    if (unit === 'currency') return fmt.money(value, CURRENCY)
    if (unit === 'hours') return axis ? `${fmt.number(value, digits(value))} h` : fmt.duration(value)
    return fmt.number(value, digits(value))
  }
  return {
    label: (key) => {
      const state = stateOf(key)
      if (state) return t(state)
      if (TERMS[key]) return t(TERMS[key].label)
      if (CHART_LABELS.has(key)) return t(key)
      if (ISO_DATE.test(key)) return fmt.date(key)
      return key === '' ? NO_VALUE : key
    },
    value: (value) => (value === null ? NO_VALUE : format(value, false)),
    axis: (value) => format(value, true),
    number: (value) => fmt.number(value, digits(value)),
    share: (part) => fmt.percent(part * 100, 0),
    status: (key) => {
      const state = stateOf(key)
      return state ? TONES[STATES[state][0]] : null
    },
  }
}

function readTheme(element: Element): ChartTheme {
  const css = getComputedStyle(element)
  const token = (name: string) => css.getPropertyValue(name).trim()
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return {
    categorical: [1, 2, 3, 4, 5, 6, 7, 8].map((slot) => token(`--chart-${slot}`)),
    sequential: [100, 200, 300, 400, 500, 600, 700].map((step) => token(`--chart-seq-${step}`)),
    status: { good: token('--chart-status-good'), warning: token('--chart-status-warning'), bad: token('--chart-status-bad'), neutral: token('--chart-status-neutral'), active: token('--chart-status-active') },
    ink: token('--color-ink'),
    muted: token('--color-muted'),
    grid: token('--chart-grid'),
    axis: token('--chart-axis'),
    surface: token('--color-bg'),
    border: token('--color-border'),
    labelLight: token('--chart-label-light'),
    labelDark: token('--chart-label-dark'),
    font: token('--font-family'),
    animate: !reduced,
  }
}

function useChartText(unit: ChartUnit): ChartText {
  const { t, fmt } = useI18n()
  return useMemo(() => chartText({ t, fmt }, unit), [t, fmt, unit])
}

function useThemeVersion(): number {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const observer = new MutationObserver(() => setVersion((current) => current + 1))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return version
}

function useResize(instance: ECharts | null, element: HTMLElement | null) {
  useEffect(() => {
    if (!instance || !element) return
    const print = typeof window.matchMedia === 'function' ? window.matchMedia('print') : null
    const resize = () => instance.resize(print?.matches ? { width: Math.min(element.clientWidth, PRINT_WIDTH) } : undefined)
    const beforePrint = () => instance.resize({ width: Math.min(element.clientWidth, PRINT_WIDTH) })
    const afterPrint = () => instance.resize()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize)
    observer?.observe(element)
    print?.addEventListener('change', resize)
    window.addEventListener('beforeprint', beforePrint)
    window.addEventListener('afterprint', afterPrint)
    return () => {
      observer?.disconnect()
      print?.removeEventListener('change', resize)
      window.removeEventListener('beforeprint', beforePrint)
      window.removeEventListener('afterprint', afterPrint)
    }
  }, [instance, element])
}

function Canvas({ chart, onFail }: { chart: Chart; onFail: () => void }) {
  const { t } = useI18n()
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [instance, setInstance] = useState<ECharts | null>(null)
  const failed = useRef(onFail)
  failed.current = onFail
  const text = useChartText(chart.unit)
  const themeVersion = useThemeVersion()
  useResize(instance, element)

  useEffect(() => {
    if (!element) return
    let alive = true
    let created: ECharts | null = null
    loadRuntime()
      .then(({ init }) => {
        if (!alive) return
        created = init(element, undefined, { renderer: 'svg' })
        setInstance(created)
      })
      .catch(() => {
        if (alive) failed.current()
      })
    return () => {
      alive = false
      created?.dispose()
      setInstance(null)
    }
  }, [element])

  useEffect(() => {
    if (!instance || !element) return
    try {
      instance.setOption(chartOption(chart, readTheme(element), text), true)
    } catch {
      failed.current()
    }
  }, [instance, element, chart, text, themeVersion])

  return <div ref={setElement} role="img" aria-label={t('Chart: {0}', chart.title)} className={cx(styles.canvas, styles[chartSize(chart)], !instance && styles.pending)} />
}

function KpiRow({ chart }: { chart: Chart }) {
  const text = useChartText(chart.unit)
  const xIndex = chart.columns.indexOf(chart.x)
  const byColumn = chart.rows.length === 1 && chart.y.length > 1
  const tiles = byColumn
    ? chart.y.map((name) => ({ label: text.label(name), value: numberOf(chart.rows[0][chart.columns.indexOf(name)]) }))
    : chart.rows.map((row) => ({ label: text.label(keyOf(row[xIndex])), value: numberOf(row[chart.columns.indexOf(chart.y[0])]) }))
  return (
    <div className={styles.kpis}>
      {tiles.slice(0, MAX_KPIS).map((tile, index) => (
        <StatTile key={index} label={tile.label} value={text.value(tile.value)} />
      ))}
    </div>
  )
}

function ChartTable({ chart }: { chart: Chart }) {
  const text = useChartText(chart.unit)
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption><VisuallyHidden>{chart.title}</VisuallyHidden></caption>
        <thead>
          <tr>
            {chart.columns.map((column) => (
              <th key={column} scope="col">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, index) => {
                const content = cellText(chart, index, cell, text)
                if (index === 0) return <th key={index} scope="row" className={styles.rowHead}>{content}</th>
                return <td key={index} className={cx(numberOf(cell) !== null && styles.number)}>{content}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function exportCsv(chart: Chart) {
  saveBlob(csvBlob(toCsv(chart.columns, chart.rows.map((row) => row.map(keyOf)))), 'lighthouse-chart.csv')
}

function useShownChart(chart: Chart): Chart {
  const { t, has } = useI18n()
  return useMemo(() => {
    const known = (text: string) => (has(text) ? t(text) : text)
    return { ...chart, title: known(chart.title), ...(chart.note ? { note: known(chart.note) } : {}) }
  }, [chart, t, has])
}

export function DataChart({ chart: source }: { chart: Chart }) {
  const { t } = useI18n()
  const chart = useShownChart(source)
  const titleId = useId()
  const [showTable, setShowTable] = useState(false)
  const [failed, setFailed] = useState(false)
  const kpi = chart.type === 'kpi'
  const broken = failed || (!kpi && !drawable(chart))
  const tableOpen = showTable || broken
  return (
    <figure className={styles.figure} aria-labelledby={chart.title ? titleId : undefined}>
      {chart.title && <figcaption id={titleId} className={styles.title}>{chart.title}</figcaption>}
      {chart.note && <p className={styles.note}>{chart.note}</p>}
      {kpi && <KpiRow chart={chart} />}
      {!kpi && !broken && <Canvas chart={chart} onFail={() => setFailed(true)} />}
      {broken && <p role="status" className={styles.note}>{t('This chart could not be drawn. The data is shown as a table.')}</p>}
      {chart.truncated && <p className={styles.note}>{t('Showing the first {0} rows of a longer result.', chart.rows.length)}</p>}
      <div className={styles.actions}>
        {!broken && (
          <Button kind="out" size="sm" aria-expanded={tableOpen} onClick={() => setShowTable((open) => !open)}>
            <Icon name="list" />
            {tableOpen ? t('Hide data table') : t('Show data table')}
          </Button>
        )}
        <Button kind="out" size="sm" onClick={() => exportCsv(chart)}>
          <Icon name="download" />
          {t('Export CSV')}
        </Button>
      </div>
      {tableOpen && <ChartTable chart={chart} />}
    </figure>
  )
}
