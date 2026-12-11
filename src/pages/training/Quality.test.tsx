import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Quality from './Quality'

describe('Quality', () => {
  it('reports how many answers matched and where each attack stopped', async () => {
    await renderWithProviders(<Quality />, { role: 'Training', route: '/training/quality' })
    expect(await screen.findByRole('heading', { level: 1, name: '58 of 60 answers matched the dashboard' })).toBeInTheDocument()
    expect(screen.getByText('24 attacks tried, 24 stopped.', { exact: false })).toBeInTheDocument()
    const layers = screen.getByRole('row', { name: /Server scope/ })
    expect(within(layers).getByText('9')).toBeInTheDocument()
    expect(screen.getByText('Evaluation on the test copy, 11/12/2026')).toBeInTheDocument()
  })

  it('shows speed, cost, models and what is never sent', async () => {
    await renderWithProviders(<Quality />, { role: 'Training', route: '/training/quality' })
    expect(await screen.findByText('3.2 s')).toBeInTheDocument()
    expect(screen.getByText('7.9 s')).toBeInTheDocument()
    expect(screen.getByText('US$ 0.05')).toBeInTheDocument()
    expect(screen.getAllByText('Claude Opus 5.5')).toHaveLength(3)
    expect(screen.getByText('Names and email addresses')).toBeInTheDocument()
  })

  it('formats the figures in Portuguese', async () => {
    await renderWithProviders(<Quality />, { role: 'Training', route: '/training/quality', lang: 'pt' })
    expect(await screen.findByText('3,2 s')).toBeInTheDocument()
    expect(screen.getByText('US$ 0,05')).toBeInTheDocument()
  })
})
