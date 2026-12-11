import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { ErrorState } from './ErrorState'

describe('ErrorState', () => {
  it('explains the failure and retries on click', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    await renderWithProviders(<ErrorState onRetry={onRetry} />)
    expect(screen.getByText('The data could not load')).toBeVisible()
    expect(screen.getByText('Nothing was changed. Try again in a moment.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('shows the translated texts', async () => {
    await renderWithProviders(<ErrorState onRetry={() => undefined} />, { lang: 'pt' })
    expect(screen.queryByText('The data could not load')).toBeNull()
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeVisible()
  })
})
