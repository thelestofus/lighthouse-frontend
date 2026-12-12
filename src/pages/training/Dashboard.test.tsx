import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Dashboard from './Dashboard'

describe('Dashboard', () => {
  it('shows the company headline and the business unit charts', async () => {
    await renderWithProviders(<Dashboard />)
    expect(await screen.findByRole('heading', { name: '4.18% of employees are compliant' })).toBeInTheDocument()
    expect(screen.getByText('50.00%')).toBeInTheDocument()
    const chart = screen.getByRole('table', { name: 'Employees compliant by business unit' })
    expect(within(chart).getAllByRole('row').map((row) => row.textContent)).toEqual(['Business unitEmployees compliant', 'CAA10.26%', 'CACIB7.10%', 'Expertise Development6.25%', 'Corporate Services5.97%', 'LCL5.33%', 'CALF4.67%', 'CAPF&M4.35%', 'CAPS4.07%', 'One Shot3.33%', 'CACEIS2.67%', 'AZQORE2.13%', 'Business Development0.00%', 'CAGIP0.00%', 'CAIWM0.00%', 'Doxallia0.00%'])
    expect(within(chart).getByRole('link', { name: 'CACIB' })).toHaveAttribute('href', '/training/business-units/b0')
  })

  it('switches to CACIB with the example filter and opens a KPI panel', async () => {
    await renderWithProviders(<Dashboard />)
    await userEvent.click(await screen.findByRole('button', { name: 'Try: CACIB people this year' }))
    expect(await screen.findByRole('heading', { name: '7.10% of CACIB employees are compliant' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '20.00%' }))
    expect(await screen.findByText('Numerator')).toBeInTheDocument()
  })
})
