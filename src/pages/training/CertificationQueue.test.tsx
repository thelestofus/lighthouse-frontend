import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CertificationQueue from './CertificationQueue'

describe('Training CertificationQueue', () => {
  it('opens on pending validations and filters the tabs and the table', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<CertificationQueue />, { role: 'Training', route: '/training/certifications' })
    expect(await screen.findByRole('heading', { name: 'Certifications' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pending validation (12)' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'Validated (48)' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 12')).toBeInTheDocument()
    expect(screen.getAllByText('Non-Compliant once validated').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'All (60)' }))
    expect(screen.getByText('Showing 1–10 of 60')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Compliance'), 'Non-Compliant')
    expect(screen.getByText('Showing 1–10 of 12')).toBeInTheDocument()
  })

  it('shows the certificates that count in the evidence panel', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<CertificationQueue />, { role: 'Training', route: '/training/certifications' })
    await user.click(await screen.findByRole('button', { name: '36' }, { timeout: 3000 }))
    expect(await screen.findByText('36 obligations')).toBeInTheDocument()
    expect(screen.getByText('Certifications.csv, 60 rows · certification window 60 days · reference date 10/12/2026')).toBeInTheDocument()
  })
})
