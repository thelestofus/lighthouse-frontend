import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { AssistantDock } from './AssistantDock'
import { AssistantSessionProvider } from './AssistantSessionProvider'

vi.mock('../../services/client', async (original) => ({ ...(await original<typeof import('../../services/client')>()), dataSource: () => 'api' }))
vi.mock('../Voice/voiceContext', async (original) => ({ ...(await original<typeof import('../Voice/voiceContext')>()), useVoice: () => ({ enabled: true, registerAssistant: vi.fn(), interrupt: vi.fn() }) }))

function renderDock(route = '/manager/team') {
  return renderWithProviders(
    <AssistantSessionProvider>
      <AssistantDock role="Manager" />
    </AssistantSessionProvider>,
    { role: 'Manager', route },
  )
}

afterEach(() => {
  window.localStorage.removeItem('lighthouse.dock.width')
  window.localStorage.removeItem('lighthouse.dock.open')
  document.documentElement.style.removeProperty('--assistant-dock-width')
})

describe('AssistantDock', () => {
  it('opens next to the page and resizes from the keyboard within its limits', async () => {
    const user = userEvent.setup()
    await renderDock()
    const handle = screen.getByRole('separator', { name: 'Resize the side chat' })
    expect(handle).toHaveAttribute('aria-valuenow', '400')
    expect(document.documentElement.style.getPropertyValue('--assistant-dock-width')).toBe('400px')

    handle.focus()
    await user.keyboard('{ArrowLeft}')
    expect(handle).toHaveAttribute('aria-valuenow', '416')
    expect(window.localStorage.getItem('lighthouse.dock.width')).toBe('416')

    await user.keyboard('{End}')
    expect(handle).toHaveAttribute('aria-valuenow', '320')
    await user.keyboard('{Home}')
    expect(handle).toHaveAttribute('aria-valuenow', '640')
  })

  it('collapses to a rail and opens again', async () => {
    const user = userEvent.setup()
    await renderDock()
    await user.click(screen.getByRole('button', { name: 'Collapse the side chat' }))
    expect(screen.queryByRole('separator')).toBeNull()
    expect(document.documentElement.style.getPropertyValue('--assistant-dock-width')).toBe('64px')

    await user.click(screen.getByRole('button', { name: 'Open the side chat' }))
    expect(screen.getByRole('separator', { name: 'Resize the side chat' })).toBeInTheDocument()
  })

  it('stays out of the way on Ask Rocky, where the conversation is the page', async () => {
    await renderDock('/manager/assistant')
    expect(screen.queryByRole('complementary', { name: 'Rocky side chat' })).toBeNull()
  })
})
