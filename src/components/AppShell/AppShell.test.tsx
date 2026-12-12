import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { AppShell } from './AppShell'

function renderShell() {
  return renderWithProviders(
    <AppShell role="Admin" person="Admin Person">
      <p>Page body</p>
    </AppShell>,
    { role: 'Admin' },
  )
}

it('collapses the side menu to icons, keeps every link reachable and remembers the choice', async () => {
  const user = userEvent.setup()
  const first = await renderShell()

  const users = screen.getByRole('link', { name: 'Users' })
  expect(users).not.toHaveAttribute('title')

  await user.click(screen.getByRole('button', { name: 'Collapse the menu' }))

  expect(screen.getByRole('button', { name: 'Expand the menu' })).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('title', 'Users')
  expect(screen.getByRole('link', { name: 'AI quality' })).toHaveAttribute('title', 'AI quality')
  expect(window.localStorage.getItem('lighthouse.nav.collapsed')).toBe('collapsed')

  first.unmount()
  await renderShell()

  expect(screen.getByRole('button', { name: 'Expand the menu' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Expand the menu' }))

  expect(screen.getByRole('button', { name: 'Collapse the menu' })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('link', { name: 'Users' })).not.toHaveAttribute('title')
  expect(window.localStorage.getItem('lighthouse.nav.collapsed')).toBe('expanded')
})

it('shows the toggle in the language of the interface', async () => {
  await renderWithProviders(
    <AppShell role="Admin" person="Admin Person">
      <p>Page body</p>
    </AppShell>,
    { role: 'Admin', lang: 'pt' },
  )

  expect(screen.getByRole('button', { name: 'Recolher o menu' })).toHaveAttribute('aria-expanded', 'true')
})
