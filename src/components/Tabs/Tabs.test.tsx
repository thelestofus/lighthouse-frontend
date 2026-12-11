import { useState } from 'react'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { Tabs } from './Tabs'

const ITEMS = [
  { key: 'todo', label: 'To do' },
  { key: 'done', label: 'Completed' },
]

function ButtonHarness() {
  const [active, setActive] = useState('todo')
  return <Tabs items={ITEMS} active={active} onSelect={setActive} />
}

describe('Tabs', () => {
  it('marks the active tab and switches on click', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<ButtonHarness />)
    expect(screen.getByRole('button', { name: 'To do' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'Completed' })).not.toHaveAttribute('aria-current')
    await user.click(screen.getByRole('button', { name: 'Completed' }))
    expect(screen.getByRole('button', { name: 'Completed' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'To do' })).not.toHaveAttribute('aria-current')
  })

  it('marks the tab of the current route when tabs are links', async () => {
    const links = [
      { key: 'todo', label: 'To do', to: '/training' },
      { key: 'done', label: 'Completed', to: '/training/completed' },
    ]
    await renderWithProviders(<Tabs items={links} />, { route: '/training/completed' })
    expect(screen.getByRole('link', { name: 'Completed' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'To do' })).not.toHaveAttribute('aria-current')
  })
})
