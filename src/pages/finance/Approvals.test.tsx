import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Approvals from './Approvals'

describe('Finance approvals', () => {
  it('states that nothing waits and lists the first decided requests', async () => {
    await renderWithProviders(<Approvals />, { role: 'Finance', route: '/finance/approvals' })
    expect(await screen.findByText('Nothing waits for Finance today. 20 paid requests were approved on 23/11/2026, 3,000 EUR in total.')).toBeInTheDocument()
    expect(screen.getByText('Nothing to decide')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 20')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'R006' })).toHaveAttribute('href', '/finance/approvals/R006')
  })

  it('filters the decided requests by search', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Approvals />, { role: 'Finance', route: '/finance/approvals' })
    await user.type(await screen.findByRole('combobox', { name: 'Search people, courses or request ids' }), 'Hugo')
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(2)
    expect(within(table).getByText('SI MOOC SECURITY - PASS')).toBeInTheDocument()
  })

  it('formats the heading in Portuguese', async () => {
    await renderWithProviders(<Approvals />, { role: 'Finance', route: '/finance/approvals', lang: 'pt' })
    expect(await screen.findByText(/^Nada aguarda as Finanças hoje\. 20 pedidos pagos/)).toBeInTheDocument()
  })
})
