import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Assistant from './Assistant'

describe('Manager Assistant', () => {
  it('answers a suggested question about the team', async () => {
    await renderWithProviders(<Assistant />, { role: 'Manager', route: '/manager/assistant' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Ask about your team' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Who has the most overdue trainings?' }))
    expect(await screen.findByText('These 5 direct reports have the most overdue trainings.')).toBeInTheDocument()
  })
})
