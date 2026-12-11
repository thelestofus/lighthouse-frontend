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
    expect(screen.getByText('9 obligations: 3 completed, 4 overdue, 1 At Risk, 1 Compliant')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remind' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/You have 4 overdue trainings\. Start with/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send reminder' }))
    expect(await screen.findByText('Reminder sent to Adriana Esteves. Recorded in the audit trail.')).toBeInTheDocument()
  })

  it('shows the not in your team state for anyone who is not a direct report', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/team/outside' })
    expect(await screen.findByText('This person is not in your team', undefined, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Diogo Iglesias')).toBeInTheDocument()
    expect(screen.getByText('You can see your 56 direct reports. To see anyone else, ask Training.')).toBeInTheDocument()
  })

  it('shows what the team row knows for a direct report without a detail record', async () => {
    await renderWithProviders(page, { role: 'Manager', route: '/manager/team/vasco.henriques.00443' })
    expect(await screen.findByText('Obligations, certificates and requests for this person are not in the demo data.', undefined, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Application Support Engineer')).toBeInTheDocument()
    expect(screen.getByText('4 h 03 min + 1 missing')).toBeInTheDocument()
  })
})
