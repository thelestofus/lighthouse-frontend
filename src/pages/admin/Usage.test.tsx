import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { UsageReport } from '../../services/administration'
import Usage from './Usage'

const service = vi.hoisted(() => ({ aiUsage: vi.fn() }))

vi.mock('../../services/auth/config', () => ({ authConfig: { mode: 'keycloak' } }))
vi.mock('../../session/SessionProvider', async (original) => ({
  ...(await original<object>()),
  SessionProvider: (await import('../../session/DemoSessionProvider')).DemoSessionProvider,
}))
vi.mock('../../services/administration', async (original) => ({ ...(await original<object>()), ...service }))
vi.mock('../../services/api-pages', async (original) => ({ ...(await original<object>()), todayIso: () => '2026-12-12' }))
vi.mock('../../components/Charts/echartsRuntime', () => ({ init: () => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() }) }))

const group = { cachedInputTokens: 0, reasoningOutputTokens: 0 }

const report: UsageReport = {
  from: '2026-12-06',
  to: '2026-12-12',
  pricesConfigured: ['gpt-6.2-sol'],
  totals: { questions: 23, inputTokens: 1914490, cachedInputTokens: 957245, outputTokens: 14548, reasoningOutputTokens: 4200, costUsd: null, medianDurationMs: 21100, p95DurationMs: 30000, cacheHitRate: 0.5 },
  byModel: [
    { ...group, key: 'gpt-6.1-terra', questions: 20, inputTokens: 1800000, outputTokens: 14000, costUsd: null },
    { ...group, key: 'gpt-6.2-sol', questions: 2, inputTokens: 114490, outputTokens: 548, costUsd: 0.1532 },
    { ...group, key: null, questions: 1, inputTokens: 0, outputTokens: 0, costUsd: 0 },
  ],
  byTier: [
    { ...group, key: 'light', questions: 20, inputTokens: 1800000, outputTokens: 14000, costUsd: null },
    { ...group, key: 'deterministic', questions: 1, inputTokens: 0, outputTokens: 0, costUsd: 0 },
  ],
  byRole: [{ ...group, key: 'manager', questions: 23, inputTokens: 1914490, outputTokens: 14548, costUsd: null }],
  daily: [
    { date: '2026-12-11', questions: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 },
    { date: '2026-12-12', questions: 23, inputTokens: 1914490, outputTokens: 14548, costUsd: null },
  ],
  topQuestions: [{ askedAt: '2026-12-12T04:10:00Z', role: 'manager', tier: 'light', model: 'gpt-6.1-terra', questionPreview: 'Who on my team is overdue?', inputTokens: 141371, outputTokens: 900, costUsd: null }],
}

function cells(table: HTMLElement) {
  return within(table).getAllByRole('row').slice(1).map((row) => [...row.querySelectorAll('th, td')].map((cell) => cell.textContent))
}

beforeEach(() => {
  vi.clearAllMocks()
  service.aiUsage.mockResolvedValue(report)
})

