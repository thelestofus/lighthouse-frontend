import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Sync from './Sync'

describe('Sync', () => {
  it('shows the five inputs and then the results after the run', async () => {
    await renderWithProviders(<Sync />)
    expect(await screen.findByRole('heading', { name: 'Ready to update the IFCAM directory' })).toBeInTheDocument()
    expect(screen.getByText('KLx360_Employee_ 18 Nov 2026 15_15.xlsx · 2,360 rows')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Run synchronisation' }))
    expect(await screen.findByRole('progressbar')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '1,118 people kept, 128 added, 24 removed' }, { timeout: 3000 })).toBeInTheDocument()
  })

  it('filters the field changes by the selected cause', async () => {
    await renderWithProviders(<Sync />)
    await userEvent.click(await screen.findByRole('button', { name: 'Run synchronisation' }))
    const cause = await screen.findByRole('button', { name: /Manager fallback applied/ }, { timeout: 3000 })
    await userEvent.click(cause)
    expect(cause).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Showing 1–3 of 3')).toBeInTheDocument()
  })
})
