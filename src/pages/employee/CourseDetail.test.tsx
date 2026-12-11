import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'

function renderCourse(courseId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/employee/catalogue/:courseId" element={<CourseDetail />} />
    </Routes>,
    { role: 'Employee', route: `/employee/catalogue/${courseId}` },
  )
}

describe('Course detail', () => {
  it('shows the obligation of the representative course', async () => {
    await renderCourse('C00175')
    expect(await screen.findByRole('heading', { level: 1, name: 'Project Management Foundations: Budgets' })).toBeInTheDocument()
    expect(screen.getByText('LinkedIn Learning · Mandatory, due in 5 days')).toBeInTheDocument()
    expect(screen.getByText('Assignment A0175, assigned on 20/11/2026')).toBeInTheDocument()
    expect(screen.getByText('10/12/2026 · Today')).toBeInTheDocument()
  })

  it('opens the evidence behind the due date', async () => {
    const user = userEvent.setup()
    await renderCourse('C00175')
    await user.click(await screen.findByRole('button', { name: '15/12/2026' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByText(/Training_Assignments\.csv, row 176 \(A0175\)/)).toBeInTheDocument()
  })

  it('enrols in a similar course', async () => {
    const user = userEvent.setup()
    await renderCourse('C00175')
    await user.click(await screen.findByRole('button', { name: 'Enrol in Developing Project Schedules and Budgets' }))
    const dialog = await screen.findByRole('dialog', { name: 'Enrol in this course?' })
    await user.click(within(dialog).getByRole('button', { name: 'Confirm enrolment' }))
    expect(await screen.findByText('You are enrolled in Developing Project Schedules and Budgets.')).toBeInTheDocument()
  })

  it('shows only the facts of another catalogue course', async () => {
    await renderCourse('C00001')
    expect(await screen.findByRole('heading', { level: 1, name: 'Data classification Microsoft 365' })).toBeInTheDocument()
    expect(screen.getByText('Nothing recorded for you')).toBeInTheDocument()
    expect(screen.queryByText('Your obligation')).not.toBeInTheDocument()
  })

  it('shows the empty state for an unknown course', async () => {
    await renderCourse('C99999')
    expect(await screen.findByText('Course not found')).toBeInTheDocument()
  })
})
