import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import AcceptanceDetail from './AcceptanceDetail'

const run = {
  runId: 'r1',
  executedAt: '2026-12-12T10:00:00Z',
  environment: 'local test copy',
  recordedBy: 'runner',
  cases: [{ caseId: 'AT03', role: 'Training', result: 'FAILED', observed: 'Directory rows missing', evidence: 'report.csv line 4' }],
}

let latest: () => Response
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  latest = () => Response.json(run)
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  fetchMock = vi.fn((path: string) => Promise.resolve(path === '/api/compliance/acceptance/runs/latest' ? latest() : new Response('{}', { status: 404 })))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function renderCase(caseId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/training/acceptance/:caseId" element={<AcceptanceDetail />} />
    </Routes>,
    { role: 'Training', route: `/training/acceptance/${caseId}` },
  )
}

describe('Acceptance case in api mode', () => {
  it('shows the case found in the latest run with its observed outcome and evidence, from the run only', async () => {
    await renderCase('AT03')
    expect(await screen.findByRole('heading', { name: 'AT03' })).toBeInTheDocument()
    expect(screen.getAllByText('Failed').length).toBeGreaterThan(0)
    expect(screen.getByText('Directory rows missing')).toBeInTheDocument()
    expect(screen.getByText('report.csv line 4')).toBeInTheDocument()
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual(['/api/compliance/acceptance/runs/latest'])
  })

  it('shows Not executed for a case the run does not contain', async () => {
    await renderCase('AT05')
    expect(await screen.findByRole('heading', { name: 'AT05' })).toBeInTheDocument()
    expect(screen.getAllByText('Not executed').length).toBeGreaterThan(0)
  })

  it('shows Not executed when no run exists and not found for an unknown id', async () => {
    latest = () => new Response(JSON.stringify({ status: 404, title: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
    await renderCase('AT01')
    expect(await screen.findByRole('heading', { name: 'AT01' })).toBeInTheDocument()
    expect(screen.getAllByText('Not executed').length).toBeGreaterThan(0)
  })

  it('reports an id outside AT01 to AT17 as not found', async () => {
    await renderCase('AT99')
    expect(await screen.findByText('Acceptance case not found')).toBeInTheDocument()
  })
})
