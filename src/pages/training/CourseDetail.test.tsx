import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'

async function renderDetail(courseId = 'C00006') {
  await renderWithProviders(
    <Routes>
      <Route path="/training/catalogue/:courseId" element={<CourseDetail />} />
    </Routes>,
    { role: 'Training', route: `/training/catalogue/${courseId}` },
  )
}

describe('Training course detail', () => {
  it('shows the course, its obligations and where it is used', async () => {
    await renderDetail()
    expect(await screen.findByRole('heading', { level: 1, name: 'SI MOOC SECURITY - PASS' })).toBeInTheDocument()
    expect(screen.getByText('C00006 · IFCAM · Compliance · 1 h 08 min')).toBeInTheDocument()
    expect(screen.getByText('1,244 obligations from PIFOR GRGDP1, computed for 10/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Request R006')).toBeInTheDocument()
    expect(screen.getByText('15 days, short course')).toBeInTheDocument()
  })

  it('deactivates the course after confirmation and records it in the history', async () => {
    const user = userEvent.setup()
    await renderDetail()
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }))
    const dialog = await screen.findByRole('dialog', { name: 'Deactivate SI MOOC SECURITY - PASS?' })
    await user.type(within(dialog).getByRole('textbox', { name: 'Reason' }), 'Replaced')
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate course' }))
    expect(await within(dialog).findByText('Deactivated')).toBeInTheDocument()
    await user.click(within(dialog).getAllByRole('button', { name: 'Close' })[1] as HTMLElement)
    expect(await screen.findByRole('button', { name: 'Activate' })).toBeInTheDocument()
    expect(screen.getByText('Deactivated: Replaced')).toBeInTheDocument()
    expect(screen.getByText('Inactive since 10/12/2026')).toBeInTheDocument()
  })

  it('opens the duration evidence', async () => {
    const user = userEvent.setup()
    await renderDetail()
    await user.click(await screen.findByRole('button', { name: '1 h 08 min' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).getByText('1 h 08 min')).toBeInTheDocument()
  })

  it('shows the empty state for an unknown course', async () => {
    await renderDetail('C99999')
    expect(await screen.findByText('None recorded')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })
})
