import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Acceptance from './Acceptance'

const cases = Array.from({ length: 17 }, (_, index) => {
  const caseId = `AT${String(index + 1).padStart(2, '0')}`
  const result = index < 2 ? 'PASSED' : index === 2 ? 'FAILED' : 'NOT_EXECUTED'
  return { caseId, role: 'Training', result, observed: result === 'NOT_EXECUTED' ? '' : `Observed ${caseId}`, evidence: '' }
})
const run = { runId: 'r1', executedAt: '2026-12-12T10:00:00Z', environment: 'local test copy', recordedBy: 'runner', cases }

let latest: () => Response
let report: () => Response
let created: Blob[]
let clicks: string[]

beforeEach(() => {
  created = []
  clicks = []
  latest = () => Response.json(run)
  report = () => new Response('CaseID,Result\r\nAT01,PASSED\r\n', { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="acceptance-report-2026-12-12.csv"' } })
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn((blob: Blob) => (created.push(blob), 'blob:csv')), revokeObjectURL: vi.fn() }))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicks.push(this.download)
  })
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => {
      if (path === '/api/compliance/acceptance/runs/latest') return Promise.resolve(latest())
      if (path === '/api/compliance/acceptance/runs/latest/report.csv') return Promise.resolve(report())
      return Promise.resolve(new Response('{}', { status: 404 }))
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Acceptance in api mode', () => {
  it('shows the real counts, date and environment and never the sample figures', async () => {
    await renderWithProviders(<Acceptance />)
    expect(await screen.findByRole('heading', { name: '2 of 17 acceptance cases passed' })).toBeInTheDocument()
    expect(screen.getByText('1 failed and 14 were not executed. Run on 12/12/2026 in local test copy.')).toBeInTheDocument()
    expect(screen.queryByText(/14 of 17/)).toBeNull()
    expect(screen.getAllByText('Not executed').length).toBeGreaterThan(0)
  })

  it('says Not executed when no run exists', async () => {
    latest = () => new Response(JSON.stringify({ status: 404, title: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } })
    await renderWithProviders(<Acceptance />)
    expect(await screen.findByText('No acceptance run has been recorded yet.')).toBeInTheDocument()
    expect(screen.getByText('Not executed')).toBeInTheDocument()
    expect(screen.queryByText(/of 17/)).toBeNull()
  })

  it('downloads the CSV as a file named by the server and confirms only afterwards', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Acceptance />)
    await user.click(await screen.findByRole('button', { name: 'Download test report' }))
    const dialog = await screen.findByRole('dialog', { name: 'Download the test report' })
    expect(within(dialog).queryByText('Test report downloaded.')).toBeNull()
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(await within(dialog).findByText('Test report downloaded.')).toBeInTheDocument()
    expect(clicks).toEqual(['acceptance-report-2026-12-12.csv'])
    expect(await created[0].text()).toBe('CaseID,Result\r\nAT01,PASSED\r\n')
  })

  it('does not confirm when the report cannot be produced', async () => {
    report = () => new Response('{}', { status: 500 })
    const user = userEvent.setup()
    await renderWithProviders(<Acceptance />)
    await user.click(await screen.findByRole('button', { name: 'Download test report' }))
    const dialog = await screen.findByRole('dialog', { name: 'Download the test report' })
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(await within(dialog).findByText('The test report could not be downloaded.')).toBeInTheDocument()
    expect(within(dialog).queryByText('Test report downloaded.')).toBeNull()
    expect(clicks).toEqual([])
  })
})
