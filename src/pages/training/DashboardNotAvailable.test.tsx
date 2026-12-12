import { COMPANY_SCOPE } from '../../lib/dashboardScope'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { DashboardHeadline } from './dashboard/DashboardHeadline'

const headline = {
  rate: null,
  people: 0,
  population: 0,
  hoursToClear: 0,
  nonCompliant: 0,
  atRisk: 0,
  compliant: 0,
  unresolved: 0,
  obligations: { rate: null, count: 0, total: 0, courseRate: null },
}

describe('Dashboard headline with zero denominators', () => {
  it('shows N/A for the employee and obligation rates', async () => {
    await renderWithProviders(<DashboardHeadline headline={headline} scope={COMPANY_SCOPE} />)
    expect(screen.getByRole('heading', { name: 'N/A of employees are compliant' })).toBeInTheDocument()
    expect(screen.getByText('Also N/A of training obligations (0 of 0).')).toBeInTheDocument()
  })
})
