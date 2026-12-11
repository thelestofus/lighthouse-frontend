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
    expect(screen.getByText('Accepted')).toBeInTheDocument()
    expect(screen.getAllByText('Not accepted')).toHaveLength(1)
  })
})
