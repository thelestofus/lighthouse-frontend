import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { AIAnswer } from './AIAnswer'

function renderAnswer() {
  return renderWithProviders(<AIAnswer paragraphs={['You have two overdue trainings.']} trace={['Read the assignments file']} scope="Based on your records." />)
}

describe('AIAnswer', () => {
  it('shows the answer and the scope line', async () => {
    await renderAnswer()
    expect(screen.getByText('You have two overdue trainings.')).toBeVisible()
    expect(screen.getByText('Based on your records.')).toBeVisible()
  })

  it('opens and closes the trace with its summary', async () => {
    const user = userEvent.setup()
    await renderAnswer()
    const details = screen.getByText('How I got this').closest('details')
    expect(details).not.toHaveAttribute('open')
    await user.click(screen.getByText('How I got this'))
    expect(details).toHaveAttribute('open')
    expect(screen.getByText('Read the assignments file')).toBeVisible()
    await user.click(screen.getByText('How I got this'))
    expect(details).not.toHaveAttribute('open')
  })
})
