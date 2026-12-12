import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const FREQUENCIES = ['IMMEDIATE', 'DAILY']
const DEFAULT_FREQUENCY = 'IMMEDIATE'
const CHANGER = 'training.demo'

interface Settings {
  transitionFrequency: string
  changedBy: string | null
  changedAt: string | null
}

const settings: Settings = { transitionFrequency: DEFAULT_FREQUENCY, changedBy: null, changedAt: null }

function view(): MockReply {
  return { status: 200, body: { ...settings, defaultTransitionFrequency: DEFAULT_FREQUENCY } }
}

function frequencyOf(request: MockRequest): string | null {
  try {
    const value: unknown = JSON.parse(request.body.toString('utf8'))
    const frequency = typeof value === 'object' && value !== null && 'transitionFrequency' in value ? value.transitionFrequency : null
    return typeof frequency === 'string' && FREQUENCIES.includes(frequency) ? frequency : null
  } catch {
    return null
  }
}

function change(transitionFrequency: string): MockReply {
  Object.assign(settings, { transitionFrequency, changedBy: CHANGER, changedAt: new Date().toISOString() })
  return view()
}

function update(request: MockRequest): MockReply {
  const frequency = frequencyOf(request)
  return frequency ? change(frequency) : { status: 400, body: 'The transition frequency is invalid.' }
}

function reset(): MockReply {
  return change(DEFAULT_FREQUENCY)
}

export const notificationSettingsRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/learning/notification-settings', roles: ['training'], handle: view },
  { method: 'PUT', pattern: '/api/learning/notification-settings', roles: ['training'], handle: update },
  { method: 'POST', pattern: '/api/learning/notification-settings/reset', roles: ['training'], handle: reset },
]
