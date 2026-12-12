import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadDictionary } from '../i18n/dictionaries'
import { I18nProvider } from '../i18n/I18nProvider'
import { selectScenario, setSelectionOwner } from '../services/scenario-selection'
import { demoSession } from '../services/session'
import type { Role } from '../services/session'
import { SessionProvider } from '../session/SessionProvider'

const askAssistant = vi.fn()

vi.mock('../services/ask', () => ({ askAssistant: (...args: unknown[]) => askAssistant(...args) }))

import { useAskAssistant } from './useAskAssistant'

async function askAs(role: Role, selected: string | null): Promise<unknown[]> {
  setSelectionOwner(demoSession(role).person)
  selectScenario(selected)
  window.localStorage.setItem('lighthouse.session', role)
  await loadDictionary('en')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider initialLang="en">
      <SessionProvider>
        <MemoryRouter>{children}</MemoryRouter>
      </SessionProvider>
    </I18nProvider>
  )
  const { result } = renderHook(() => useAskAssistant(() => undefined), { wrapper })
  await act(async () => {
    await result.current.ask('How many?')
  })
  return askAssistant.mock.calls[0]
}

beforeEach(() => {
  askAssistant.mockResolvedValue({ conversationId: 'c1', reply: { paragraphs: [], evidence: [], dataAsOf: null, reminder: null, decisions: [], followUps: [], charts: [] } })
})

afterEach(() => {
  askAssistant.mockReset()
  window.localStorage.clear()
})

describe('useAskAssistant scenario', () => {
  it('sends the selected test copy for Training', async () => {
    expect((await askAs('Training', 'copy-2'))[3]).toBe('copy-2')
  })

  it('sends no test copy for Training without a selection', async () => {
    expect((await askAs('Training', null))[3]).toBeNull()
  })

  it.each<Role>(['Employee', 'Manager', 'Finance'])('never sends the test copy for %s', async (role) => {
    expect((await askAs(role, 'copy-2'))[3]).toBeNull()
  })
})
