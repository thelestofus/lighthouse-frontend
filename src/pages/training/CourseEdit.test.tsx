import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseEdit from './CourseEdit'

async function renderEdit() {
  await renderWithProviders(
    <Routes>
      <Route path="/training/catalogue/:courseId/edit" element={<CourseEdit />} />
    </Routes>,
    { role: 'Training', route: '/training/catalogue/C00006/edit' },
  )
  await screen.findByRole('heading', { level: 1, name: 'Edit course' })
}

describe('Training course edit', () => {
  it('prefills the form with the course', async () => {
    await renderEdit()
    expect(screen.getByText('C00006 · SI MOOC SECURITY - PASS')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /^Title/ })).toHaveValue('SI MOOC SECURITY - PASS')
    expect(screen.getByRole('textbox', { name: 'Hours' })).toHaveValue('1')
    expect(screen.getByRole('textbox', { name: 'Minutes' })).toHaveValue('8')
    expect(screen.getByText('Generated, to review')).toBeInTheDocument()
  })

  it('says nothing changed when saving untouched', async () => {
    const user = userEvent.setup()
    await renderEdit()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Nothing has changed yet.')).toBeInTheDocument()
  })

  it('records the changes after saving, including going inactive', async () => {
    const user = userEvent.setup()
    await renderEdit()
    const cost = screen.getByRole('textbox', { name: /^Cost/ })
    await user.clear(cost)
    await user.type(cost, '150')
    await user.click(screen.getByRole('switch', { name: 'Active' }))
    expect(screen.getByText('Saving makes it inactive')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Changes saved')).toBeInTheDocument()
    expect(screen.getByText(': 0 EUR → 150 EUR')).toBeInTheDocument()
    expect(screen.getByText(': Active → Inactive')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the course' })).toBeInTheDocument()
  })
})
