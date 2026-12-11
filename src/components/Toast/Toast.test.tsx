import { useState } from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { OkMessage } from './OkMessage'
import { Toast } from './Toast'

function Harness({ autoHideMs }: { autoHideMs?: number }) {
  const [open, setOpen] = useState(true)
  return (
    <Toast open={open} onClose={() => setOpen(false)} dismissible autoHideMs={autoHideMs}>
      Saved
    </Toast>
  )
}

describe('Toast', () => {
  it('shows a status message and hides it with Dismiss', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    expect(screen.getByRole('status')).toHaveTextContent('Saved')
    await user.click(screen.getByRole('button', { name: 'Dismiss' }))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })

  it('hides itself after the auto-hide delay', async () => {
    await renderWithProviders(<Harness autoHideMs={50} />)
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })

  it('renders the inline ok message as a status', async () => {
    await renderWithProviders(<OkMessage>Request sent</OkMessage>)
    expect(screen.getByRole('status')).toHaveTextContent('Request sent')
  })
})
