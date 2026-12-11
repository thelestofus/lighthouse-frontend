import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Dashboard from './Dashboard'

describe('Dashboard', () => {
  it('shows the company headline and the business unit table', async () => {
    await renderWithProviders(<Dashboard />)
    expect(await screen.findByRole('heading', { name: '4.18% of employees are compliant' })).toBeInTheDocument()
    expect(screen.getByText('50.00%')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–16 of 16')).toBeInTheDocument()
  })

  it('switches to CACIB with the example filter and opens a KPI panel', async () => {
    await renderWithProviders(<Dashboard />)
    await userEvent.click(await screen.findByRole('button', { name: 'Try: CACIB people this year' }))
    expect(screen.getByRole('heading', { name: '7.10% of CACIB employees are compliant' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '20.00%' }))
    expect(await screen.findByText('Numerator')).toBeInTheDocument()
  })
})
