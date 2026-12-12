import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { RoleLayout } from '../../app/layouts'
import { renderWithProviders } from '../../test/render'

function Screens() {
  return <Routes>
    <Route element={<RoleLayout role="Admin" />}><Route path="/admin/ai" element={<p>AI settings page</p>} /></Route>
    <Route element={<RoleLayout role="Training" />}><Route path="/training" element={<p>Training dashboard</p>} /></Route>
  </Routes>
}

describe('Admin access', () => {
  it('redirects training from the admin URL and omits the admin navigation', async () => {
    await renderWithProviders(<Screens />, { role: 'Training', route: '/admin/ai' })
    expect(await screen.findByText('Training dashboard')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'AI settings' })).not.toBeInTheDocument()
  })

  it('opens the admin screens with their navigation for an admin', async () => {
    await renderWithProviders(<Screens />, { role: 'Admin', route: '/admin/ai' })
    expect(await screen.findByText('AI settings page')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'AI settings' })).toHaveAttribute('href', '/admin/ai')
    expect(screen.queryByRole('link', { name: 'Ask' })).not.toBeInTheDocument()
  })
})
