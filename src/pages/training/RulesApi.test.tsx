import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { selectScenario, selectedScenarioId, setSelectionOwner } from '../../services/scenario-selection'
import { demoSession } from '../../services/session'
import { renderWithProviders } from '../../test/render'
import Rules from './Rules'

const parameters = {
  referenceDate: '2026-12-10',
  reportingStart: '2026-01-01',
  reportingEnd: '2026-12-10',
  shortCourseMaxHours: 20,
  trainingWarningDaysShort: 15,
  trainingWarningDaysLong: 30,
  certificationWarningDays: 60,
  roleRegexMode: 'CONTAINS',
  currency: 'EUR',
}

function scenario(id: string, name: string, kind: 'BASELINE' | 'SIMULATION', changedBy: string | null = null) {
  return { id, name, kind, parameters, currentRun: null, parametersChangedBy: changedBy, parametersChangedAt: changedBy ? '2026-12-11T10:00:00Z' : null }
}

interface Sent {
  call: string
  body: unknown
}

let sent: Sent[]
let scenarios: ReturnType<typeof scenario>[]
let settings: Record<string, unknown>
let releaseParameters: () => void
let holdParameters: boolean

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  sent = []
  holdParameters = false
  scenarios = [scenario('base', 'Baseline', 'BASELINE'), scenario('copy-1', 'Test copy 1', 'SIMULATION'), scenario('copy-2', 'Test copy 2', 'SIMULATION', 'ana')]
  settings = { transitionFrequency: 'IMMEDIATE', changedBy: null, changedAt: null, defaultTransitionFrequency: 'IMMEDIATE' }
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      if (method !== 'GET') sent.push({ call: `${method} ${path}`, body: init?.body ? JSON.parse(String(init.body)) : null })
      if (path.endsWith('/parameters') && holdParameters) await new Promise<void>((resolve) => (releaseParameters = resolve))
      if (path === '/api/compliance/scenarios' && method === 'GET') return json(scenarios)
      if (path === '/api/compliance/scenarios') {
        const created = scenario('copy-3', 'Test copy 3', 'SIMULATION')
        scenarios = [...scenarios, created]
        return json(created, 201)
      }
      if (path === '/api/learning/notification-settings' && method === 'GET') return json(settings)
      return json({})
    }),
  )
})

