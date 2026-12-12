import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import PersonDetail from './PersonDetail'

const page = (
  <Routes>
    <Route path="/manager/team/:personId" element={<PersonDetail />} />
  </Routes>
)

describe('PersonDetail', () => {
  it('shows the representative direct report and sends a reminder', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/team/adriana.esteves.00279' })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Adriana Esteves' })).toBeInTheDocument(), { timeout: 3000 })
    expect(screen.getByText('9 mandatory trainings: 3 completed, 4 overdue, 1 At Risk, 1 Compliant')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remind' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/You have 4 overdue trainings\. Start with/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send reminder' }))
    expect(await screen.findByText('Reminder sent to Adriana Esteves. Recorded in the audit trail.')).toBeInTheDocument()
  })

  it('shows the not in your team state for anyone who is not a direct report', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/team/outside' })
    expect(await screen.findByText('Person not found or not in your team', undefined, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Diogo Iglesias')).not.toBeInTheDocument()
    expect(screen.getByText('You can see your 56 direct reports. To see anyone else, ask Training.')).toBeInTheDocument()
  })

  it('opens the full page of a direct report that is not the representative one', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/team/duarte.azevedo.01201' })
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Duarte Azevedo' })).toBeInTheDocument(), { timeout: 3000 })
    expect(screen.getByText('1 training overdue.')).toBeInTheDocument()
    expect(screen.getByText('10 mandatory trainings: 9 completed, 1 overdue, 0 At Risk, 0 Compliant')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Requests 0' }))
    expect(await screen.findByText('Duarte Azevedo has not sent any training request.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Certifications 0' }))
    expect(await screen.findByText('Duarte Azevedo has no certificates in the demo data.')).toBeInTheDocument()
    expect(screen.queryByText('Obligations, certificates and requests for this person are not in the demo data.')).toBeNull()
  })
})
