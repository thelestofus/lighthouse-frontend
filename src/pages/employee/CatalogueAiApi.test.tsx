import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { requestInsight } from '../../services/insights'
import { renderWithProviders } from '../../test/render'
import Catalogue from './Catalogue'

vi.mock('../../services/insights', () => ({ requestInsight: vi.fn() }))

const course = (id: string, title: string, durationHours: number | null, costEur = 0) => ({ id, title, description: null, provider: 'LinkedIn', providerContentId: null, category: 'Security', durationHours, costEur, active: true, url: null, version: 0 })
const courses = [course('C00001', 'Security awareness basics', 0.5), course('C00002', 'Network defence fundamentals', 2, 1200), course('C00003', 'Negotiation skills', 1)]

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

beforeEach(() => {
  vi.mocked(requestInsight).mockReset()
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      if (path.startsWith('/api/learning/catalog?')) return json({ items: courses, totalPages: 1 })
      if (path === '/api/compliance/me/obligations') return json({ todo: [{ id: 'C00003', due: '2024-10-31', state: 'Non-Compliant' }], completed: [] })
      if (path.startsWith('/api/learning/assignments/mine?')) return json({ items: [], totalPages: 1 })
      return new Response('{}', { status: 404 })
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function search(text: string) {
  const user = userEvent.setup()
  await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
  const box = await screen.findByRole('combobox', { name: 'Search the catalogue' }, { timeout: 3000 })
  await user.type(box, `${text}{Enter}`)
}

describe('Catalogue search with AI in api mode', () => {
  it('asks the AI for a described need and shows its picks with the Why lines', async () => {
    vi.mocked(requestInsight).mockResolvedValue({
      note: 'No course is about phishing exactly. These are the closest security courses.',
      results: [
        { courseId: 'C00002', why: 'Covers how attacks reach the network.' },
        { courseId: 'C00001', why: 'Explains how to spot suspicious emails.' },
        { courseId: 'C99999', why: 'Not in the catalogue.' },
      ],
    })
    await search('how to avoid phishing emails')
    expect(await screen.findByText('No course is about phishing exactly. These are the closest security courses.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Suggested by AI')).toBeInTheDocument()
    expect(screen.getByText('Why: Covers how attacks reach the network.')).toBeInTheDocument()
    expect(screen.getByText('Why: Explains how to spot suspicious emails.')).toBeInTheDocument()
    expect(screen.queryByText('Negotiation skills')).toBeNull()
    expect(screen.getByRole('heading', { name: '2 suggestions' })).toBeInTheDocument()
    const [kind, facts, language] = vi.mocked(requestInsight).mock.calls[0]
    expect(kind).toBe('catalogue-search')
    expect(language).toBe('en')
    expect(facts).toMatchObject({ query: 'how to avoid phishing emails', courses: [{ id: 'C00001', title: 'Security awareness basics', provider: 'LinkedIn Learning', category: 'Security', duration: '30 min' }, { id: 'C00002' }, { id: 'C00003' }] })
  })

  it('tells the AI what each course costs and shows the free and paid courses it picks', async () => {
    vi.mocked(requestInsight).mockResolvedValue({
      note: 'The catalogue has free and paid courses.',
      results: [
        { courseId: 'C00002', why: 'Paid course at 1,200 EUR.' },
        { courseId: 'C00001', why: 'Free course.' },
      ],
    })
    await search('cursos gratuitos e pagos')
    expect(await screen.findByText('The catalogue has free and paid courses.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '2 suggestions' })).toBeInTheDocument()
    const paid = screen.getByRole('link', { name: /Network defence fundamentals/ })
    expect(within(paid).getByText('Why: Paid course at 1,200 EUR.')).toBeInTheDocument()
    expect(within(paid).getByText('1,200 EUR')).toBeInTheDocument()
    const free = screen.getByRole('link', { name: /Security awareness basics/ })
    expect(within(free).getByText('Free')).toBeInTheDocument()
    expect(vi.mocked(requestInsight).mock.calls[0]?.[1]).toMatchObject({
      query: 'cursos gratuitos e pagos',
      courses: [
        { id: 'C00001', cost: '0 EUR' },
        { id: 'C00002', cost: '1,200 EUR' },
        { id: 'C00003', cost: '0 EUR' },
      ],
    })
  })

  it('shows why the AI found nothing instead of a bare empty result', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ note: 'No course in the catalogue covers underwater welding.', results: [] })
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const box = await screen.findByRole('textbox', { name: 'Describe the course you want' }, { timeout: 3000 })
    await user.type(box, 'underwater welding{Enter}')
    expect(await screen.findByText('No course in the catalogue covers underwater welding.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('AI')).toBeInTheDocument()
    expect(screen.getByText('No course matches')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear search and filters' })).toBeInTheDocument()
    expect(screen.queryByText('Suggested by AI')).toBeNull()
  })

  it('falls back to the keyword search when the AI fails', async () => {
    vi.mocked(requestInsight).mockRejectedValue(new Error('unavailable'))
    await search('how to avoid phishing emails')
    expect(await screen.findByText('No course matches', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Suggested by AI')).toBeNull()
  })

  it('asks the AI when the described course cannot be turned into filters', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ note: 'These courses help with difficult conversations.', results: [{ courseId: 'C00003', why: 'Practises difficult conversations.' }] })
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const box = await screen.findByRole('textbox', { name: 'Describe the course you want' }, { timeout: 3000 })
    await user.type(box, 'handle difficult conversations with clients{Enter}')
    expect(await screen.findByText('These courses help with difficult conversations.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Why: Practises difficult conversations.')).toBeInTheDocument()
    expect(vi.mocked(requestInsight).mock.calls[0]?.[1]).toMatchObject({ query: expect.stringContaining('difficult conversations') })
  })

  it('waits for Enter before asking the AI about a described need', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const box = await screen.findByRole('combobox', { name: 'Search the catalogue' }, { timeout: 3000 })
    await user.type(box, 'how to avoid phishing emails')
    expect(await screen.findByText('No course matches', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(requestInsight).not.toHaveBeenCalled()
  })

  it('sends the whole described text to the AI even when the rules would read only a topic', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ note: 'One course covers negotiation.', results: [{ courseId: 'C00003', why: 'Mandatory for you and overdue.' }] })
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const box = await screen.findByRole('textbox', { name: 'Describe the course you want' }, { timeout: 3000 })
    await user.type(box, 'some good java or security courses{Enter}')
    expect(await screen.findByText('One course covers negotiation.', {}, { timeout: 3000 })).toBeInTheDocument()
    const [kind, facts] = vi.mocked(requestInsight).mock.calls[0]
    expect(kind).toBe('catalogue-search')
    expect(facts).toMatchObject({
      query: 'some good java or security courses',
      courses: [
        { id: 'C00001', mandatory: null },
        { id: 'C00002', mandatory: null },
        { id: 'C00003', mandatory: 'overdue' },
      ],
    })
  })

  it('applies the rule reading when the AI fails for the described text', async () => {
    vi.mocked(requestInsight).mockRejectedValue(new Error('unavailable'))
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const box = await screen.findByRole('textbox', { name: 'Describe the course you want' }, { timeout: 3000 })
    await user.type(box, 'negotiation{Enter}')
    expect(await screen.findByText('Showing: About “negotiation”', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '1 course matches' })).toBeInTheDocument()
  })

  it('asks the AI on Enter for a single word that no title contains', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ note: 'This course is mandatory for you.', results: [{ courseId: 'C00003', why: 'Mandatory and overdue.' }] })
    await search('mandatory')
    expect(await screen.findByText('This course is mandatory for you.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(vi.mocked(requestInsight).mock.calls[0]?.[1]).toMatchObject({ query: 'mandatory' })
  })

  it('keeps the plain search for title words without calling the AI', async () => {
    await search('negotiation')
    const results = await screen.findByRole('heading', { name: '1 course matches' })
    expect(within(results.parentElement as HTMLElement).getByText('Negotiation skills')).toBeInTheDocument()
    expect(requestInsight).not.toHaveBeenCalled()
  })
})

