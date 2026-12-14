import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))
vi.mock('../../services/api-pages', async (original) => ({ ...(await original<object>()), todayIso: () => '2026-12-12' }))
vi.mock('../Charts/echartsRuntime', () => ({ init: () => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() }) }))

import fixture from '../../services/fixtures/analytics/reports.json'
import { renderWithProviders } from '../../test/render'
import { ReportsTab } from './ReportsTab'

const fetchMock = vi.fn<typeof fetch>()
const WAIT = { timeout: 3000 }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json' } })
}

type Reply = (id: string, url: string) => Response

const fromFixture: Reply = (id, url) => {
  const detail = Object.entries(fixture.details).find(([key]) => key === id)?.[1]
  const query = new URL(url, 'http://local').searchParams
  return detail ? json({ ...detail, from: query.get('from'), to: query.get('to') }) : json({ status: 404, title: 'Not Found' }, 404)
}

function serve(reply: Reply) {
  fetchMock.mockImplementation((input) => {
    const url = String(input)
    if (url === '/api/learning/analytics/reports') return Promise.resolve(json({ reports: fixture.reports }))
    return Promise.resolve(reply(url.replace('/api/learning/analytics/reports/', '').split('?')[0], url))
  })
}

function reportUrls(): string[] {
  return fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url !== '/api/learning/analytics/reports')
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
  serve(fromFixture)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('ReportsTab', () => {
  it('shows each report with its description, data date and charts, headline numbers as tiles', async () => {
    await renderWithProviders(<ReportsTab ids={['finance_spend', 'requests_pipeline']} />, { role: 'Finance' })
    expect(await screen.findByRole('heading', { level: 2, name: 'Paid training spend' }, WAIT)).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Paid training spend', 'Training requests'])
    expect(screen.getByText('Paid requests by decision, month and business unit.')).toBeInTheDocument()
    expect(screen.getAllByText('Data as of 10/12/2026')).toHaveLength(2)
    expect(screen.getAllByRole('figure').map((figure) => figure.querySelector('figcaption')?.textContent)).toEqual([
      'Spend at a glance',
      'Paid request cost by month',
      'Paid request cost by business unit',
      'Paid requests by decision',
      'Requests at a glance',
      'Open requests by stage',
      'Requests by business unit and state',
      'Requested cost by business unit',
      'Paid and free requests',
      'Requests by month',
    ])
    const headline = screen.getByRole('figure', { name: 'Requests at a glance' })
    expect(within(headline).getByText('Requests')).toBeInTheDocument()
    expect(within(headline).getByText('412')).toBeInTheDocument()
    expect(within(headline).getByText('Pending')).toBeInTheDocument()
    expect(within(screen.getByRole('figure', { name: 'Spend at a glance' })).getByText('58,350 EUR')).toBeInTheDocument()
    expect(reportUrls()).toEqual(['/api/learning/analytics/reports/finance_spend', '/api/learning/analytics/reports/requests_pipeline'])
  })

  it('asks for the chosen period and shows it under the report', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<ReportsTab ids={['catalogue']} />, { role: 'Training' })
    await screen.findByRole('heading', { level: 2, name: 'Course catalogue' }, WAIT)
    expect(screen.getByRole('button', { name: 'All time' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Last 90 days' }))
    expect(screen.getByRole('button', { name: 'Last 90 days' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('Data as of 10/12/2026 · 14/09/2026 to 12/12/2026', undefined, WAIT)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Last 12 months' }))
    expect(await screen.findByText('Data as of 10/12/2026 · 13/12/2025 to 12/12/2026', undefined, WAIT)).toBeInTheDocument()
    expect(reportUrls()).toEqual([
      '/api/learning/analytics/reports/catalogue',
      '/api/learning/analytics/reports/catalogue?from=2026-09-14&to=2026-12-12',
      '/api/learning/analytics/reports/catalogue?from=2025-12-13&to=2026-12-12',
    ])
  })

  it('shows the empty state of a report without data', async () => {
    serve((id) => json({ id, title: 'Course catalogue', dataAsOf: null, from: null, to: null, charts: [] }))
    await renderWithProviders(<ReportsTab ids={['catalogue']} />, { role: 'Training' })
    expect(await screen.findByText('No data for this period', undefined, WAIT)).toBeInTheDocument()
    expect(screen.getByText('Data date not available')).toBeInTheDocument()
    expect(screen.queryByRole('figure')).toBeNull()
  })

  it('says the reports are not available when none is offered to the role', async () => {
    serve(() => json({ status: 404, title: 'Not Found' }, 404))
    await renderWithProviders(<ReportsTab ids={['catalogue']} />, { role: 'Training' })
    expect(await screen.findByText('These reports are not available', undefined, WAIT)).toBeInTheDocument()
  })

  it('shows the error state when the integrations are unavailable and tries again', async () => {
    const user = userEvent.setup()
    serve(() => json({ status: 503, title: 'Service Unavailable' }, 503))
    await renderWithProviders(<ReportsTab ids={['catalogue']} />, { role: 'Training' })
    expect(await screen.findByText('The data could not load', undefined, WAIT)).toBeInTheDocument()
    serve(fromFixture)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('figure', { name: 'Courses by duration' }, WAIT)).toBeInTheDocument()
  })

  it('prints the page', async () => {
    const print = vi.fn()
    vi.stubGlobal('print', print)
    await renderWithProviders(<ReportsTab ids={['catalogue']} />, { role: 'Training' })
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }))
    expect(print).toHaveBeenCalledTimes(1)
  })

  it('translates the report, chart titles and fixed labels in Portuguese', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<ReportsTab ids={['catalogue']} />, { role: 'Training', lang: 'pt' })
    expect(await screen.findByRole('heading', { level: 2, name: 'Catálogo de cursos' }, WAIT)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Últimos 90 dias' })).toBeInTheDocument()
    const headline = screen.getByRole('figure', { name: 'Catálogo num relance' })
    expect(within(headline).getByText('Inscrição livre')).toBeInTheDocument()
    expect(within(headline).getByText('1.018')).toBeInTheDocument()
    const durations = screen.getByRole('figure', { name: 'Cursos por duração' })
    await user.click(within(durations).getByRole('button', { name: 'Mostrar tabela de dados' }))
    expect(within(durations).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Sem duração', 'Menos de 1 h', '1 a 2 h', '2 a 4 h', '4 a 8 h', '8 h ou mais'])
  })
})
