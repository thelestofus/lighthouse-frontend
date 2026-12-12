import fs from 'node:fs'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IfcamSyncDetailWire } from '../../services/types/compliance-api'
import { renderWithProviders } from '../../test/render'
import Sync from './Sync'

const detail = JSON.parse(fs.readFileSync('mock/samples/training-ops/sync.json', 'utf8')) as IfcamSyncDetailWire
const BASE = '/api/compliance/ifcam/syncs'
const INSIGHT = '/api/learning/insights/sync-summary'
const WRITTEN = { subtitle: 'Most of the 1,980 field changes come from job titles.', insight: 'HR has the real role for most people. 13 people need a decision.' }

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

let insightStatus: number
let insightBodies: unknown[]

beforeEach(() => {
  insightStatus = 200
  insightBodies = []
  vi.resetModules()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === INSIGHT) {
        insightBodies.push(JSON.parse(String(init?.body)))
        return insightStatus === 200 ? json(WRITTEN) : json({ title: 'Unavailable', status: insightStatus }, insightStatus)
      }
      if (init?.method === 'POST') return json(detail.summary)
      return json(detail)
    }),
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function run() {
  const user = userEvent.setup()
  await renderWithProviders(<Sync />, { role: 'Training' })
  await user.click(await screen.findByRole('button', { name: 'Run synchronisation' }))
  await screen.findByRole('heading', { name: '1,118 people kept, 128 added, 24 removed' })
}

describe('Sync summary in api mode', () => {
  it('sends the run counters and causes and shows the written subtitle and insight', async () => {
    await run()
    expect(await screen.findByText(WRITTEN.insight)).toBeInTheDocument()
    expect(screen.getByText(WRITTEN.subtitle)).toBeInTheDocument()
    expect(insightBodies).toHaveLength(1)
    expect(insightBodies[0]).toMatchObject({
      language: 'en',
      facts: { kept: detail.summary.kept, added: detail.summary.added, removed: detail.summary.removed, fieldChanges: detail.summary.fieldChanges },
    })
  })

  it('keeps the counters without a summary when the AI is unavailable', async () => {
    insightStatus = 503
    await run()
    await waitFor(() => expect(insightBodies).toHaveLength(1))
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Loading' })).not.toBeInTheDocument())
    expect(screen.queryByText(WRITTEN.insight)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '1,118 people kept, 128 added, 24 removed' })).toBeInTheDocument()
  })
})
