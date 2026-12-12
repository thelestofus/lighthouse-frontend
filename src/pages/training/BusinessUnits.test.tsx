import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import BusinessUnitDetail from './BusinessUnitDetail'
import BusinessUnits from './BusinessUnits'

const detail = (
  <Routes>
    <Route path="/training/business-units/:unitId" element={<BusinessUnitDetail />} />
  </Routes>
)

describe('BusinessUnits', () => {
  it('shows the totals and filters the units where nobody is compliant', async () => {
    await renderWithProviders(<BusinessUnits />, { role: 'Training', route: '/training/business-units' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Compliance by business unit' })).toBeInTheDocument()
    expect(screen.getByText('4.18%')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Employees compliant'), 'Nobody compliant')
    const table = screen.getByRole('table', { name: 'Compliance by business unit' })
    expect(within(table).getAllByRole('link').map((link) => link.textContent)).toEqual(['Doxallia', 'CAIWM', 'CAGIP', 'Business Development'])
  })

  it('shows one business unit with its people split and comparisons', async () => {
    await renderWithProviders(detail, { role: 'Training', route: '/training/business-units/b0' })
    expect(await screen.findByRole('heading', { level: 1, name: 'CACIB' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '7.10%' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'People by compliance: Employees compliant 13, Non-Compliant 170' })).toBeInTheDocument()
    const chart = screen.getByRole('table', { name: 'Hours per Non-Compliant person, compared with the other business units' })
    expect(within(chart).getAllByRole('row')[1]).toHaveTextContent('CACIB3 h 26 min')
  })

  it('says when the business unit does not exist', async () => {
    await renderWithProviders(detail, { role: 'Training', route: '/training/business-units/b99' })
    expect(await screen.findByText('Business unit not found')).toBeInTheDocument()
  })
})
