import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readCertificate } from '../../../services/insights'
import { renderWithProviders } from '../../../test/render'
import { AddCertificateModal } from './AddCertificateModal'

vi.mock('../../../services/certifications', () => ({ registerCertification: vi.fn() }))
vi.mock('../../../services/insights', () => ({ readCertificate: vi.fn() }))

const preset = { fileName: '', name: '', issuer: '', obtainedOn: '2026-12-12', expiresOn: '2026-12-12', renews: 'new' }

async function chooseFile() {
  const user = userEvent.setup({ applyAccept: false })
  await renderWithProviders(<AddCertificateModal open onClose={() => undefined} preset={preset} certificates={[]} />, { role: 'Employee' })
  const dialog = await screen.findByRole('dialog', { name: 'Add a certificate' })
  await user.upload(within(dialog).getByLabelText('Certificate file'), new File(['x'], 'proof.pdf', { type: 'application/pdf' }))
  return dialog
}

describe('AddCertificateModal reading the file with AI', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DATA_SOURCE', 'api')
    vi.mocked(readCertificate).mockReset()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('shows the reading state and then prefills the fields marked as suggested by AI', async () => {
    let finish: (value: Awaited<ReturnType<typeof readCertificate>>) => void = () => undefined
    vi.mocked(readCertificate).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const dialog = await chooseFile()
    expect(await within(dialog).findByText('Reading the certificate…')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Submit for validation' })).toBeDisabled()
    finish({ name: 'ISTQB Foundation', issuer: 'ISTQB', person: 'Adriana Esteves', obtained: '2024-02-03', expires: '2027-02-03' })
    expect(await within(dialog).findByDisplayValue('ISTQB Foundation')).toBeInTheDocument()
    expect(within(dialog).getByDisplayValue('ISTQB')).toBeInTheDocument()
    expect(within(dialog).getByText('Suggested by AI from the file. Please confirm each field.')).toBeInTheDocument()
    expect(within(dialog).getAllByText('Suggested by AI')).toHaveLength(4)
    expect(within(dialog).getByLabelText('Role relevant')).toBeInTheDocument()
    expect(readCertificate).toHaveBeenCalledWith(expect.objectContaining({ name: 'proof.pdf' }), 'en')
  })

  it('leaves the fields empty and without AI tags when the reading fails', async () => {
    vi.mocked(readCertificate).mockRejectedValue(new Error('unavailable'))
    const dialog = await chooseFile()
    const name = await within(dialog).findByLabelText('Name')
    expect(name).toHaveValue('')
    expect(within(dialog).queryByText('Suggested by AI')).toBeNull()
    expect(within(dialog).getByRole('button', { name: 'Submit for validation' })).toBeEnabled()
  })
})