afterEach(() => {
  window.localStorage.clear()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openRules(selected: string | null) {
  setSelectionOwner(demoSession('Training').person)
  selectScenario(selected)
  await renderWithProviders(<Rules />, { role: 'Training', route: '/training/rules' })
  await screen.findByLabelText('Certification window')
}

const calls = () => sent.map((entry) => entry.call)

describe('Rules in api mode', () => {
  it('locks the baseline and explains how to edit', async () => {
    await openRules(null)
    expect(screen.getByLabelText('Certification window')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Restore defaults' })).toBeEnabled()
    expect(screen.getByText('The baseline cannot be changed. Choose a test copy or create a new one to edit the values.')).toBeInTheDocument()
  })

  it('shows who changed the test copy and the notifications', async () => {
    settings = { ...settings, changedBy: 'rui', changedAt: '2026-12-11T11:00:00Z' }
    await openRules('copy-2')
    expect(screen.getByText(/^Last changed by ana on 11\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByText(/^Last changed by rui on 11\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByText('This setting applies to all notifications, not only to this test copy.')).toBeInTheDocument()
  })

  it('says the defaults were never changed for a fresh test copy', async () => {
    await openRules('copy-1')
    expect(screen.getAllByText('The default values were never changed.')).toHaveLength(2)
  })

  it('selects another scenario and keeps it', async () => {
    const user = userEvent.setup()
    await openRules(null)
    await user.selectOptions(screen.getByLabelText('Scenario'), 'Test copy 1')
    await waitFor(() => expect(screen.getByLabelText('Certification window')).toBeEnabled())
    expect(selectedScenarioId()).toBe('copy-1')
  })

  it('creates the next numbered test copy and selects it', async () => {
    const user = userEvent.setup()
    await openRules(null)
    await user.click(screen.getByRole('button', { name: 'New test copy' }))
    await waitFor(() => expect(selectedScenarioId()).toBe('copy-3'))
    expect(sent[0]).toEqual({ call: 'POST /api/compliance/scenarios', body: { name: 'Test copy 3' } })
  })

  it('saves the second test copy with its date and windows and sends one request on a double click', async () => {
    const user = userEvent.setup()
    await openRules('copy-2')
    holdParameters = true
    fireEvent.change(screen.getByLabelText('Change the reference date'), { target: { value: '2026-12-20' } })
    const windowInput = screen.getByLabelText('Warning window, short courses')
    await user.clear(windowInput)
    await user.type(windowInput, '12')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const dialog = await screen.findByRole('dialog', { name: 'Save these changes?' })
    expect(within(dialog).getByText('10/12/2026 → 20/12/2026')).toBeInTheDocument()
    await user.dblClick(within(dialog).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(calls()).toEqual(['PUT /api/compliance/scenarios/copy-2/parameters']))
    releaseParameters()
    expect(await screen.findByText('Saved. The new values apply to the next calculation.')).toBeInTheDocument()
    expect(calls()).toEqual(['PUT /api/compliance/scenarios/copy-2/parameters', 'POST /api/compliance/scenarios/copy-2/recalculate'])
    expect(sent[0].body).toMatchObject({ referenceDate: '2026-12-20', trainingWarningDaysShort: 12, trainingWarningDaysLong: 30, certificationWarningDays: 60 })
  })

  it('saves only the frequency on a test copy without touching the scenario', async () => {
    const user = userEvent.setup()
    await openRules('copy-2')
    await user.selectOptions(screen.getByLabelText('Notifications'), 'Once a day')
    await user.click(screen.getByRole('button', { name: 'Save frequency' }))
    expect(await screen.findByText('Notification frequency saved.')).toBeInTheDocument()
    expect(sent).toEqual([{ call: 'PUT /api/learning/notification-settings', body: { transitionFrequency: 'DAILY' } }])
  })

  it('saves the frequency on the baseline', async () => {
    const user = userEvent.setup()
    await openRules(null)
    expect(screen.getByLabelText('Notifications')).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Save frequency' })).toBeDisabled()
    await user.selectOptions(screen.getByLabelText('Notifications'), 'Once a day')
    await user.click(screen.getByRole('button', { name: 'Save frequency' }))
    expect(await screen.findByText('Notification frequency saved.')).toBeInTheDocument()
    expect(calls()).toEqual(['PUT /api/learning/notification-settings'])
  })

  it('restores only the default frequency from its own section', async () => {
    const user = userEvent.setup()
    await openRules('copy-2')
    await user.click(screen.getByRole('button', { name: 'Restore default frequency' }))
    expect(await screen.findByText('Notification frequency restored to the default.')).toBeInTheDocument()
    expect(calls()).toEqual(['POST /api/learning/notification-settings/reset'])
  })

  it('page restore on the baseline resets only the frequency', async () => {
    const user = userEvent.setup()
    await openRules(null)
    await user.click(screen.getByRole('button', { name: 'Restore defaults' }))
    const dialog = await screen.findByRole('dialog', { name: 'Restore the defaults?' })
    await user.click(within(dialog).getByRole('button', { name: 'Restore defaults' }))
    await screen.findByText('Defaults restored. The numbers match the baseline again.')
    expect(calls()).toEqual(['POST /api/learning/notification-settings/reset'])
  })

  it('restores the test copy and the notification settings', async () => {
    const user = userEvent.setup()
    await openRules('copy-2')
    await user.click(screen.getByRole('button', { name: 'Restore defaults' }))
    const dialog = await screen.findByRole('dialog', { name: 'Restore the defaults?' })
    await user.click(within(dialog).getByRole('button', { name: 'Restore defaults' }))
    await screen.findByText('Defaults restored. The numbers match the baseline again.')
    expect(calls()).toEqual(['POST /api/compliance/scenarios/copy-2/reset', 'POST /api/compliance/scenarios/copy-2/recalculate', 'POST /api/learning/notification-settings/reset'])
  })
})
