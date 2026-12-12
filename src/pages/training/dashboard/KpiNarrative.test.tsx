import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestInsight } from '../../../services/insights'
import type { DashboardKpi, DashboardScope } from '../../../services/types/training-ops'
import { renderWithProviders } from '../../../test/render'
import { KpiNarrative } from './KpiNarrative'

vi.mock('../../../services/insights', () => ({ requestInsight: vi.fn() }))

const KPI: DashboardKpi = {
  key: 'hours',
  kpi: 'TOTAL_TRAINING_HOURS',
  title: 'Total training hours',
  unit: 'hours',
  value: 120.5,
  how: 'Sum of the hours of every completion in the interval.',
  rows: [{ label: 'IFCAM', value: 80.25, digits: 2 }],
  source: null,
  narrative: null,
}
const SCOPE: DashboardScope = { businessUnit: 'CACIB', category: null, period: null }
const PERIOD = 'Interval 01/01/2026 – 10/12/2026 · reference date 10/12/2026'
const mocked = vi.mocked(requestInsight)

beforeEach(() => {
  mocked.mockReset()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('KpiNarrative', () => {
  it('asks for a narrative from the panel facts and shows it', async () => {
    mocked.mockResolvedValue({ narrative: 'Most of the 120 hours come from IFCAM.' })
    await renderWithProviders(<KpiNarrative kpi={KPI} scope={SCOPE} period={PERIOD} />)
    expect(await screen.findByText('Most of the 120 hours come from IFCAM.')).toBeInTheDocument()
    expect(mocked).toHaveBeenCalledWith(
      'kpi-narrative',
      expect.objectContaining({ kpi: expect.objectContaining({ title: 'Total training hours' }), scope: 'CACIB · Internal and external employees', period: PERIOD }),
      'en',
    )
  })

  it('shows nothing when the AI is unavailable', async () => {
    mocked.mockRejectedValue(new Error('unavailable'))
    const { container } = await renderWithProviders(<KpiNarrative kpi={KPI} scope={SCOPE} period={PERIOD} />)
    await waitFor(() => expect(mocked).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it('keeps a narrative that already comes with the data and does not call the AI', async () => {
    await renderWithProviders(<KpiNarrative kpi={{ ...KPI, narrative: 'Fixed narrative.' }} scope={SCOPE} period={PERIOD} />)
    expect(screen.getByText('Fixed narrative.')).toBeInTheDocument()
    expect(mocked).not.toHaveBeenCalled()
  })
})
