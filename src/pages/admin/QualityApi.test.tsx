import { screen } from '@testing-library/react'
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

let latest: () => Response

beforeEach(() => {
  latest = () => Response.json(run)
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string) => Promise.resolve(path === '/api/compliance/ai-quality/runs/latest' ? latest() : new Response('{}', { status: 404 }))))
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

  it('says Not executed when there is no run', async () => {
    latest = () => new Response(JSON.stringify({ status: 404, title: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
    await renderWithProviders(<Quality />)
    expect(await screen.findByText('No AI quality run has been recorded yet.')).toBeInTheDocument()
    expect(screen.getByText('Not executed')).toBeInTheDocument()
    expect(screen.queryByText(/58 of 60/)).toBeNull()
  })
})
