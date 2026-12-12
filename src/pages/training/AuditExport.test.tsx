import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Audit from './Audit'

let created: Blob[]
let names: string[]

beforeEach(() => {
  created = []
  names = []
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn((blob: Blob) => (created.push(blob), 'blob:csv')), revokeObjectURL: vi.fn() }))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    names.push(this.download)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function exportWith(role?: string) {
  const user = userEvent.setup()
  await renderWithProviders(<Audit />, { role: 'Training', route: '/training/audit' })
  if (role) await user.selectOptions(await screen.findByLabelText('Actor role'), role)
  await user.click(await screen.findByRole('button', { name: 'Export CSV' }))
  const dialog = await screen.findByRole('dialog', { name: 'Export the audit trail as CSV' })
  expect(within(dialog).queryByText('Audit trail CSV downloaded.')).toBeNull()
  await user.click(within(dialog).getByRole('button', { name: 'Download' }))
  expect(within(dialog).getByText('Audit trail CSV downloaded.')).toBeInTheDocument()
  return created[0]
}

describe('Audit CSV export', () => {
  it('downloads a UTF-8 CSV with a header and exactly the rows left by the filters', async () => {
    const blob = await exportWith('Manager')
    const lines = (await blob.text()).split('\r\n')
    expect(blob.type).toBe('text/csv;charset=utf-8')
    expect(names[0]).toMatch(/^audit-trail-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(lines[0]).toBe('When,Actor,Actor role,Event type,Event,Before,After,Source file,Source row')
    expect(lines.filter(Boolean)).toHaveLength(1 + 8)
    expect(lines.slice(1).filter(Boolean).every((line) => line.includes('Manager'))).toBe(true)
    expect(lines.join('\n')).not.toMatch(/@/)
  })

  it('holds every entry when no filter is set', async () => {
    const blob = await exportWith()
    const parsed = (await blob.text()).split('\r\n').filter(Boolean)
    expect(parsed).toHaveLength(1 + 30)
  })
})
