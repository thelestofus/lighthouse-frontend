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

  it('keeps earlier answers when more questions are asked', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Assistant />, { role: 'Manager', route: '/manager/assistant' })
    await user.click(await screen.findByRole('button', { name: 'Who has the most overdue trainings?' }))
    await user.type(screen.getByRole('textbox'), 'What is the weather?{Enter}')
    expect(await screen.findByText('I answer from the compliance data of your direct reports only. Try one of the suggested questions.')).toBeInTheDocument()
    expect(screen.getByText('These 5 direct reports have the most overdue trainings.')).toBeInTheDocument()
    expect(screen.getAllByText('Which of my direct reports can be cleared this week?')).toHaveLength(2)
    expect(screen.getByText('What is the weather?')).toBeInTheDocument()
  })
})