describe('Catalogue price filter in api mode', () => {
  it('shows only paid or only free courses', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const price = await screen.findByLabelText('Price', undefined, { timeout: 3000 })
    await user.selectOptions(price, 'paid')
    expect(screen.getByRole('heading', { name: '1 course matches' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Network defence fundamentals/ })).toBeInTheDocument()
    await user.selectOptions(price, 'free')
    expect(screen.getByRole('heading', { name: '2 courses match' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Network defence fundamentals/ })).toBeNull()
  })

  it('keeps only the paid picks when the described course asks for paid courses', async () => {
    vi.mocked(requestInsight).mockResolvedValue({
      note: 'One paid course covers security.',
      results: [
        { courseId: 'C00001', why: 'Free course.' },
        { courseId: 'C00002', why: 'Paid course at 1,200 EUR.' },
      ],
    })
    const user = userEvent.setup()
    await renderWithProviders(<Catalogue />, { role: 'Employee', route: '/employee/catalogue' })
    const box = await screen.findByRole('textbox', { name: 'Describe the course you want' }, { timeout: 3000 })
    await user.type(box, 'cursos pagos de segurança{Enter}')
    expect(await screen.findByText('One paid course covers security.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByLabelText('Price')).toHaveValue('paid')
    expect(screen.getByRole('heading', { name: '1 suggestion' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Network defence fundamentals/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Security awareness basics/ })).toBeNull()
  })

  it('reads free courses from the search box before asking the AI', async () => {
    vi.mocked(requestInsight).mockResolvedValue({ note: 'Two free courses fit.', results: [{ courseId: 'C00002', why: 'Paid.' }, { courseId: 'C00001', why: 'Free.' }] })
    await search('quero cursos gratuitos para me defender de ataques')
    expect(await screen.findByText('Two free courses fit.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByLabelText('Price')).toHaveValue('free')
    expect(screen.getByRole('link', { name: /Security awareness basics/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Network defence fundamentals/ })).toBeNull()
  })
})
