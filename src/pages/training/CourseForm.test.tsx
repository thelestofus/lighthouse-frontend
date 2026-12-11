import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseForm from './CourseForm'

async function renderForm() {
  await renderWithProviders(<CourseForm />, { role: 'Training', route: '/training/catalogue/new' })
  await screen.findByRole('heading', { level: 1, name: 'Add course' })
}

describe('Training course form', () => {
  it('starts empty, active and free', async () => {
    await renderForm()
    expect(screen.getByRole('textbox', { name: /^Title/ })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: /^Cost/ })).toHaveValue('0')
    expect(screen.getByRole('switch', { name: 'Active' })).toBeChecked()
    expect(screen.getByText('Missing duration uses the short-course window of 15 days.')).toBeInTheDocument()
  })

  it('lists what to fix when required fields are missing', async () => {
    const user = userEvent.setup()
    await renderForm()
    await user.click(screen.getByRole('button', { name: 'Add course' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Fix 3 fields to save')
    expect(alert).toHaveTextContent('Enter a title.')
    expect(alert).toHaveTextContent('Choose a provider. An active course needs one.')
    expect(alert).toHaveTextContent('Enter the URL. An active course needs one.')
  })

  it('warns about a title that is already in the catalogue', async () => {
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Règlement général de protection des données (RGPD)')
    expect(await screen.findByText('This may already be in the catalogue')).toBeInTheDocument()
    expect(screen.getByText(/C00002 · IFCAM · same title/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'It is a different course' }))
    expect(screen.queryByText('This may already be in the catalogue')).not.toBeInTheDocument()
  })

  it('adds the course and shows the new id', async () => {
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Quantum safe cryptography')
    await user.selectOptions(screen.getByRole('combobox', { name: /^Provider ·/ }), 'IFCAM')
    await user.type(screen.getByRole('textbox', { name: /^URL/ }), 'https://learning.example.invalid/quantum')
    await user.click(screen.getByRole('button', { name: 'Add course' }))
    expect(await screen.findByText('Added to the catalogue as C00386')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add another course' })).toBeInTheDocument()
  })
})
