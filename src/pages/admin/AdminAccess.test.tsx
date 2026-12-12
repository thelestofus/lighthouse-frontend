import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { RoleLayout } from '../../app/layouts'
import { renderWithProviders } from '../../test/render'

function Screens() {
  return <Routes>
    <Route element={<RoleLayout role="Admin" />}><Route path="/admin/quality" element={<p>Quality report</p>} /></Route>
    <Route element={<RoleLayout role="Training" />}><Route path="/training" element={<p>Training dashboard</p>} /></Route>
  </Routes>
}

describe('AI quality access', () => {
  it('redirects training from the admin URL and omits the quality navigation item', async () => {
    await renderWithProviders(<Screens />, { role: 'Training', route: '/admin/quality' })
    expect(await screen.findByText('Training dashboard')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'AI quality' })).not.toBeInTheDocument()
  })

  it('opens the quality report and administrative navigation for an admin', async () => {
    await renderWithProviders(<Screens />, { role: 'Admin', route: '/admin/quality' })
    expect(await screen.findByText('Quality report')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/admin')
    expect(screen.getByRole('link', { name: 'AI settings' })).toHaveAttribute('href', '/admin/ai')
  })
})
