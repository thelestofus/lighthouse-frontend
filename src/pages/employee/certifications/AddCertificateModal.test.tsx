import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../services/api'
import { registerCertification } from '../../../services/certifications'
import { renderWithProviders } from '../../../test/render'
import { AddCertificateModal } from './AddCertificateModal'

vi.mock('../../../services/certifications', () => ({ registerCertification: vi.fn() }))

const preset = { fileName: '', name: '', issuer: '', obtainedOn: '2026-12-12', expiresOn: '2026-12-12', renews: 'new' }

function fileOf(name: string, type: string, size = 100): File {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

function problem(status: number, detail: string): ApiError {
  return new ApiError({ status, title: 'Problem', detail, instance: '/api/learning/certifications', correlationId: 'c1', fieldErrors: [], retryAfterSeconds: null })
}

async function open() {
  const user = userEvent.setup({ applyAccept: false })
  await renderWithProviders(<AddCertificateModal open onClose={() => undefined} preset={preset} certificates={[]} />, { role: 'Employee' })
  return { user, dialog: await screen.findByRole('dialog', { name: 'Add a certificate' }) }
}

async function fillReview(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) {
  await user.upload(within(dialog).getByLabelText('Certificate file'), fileOf('proof.pdf', 'application/pdf'))
  await user.type(within(dialog).getByLabelText('Name'), 'Cert')
  await user.type(within(dialog).getByLabelText('Issuer'), 'Issuer')
  fireEvent.change(within(dialog).getByLabelText('Obtained'), { target: { value: '2026-01-01' } })
  fireEvent.change(within(dialog).getByLabelText('Expires'), { target: { value: '2027-01-01' } })
}

describe('AddCertificateModal with a real file', () => {
  beforeEach(() => vi.mocked(registerCertification).mockReset())

  it('refuses a file that is too large or of the wrong type before sending anything', async () => {
    const { user, dialog } = await open()
    const input = within(dialog).getByLabelText('Certificate file')
    await user.upload(input, fileOf('big.pdf', 'application/pdf', 11 * 1024 * 1024))
    expect(await within(dialog).findByText('The file is larger than 10 MB. Choose a smaller file.')).toBeInTheDocument()
    await user.upload(input, fileOf('notes.txt', 'text/plain'))
    expect(await within(dialog).findByText('Choose a PDF, PNG or JPEG file.')).toBeInTheDocument()
    expect(within(dialog).queryByText('Submit for validation')).toBeNull()
    expect(registerCertification).not.toHaveBeenCalled()
  })

  it('sends the chosen file, keeps the button busy and then confirms', async () => {
    let finish: () => void = () => undefined
    vi.mocked(registerCertification).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
    const { user, dialog } = await open()
    await fillReview(user, dialog)
    const submit = within(dialog).getByRole('button', { name: 'Submit for validation' })
    await user.click(submit)
    await waitFor(() => expect(submit).toBeDisabled())
    await user.click(submit)
    expect(registerCertification).toHaveBeenCalledTimes(1)
    const [input, file] = vi.mocked(registerCertification).mock.calls[0]
    expect(input).toEqual({ name: 'Cert', issuer: 'Issuer', obtainedDate: '2026-01-01', expirationDate: '2027-01-01', roleRelevant: false, renewsCertificationId: null, paid: false, costEur: null, justification: null })
    expect(file.name).toBe('proof.pdf')
    finish()
    expect(await within(dialog).findByText('Sent to Training for validation.')).toBeInTheDocument()
  })

  it('shows the refusal of the server for a file it rejects', async () => {
    vi.mocked(registerCertification).mockRejectedValueOnce(problem(413, ''))
    const { user, dialog } = await open()
    await fillReview(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(await within(dialog).findByText('The file is larger than 10 MB. Choose a smaller file.')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Submit for validation' })).toBeEnabled()
  })

  it('shows the server detail of a 400 and the timeout message of a 504', async () => {
    vi.mocked(registerCertification).mockRejectedValueOnce(problem(400, 'The evidence file could not be read.')).mockRejectedValueOnce(problem(504, ''))
    const { user, dialog } = await open()
    await fillReview(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(await within(dialog).findByText(/The certificate was refused.*The evidence file could not be read\./)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(await within(dialog).findByText('The server did not answer in time. Try again.')).toBeInTheDocument()
  })
})

const earlier = {
  id: 'CRT-0',
  name: 'Earlier certificate',
  issuer: 'Issuer',
  obtainedOn: '2024-01-01',
  expiresOn: '2026-01-01',
  daysSinceExpiry: 345,
  state: 'Approved' as const,
  validationLabel: 'Validated',
  evidenceRef: 'earlier.pdf',
  roleRelevant: true,
  costEur: 0,
}

async function openWithEarlier() {
  const user = userEvent.setup({ applyAccept: false })
  await renderWithProviders(<AddCertificateModal open onClose={() => undefined} preset={preset} certificates={[earlier]} />, { role: 'Employee' })
  const dialog = await screen.findByRole('dialog', { name: 'Add a certificate' })
  await fillReview(user, dialog)
  return { user, dialog }
}

describe('AddCertificateModal with a paid certification', () => {
  beforeEach(() => vi.mocked(registerCertification).mockReset())

  it('sends paid, the cost, the justification and the renewed certificate', async () => {
    vi.mocked(registerCertification).mockResolvedValue(undefined)
    const { user, dialog } = await openWithEarlier()
    await user.selectOptions(within(dialog).getByLabelText('Renews which certificate'), 'CRT-0')
    await user.click(within(dialog).getByLabelText('Paid certification'))
    await user.type(within(dialog).getByLabelText('Cost in EUR'), '120.5')
    await user.type(within(dialog).getByLabelText('Justification'), '  Needed for the new role  ')
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(await within(dialog).findByText('The budget request was sent to your manager.')).toBeInTheDocument()
    expect(registerCertification).toHaveBeenCalledTimes(1)
    expect(vi.mocked(registerCertification).mock.calls[0][0]).toEqual({
      name: 'Cert',
      issuer: 'Issuer',
      obtainedDate: '2026-01-01',
      expirationDate: '2027-01-01',
      roleRelevant: false,
      renewsCertificationId: 'CRT-0',
      paid: true,
      costEur: 120.5,
      justification: 'Needed for the new role',
    })
  })

  it('shows the error and sends nothing when it is paid without a cost', async () => {
    const { user, dialog } = await openWithEarlier()
    await user.click(within(dialog).getByLabelText('Paid certification'))
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(await within(dialog).findByText('Enter a cost above 0 EUR.')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText('Cost in EUR'), '0')
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(within(dialog).getByText('Enter a cost above 0 EUR.')).toBeInTheDocument()
    expect(registerCertification).not.toHaveBeenCalled()
  })

  it('sends one request when the paid form is submitted twice', async () => {
    let finish: () => void = () => undefined
    vi.mocked(registerCertification).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
    const { user, dialog } = await openWithEarlier()
    await user.click(within(dialog).getByLabelText('Paid certification'))
    await user.type(within(dialog).getByLabelText('Cost in EUR'), '90')
    const submit = within(dialog).getByRole('button', { name: 'Submit for validation' })
    await user.click(submit)
    await waitFor(() => expect(submit).toBeDisabled())
    await user.click(submit)
    expect(registerCertification).toHaveBeenCalledTimes(1)
    finish()
    expect(await within(dialog).findByText('The budget request was sent to your manager.')).toBeInTheDocument()
  })

  it('shows the validation detail sent by the server', async () => {
    vi.mocked(registerCertification).mockRejectedValueOnce(problem(400, 'The cost must be above 0.'))
    const { user, dialog } = await openWithEarlier()
    await user.click(within(dialog).getByLabelText('Paid certification'))
    await user.type(within(dialog).getByLabelText('Cost in EUR'), '5')
    await user.click(within(dialog).getByRole('button', { name: 'Submit for validation' }))
    expect(await within(dialog).findByText(/The certificate was refused.*The cost must be above 0\./)).toBeInTheDocument()
  })
})
