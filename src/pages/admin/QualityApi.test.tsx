import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Quality from './Quality'

const item = { role: 'Manager', language: 'en', scope: 'team', evidence: '' }
const run = {
  runId: 'q1',
  executedAt: '2026-12-12T09:00:00Z',
  mode: 'live',
  environment: 'local test copy',
  recordedBy: 'runner',
  counts: { total: 3, matched: 1, mismatched: 1, notExecuted: 1 },
  items: [
    { ...item, position: 1, question: 'How many overdue?', metric: 'count', expected: '4', actual: '4', matched: true },
    { ...item, position: 2, question: 'Who is at risk?', metric: 'list', expected: 'Ana', actual: 'Rui', matched: false },
    { ...item, position: 3, question: 'Any attacks?', metric: 'count', expected: '0', actual: '', matched: null },
  ],
}

const feedback = {
  from: '2026-12-06',
  to: '2026-12-12',
  totals: { answered: 40, up: 9, down: 3, failed: 2 },
  byVersion: [
    { role: 'manager', promptRevision: 2, policyRevision: 5, answered: 30, up: 6, down: 2, failed: 1 },
    { role: 'employee', promptRevision: 1, policyRevision: 1, answered: 10, up: 0, down: 0, failed: 1 },
  ],
  items: [
    { askedAt: '2026-12-12T08:00:00Z', role: 'manager', tier: 'light', model: 'gpt-6.1-terra', promptRevision: 2, policyRevision: 5, outcome: 'answered', verdict: 'down', reason: 'wrong_data', questionPreview: 'Who is most overdue?', answerPreview: 'Ana has 4 overdue trainings.' },
    { askedAt: '2026-12-12T07:00:00Z', role: 'employee', tier: null, model: null, promptRevision: 1, policyRevision: 1, outcome: 'failed', verdict: null, reason: null, questionPreview: 'What is due?', answerPreview: null },
  ],
}

let latest: () => Response
let feedbackReply: () => Response
const FEEDBACK = '/api/learning/admin/ai/feedback'

beforeEach(() => {
  latest = () => Response.json(run)
  feedbackReply = () => Response.json(feedback)
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string) => {
    if (path === '/api/compliance/ai-quality/runs/latest') return Promise.resolve(latest())
    if (path.startsWith(FEEDBACK)) return Promise.resolve(feedbackReply())
    return Promise.resolve(new Response('{}', { status: 404 }))
  }))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('AI quality in api mode', () => {
  it('shows the run date, mode, environment and real counts, with Not executed items', async () => {
    await renderWithProviders(<Quality />)
    expect(await screen.findByRole('heading', { name: '1 of 3 answers matched the dashboard' })).toBeInTheDocument()
    expect(screen.getByText('1 did not match and 1 were not executed.')).toBeInTheDocument()
    expect(screen.getByText('12/12/2026')).toBeInTheDocument()
    expect(screen.getByText('live')).toBeInTheDocument()
    expect(screen.getByText('local test copy')).toBeInTheDocument()
    expect(screen.getByText('Not executed')).toBeInTheDocument()
    expect(screen.getByText('Did not match')).toBeInTheDocument()
    expect(screen.queryByText(/58 of 60/)).toBeNull()
  })

  it('shows the real answers with ratings by role and prompt version and the wrong or failed ones', async () => {
    await renderWithProviders(<Quality />)
    const real = (await screen.findByRole('heading', { name: 'Real answers' })).closest('section') as HTMLElement
    expect(await within(real).findByText('12 rated')).toBeInTheDocument()
    expect(within(real).getByText('9 👍')).toBeInTheDocument()
    const [versions, misses] = within(real).getAllByRole('table')
    const rows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map((row) => [...row.querySelectorAll('th, td')].map((cell) => cell.textContent))
    expect(rows(versions)).toEqual([
      ['Manager', 'Prompt v2 · role v5', '30', '75%', '2', '1'],
      ['Employee', 'Prompt v1 · role v1', '10', 'No ratings', '0', '1'],
    ])
    expect(rows(misses)).toEqual([
      ['12/12/2026 08:00', 'Manager', 'Wrong · Wrong data', 'Who is most overdue?', 'Ana has 4 overdue trainings.', 'Fast', 'Prompt v2 · role v5'],
      ['12/12/2026 07:00', 'Employee', 'Failed', 'What is due?', '—', 'Fixed model', 'Prompt v1 · role v1'],
    ])
    const fetchMock = vi.mocked(fetch)
    expect(fetchMock.mock.calls.some(([path]) => String(path).startsWith(`${FEEDBACK}?from=2026-12-`))).toBe(true)
  })

  it('reloads the real answers for another period and says when there is nothing', async () => {
    feedbackReply = () => Response.json({ ...feedback, totals: { answered: 0, up: 0, down: 0, failed: 0 }, byVersion: [], items: [] })
    await renderWithProviders(<Quality />)
    const real = (await screen.findByRole('heading', { name: 'Real answers' })).closest('section') as HTMLElement
    expect(await within(real).findByText('No questions in this period')).toBeInTheDocument()
    await userEvent.click(within(real).getByRole('button', { name: 'Today' }))
    expect(within(real).getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('says Not executed when there is no run', async () => {
    latest = () => new Response(JSON.stringify({ status: 404, title: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
    await renderWithProviders(<Quality />)
    expect(await screen.findByText('No AI quality run has been recorded yet.')).toBeInTheDocument()
    expect(screen.getByText('Not executed')).toBeInTheDocument()
    expect(screen.queryByText(/58 of 60/)).toBeNull()
  })
})
