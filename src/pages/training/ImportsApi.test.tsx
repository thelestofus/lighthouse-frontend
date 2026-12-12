import fs from 'node:fs'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Imports from './Imports'

const batch = JSON.parse(fs.readFileSync('mock/samples/training-ops/batch.json', 'utf8')) as { id: string; files: unknown[] }
const BATCH = `/api/compliance/imports/${batch.id}`
const summary = { items: [{ id: batch.id, status: 'COMPLETED', filesTotal: 20, filesProcessed: 20 }], page: 0, size: 1, totalItems: 1, totalPages: 1 }
const emptyPage = { items: [], page: 0, size: 200, totalItems: 0, totalPages: 0 }

function serve(answers: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (!(path in answers)) return new Response('{}', { status: 404 })
      return Response.json(answers[path])
    }),
  )
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Imports in api mode', () => {
  it('opens a batch without any diagnostic instead of failing', async () => {
    serve({
      '/api/compliance/imports?page=0&size=1': summary,
      [BATCH]: batch,
      [`${BATCH}/diagnostics?severity=ERROR&page=0&size=200`]: emptyPage,
      [`${BATCH}/diagnostics?severity=WARNING&page=0&size=200`]: emptyPage,
      [`${BATCH}/unmatched?page=0&size=200`]: emptyPage,
    })
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    expect(await screen.findByRole('heading', { level: 1, name: `${batch.files.length} files loaded, 33 rows need a person` }, { timeout: 3000 })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^Diagnostics/ }))
    expect(screen.getByRole('button', { name: /^Diagnostics/ })).toHaveAttribute('aria-current', 'true')
  })

  it('opens the page before any file was imported', async () => {
    serve({ '/api/compliance/imports?page=0&size=1': { items: [], page: 0, size: 1, totalItems: 0, totalPages: 0 } })
    await renderWithProviders(<Imports />, { role: 'Training', route: '/training/imports' })
    expect(await screen.findByRole('heading', { level: 1, name: '0 files loaded, 0 rows need a person' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import files' })).toBeEnabled()
  })
})
