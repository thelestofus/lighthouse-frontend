import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { Popover } from './Popover'

function Harness() {
  return (
    <>
      <button type="button">Outside</button>
      <Popover trigger={(props) => <button type="button" {...props}>Language</button>}>
        {(close) => (
          <button type="button" onClick={close}>
            Português
          </button>
        )}
      </Popover>
    </>
  )
}

describe('Popover', () => {
  it('toggles the panel and reflects it on the trigger', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Language' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'true')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Português' })).toBeInTheDocument()
    await user.click(trigger)
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Português' })).toBeNull())
  })

  it('closes with Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Language' })
    await user.click(trigger)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Português' })).toBeNull())
    expect(trigger).toHaveFocus()
  })

  it('closes on an outside pointer down', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Language' }))
    await user.click(screen.getByRole('button', { name: 'Outside' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Português' })).toBeNull())
  })

  it('closes from inside through the close callback', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Language' }))
    await user.click(screen.getByRole('button', { name: 'Português' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Português' })).toBeNull())
  })
})
