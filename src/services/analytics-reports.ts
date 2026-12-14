import { chartsOf } from '../lib/answerCharts'
import { ApiError, apiJson } from './api'
import { dataSource, fromFixture } from './client'
import { REPORT_IDS } from './types/analytics'
import type { ApiReport, ApiReportList, Report, ReportDetail, ReportId, ReportRange, ReportSummary } from './types/analytics'

const REPORTS_PATH = '/api/learning/analytics/reports'
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/

interface ReportFixture extends ApiReportList {
  details: Partial<Record<ReportId, ApiReport>>
}

type Row = Record<string, unknown>

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function textOf(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function dayOf(value: unknown): string | null {
  return typeof value === 'string' && ISO_DAY.test(value) ? value.slice(0, 10) : null
}

function reportIdOf(value: unknown): ReportId | undefined {
  return REPORT_IDS.find((id) => id === value)
}

export function summariesOf(raw: unknown): ReportSummary[] {
  const items = isRecord(raw) && Array.isArray(raw.reports) ? raw.reports : []
  return items.flatMap((item: unknown) => {
    if (!isRecord(item)) return []
    const id = reportIdOf(item.id)
    const title = textOf(item.title)
    return id && title ? [{ id, title, description: textOf(item.description) }] : []
  })
}

export function detailOf(raw: unknown, id: ReportId): ReportDetail | null {
  if (!isRecord(raw) || (raw.id !== undefined && raw.id !== id)) return null
  return { id, title: textOf(raw.title), dataAsOf: dayOf(raw.dataAsOf), from: dayOf(raw.from), to: dayOf(raw.to), charts: chartsOf(raw.charts) }
}

function fixture(): Promise<ReportFixture> {
  return fromFixture(() => import('./fixtures/analytics/reports.json') as Promise<{ default: ReportFixture }>)
}

function reportPath(id: ReportId, range: ReportRange | null): string {
  const path = `${REPORTS_PATH}/${encodeURIComponent(id)}`
  return range ? `${path}?${new URLSearchParams({ from: range.from, to: range.to })}` : path
}

export async function listReports(): Promise<ReportSummary[]> {
  return summariesOf(dataSource() === 'api' ? await apiJson<unknown>(REPORTS_PATH) : await fixture())
}

async function fixtureReport(id: ReportId, range: ReportRange | null): Promise<unknown> {
  const detail = (await fixture()).details[id]
  return detail ? { ...detail, from: range?.from ?? null, to: range?.to ?? null } : null
}

export async function getReport(id: ReportId, range: ReportRange | null): Promise<ReportDetail | null> {
  if (dataSource() !== 'api') return detailOf(await fixtureReport(id, range), id)
  try {
    return detailOf(await apiJson<unknown>(reportPath(id, range)), id)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

export async function loadReports(ids: readonly ReportId[], range: ReportRange | null): Promise<Report[]> {
  const [offered, details] = await Promise.all([listReports(), Promise.all(ids.map((id) => getReport(id, range)))])
  return ids.flatMap((id, index) => {
    const summary = offered.find((item) => item.id === id)
    const detail = details[index]
    if (!summary || !detail) return []
    return [{ ...detail, title: detail.title || summary.title, description: summary.description }]
  })
}
