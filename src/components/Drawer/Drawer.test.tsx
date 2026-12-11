import { useState } from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { Drawer } from './Drawer'

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Why
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Why this course">
        <p>Evidence</p>
      </Drawer>
    </>
  )
}

describe('Drawer', () => {
  it('opens as a Details panel with its heading and a Close button', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    expect(screen.queryByRole('complementary')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Why' }))
    expect(screen.getByRole('complementary', { name: 'Details' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Why this course' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('closes with Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Why' })
    await user.click(trigger)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull())
    expect(trigger).toHaveFocus()
  })

  it('closes with a backdrop click', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Why' }))
    await user.click(screen.getByRole('complementary').parentElement as HTMLElement)
    await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull())
  })
})