describe('AI usage and cost', () => {
  it('asks for the last 7 days and shows totals, groups and the missing prices', async () => {
    await renderWithProviders(<Usage />, { role: 'Admin' })
    expect(await screen.findByText('50% read from the cache')).toBeInTheDocument()
    expect(service.aiUsage).toHaveBeenCalledWith('2026-12-06', '2026-12-12')
    expect(screen.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('50% read from the cache')).toBeInTheDocument()
    expect(screen.getByText('21.1 s')).toBeInTheDocument()
    expect(screen.getByText('Slowest 5%: 30.0 s')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('No price configured for gpt-6.1-terra. Set LIGHTHOUSE_AI_PRICES')
    const [tiers, models, roles] = screen.getAllByRole('table')
    expect(cells(tiers)).toEqual([['Fast', '20', '1,800,000', '14,000', 'No price'], ['Deterministic', '1', '0', '0', 'US$ 0.00']])
    expect(cells(models)).toEqual([
      ['gpt-6.1-terra', '20', '1,800,000', '14,000', 'No price'],
      ['gpt-6.2-sol', '2', '114,490', '548', 'US$ 0.1532'],
      ['No model', '1', '0', '0', 'US$ 0.00'],
    ])
    expect(cells(roles)).toEqual([['Manager', '23', '1,914,490', '14,548', 'No price']])
    expect(screen.getByText('Who on my team is overdue?')).toBeInTheDocument()
  })

  it('asks for a custom period between two dates and explains an invalid one', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Usage />, { role: 'Admin' })
    await screen.findByText('50% read from the cache')
    await user.click(screen.getByRole('button', { name: 'Custom period' }))
    expect(screen.getByRole('button', { name: 'Custom period' })).toHaveAttribute('aria-pressed', 'true')
    const from = screen.getByLabelText('From')
    const to = screen.getByLabelText('to')
    expect(from).toHaveValue('2026-12-06')
    expect(to).toHaveValue('2026-12-12')
    await user.clear(from)
    await user.type(from, '2026-11-02')
    expect(service.aiUsage).toHaveBeenLastCalledWith('2026-11-02', '2026-12-12')
    await user.clear(from)
    await user.type(from, '2026-08-01')
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a period of up to 92 days.')
    expect(service.aiUsage).toHaveBeenLastCalledWith('2026-11-02', '2026-12-12')
  })

  it('reloads the report for another period', async () => {
    await renderWithProviders(<Usage />, { role: 'Admin' })
    await screen.findByText('50% read from the cache')
    await userEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(service.aiUsage).toHaveBeenLastCalledWith('2026-12-12', '2026-12-12')
    await userEvent.click(screen.getByRole('button', { name: 'Last 30 days' }))
    expect(service.aiUsage).toHaveBeenLastCalledWith('2026-11-13', '2026-12-12')
  })

  it('shows an empty state when nobody asked anything', async () => {
    service.aiUsage.mockResolvedValue({ ...report, totals: { ...report.totals, questions: 0 }, byModel: [] })
    await renderWithProviders(<Usage />, { role: 'Admin' })
    expect(await screen.findByText('No questions in this period')).toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('draws the trends of the same period from the usage report', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Usage />, { role: 'Admin' })
    await screen.findByText('50% read from the cache')
    await user.click(screen.getByRole('button', { name: 'Trends' }))
    expect(screen.getByRole('button', { name: 'Trends' })).toHaveAttribute('aria-current', 'true')
    expect(screen.queryByText('50% read from the cache')).toBeNull()
    expect(screen.getAllByRole('figure').map((figure) => figure.querySelector('figcaption')?.textContent)).toEqual([
      'Questions per day',
      'Estimated cost per day (US$)',
      'Output tokens per day',
      'Share of questions by model',
      'Share of questions by Auto route',
      'Share of questions by role',
    ])
    const questions = screen.getByRole('figure', { name: 'Questions per day' })
    await user.click(within(questions).getByRole('button', { name: 'Show data table' }))
    expect(cells(within(questions).getByRole('table'))).toEqual([['11/12/2026', '0'], ['12/12/2026', '23']])
    const models = screen.getByRole('figure', { name: 'Share of questions by model' })
    await user.click(within(models).getByRole('button', { name: 'Show data table' }))
    expect(within(models).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Model', 'Share of questions'])
    expect(cells(within(models).getByRole('table'))).toEqual([['gpt-6.1-terra', '87%'], ['gpt-6.2-sol', '8.7%'], ['No model', '4.3%']])
    const routes = screen.getByRole('figure', { name: 'Share of questions by Auto route' })
    await user.click(within(routes).getByRole('button', { name: 'Show data table' }))
    expect(cells(within(routes).getByRole('table'))).toEqual([['Fast', '87%'], ['Deterministic', '4.3%']])
    expect(service.aiUsage).toHaveBeenCalledTimes(1)
  })

  it('leaves out the cost trend when no model has a price', async () => {
    service.aiUsage.mockResolvedValue({ ...report, daily: report.daily.map((day) => ({ ...day, costUsd: null })) })
    await renderWithProviders(<Usage />, { role: 'Admin' })
    await screen.findByText('50% read from the cache')
    await userEvent.click(screen.getByRole('button', { name: 'Trends' }))
    expect(screen.getByRole('figure', { name: 'Questions per day' })).toBeInTheDocument()
    expect(screen.queryByRole('figure', { name: 'Estimated cost per day (US$)' })).toBeNull()
  })

  it('offers a retry when the report fails', async () => {
    service.aiUsage.mockRejectedValueOnce(new Error('down'))
    await renderWithProviders(<Usage />, { role: 'Admin' })
    await userEvent.click(await screen.findByRole('button', { name: /Try again|Retry/ }))
    expect(await screen.findByText('50% read from the cache')).toBeInTheDocument()
  })
})
