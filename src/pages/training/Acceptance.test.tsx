import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Acceptance from './Acceptance'

describe('Acceptance', () => {
  it('shows the summary and the first page of cases', async () => {
    await renderWithProviders(<Acceptance />)
    expect(await screen.findByRole('heading', { name: '14 of 17 acceptance cases passed' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 17')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'AT03' })).toHaveAttribute('href', '/training/acceptance/AT03')
  })

  it('opens the test report download and confirms it', async () => {
    await renderWithProviders(<Acceptance />)
    await userEvent.click(await screen.findByRole('button', { name: 'Download test report' }))
    expect(await screen.findByRole('dialog', { name: 'Download the test report' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Download' }))
    expect(screen.getByText('Test report downloaded.')).toBeInTheDocument()
  })
})
