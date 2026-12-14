import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Route, Routes } from 'react-router'
import { renderWithProviders } from '../../test/render'
import MyTraining from './MyTraining'

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/employee/training/:tab?" element={<MyTraining />} />
    </Routes>,
    { role: 'Employee', route },
  )
}

describe('MyTraining', () => {
  it('shows the to do tab with the board summary', async () => {
    await renderAt('/employee/training')
    expect(await screen.findByRole('heading', { name: 'My training', level: 1 }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('You have finished 3 of 9 trainings. 4 are overdue and 1 is due in 5 days.')).toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(7)
    expect(screen.getByText('Showing 1–6 of 6')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument()
    expect(within(rows[1]).getByText("L'Ethique & Vous – Ethics & You")).toBeInTheDocument()
    expect(within(rows[4]).getByText('missing')).toBeInTheDocument()
  })

  it('accepts a recommendation after confirming', async () => {
    const user = userEvent.setup()
    await renderAt('/employee/training/recommended')
    await user.click(await screen.findByRole('button', { name: 'Accept Determine the risks and limitations of AI' }, { timeout: 3000 }))
    const dialog = await screen.findByRole('dialog', { name: 'Accept this recommendation?' })
    await user.click(within(dialog).getByRole('button', { name: 'Accept the recommendation' }))
    expect(await screen.findByText('Recommendation accepted. Your compliance does not change.')).toBeInTheDocument()
    const table = screen.getByRole('table')
    expect(within(table).getByText('Accepted')).toBeInTheDocument()
    expect(within(table).getAllByText('Not accepted')).toHaveLength(1)
  })

  it('opens the voluntary tab even when there are no enrolments', async () => {
    const user = userEvent.setup()
    await renderAt('/employee/training')
    const link = await screen.findByRole('link', { name: 'Voluntary enrolments' })
    await user.click(link)
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(screen.getByText('No voluntary enrolments yet')).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('names the first tab Mandatory and filters it by state', async () => {
    const user = userEvent.setup()
    await renderAt('/employee/training')
    expect(await screen.findByRole('link', { name: /^Mandatory/ }, { timeout: 3000 })).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'State' }), 'At Risk')
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(2)
    expect(within(rows[1]).getByText('Project Management Foundations: Budgets')).toBeInTheDocument()
  })

  it('shows the learning path as a list of courses with the next one', async () => {
    await renderAt('/employee/training/path')
    expect(await screen.findByRole('heading', { name: 'Integrated Professional Development', level: 2 }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText((_, element) => element?.tagName === 'P' && element.textContent === '3 of 5 courses completed · 60% · Due on 20/12/2026')).toBeInTheDocument()
    const next = screen.getByText((_, element) => element?.tagName === 'P' && element.textContent === 'Next course: Monitor near-critical paths')
    expect(within(next).getByRole('link', { name: 'Monitor near-critical paths' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Courses in this path', level: 3 })).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(6)
  })
})
