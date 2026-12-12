import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestInsight } from '../../services/insights'
import { renderWithProviders } from '../../test/render'
import CourseEdit from './CourseEdit'
import CourseForm from './CourseForm'

vi.mock('../../services/insights', () => ({ requestInsight: vi.fn() }))

const existing = { id: 'C00001', title: 'Excel basics for analysts', description: 'Formulas and tables.', provider: 'LinkedIn', providerContentId: 'L-1', category: 'Data', durationHours: 1, costEur: 0, active: true, url: 'https://x.invalid/a', version: 3, cover: 'token-1' }

interface Call {
  path: string
  method: string
  body: BodyInit | null | undefined
}

let calls: Call[]
let replies: Record<string, () => Response | Promise<Response>>

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function image(): Response {
  return new Response(new Blob(['webp'], { type: 'image/webp' }), { status: 200, headers: { 'Content-Type': 'image/webp' } })
}

function key(method: string, path: string): string {
  return `${method} ${path}`
}

beforeEach(() => {
  calls = []
  replies = {
    [key('GET', '/api/learning/catalog/C00001')]: () => json(existing),
    [key('GET', '/api/learning/catalog/C00001/cover?v=token-1')]: image,
    [key('POST', '/api/learning/catalog/cover-drafts')]: image,
    [key('POST', '/api/learning/catalog')]: () => json({ ...existing, id: 'C00002', cover: null }, 201),
    [key('PUT', '/api/learning/catalog/C00002/cover')]: () => json({ ...existing, id: 'C00002', cover: 'token-2' }),
    [key('PUT', '/api/learning/catalog/C00001')]: () => json({ ...existing, version: 4 }),
    [key('DELETE', '/api/learning/catalog/C00001/cover')]: () => json({ ...existing, cover: null }),
  }
  vi.mocked(requestInsight).mockResolvedValue({ duplicates: [] })
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:cover'), revokeObjectURL: vi.fn() }))
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      calls.push({ path, method, body: init?.body })
      if (method === 'GET' && path.startsWith('/api/learning/catalog?')) return Promise.resolve(json({ items: [existing], totalPages: 1 }))
      const reply = replies[key(method, path)]
      return Promise.resolve(reply ? reply() : json({ status: 404 }, 404))
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openNewForm() {
  const user = userEvent.setup()
  await renderWithProviders(<CourseForm />, { role: 'Training', route: '/training/catalogue/new' })
  await screen.findByRole('heading', { level: 1, name: 'Add course' })
  return user
}

async function fillEveryField(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Quantum safe cryptography')
  await user.selectOptions(screen.getByRole('combobox', { name: /^Provider ·/ }), 'LinkedIn')
  await user.type(screen.getByRole('textbox', { name: 'Provider content ID' }), 'L-9')
  await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'Data')
  await user.type(screen.getByRole('textbox', { name: 'Hours' }), '1')
  await user.type(screen.getByRole('textbox', { name: 'Minutes' }), '30')
  await user.type(screen.getByRole('textbox', { name: /^URL/ }), 'https://x.invalid/q')
  await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Cryptography that resists quantum computers.')
}

describe('Course cover in api mode', () => {
  it('generates a cover with Rocky only when every other field is filled', async () => {
    const user = await openNewForm()
    expect(screen.getByRole('button', { name: 'Generate with Rocky' })).toBeDisabled()
    expect(screen.getByText('Fill in every other field to let Rocky create a cover.')).toBeInTheDocument()

    await fillEveryField(user)
    await user.click(screen.getByRole('button', { name: 'Generate with Rocky' }))

    expect(await screen.findByRole('img', { name: 'Cover image of the course' })).toHaveAttribute('src', 'blob:cover')
    expect(screen.getByText('Generated, to review')).toBeInTheDocument()
    const draft = calls.filter((call) => call.path === '/api/learning/catalog/cover-drafts')
    expect(draft).toHaveLength(1)
    expect(JSON.parse(String(draft[0]?.body))).toEqual({
      title: 'Quantum safe cryptography',
      provider: 'LinkedIn',
      description: 'Cryptography that resists quantum computers.',
      category: 'Data',
      durationHours: 1.5,
    })
    expect(screen.getByRole('button', { name: 'Generate another with Rocky' })).toBeEnabled()
  })

  it('keeps a manually selected image when a pending generation finishes', async () => {
    let finishGeneration!: (response: Response) => void
    replies[key('POST', '/api/learning/catalog/cover-drafts')] = () => new Promise((resolve) => {
      finishGeneration = resolve
    })
    const user = await openNewForm()
    await fillEveryField(user)
    await user.click(screen.getByRole('button', { name: 'Generate with Rocky' }))
    const save = screen.getByRole('button', { name: 'Add course' })
    expect(save).toBeDisabled()

    await user.upload(screen.getByLabelText(/Drop an image here/), new File(['png'], 'manual.png', { type: 'image/png' }))
    expect(save).toBeEnabled()
    finishGeneration(image())
    await user.click(save)
    await screen.findByText('Added to the catalogue as C00002')
    const upload = calls.find((call) => call.method === 'PUT')?.body as FormData
    expect((upload.get('file') as File).name).toBe('manual.png')
  })

  it('saves the course first and then uploads the generated cover', async () => {
    const user = await openNewForm()
    await fillEveryField(user)
    await user.click(screen.getByRole('button', { name: 'Generate with Rocky' }))
    await screen.findByRole('img', { name: 'Cover image of the course' })

    await user.click(screen.getByRole('button', { name: 'Add course' }))

    expect(await screen.findByText('Added to the catalogue as C00002')).toBeInTheDocument()
    const writes = calls.filter((call) => call.method !== 'GET' && call.path !== '/api/learning/catalog/cover-drafts')
    expect(writes.map((call) => `${call.method} ${call.path}`)).toEqual(['POST /api/learning/catalog', 'PUT /api/learning/catalog/C00002/cover'])
    const upload = writes[1]?.body
    expect(upload).toBeInstanceOf(FormData)
    const file = (upload as FormData).get('file') as File
    expect(file.name).toBe('C00002-cover.webp')
    expect(file.type).toBe('image/webp')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the saved course and says so when the cover upload fails', async () => {
    replies[key('PUT', '/api/learning/catalog/C00002/cover')] = () => json({ status: 502, title: 'Storage unavailable' }, 502)
    const user = await openNewForm()
    await fillEveryField(user)
    await user.upload(screen.getByLabelText(/Drop an image here/), new File(['png'], 'mine.png', { type: 'image/png' }))

    await user.click(screen.getByRole('button', { name: 'Add course' }))

    expect(await screen.findByText('Added to the catalogue as C00002')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('The course was saved, but its cover was not. Edit the course to add it again.')
  })

  it('tells when the cover limit is reached', async () => {
    replies[key('POST', '/api/learning/catalog/cover-drafts')] = () =>
      new Response(JSON.stringify({ status: 429, title: 'AI is busy. Try again later.' }), { status: 429, headers: { 'Content-Type': 'application/problem+json', 'Retry-After': '42' } })
    const user = await openNewForm()
    await fillEveryField(user)
    await user.click(screen.getByRole('button', { name: 'Generate with Rocky' }))
    expect(await screen.findByText('Too many covers in a short time. Try again in 42 seconds.')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Cover image of the course' })).toBeNull()
  })

  it('shows the saved cover when editing and removes it on save', async () => {
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/catalogue/:courseId/edit" element={<CourseEdit />} />
      </Routes>,
      { role: 'Training', route: '/training/catalogue/C00001/edit' },
    )
    expect(await screen.findByRole('img', { name: 'Cover image of the course' })).toHaveAttribute('src', 'blob:cover')

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Changes saved')).toBeInTheDocument()
    expect(screen.getByText('Cover image')).toBeInTheDocument()
    expect(screen.getByText(': removed')).toBeInTheDocument()
    const writes = calls.filter((call) => call.method !== 'GET')
    expect(writes.map((call) => `${call.method} ${call.path}`)).toEqual(['PUT /api/learning/catalog/C00001', 'DELETE /api/learning/catalog/C00001/cover'])
  })
})
