import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { requestFromApi } from '../../services/person-detail-learning-api'
import { certificationRequest } from '../../test/certificationRequest'
import { renderWithProviders } from '../../test/render'
import { RequestCard } from './PersonSections'

describe('Manager person detail with a certification request', () => {
  it('maps the request to the Certification type with the certification name', () => {
    expect(requestFromApi(certificationRequest('MANAGER'))).toMatchObject({ id: 'REQ-CERT1', courseTitle: 'Cloud Architect Professional', type: 'Certification' })
  })

  it('shows the Certification type instead of Course', async () => {
    await renderWithProviders(<RequestCard request={requestFromApi(certificationRequest('MANAGER'))} />, { role: 'Manager' })
    expect(await screen.findByText('REQ-CERT1 · Cloud Architect Professional')).toBeInTheDocument()
    expect(screen.getByText(/^Certification · .*450.* · sent 10\/12\/2026$/)).toBeInTheDocument()
    expect(screen.queryByText(/^Course ·/)).toBeNull()
  })
})
