import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../services/api'
import { saveEvidence } from '../../../services/certifications'
import type { Certificate } from '../../../services/types/employee-records'
import { renderWithProviders } from '../../../test/render'
import { CertificateFileModal } from './CertificateFileModal'

vi.mock('../../../services/certifications', () => ({ saveEvidence: vi.fn() }))

const certificate: Certificate = {
  id: 'CERT055',
  name: 'Synthetic Professional Certificate',
  issuer: 'Example Institute',
  obtainedOn: '2025-12-01',
  expiresOn: '2026-12-01',
  daysSinceExpiry: null,
  state: 'Pending',
  validationLabel: 'Pending validation',
  evidenceRef: 'cert.pdf',
  roleRelevant: true,
  costEur: 0,
}

async function open() {
  const user = userEvent.setup()
  await renderWithProviders(<CertificateFileModal certificate={certificate} owner="Owner" open onClose={() => undefined} />, { role: 'Employee' })
  return { user, dialog: await screen.findByRole('dialog', { name: 'cert.pdf' }) }
}

describe('CertificateFileModal download', () => {
  beforeEach(() => vi.mocked(saveEvidence).mockReset())

  it('downloads the evidence and keeps the button busy meanwhile', async () => {
    let finish: (saved: boolean) => void = () => undefined
    vi.mocked(saveEvidence).mockReturnValue(new Promise<boolean>((resolve) => (finish = resolve)))
    const { user, dialog } = await open()
    const download = within(dialog).getByRole('button', { name: 'Download' })
    await user.click(download)
    await waitFor(() => expect(download).toBeDisabled())
    await user.click(download)
    expect(saveEvidence).toHaveBeenCalledTimes(1)
    expect(saveEvidence).toHaveBeenCalledWith('CERT055', 'cert.pdf')
    finish(true)
    await waitFor(() => expect(download).toBeEnabled())
  })

  it('says the file is no longer available on a 404', async () => {
    vi.mocked(saveEvidence).mockRejectedValueOnce(new ApiError({ status: 404, title: 'Not found', detail: '', instance: '/x', correlationId: 'c1', fieldErrors: [], retryAfterSeconds: null }))
    const { user, dialog } = await open()
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(await within(dialog).findByText('This file is no longer available.')).toBeInTheDocument()
  })
})
