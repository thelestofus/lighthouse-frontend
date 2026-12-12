import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../services/api'
import { registerCertification } from '../../../services/certifications'
import type { Certificate } from '../../../services/types/employee-records'
import { renderWithProviders } from '../../../test/render'
import { RenewalUploadModal } from './RenewalUploadModal'

vi.mock('../../../services/certifications', () => ({ registerCertification: vi.fn() }))

const certificate: Certificate = {
  id: 'CERT055',
  name: 'Synthetic Professional Certificate',
  issuer: 'Example Institute',
  obtainedOn: '2025-12-01',
  expiresOn: '2026-12-01',
  daysSinceExpiry: 9,
  state: 'Pending',
  validationLabel: 'Pending validation',
  evidenceRef: 'cert.pdf',
  roleRelevant: true,
  costEur: 0,
}

function fileOf(name: string, type: string, size = 100): File {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

function problem(status: number): ApiError {
  return new ApiError({ status, title: 'Problem', detail: '', instance: '/api/learning/certifications', correlationId: 'c1', fieldErrors: [], retryAfterSeconds: null })
}

async function open(onSent = () => undefined) {
  const user = userEvent.setup({ applyAccept: false })
  await renderWithProviders(<RenewalUploadModal open certificate={certificate} onClose={() => undefined} onSent={onSent} />, { role: 'Employee' })
  const dialog = await screen.findByRole('dialog', { name: 'Upload a renewal' })
  return { user, dialog }
}

async function fillDates(dialog: HTMLElement) {
  fireEvent.change(within(dialog).getByLabelText('Obtained'), { target: { value: '2026-12-10' } })
  fireEvent.change(within(dialog).getByLabelText('Expires'), { target: { value: '2028-12-10' } })
}

describe('RenewalUploadModal', () => {
  beforeEach(() => vi.mocked(registerCertification).mockReset())

  it('refuses a file of the wrong type before sending anything', async () => {
    const { user, dialog } = await open()
    await user.upload(within(dialog).getByLabelText('Certificate file'), fileOf('notes.txt', 'text/plain'))
    expect(await within(dialog).findByText('Choose a PDF, PNG or JPEG file.')).toBeInTheDocument()
    expect(registerCertification).not.toHaveBeenCalled()
  })

  it('asks for the dates, links the renewal, keeps the button busy and confirms', async () => {
    let finish: () => void = () => undefined
    vi.mocked(registerCertification).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
    const onSent = vi.fn()
    const { user, dialog } = await open(onSent)
    await user.upload(within(dialog).getByLabelText('Certificate file'), fileOf('renewal.pdf', 'application/pdf'))
    await user.click(within(dialog).getByRole('button', { name: 'Send renewal' }))
    expect(within(dialog).getByText('Choose the date you obtained it.')).toBeInTheDocument()
    expect(registerCertification).not.toHaveBeenCalled()
    await fillDates(dialog)
    const send = within(dialog).getByRole('button', { name: 'Send renewal' })
    await user.click(send)
    await waitFor(() => expect(send).toBeDisabled())
    await user.click(send)
    expect(registerCertification).toHaveBeenCalledTimes(1)
    const [input, file] = vi.mocked(registerCertification).mock.calls[0]
    expect(input).toEqual({
      name: 'Synthetic Professional Certificate',
      issuer: 'Example Institute',
      obtainedDate: '2026-12-10',
      expirationDate: '2028-12-10',
      roleRelevant: true,
      renewsCertificationId: 'CERT055',
      paid: false,
      costEur: null,
      justification: null,
    })
    expect(file.name).toBe('renewal.pdf')
    finish()
    expect(await within(dialog).findByText('Renewal sent to Training for validation, linked to CERT055.')).toBeInTheDocument()
    await user.click(within(dialog).getByText('Close', { selector: 'button' }))
    expect(onSent).toHaveBeenCalledTimes(1)
  })

  it('shows the not found and timeout texts', async () => {
    vi.mocked(registerCertification).mockRejectedValueOnce(problem(404)).mockRejectedValueOnce(problem(504))
    const { user, dialog } = await open()
    await user.upload(within(dialog).getByLabelText('Certificate file'), fileOf('renewal.pdf', 'application/pdf'))
    await fillDates(dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Send renewal' }))
    expect(await within(dialog).findByText('The certificate you want to renew was not found.')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Send renewal' }))
    expect(await within(dialog).findByText('The server did not answer in time. Try again.')).toBeInTheDocument()
  })
})
