import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { selectScenario, selectedScenarioId, setSelectionOwner } from '../../services/scenario-selection'
import { demoSession } from '../../services/session'
import { renderWithProviders } from '../../test/render'
import { ScenarioNotice } from './ScenarioNotice'


beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  const copy = { id: 'copy-2', name: 'Test copy 2', kind: 'SIMULATION', parameters: {}, currentRun: null, parametersChangedBy: null, parametersChangedAt: null }
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([copy]), { status: 200, headers: { 'Content-Type': 'application/json' } })))
})

afterEach(() => {
  window.localStorage.clear()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function renderNotice(selected: string | null = null) {
  setSelectionOwner(demoSession('Training').person)
  selectScenario(selected)
  await renderWithProviders(<ScenarioNotice />, { role: 'Training' })
}

describe('ScenarioNotice', () => {
  it('shows nothing on the baseline', async () => {
    await renderNotice()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('names the selected test copy and goes back to the baseline', async () => {
    const user = userEvent.setup()
    await renderNotice('copy-2')
    expect(await screen.findByText('You are viewing the test copy Test copy 2.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to baseline' }))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(selectedScenarioId()).toBeNull()
  })

  it('clears a stored test copy that no longer exists', async () => {
    await renderNotice('gone')
    await waitFor(() => expect(selectedScenarioId()).toBeNull())
    expect(screen.queryByRole('status')).toBeNull()
  })
})
