import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../test/render'
import { useSession } from './useSession'

function Probe() {
  const { current, status, signIn, signOut } = useSession()
  return (
    <div>
      <p>{`${status}:${current ? `${current.role}:${current.person}` : 'none'}`}</p>
      <button type="button" onClick={() => signIn('Manager')}>
        manager
      </button>
      <button type="button" onClick={() => signIn()}>
        company
      </button>
      <button type="button" onClick={signOut}>
        out
      </button>
    </div>
  )
}

describe('demo session', () => {
  it('starts signed out and ready', async () => {
    await renderWithProviders(<Probe />)
    expect(screen.getByText('ready:none')).toBeInTheDocument()
  })

  it('signs in with a role, with the default role and out again', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Probe />)
    await user.click(screen.getByText('manager'))
    expect(screen.getByText('ready:Manager:Adriana Ramos')).toBeInTheDocument()
    await user.click(screen.getByText('company'))
    expect(screen.getByText('ready:Employee:Adriana Esteves')).toBeInTheDocument()
    await user.click(screen.getByText('out'))
    expect(screen.getByText('ready:none')).toBeInTheDocument()
    expect(window.localStorage.getItem('lighthouse.session')).toBeNull()
  })
})
