import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fs from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Dashboard from './Dashboard'

const ANA = '5d2a1f3e-0000-4000-8000-00000000000a'
const BEN = '5d2a1f3e-0000-4000-8000-00000000000b'

function sample(name: string) {
  return JSON.parse(fs.readFileSync(`mock/samples/dashboard/${name}`, 'utf8'))
}

function kpi(key: string, kpiName: string, unit: string, value: number | null, rows: object[] = []) {
  return { key, kpi: kpiName, unit, value, rows }
}

function personScope(hours: number, average: number, missing: number) {
  return {
    headline: { ...sample('dashboard.all.json').scopes.all.headline, people: 1, population: 1, rate: null },
    status: { completed: 1, inProgress: 0, notStarted: 0, missingHours: missing },
    kpis: [
      kpi('req', 'TRAINING_REQUESTS', 'count', 2),
      kpi('impl', 'IMPLEMENTED_TRAININGS', 'count', 1),
      kpi('rate', 'IMPLEMENTATION_RATE', 'percent', null, [{ label: 'Numerator', value: 0, digits: 0 }, { label: 'Denominator', value: 0, digits: 0 }]),
      kpi('hours', 'TOTAL_TRAINING_HOURS', 'hours', hours, [{ label: 'Records with missing hours', value: missing, digits: 0 }]),
      kpi('avg', 'AVERAGE_TRAINING_HOURS', 'hours', average, [{ label: 'Total hours', value: hours, digits: 4 }, { label: 'Active people', value: 1, digits: 0 }]),
      kpi('dist', 'DISTINCT_COURSES', 'count', 4),
      kpi('part', 'INDIVIDUAL_PARTICIPATIONS', 'count', 5),
      kpi('status', 'TRAINING_STATUS', 'records', 1),
      kpi('comp', 'EMPLOYEE_RATE', 'percent', null),
    ],
  }
}

const people = [
  { id: ANA, name: 'Ana Example', jobTitle: 'Analyst', businessUnit: 'CACIB', category: 'KLx_Int', state: 'Compliant' },
  { id: BEN, name: 'Ben Example', jobTitle: 'Engineer', businessUnit: 'CAA', category: 'KLx_Ext', state: 'At Risk' },
]

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

function dashboardFor(person: string | null, unit: string | null): Response {
  const base = sample('dashboard.all.json')
  if (person === ANA) return json({ ...base, scopes: { [`person-${ANA}`]: personScope(8, 8, 2) } })
  if (person === BEN) return json({ ...base, scopes: { [`person-${BEN}`]: personScope(3, 3, 0) } })
  return json(unit === 'CACIB' ? sample('dashboard.CACIB.json') : base)
}

function route(path: string): Response {
  const url = new URL(path, 'http://localhost')
  if (url.pathname === '/api/compliance/dashboard') return dashboardFor(url.searchParams.get('personId'), url.searchParams.get('bu'))
  if (url.pathname === '/api/compliance/people') {
    const query = (url.searchParams.get('q') ?? '').toLowerCase()
    const items = people.filter((person) => person.name.toLowerCase().includes(query))
    return json({ items, page: 0, size: 8, totalItems: items.length, totalPages: 1 })
  }
  const records = [{ type: 'ACTIVITY', id: 'r1', courseId: 'C00001', status: 'Completed', inNumerator: null, hours: null, date: '2026-03-01', sources: [] }]
  return json({ kpi: 'TOTAL_TRAINING_HOURS', value: 8, numerator: null, denominator: null, records: { items: records, totalItems: 1 } })
}

let calls: string[]

