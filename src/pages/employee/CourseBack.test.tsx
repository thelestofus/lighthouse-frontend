import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'
import Home from './Home'
import MyTraining from './MyTraining'

const app = (
  <Routes>
    <Route path="/employee" element={<Home />} />
    <Route path="/employee/training/:tab?" element={<MyTraining />} />
    <Route path="/employee/catalogue/:courseId" element={<CourseDetail />} />
  </Routes>
)

async function backLink(name: string) {
  return screen.findByRole('link', { name }, { timeout: 3000 })
}

describe('Back link of a course', () => {
  it('returns to the My training tab the course was opened from', async () => {
    const user = userEvent.setup()
    await renderWithProviders(app, { role: 'Employee', route: '/employee/training/completed' })
    const table = await screen.findByRole('table', { name: 'Completed mandatory trainings' }, { timeout: 3000 })
    await user.click(within(table).getAllByRole('link')[0])
    const back = await backLink('My training')
    expect(back).toHaveAttribute('href', '/employee/training/completed')
    await user.click(back)
    expect(await screen.findByRole('heading', { level: 1, name: 'My training' }, { timeout: 3000 })).toBeInTheDocument()
  })

  it('returns to the home page when the course was started from there', async () => {
    const user = userEvent.setup()
    await renderWithProviders(app, { role: 'Employee', route: '/employee' })
    await user.click((await screen.findAllByRole('link', { name: /^Start / }, { timeout: 3000 }))[0])
    expect(await backLink('Home')).toHaveAttribute('href', '/employee')
  })

  it('keeps the catalogue as the way back when the course was opened directly', async () => {
    await renderWithProviders(app, { role: 'Employee', route: '/employee/catalogue/C00012' })
    expect(await backLink('Catalogue')).toHaveAttribute('href', '/employee/catalogue')
  })
})
