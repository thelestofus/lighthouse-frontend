import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Assistant from './Assistant'

describe('Assistant', () => {
  it('shows the first answer and adds the plan after confirming', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Assistant />, { role: 'Employee' })
    expect(await screen.findByRole('heading', { name: 'Ask about your training', level: 1 }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Since your last visit on 28/11/2026')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Why is one deadline from 2024?' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Confirm: add the 3 trainings to your plan' }))
    const dialog = await screen.findByRole('dialog', { name: 'Add 3 trainings to your plan?' })
    await user.click(within(dialog).getByRole('button', { name: 'Add to plan' }))
    expect(await screen.findByText('Added to your plan')).toBeInTheDocument()
  })

  it('switches the answer with a suggested question', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Assistant />, { role: 'Employee' })
    await user.click(await screen.findByRole('button', { name: 'What is my salary band?' }, { timeout: 3000 }))
    expect(screen.getByText('This information is not available in the data. Lighthouse holds training, certification and access records only.')).toBeInTheDocument()
    expect(screen.queryByText('Add the 3 trainings to your plan')).not.toBeInTheDocument()
  })
})

describe('Assistant history', () => {
  it('keeps the first answer when a second question is asked', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Assistant />, { role: 'Employee' })
    const input = await screen.findByRole('textbox', { name: 'Ask anything about your training' }, { timeout: 3000 })
    await user.type(input, 'How many holidays do I have?{Enter}')
    await user.type(input, 'is diogo iglesias compliant{Enter}')
    expect(screen.getByText('Why is one deadline from 2024?', { selector: 'div' })).toBeInTheDocument()
    expect(screen.getByText('How many holidays do I have?')).toBeInTheDocument()
    expect(screen.getByText('This information is not available in the data. Lighthouse holds training, certification and access records only.')).toBeInTheDocument()
    expect(screen.getByText('That is outside your access. As an Employee you can see your own records only.')).toBeInTheDocument()
    expect(screen.queryByText('Add the 3 trainings to your plan')).not.toBeInTheDocument()
  })
})

describe('Assistant composer', () => {
  it('answers a typed suggested question and points elsewhere for an unknown one', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Assistant />, { role: 'Employee' })
    const input = await screen.findByRole('textbox', { name: 'Ask anything about your training' }, { timeout: 3000 })
    await user.type(input, 'is diogo iglesias compliant{Enter}')
    expect(screen.getByText('That is outside your access. As an Employee you can see your own records only.')).toBeInTheDocument()
    await user.type(input, 'How many holidays do I have?{Enter}')
    expect(screen.getByText('How many holidays do I have?')).toBeInTheDocument()
    expect(screen.getByText('This information is not available in the data. Lighthouse holds training, certification and access records only.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'What is my salary band?' })).toHaveAttribute('aria-pressed', 'false')
  })
})
