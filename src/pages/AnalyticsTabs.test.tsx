import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentType } from 'react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../services/auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))
vi.mock('../components/Charts/echartsRuntime', () => ({ init: () => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() }) }))

import type { Lang } from '../i18n/languages'
import fixture from '../services/fixtures/analytics/reports.json'
import type { Role } from '../services/session'
import { renderWithProviders } from '../test/render'
import EmployeeTraining from './employee/MyTraining'
import FinanceApprovals from './finance/Approvals'
import ManagerApprovals from './manager/Approvals'
import ManagerTeam from './manager/Team'
import TrainingApprovals from './training/Approvals'
import TrainingCatalogue from './training/Catalogue'
import TrainingCertifications from './training/CertificationQueue'
import TrainingDashboard from './training/Dashboard'
import TrainingSync from './training/Sync'

const fetchMock = vi.fn<typeof fetch>()
const WAIT = { timeout: 4000 }

interface TabCase {
  name: string
  page: ComponentType
  role: Role
  route: string
  tab: string
  link?: boolean
  reports: string[]
}

const CASES: TabCase[] = [
  { name: 'Training dashboard', page: TrainingDashboard, role: 'Training', route: '/training', tab: 'Analytics', reports: ['compliance_overview', 'learning_activity'] },
  { name: 'Training approvals', page: TrainingApprovals, role: 'Training', route: '/training/approvals', tab: 'Analytics', reports: ['requests_pipeline'] },
  { name: 'Training catalogue', page: TrainingCatalogue, role: 'Training', route: '/training/catalogue', tab: 'Analytics', reports: ['catalogue'] },
  { name: 'Training certifications', page: TrainingCertifications, role: 'Training', route: '/training/certifications', tab: 'Analytics', reports: ['certifications'] },
  { name: 'IFCAM sync', page: TrainingSync, role: 'Training', route: '/training/sync', tab: 'History', reports: ['ifcam_history'] },
  { name: 'Manager team', page: ManagerTeam, role: 'Manager', route: '/manager/team', tab: 'Analytics', reports: ['team_overview', 'learning_activity'] },
  { name: 'Manager approvals', page: ManagerApprovals, role: 'Manager', route: '/manager/approvals', tab: 'Analytics', reports: ['requests_pipeline'] },
  { name: 'Finance approvals', page: FinanceApprovals, role: 'Finance', route: '/finance/approvals', tab: 'Analytics', reports: ['finance_spend', 'requests_pipeline'] },
  { name: 'Employee training', page: EmployeeTraining, role: 'Employee', route: '/employee/training', tab: 'Progress', link: true, reports: ['my_progress', 'certifications'] },
]

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status < 400 ? 'application/json' : 'application/problem+json' } })
}

function detailOf(id: string) {
  return Object.entries(fixture.details).find(([key]) => key === id)?.[1]
}

function reportUrls(): string[] {
  return fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url.startsWith('/api/learning/analytics/reports/'))
}

async function openTab({ page: Page, role, route, tab, link }: TabCase, lang: Lang = 'en') {
  await renderWithProviders(
    <Routes>
      <Route path={`${route}/:tab?`} element={<Page />} />
    </Routes>,
    { role, route, lang },
  )
  const control = await screen.findByRole(link ? 'link' : 'button', { name: tab }, WAIT)
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  await userEvent.click(control)
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockImplementation((input) => {
    const url = String(input)
    if (url === '/api/learning/analytics/reports') return Promise.resolve(json({ reports: fixture.reports }))
    const detail = detailOf(url.replace('/api/learning/analytics/reports/', '').split('?')[0])
    return Promise.resolve(detail ? json(detail) : json({ status: 404, title: 'Not Found' }, 404))
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('analytics tabs', () => {
  it.each(CASES)('$name shows the charts of its reports', async (item) => {
    await openTab(item)
    const titles = item.reports.map((id) => detailOf(id)?.title ?? '')
    expect(await screen.findByRole('heading', { level: 2, name: titles[0] }, WAIT)).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(titles)
    const charts = item.reports.flatMap((id) => detailOf(id)?.charts.map((chart) => chart.title) ?? [])
    expect(screen.getAllByRole('figure').map((figure) => figure.querySelector('figcaption')?.textContent)).toEqual(charts)
    expect(reportUrls()).toEqual(item.reports.map((id) => `/api/learning/analytics/reports/${id}`))
  })

  it('shows the finance tab in Portuguese', async () => {
    await openTab({ ...CASES[7], tab: 'Análise' }, 'pt')
    expect(await screen.findByRole('heading', { level: 2, name: 'Despesa em formação paga' }, WAIT)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Pedidos de formação' })).toBeInTheDocument()
    expect(screen.getByRole('figure', { name: 'Custo dos pedidos pagos por mês' })).toBeInTheDocument()
    expect(screen.getByRole('figure', { name: 'Pedidos em aberto por etapa' })).toBeInTheDocument()
    expect(screen.getByText('Pedidos pagos por decisão, mês e unidade de negócio.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Todo o período' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Imprimir ou guardar em PDF' })).toBeInTheDocument()
  })

  it('keeps the requests table one click away', async () => {
    await openTab(CASES[7])
    await screen.findByRole('heading', { level: 2, name: 'Paid training spend' }, WAIT)
    await userEvent.click(screen.getByRole('button', { name: 'Requests' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Decided' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: 'Paid training spend' })).toBeNull()
  })
})
