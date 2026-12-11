import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Route, Routes } from 'react-router'
import { renderWithProviders } from '../../test/render'
import CertificationDetail from './CertificationDetail'

const LOAD = { timeout: 3000 }

function renderDetail(id: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/employee/certifications/:certificationId" element={<CertificationDetail />} />
    </Routes>,
    { role: 'Employee', route: `/employee/certifications/${id}` },
  )
}

describe('CertificationDetail', () => {
  it('shows the certificate, the compliance blocks and the history', async () => {
    await renderDetail('CERT055')
    expect(await screen.findByRole('heading', { name: 'Synthetic Professional Certificate', level: 1 }, LOAD)).toBeInTheDocument()
    expect(screen.getByText('CERT055 · Example Institute')).toBeInTheDocument()
    expect(screen.getByText('60-day window')).toBeInTheDocument()
    expect(screen.getByText(/which would have been 02\/10\/2026/)).toBeInTheDocument()
    expect(screen.getByText('No earlier certificate linked')).toBeInTheDocument()
    expect(screen.getAllByText(/date missing/)).toHaveLength(2)
  })

  it('sends a renewal and shows the waiting card', async () => {
    const user = userEvent.setup()
    await renderDetail('CERT055')
    const uploads = await screen.findAllByRole('button', { name: 'Upload a renewal' }, LOAD)
    expect(uploads).toHaveLength(2)
    await user.click(uploads[0] as HTMLElement)
    const dialog = await screen.findByRole('dialog', { name: 'Upload a renewal' })
    await user.click(within(dialog).getByRole('button', { name: 'Choose a file' }))
    await user.click(within(dialog).getByRole('button', { name: 'Send renewal' }))
    expect(within(dialog).getByText('Renewal sent to Training for validation, linked to CERT055.')).toBeInTheDocument()
    await user.click(within(dialog).getByText('Close', { selector: 'button' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText('Renewal waiting for validation')).toBeInTheDocument()
  })

  it('shows the empty state for an unknown certificate', async () => {
    await renderDetail('CERT999')
    expect(await screen.findByText('Certificate not found', undefined, LOAD)).toBeInTheDocument()
  })
})
