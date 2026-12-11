import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CertificationReview from './CertificationReview'

function renderReview(certificationId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/training/certifications/:certificationId" element={<CertificationReview />} />
    </Routes>,
    { role: 'Training', route: `/training/certifications/${certificationId}` },
  )
}

describe('Training CertificationReview', () => {
  it('shows CERT010 and validates it', async () => {
    const user = userEvent.setup()
    await renderReview('CERT010')
    expect(await screen.findByRole('heading', { name: 'Synthetic Professional Certificate' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('CERT010 · Joao Barros · Example Institute')).toBeInTheDocument()
    expect(screen.getByText('All 5 fields on the document match the registration. Role relevance is a Training decision when validating.')).toBeInTheDocument()
    expect(screen.getByText('Effect of validating')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Validate' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Validate' }))
    expect(await screen.findByText('CERT010 now counts as Non-Compliant for Joao Barros.')).toBeInTheDocument()
  })

  it('requires a reason to reject', async () => {
    const user = userEvent.setup()
    await renderReview('CERT010')
    await user.click(await screen.findByRole('button', { name: 'Reject' }, { timeout: 3000 }))
    await user.click(await screen.findByRole('button', { name: 'Reject certificate' }))
    expect(await screen.findByText('Enter a reason. Joao Barros needs it to fix the registration.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'The evidence is not readable' }))
    await user.click(screen.getByRole('button', { name: 'Reject certificate' }))
    expect(await screen.findByText('It never counts in compliance. Reason: The evidence is not readable.')).toBeInTheDocument()
  })

  it('shows only the list data for another certificate', async () => {
    await renderReview('CERT001')
    expect(await screen.findByText('There is no more detail for this record in the sample data.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Validate' })).not.toBeInTheDocument()
  })

  it('hides the decisions for a pending certificate without detail', async () => {
    await renderReview('CERT005')
    expect(await screen.findByText('There is no more detail for this record in the sample data.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Validate' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reject' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Certifications' })).toBeInTheDocument()
  })

  it('says when the certificate does not exist', async () => {
    await renderReview('CERT999')
    expect(await screen.findByText('Certificate not found', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('No certificate has this ID.')).toBeInTheDocument()
  })

  it('tells that the evidence file cannot be downloaded', async () => {
    const user = userEvent.setup()
    await renderReview('CERT010')
    const row = (await screen.findByText('evidence://synthetic/CERT010', {}, { timeout: 3000 })).closest('div')?.parentElement?.parentElement
    await user.click(within(row as HTMLElement).getByRole('button', { name: 'Download' }))
    expect(await screen.findByText('This file is not in the demo data, so it cannot be downloaded.')).toBeInTheDocument()
  })
})
