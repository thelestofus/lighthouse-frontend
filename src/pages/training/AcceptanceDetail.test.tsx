import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import AcceptanceDetail from './AcceptanceDetail'

function renderCase(caseId: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/training/acceptance/:caseId" element={<AcceptanceDetail />} />
    </Routes>,
    { route: `/training/acceptance/${caseId}` },
  )
}

describe('AcceptanceDetail', () => {
  it('shows AT03 and opens the test report preview', async () => {
    await renderCase('AT03')
    expect(await screen.findByRole('heading', { name: 'IFCAM directory' })).toBeInTheDocument()
    expect(screen.getByText('487 rows depend on an open question')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'View' })[0])
    expect(await screen.findByRole('dialog', { name: 'test-report.csv' })).toBeInTheDocument()
  })

  it('shows the designed empty states for a case without detail and an unknown case', async () => {
    await renderCase('AT01')
    expect(await screen.findByText('No detail recorded for this case')).toBeInTheDocument()
  })

  it('says when the case does not exist', async () => {
    await renderCase('AT99')
    expect(await screen.findByText('Acceptance case not found')).toBeInTheDocument()
  })
})
