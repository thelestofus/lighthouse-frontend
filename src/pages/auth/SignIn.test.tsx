import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import SignIn from './SignIn'

function Screens() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignIn />} />
      <Route path="/manager/team" element={<p>Team page</p>} />
      <Route path="/employee" element={<p>Employee home</p>} />
    </Routes>
  )
}

describe('SignIn', () => {
  it('shows the demo sessions with their scope', async () => {
    await renderWithProviders(<Screens />, { route: '/sign-in' })
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    const sessions = screen.getByRole('navigation', { name: 'Demo sessions' })
    expect(sessions).toHaveTextContent('User accounts and AI settings')
    expect(sessions).toHaveTextContent('Adriana Ramos · 56 direct reports and their approvals')
    expect(sessions).toHaveTextContent('Pedro Almeida Luar · paid requests only')
  })

  it('signs in with the chosen role and opens its home', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Screens />, { route: '/sign-in' })
    await user.click(screen.getByRole('button', { name: /^Manager/ }))
    expect(await screen.findByText('Team page')).toBeInTheDocument()
    expect(window.localStorage.getItem('lighthouse.session')).toBe('Manager')
  })

  it('speaks Portuguese when the language is pt', async () => {
    await renderWithProviders(<Screens />, { route: '/sign-in', lang: 'pt' })
    expect(screen.getByRole('heading', { level: 1, name: 'Iniciar sessão' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar com a conta da empresa' })).toBeInTheDocument()
  })
})