beforeEach(() => {
  calls = []
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      calls.push(path)
      return route(path)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function tile(label: string): HTMLElement {
  return screen.getByText(label).parentElement as HTMLElement
}

async function choosePerson(search: string, option: string) {
  const input = await screen.findByRole('searchbox', { name: 'Person' })
  await userEvent.clear(input)
  await userEvent.click(input)
  await userEvent.paste(search)
  await userEvent.click(await screen.findByRole('button', { name: option }))
}

describe('Dashboard for one person', () => {
  it('shows each selected person with the exact requests', async () => {
    await renderWithProviders(<Dashboard />)
    await screen.findByRole('heading', { name: '4.18% of employees are compliant' })
    await choosePerson('Ana', 'Ana Example · Analyst · CACIB')
    await waitFor(() => expect(within(tile('Total training hours, observed')).getByRole('button')).toHaveTextContent('8 h'))
    expect(screen.getByText('People: Ana Example')).toBeInTheDocument()
    expect(within(tile('Distinct courses')).getByRole('button')).toHaveTextContent('4')
    await choosePerson('Ben', 'Ben Example · Engineer · CAA')
    await waitFor(() => expect(within(tile('Total training hours, observed')).getByRole('button')).toHaveTextContent('3 h'))
    expect(screen.getByText('People: Ben Example')).toBeInTheDocument()
    expect(calls).toEqual([
      '/api/compliance/dashboard',
      '/api/compliance/people?q=Ana&page=0&size=8',
      `/api/compliance/dashboard?personId=${ANA}`,
      '/api/compliance/people?q=Ben&page=0&size=8',
      `/api/compliance/dashboard?personId=${BEN}`,
    ])
  })

  it('shows N/A for a rate without denominator and the missing hours', async () => {
    await renderWithProviders(<Dashboard />)
    await choosePerson('Ana', 'Ana Example · Analyst · CACIB')
    await waitFor(() => expect(within(tile('Implementation rate, of approved requests')).getByRole('button')).toHaveTextContent('N/A'))
    expect(screen.getByRole('heading', { name: 'N/A of this person\'s obligations are compliant' })).toBeInTheDocument()
    expect(screen.getByText(/2 records have missing hours\./)).toBeInTheDocument()
    await userEvent.click(within(tile('Total training hours, observed')).getByRole('button'))
    expect(await screen.findByText('Records with missing hours')).toBeInTheDocument()
  })

  it('asks the trace for the person, shows the missing hours and offers no trace for the rate', async () => {
    await renderWithProviders(<Dashboard />)
    await choosePerson('Ana', 'Ana Example · Analyst · CACIB')
    await waitFor(() => expect(within(tile('Total training hours, observed')).getByRole('button')).toHaveTextContent('8 h'))
    await userEvent.click(within(tile('Total training hours, observed')).getByRole('button'))
    expect(await screen.findByText(/C00001 · 01\/03\/2026 · Completed · Hours missing/)).toBeInTheDocument()
    expect(calls.at(-1)).toBe(`/api/compliance/kpis/TOTAL_TRAINING_HOURS/trace?page=0&size=10&personId=${ANA}`)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await userEvent.click(within(tile('Implementation rate, of approved requests')).getByRole('button'))
    expect(calls.filter((path) => path.includes('/trace'))).toHaveLength(1)
  })

  it('goes back to the company and business unit views when the person is cleared', async () => {
    await renderWithProviders(<Dashboard />)
    await screen.findByRole('heading', { name: '4.18% of employees are compliant' })
    const company = within(tile('Total training hours, observed')).getByRole('button').textContent
    await choosePerson('Ana', 'Ana Example · Analyst · CACIB')
    await waitFor(() => expect(within(tile('Total training hours, observed')).getByRole('button')).toHaveTextContent('8 h'))
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(await screen.findByRole('heading', { name: '4.18% of employees are compliant' })).toBeInTheDocument()
    expect(within(tile('Total training hours, observed')).getByRole('button').textContent).toBe(company)
    expect(screen.getByText('People: Internal and external')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Business unit'), 'CACIB')
    expect(await screen.findByRole('heading', { name: '7.10% of CACIB employees are compliant' })).toBeInTheDocument()
    expect(calls.at(-1)).toBe('/api/compliance/dashboard?bu=CACIB')
  })

  it('drops the person when a business unit is chosen', async () => {
    await renderWithProviders(<Dashboard />)
    await choosePerson('Ana', 'Ana Example · Analyst · CACIB')
    await waitFor(() => expect(within(tile('Total training hours, observed')).getByRole('button')).toHaveTextContent('8 h'))
    await userEvent.selectOptions(screen.getByLabelText('Business unit'), 'CACIB')
    expect(await screen.findByRole('heading', { name: '7.10% of CACIB employees are compliant' })).toBeInTheDocument()
    expect(calls.at(-1)).toBe('/api/compliance/dashboard?bu=CACIB')
  })
})
