import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { COMPANY_SCOPE } from '../../../lib/dashboardScope'
import type { DashboardData } from '../../../services/types/training-ops'
import { renderWithProviders } from '../../../test/render'
import { DashboardFilter } from './DashboardFilter'

const data = {
  referenceDate: '2026-12-10',
  interval: { from: '2026-01-01', to: '2026-12-10' },
  reportingInterval: { from: '2026-01-01', to: '2026-12-10' },
  filterExample: 'CACIB people this year',
  businessUnits: [],
  filterable: { businessUnits: ['CACIB', 'CAPS'], population: true, period: true },
} as unknown as DashboardData

async function setup(overrides: Partial<DashboardData> = {}) {
  const onScope = vi.fn()
  await renderWithProviders(<DashboardFilter data={{ ...data, ...overrides }} scope={COMPANY_SCOPE} onScope={onScope} />)
  return onScope
}

describe('DashboardFilter periods', () => {
  it('applies a typed unit and period', async () => {
    const onScope = await setup()
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter in your own words' }), 'CAPS no ano passado{Enter}')
    expect(onScope).toHaveBeenCalledWith({ businessUnit: 'CAPS', category: null, period: { from: '2025-01-01', to: '2025-12-31' } })
  })

  it('applies two dates as the activity period', async () => {
    const onScope = await setup()
    const from = screen.getByLabelText('Activity from')
    await userEvent.clear(from)
    await userEvent.type(from, '2025-03-01')
    expect(onScope).toHaveBeenLastCalledWith({ businessUnit: null, category: null, period: { from: '2025-03-01', to: '2026-12-10' } })
  })

  it('goes back to the reporting interval when both dates match it', async () => {
    const onScope = await setup({ interval: { from: '2025-01-01', to: '2025-12-31' } })
    const from = screen.getByLabelText('Activity from')
    const to = screen.getByLabelText('to')
    await userEvent.clear(from)
    await userEvent.type(from, '2026-01-01')
    await userEvent.clear(to)
    await userEvent.type(to, '2026-12-10')
    expect(onScope).toHaveBeenLastCalledWith({ businessUnit: null, category: null, period: null })
  })

  it('refuses an end date after the reference date and an inverted period', async () => {
    const onScope = await setup()
    const from = screen.getByLabelText('Activity from')
    const to = screen.getByLabelText('to')
    await userEvent.clear(to)
    await userEvent.type(to, '2026-12-31')
    expect(screen.getByRole('alert')).toHaveTextContent('The end date can be 10/12/2026 at the latest.')
    await userEvent.clear(to)
    await userEvent.type(to, '2026-01-01')
    await userEvent.clear(from)
    await userEvent.type(from, '2026-02-01')
    expect(screen.getByRole('alert')).toHaveTextContent('The start date must be on or before the end date.')
    expect(onScope).not.toHaveBeenCalledWith(expect.objectContaining({ period: { from: '2026-02-01', to: '2026-01-01' } }))
  })

  it('explains a period it cannot use and changes nothing', async () => {
    const onScope = await setup()
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter in your own words' }), 'CACIB em 2027{Enter}')
    expect(screen.getByText('I could not use that period. Try a year such as 2025, last year or the last 6 months, up to 10/12/2026.')).toBeInTheDocument()
    expect(onScope).not.toHaveBeenCalled()
  })

  it('says periods are not available in the demo data', async () => {
    const onScope = await setup({ filterable: { businessUnits: ['CACIB'], population: false, period: false } })
    expect(screen.queryByLabelText('Activity from')).not.toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter in your own words' }), 'CACIB 2025{Enter}')
    expect(screen.getByText('Periods are not available in the demo data.')).toBeInTheDocument()
    expect(onScope).not.toHaveBeenCalled()
  })
})
