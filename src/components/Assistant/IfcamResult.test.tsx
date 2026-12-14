import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { replyFromApi } from '../../services/ask'
import { downloadSyncFile } from '../../services/sync'
import { renderWithProviders } from '../../test/render'
import { Turn } from './AskTurn'
import { IfcamResult } from './IfcamResult'

vi.mock('../../services/sync', () => ({ downloadSyncFile: vi.fn() }))
vi.mock('../Charts/echartsRuntime', () => ({ init: () => ({ setOption: () => undefined, resize: () => undefined, dispose: () => undefined }) }))

const current = {
  id: '550e8400-e29b-41d4-a716-446655440000', createdAt: '2026-12-14T11:00:00Z', referenceDate: '2026-12-10',
  kept: 100, added: 5, removed: 1, modifiedRecords: 3, fieldChanges: 6, exceptions: 2, quarantined: 1,
}
const report = {
  current, previous: { ...current, id: 'prior', createdAt: '2026-12-13T11:00:00Z', added: 3 },
  executed: true, historyComplete: true, exceptionsByCode: { ABSENT_FROM_HR: 2 },
}
const activity = { steps: [], startedAt: null, durationMs: null }

beforeEach(() => vi.mocked(downloadSyncFile).mockReset())

describe('IFCAM results in Rocky', () => {
  it('restores the chart and uses the original sync ID for both exports on a stored turn', async () => {
    const user = userEvent.setup()
    const reply = replyFromApi({ answer: 'Completed', mode: 'model', evidence: [], investigationId: 'i', dataAsOf: null, ifcamSync: report })
    await renderWithProviders(<Turn turn={{ id: 1, question: 'Sync', activity, status: 'answered', stored: true, turnId: 't', reply }}
      conversationId="c" onRetry={vi.fn()} />, { role: 'Training' })
    expect(screen.getByRole('link', { name: 'Open as report' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Show data table' }))
    const row = screen.getByRole('row', { name: /Added/ })
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['3', '5'])
    await user.click(screen.getByText('Exceptions · 2'))
    expect(screen.getByText('2 · Absent from HR')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Directory CSV/ }))
    await user.click(screen.getByRole('button', { name: /Change Report/ }))
    expect(vi.mocked(downloadSyncFile).mock.calls).toEqual([[current.id, 'directory'], [current.id, 'changeReport']])
  })

  it('distinguishes partial results from zero exceptions and supports a failed download', async () => {
    vi.mocked(downloadSyncFile).mockRejectedValueOnce(new Error('offline'))
    await renderWithProviders(<IfcamResult report={{ ...report, previous: null, historyComplete: false, exceptionsByCode: null }} />, { role: 'Training' })
    expect(screen.getByText(/IFCAM history unavailable/)).toBeVisible()
    expect(screen.getByText('Exception details unavailable')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: /Directory CSV/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The file could not be downloaded')
  })

  it('hides the report and exports from other profiles', async () => {
    const { container } = await renderWithProviders(<IfcamResult report={report} />, { role: 'Manager' })
    expect(container).toBeEmptyDOMElement()
  })

  it('does not offer to repeat a completed operation when the assistant times out', async () => {
    await renderWithProviders(<Turn turn={{ id: 1, question: 'Sync', status: 'failed', problem: { kind: 'timeout' },
      activity: { ...activity, steps: [{ activity: 'run_ifcam_sync', outcome: 'success', elapsedMs: 200 }] } }}
      conversationId="c" onRetry={vi.fn()} />, { role: 'Training' })
    expect(screen.getByRole('alert')).toHaveTextContent('IFCAM sync completed')
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
  })
})
