import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Home from './Home'

describe('Employee home', () => {
  it('states the situation and the three trainings to start', async () => {
    await renderWithProviders(<Home />, { role: 'Employee', route: '/employee' })
    expect(await screen.findByRole('heading', { level: 1, name: 'You have 4 overdue trainings' })).toBeInTheDocument()
    const starts = screen.getAllByRole('link', { name: /^Start / })
    expect(starts).toHaveLength(6)
    expect(starts[0]).toHaveAccessibleName("Start L'Ethique & Vous – Ethics & You")
    expect(starts[3]).toHaveAccessibleName('Start Media update: From text-to-image to 3D and beyond')
    expect(screen.getByText("15 min · Was due 31/10/2024")).toBeInTheDocument()
    expect(screen.getByText('Was due 01/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Due 15/12/2026')).toBeInTheDocument()
  })

  it('shows every course button as a main button, not only the first card', async () => {
    await renderWithProviders(<Home />, { role: 'Employee', route: '/employee' })
    const starts = await screen.findAllByRole('link', { name: /^(Start|Continue) / })
    expect(starts).toHaveLength(6)
    for (const start of starts) expect(start).toHaveClass('main')
  })

  it('opens the evidence behind the total time', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Home />, { role: 'Employee', route: '/employee' })
    await user.click(await screen.findByRole('button', { name: '1 h 40 min' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByRole('heading', { name: 'Where this comes from' })).toBeInTheDocument()
    expect(within(panel).getByText('1 h 40 min')).toBeInTheDocument()
    expect(within(panel).getByText(/Training_Catalogue\.csv, rows 11, 13 and 14/)).toBeInTheDocument()
  })

  it('answers why one deadline is from 2024', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Home />, { role: 'Employee', route: '/employee' })
    await screen.findByRole('heading', { level: 1 })
    await user.click(screen.getByRole('button', { name: 'Why is one deadline from 2024?' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByText(/These courses were due 30 days later/)).toBeInTheDocument()
  })

  it('formats the heading in Portuguese', async () => {
    await renderWithProviders(<Home />, { role: 'Employee', route: '/employee', lang: 'pt' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Tem 4 formações em atraso' })).toBeInTheDocument()
  })
})
