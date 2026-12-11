import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import RequestDetail from './RequestDetail'

function renderRequest(requestId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/employee/requests/:requestId" element={<RequestDetail />} />
    </Routes>,
    { role: 'Employee', route: `/employee/requests/${requestId}` },
  )
}

describe('Request detail', () => {
  it('shows where the request is', async () => {
    await renderRequest('R055')
    expect(await screen.findByRole('heading', { level: 1, name: 'Media update: From text-to-image to 3D and beyond' })).toBeInTheDocument()
    expect(screen.getByText('R055 · sent 20/11/2026 to Adriana Ramos')).toBeInTheDocument()
    expect(screen.getByText('Waiting since 21/11/2026')).toBeInTheDocument()
    expect(screen.getByText('No attachment')).toBeInTheDocument()
  })

  it('cancels the request after confirmation', async () => {
    const user = userEvent.setup()
    await renderRequest('R055')
    await user.click(await screen.findByRole('button', { name: 'Cancel request' }))
    const dialog = await screen.findByRole('dialog', { name: 'Cancel request R055?' })
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel request' }))
    expect(await within(dialog).findByText('Request R055 cancelled. Nobody has to decide on it anymore.')).toBeInTheDocument()
    await user.click(within(dialog).getAllByRole('button', { name: 'Close' }).at(-1) as HTMLElement)
    expect(await screen.findByText('You cancelled this request on 10/12/2026. It no longer waits for any step.')).toBeInTheDocument()
  })

  it('shows the empty state for another request', async () => {
    await renderRequest('R001')
    expect(await screen.findByText('Request not found')).toBeInTheDocument()
  })
})
