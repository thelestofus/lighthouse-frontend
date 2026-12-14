import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { AIAnswer } from './AIAnswer'

function renderAnswer(feedback?: string) {
  return renderWithProviders(<AIAnswer paragraphs={['You have two overdue trainings.']} trace={['Read the assignments file']} scope="Based on your records." feedback={feedback && <button type="button">{feedback}</button>} />)
}

describe('AIAnswer', () => {
  it('shows the answer and the scope line', async () => {
    await renderAnswer()
    expect(screen.getByText('You have two overdue trainings.')).toBeVisible()
    expect(screen.getByText('Based on your records.')).toBeVisible()
  })

  it('opens and closes the trace with its toggle', async () => {
    const user = userEvent.setup()
    await renderAnswer()
    const toggle = screen.getByRole('button', { name: 'How I got this' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Read the assignments file')).not.toBeVisible()
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Read the assignments file')).toBeVisible()
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('Read the assignments file')).not.toBeVisible()
  })

  it('shows the feedback on the same line as the scope', async () => {
    await renderAnswer('Helpful')
    expect(screen.getByRole('button', { name: 'Helpful' }).closest('div')?.parentElement).toBe(screen.getByText('Based on your records.').parentElement)
  })

  it('has no trace toggle without a trace', async () => {
    await renderWithProviders(<AIAnswer paragraphs={['Nothing found.']} scope="Based on your records." />)
    expect(screen.queryByRole('button', { name: 'How I got this' })).not.toBeInTheDocument()
  })
})
