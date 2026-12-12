import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import BusinessUnitDetail from './BusinessUnitDetail'
import BusinessUnitPerson from './BusinessUnitPerson'

const pages = (
  <Routes>
    <Route path="/training/business-units/:unitId" element={<BusinessUnitDetail />} />
    <Route path="/training/business-units/:unitId/people/:personId" element={<BusinessUnitPerson />} />
  </Routes>
)

describe('Business unit people', () => {
  it('lists the active people of the business unit and filters them by state', async () => {
    const user = userEvent.setup()
    await renderWithProviders(pages, { role: 'Training', route: '/training/business-units/b7' })
    const table = await screen.findByRole('table', { name: 'People of LCL' })
    expect(screen.getByText(/^Showing 1.10 of 75$/)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('State'), 'At Risk')
    expect(within(table).getAllByRole('link').map((link) => link.textContent)).toEqual(['Diana Ferreira', 'Goncalo Delgado'])
  })

  it('filters the people from the compliance split', async () => {
    const user = userEvent.setup()
    await renderWithProviders(pages, { role: 'Training', route: '/training/business-units/b7' })
    const table = await screen.findByRole('table', { name: 'People of LCL' })
    await user.click(screen.getByRole('button', { name: 'Employees compliant 4' }))
    expect(screen.getByLabelText('State')).toHaveValue('conforming')
    expect(within(table).getAllByRole('row').slice(1).map((row) => within(row).getByRole('link').textContent)).toHaveLength(4)
    expect(within(table).queryByText('Non-Compliant')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Non-Compliant 71' }))
    expect(screen.getByLabelText('State')).toHaveValue('Non-Compliant')
    expect(screen.getByText(/^Showing 1.10 of 71$/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Not determinable/ })).not.toBeInTheDocument()
  })

  it('finds a person by name and opens their mandatory trainings', async () => {
    const user = userEvent.setup()
    await renderWithProviders(pages, { role: 'Training', route: '/training/business-units/b7' })
    const table = await screen.findByRole('table', { name: 'People of LCL' })
    await user.type(screen.getByPlaceholderText('Search people'), 'Adriana Esteves')
    const link = within(table).getByRole('link', { name: 'Adriana Esteves' })
    expect(link).toHaveAttribute('href', '/training/business-units/b7/people/adriana.esteves.00279')
    expect(within(table).getByText('Developer Mainframe')).toBeInTheDocument()
    await user.click(link)
    expect(await screen.findByRole('heading', { level: 1, name: 'Adriana Esteves' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'LCL' })).toHaveAttribute('href', '/training/business-units/b7')
    expect(screen.getByText('9 mandatory trainings: 3 completed, 4 overdue, 1 At Risk, 1 Compliant')).toBeInTheDocument()
    expect(screen.getByText('Adriana Ramos')).toBeInTheDocument()
    expect(screen.getByText('FBI - BUS')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Obligations' })).not.toBeInTheDocument()
  })

  it('opens where a deadline comes from', async () => {
    const user = userEvent.setup()
    await renderWithProviders(pages, { role: 'Training', route: '/training/business-units/b7/people/adriana.esteves.00279' })
    const table = await screen.findByRole('table', { name: 'Mandatory trainings of Adriana Esteves' })
    await user.click(within(table).getAllByRole('button', { name: /Ethics/ })[0])
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByRole('heading', { name: 'Where this deadline comes from' })).toBeInTheDocument()
  })

  it('shows the counts when the demo data has no obligations for the person', async () => {
    await renderWithProviders(pages, { role: 'Training', route: '/training/business-units/b7/people/adriana.gomes.00393' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Adriana Gomes' })).toBeInTheDocument()
    expect(screen.getByText('The mandatory trainings of this person are not in the demo data.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Obligations' })).toBeInTheDocument()
  })

  it('says when the person is not active', async () => {
    await renderWithProviders(pages, { role: 'Training', route: '/training/business-units/b7/people/nobody.00000' })
    expect(await screen.findByText('Person not found')).toBeInTheDocument()
    expect(screen.getByText('This person is not active in the selected calculation.')).toBeInTheDocument()
  })
})
