import fs from 'node:fs'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IfcamSyncDetailWire } from '../../services/types/compliance-api'
import { renderWithProviders } from '../../test/render'
import Sync from './Sync'

const detail = JSON.parse(fs.readFileSync('mock/samples/training-ops/sync.json', 'utf8')) as IfcamSyncDetailWire
const BASE = '/api/compliance/ifcam/syncs'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

let release: () => void
let postStatus: number
let calls: string[]
let downloadStatus: number

beforeEach(() => {
  postStatus = 200
  downloadStatus = 200
  calls = []
  vi.resetModules()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:csv'), revokeObjectURL: vi.fn() }))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${path}`)
      if (init?.method === 'POST') {
        await new Promise<void>((resolve) => {
          release = resolve
        })
        return postStatus === 200 ? json(detail.summary) : json({ title: 'Error', status: postStatus }, postStatus)
      }
      if (path.endsWith('.csv')) return downloadStatus === 200 ? new Response('a;b') : json({ title: 'Error', status: downloadStatus }, downloadStatus)
      return json(detail)
    }),
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openAndRun() {
  const user = userEvent.setup()
  await renderWithProviders(<Sync />, { role: 'Training' })
  const run = await screen.findByRole('button', { name: 'Run synchronisation' })
  await user.click(run)
  return { user, run }
}

describe('Sync in api mode', () => {
  it('starts ready without inputs, keeps the run button busy and posts once', async () => {
    const { user, run } = await openAndRun()
    expect(screen.getByText('The run changes nothing until you download the files.')).toBeInTheDocument()
    await waitFor(() => expect(run).toBeDisabled())
    expect(run).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Comparing the directory with HR…')
    await user.click(run)
    release()
    expect(await screen.findByRole('heading', { name: '1,118 people kept, 128 added, 24 removed' })).toBeInTheDocument()
    expect(calls.filter((call) => call.startsWith('POST'))).toEqual([`POST ${BASE}`])
    expect(calls).toContain(`GET ${BASE}/${detail.summary.id}`)
    expect(screen.queryByText(/real job titles/)).not.toBeInTheDocument()
  })

  it('shows the exceptions with the status gap and the real counts in the tabs', async () => {
    const { user } = await openAndRun()
    release()
    await screen.findByRole('heading', { name: '1,118 people kept, 128 added, 24 removed' })
    await user.click(screen.getByRole('button', { name: /^Exceptions/ }))
    const table = await screen.findByRole('table')
    expect(within(table).getByText('Absent from HR')).toBeInTheDocument()
    expect(within(table).getAllByText('N/A')).toHaveLength(3)
  })

  it('downloads a file with the bearer client and confirms it', async () => {
    const { user } = await openAndRun()
    release()
    await user.click(await screen.findByRole('button', { name: 'Change Report' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(await within(dialog).findByText('Change Report downloaded.')).toBeInTheDocument()
    expect(calls).toContain(`GET ${BASE}/${detail.summary.id}/change-report.csv`)
  })

  it('says so when the download fails', async () => {
    downloadStatus = 404
    const { user } = await openAndRun()
    release()
    await user.click(await screen.findByRole('button', { name: /Directory CSV/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This file is no longer available.')
    expect(within(dialog).queryByText('Directory CSV downloaded.')).not.toBeInTheDocument()
  })

  it.each([
    [403, 'You cannot run the synchronisation.'],
    [504, 'The server did not answer in time. Check the result before trying again.'],
    [500, 'The synchronisation did not run. Nothing was changed.'],
  ])('shows the %i failure and lets the person try again', async (status, text) => {
    postStatus = status
    const { run } = await openAndRun()
    release()
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    await waitFor(() => expect(run).toBeEnabled())
  })
})
