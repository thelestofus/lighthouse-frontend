import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COMPANY_SCOPE } from '../../../lib/dashboardScope'
import { requestInsight } from '../../../services/insights'
import type { DashboardData } from '../../../services/types/training-ops'
import { renderWithProviders } from '../../../test/render'
import { DashboardFilter } from './DashboardFilter'

vi.mock('../../../services/insights', () => ({ requestInsight: vi.fn() }))

const data = {
  referenceDate: '2026-12-10',
  interval: { from: '2026-01-01', to: '2026-12-10' },
  reportingInterval: { from: '2026-01-01', to: '2026-12-10' },
  filterExample: 'CACIB people this year',
  businessUnits: [],
  filterable: { businessUnits: ['CACIB', 'CAPS'], population: true, period: true },
} as unknown as DashboardData

beforeEach(() => {
  vi.mocked(requestInsight).mockReset()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
})

afterEach(() => vi.unstubAllEnvs())

async function type(text: string) {
  const onScope = vi.fn()
  await renderWithProviders(<DashboardFilter data={data} scope={COMPANY_SCOPE} onScope={onScope} />)
  await userEvent.type(screen.getByRole('textbox', { name: 'Filter in your own words' }), `${text}{Enter}`)
  return onScope
}

describe('DashboardFilter with AI in api mode', () => {
  it('maps what the AI understood to the dashboard scope', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ understood: true, businessUnit: 'CAPS', population: 'external', from: '2026-07-01', to: '2026-12-31' })
    const onScope = await type('contractors at CAPS in the second half')
    await vi.waitFor(() => expect(onScope).toHaveBeenCalledWith({ businessUnit: 'CAPS', category: 'KLx_Ext', period: { from: '2026-07-01', to: '2026-12-10' } }))
    expect(requestInsight).toHaveBeenCalledWith('dashboard-filter', { text: 'contractors at CAPS in the second half', businessUnits: ['CACIB', 'CAPS'], referenceDate: '2026-12-10' }, 'en')
  })

  it('keeps the Apply button busy while the AI reads the text', async () => {
    vi.mocked(requestInsight).mockReturnValue(new Promise(() => undefined))
    await type('people in CACIB')
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })

  it('falls back to the rule reading when the AI did not understand', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ understood: false, businessUnit: null, population: null, from: null, to: null })
    const onScope = await type('CAPS no ano passado')
    await vi.waitFor(() => expect(onScope).toHaveBeenCalledWith({ businessUnit: 'CAPS', category: null, period: { from: '2025-01-01', to: '2025-12-31' } }))
  })

  it('falls back to the rule reading when the AI fails', async () => {
    vi.mocked(requestInsight).mockRejectedValue(new Error('unavailable'))
    const onScope = await type('blue sky')
    expect(await screen.findByRole('status')).toHaveTextContent('I could not turn that into a filter.')
    expect(onScope).not.toHaveBeenCalled()
  })

  it('ignores a business unit the dashboard does not have and refuses a period after the reference date', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ understood: true, businessUnit: 'Unknown unit', population: null, from: '2027-01-01', to: '2027-03-31' })
    const onScope = await type('next year somewhere')
    expect(await screen.findByRole('status')).toHaveTextContent('I could not use that period.')
    expect(onScope).not.toHaveBeenCalled()
  })
})
