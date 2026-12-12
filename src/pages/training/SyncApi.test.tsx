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

const traced = [
  { changeOrder: 1, externalId: 'I9000002', action: 'Modified', field: 'ManagerExternalId#', before: 'I9000011', after: 'I9000027', cause: 'M003', movementId: 'M003', sourceFile: 'Employee_Movements.csv', sourceRow: 4 },
  { changeOrder: 2, externalId: 'I9000001', action: 'Modified', field: 'PositionTitle', before: 'Consultant', after: 'Developer Backend', cause: 'HR_REFRESH', movementId: null, sourceFile: null, sourceRow: null },
]

function changesFor(path: string) {
  const params = new URL(path, 'http://localhost').searchParams
  const items = traced.filter((change) => change.externalId === (params.get('externalId') ?? change.externalId) && change.field === (params.get('field') ?? change.field))
  return { items, page: 0, size: 10, totalItems: items.length, totalPages: 1 }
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
      if (path.startsWith('/api/learning/insights/')) return json({ title: 'Unavailable', status: 503 }, 503)
      if (init?.method === 'POST') {
        await new Promise<void>((resolve) => {
          release = resolve
        })
        return postStatus === 200 ? json(detail.summary) : json({ title: 'Error', status: postStatus }, postStatus)
      }
      if (path.includes('/changes?')) return json(changesFor(path))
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
    expect(calls.filter((call) => call.startsWith(`POST ${BASE}`))).toEqual([`POST ${BASE}`])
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

  it('traces a change to its movement and source row, and one explained only by the HR export', async () => {
    const { user } = await openAndRun()
    release()
    const section = (await screen.findByRole('heading', { name: 'Trace a field change' })).closest('section') as HTMLElement
    expect(calls).toContain(`GET ${BASE}/${detail.summary.id}/changes?page=0&size=10`)
    expect(screen.queryByRole('heading', { name: 'Changes by cause' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Field changes' })).not.toBeInTheDocument()
    await user.click(await within(section).findByRole('button', { name: 'ManagerExternalId#' }))
    let drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByText('Movement M003')).toBeInTheDocument()
    expect(within(drawer).getByText('Source: Employee_Movements.csv, row 4')).toBeInTheDocument()
    expect(within(drawer).getByText('I9000011')).toBeInTheDocument()
    expect(within(drawer).getByText('I9000027')).toBeInTheDocument()
    await user.click(within(drawer).getByRole('button', { name: 'Close' }))
    await user.click(within(section).getByRole('button', { name: 'PositionTitle' }))
    drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByText('Explained by the HR export')).toBeInTheDocument()
    expect(within(drawer).getByText('Source not available')).toBeInTheDocument()
    expect(within(drawer).queryByText(/^Movement /)).not.toBeInTheDocument()
  })

  it('sends the person and the field the user typed and goes back to the first page', async () => {
    const { user } = await openAndRun()
    release()
    const section = (await screen.findByRole('heading', { name: 'Trace a field change' })).closest('section') as HTMLElement
    await user.type(within(section).getByLabelText('ExternalId'), 'I9000001')
    await user.type(within(section).getByLabelText('Field'), 'PositionTitle')
    await user.click(within(section).getByRole('button', { name: 'Apply' }))
    expect(await within(section).findByText('Developer Backend')).toBeInTheDocument()
    expect(calls.at(-1)).toBe(`GET ${BASE}/${detail.summary.id}/changes?externalId=I9000001&field=PositionTitle&page=0&size=10`)
    expect(within(section).queryByText('I9000027')).not.toBeInTheDocument()
  })

  it('keeps the two download links unchanged next to the trace', async () => {
    const { user } = await openAndRun()
    release()
    await screen.findByRole('heading', { name: 'Trace a field change' })
    await user.click(screen.getByRole('button', { name: /Directory CSV \(28 columns\)/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getAllByText(/^\d+$/)).toHaveLength(28)
    await user.click(within(dialog).getByRole('button', { name: 'Download' }))
    expect(calls).toContain(`GET ${BASE}/${detail.summary.id}/directory.csv`)
  })
})
