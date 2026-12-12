import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import CourseDetail from './CourseDetail'
import CourseForm from './CourseForm'
import CourseEdit from './CourseEdit'

const course = { id: 'C00001', title: 'Alpha course', provider: 'IFCAM', providerContentId: 'F-1', category: 'Compliance', durationHours: 1, costEur: 0, active: true, url: 'https://x.invalid/a', version: 4 }

function json(body: unknown, status = 200): Response {
  const type = status < 400 ? 'application/json' : 'application/problem+json'
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}

let writeReply: (path: string, init: RequestInit) => Promise<Response>
let writes: { path: string; method: string; body: unknown }[]

beforeEach(() => {
  writes = []
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    if (path.startsWith('/api/learning/insights/')) return Promise.resolve(json({ status: 503 }, 503))
    if (init?.method === 'POST' || init?.method === 'PUT') {
      writes.push({ path, method: init.method, body: init.body ? JSON.parse(String(init.body)) : null })
      return writeReply(path, init)
    }
    if (path.endsWith('/usage')) return Promise.resolve(json({ voluntary: 0, mandatory: 0, recommended: 0, requests: 0, paths: [] }))
    if (path.startsWith('/api/compliance/courses/')) return Promise.resolve(json({ obligations: null, piforCodes: [], importedVoluntary: 0, activity: [] }))
    if (path.startsWith('/api/learning/catalog?')) return Promise.resolve(json({ items: [course], totalPages: 1 }))
    return Promise.resolve(path.endsWith(course.id) ? json(course) : json({ status: 404 }, 404))
  }))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function fillNewCourse() {
  const user = userEvent.setup()
  await renderWithProviders(<CourseForm />, { role: 'Training', route: '/training/catalogue/new' })
  await screen.findByRole('heading', { level: 1, name: 'Add course' })
  await user.type(screen.getByRole('textbox', { name: /^Title/ }), 'Quantum safe cryptography')
  await user.selectOptions(screen.getByRole('combobox', { name: /^Provider ·/ }), 'IFCAM')
  await user.type(screen.getByRole('textbox', { name: /^URL/ }), 'https://learning.example.invalid/q')
  return user
}

describe('Course form against the Learning service', () => {
  it('stays busy while saving, then shows the id that was created', async () => {
    let finish: (response: Response) => void = () => undefined
    writeReply = () => new Promise((resolve) => (finish = resolve))
    const user = await fillNewCourse()
    await user.click(screen.getByRole('button', { name: 'Add course' }))
    expect(screen.getByRole('button', { name: 'Add course' })).toBeDisabled()
    await waitFor(() => expect(writes).toHaveLength(1))
    finish(json({ ...course, id: 'C00002' }, 201))
    expect(await screen.findByText('Added to the catalogue as C00002')).toBeInTheDocument()
    expect(writes[0]).toMatchObject({ path: '/api/learning/catalog', method: 'POST', body: { courseId: 'C00002', title: 'Quantum safe cryptography', provider: 'IFCAM' } })
  })

  it('shows a 400 next to its field and clears it when the field changes', async () => {
    writeReply = () => Promise.resolve(json({ status: 400, errors: [{ field: 'externalUrl', reason: 'size must be between 0 and 2000' }] }, 400))
    const user = await fillNewCourse()
    await user.click(screen.getByRole('button', { name: 'Add course' }))
    expect(await screen.findAllByText('Use at most 2000 characters.')).toHaveLength(2)
    expect(screen.getByRole('textbox', { name: /^URL/ })).toBeInvalid()
    await user.type(screen.getByRole('textbox', { name: /^URL/ }), 'x')
    expect(screen.queryByText('Use at most 2000 characters.')).not.toBeInTheDocument()
  })

  it('explains a duplicate id', async () => {
    writeReply = () => Promise.resolve(json({ status: 409 }, 409))
    const user = await fillNewCourse()
    await user.click(screen.getByRole('button', { name: 'Add course' }))
    expect(await screen.findByText('A course with this ID already exists. Reload the page to get a new ID.')).toBeInTheDocument()
  })

  it('edits with the version it read', async () => {
    writeReply = () => Promise.resolve(json({ ...course, title: 'Alpha course 2', version: 5 }))
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/catalogue/:courseId/edit" element={<CourseEdit />} />
      </Routes>,
      { role: 'Training', route: '/training/catalogue/C00001/edit' },
    )
    await screen.findByRole('heading', { level: 1, name: 'Edit course' })
    await user.type(screen.getByRole('textbox', { name: /^Title/ }), ' 2')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Changes saved')).toBeInTheDocument()
    expect(writes[0]).toMatchObject({ path: '/api/learning/catalog/C00001', method: 'PUT', body: { expectedVersion: 4, title: 'Alpha course 2' } })
  })
})

describe('Course admin detail against the Learning service', () => {
  async function openDetail() {
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/catalogue/:courseId" element={<CourseDetail />} />
      </Routes>,
      { role: 'Training', route: '/training/catalogue/C00001' },
    )
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }))
    return { user, dialog: await screen.findByRole('dialog', { name: 'Deactivate Alpha course?' }) }
  }

  it('deactivates through the service and stays busy meanwhile', async () => {
    let finish: (response: Response) => void = () => undefined
    writeReply = () => new Promise((resolve) => (finish = resolve))
    const { user, dialog } = await openDetail()
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate course' }))
    expect(within(dialog).getByRole('button', { name: 'Deactivate course' })).toBeDisabled()
    await waitFor(() => expect(writes).toHaveLength(1))
    finish(json({ ...course, active: false, version: 5 }))
    await waitFor(() => expect(within(screen.getByRole('dialog', { name: 'Deactivate Alpha course?' })).getByText('Deactivated')).toBeInTheDocument())
    expect(writes[0]).toMatchObject({ path: '/api/learning/catalog/C00001/deactivate', method: 'POST' })
  })

  it('shows the refusal and allows another attempt', async () => {
    writeReply = () => Promise.resolve(json({ status: 404 }, 404))
    const { user, dialog } = await openDetail()
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate course' }))
    expect(await within(dialog).findByText('This course no longer exists.')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Deactivate course' })).toBeEnabled()
  })
})

describe('Course admin detail panels in api mode', () => {
  it('cites no CSV row and no fixture note', async () => {
    const user = userEvent.setup()
    await renderWithProviders(
      <Routes>
        <Route path="/training/catalogue/:courseId" element={<CourseDetail />} />
      </Routes>,
      { role: 'Training', route: '/training/catalogue/C00001' },
    )
    expect(await screen.findByRole('heading', { level: 1, name: 'Alpha course' })).toBeInTheDocument()
    expect(screen.queryByText(/Navigation fixture/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '1 h' }))
    const panel = await screen.findByRole('complementary', { name: 'Details' })
    expect(within(panel).queryByText(/Training_Catalogue.csv/)).not.toBeInTheDocument()
  })
})
