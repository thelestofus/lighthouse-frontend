import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Components from './Components'

describe('Components catalogue', () => {
  it('shows every state as icon and word', async () => {
    await renderWithProviders(<Components />, { route: '/components' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Lighthouse components and states' })).toBeInTheDocument()
    for (const label of ['Compliant', 'At Risk', 'Non-Compliant', 'Unresolved', 'Not executed']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }
  })

  it('pages the demo table three rows at a time', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Components />, { route: '/components' })
    expect(await screen.findByText('Showing 1–3 of 5')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(await screen.findByText('Showing 4–5 of 5')).toBeInTheDocument()
    expect(screen.getByText('Beatriz Loureiro')).toBeInTheDocument()
  })

  it('opens and closes the confirmation dialog', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Components />, { route: '/components' })
    await user.click(await screen.findByRole('button', { name: 'Open a confirmation dialog' }))
    const dialog = screen.getByRole('dialog', { name: 'Deactivate this course?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
