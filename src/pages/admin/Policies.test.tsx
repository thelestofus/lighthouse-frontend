import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { PolicyEditor, RolePolicy } from '../../services/administration'
import Policies from './Policies'

const service = vi.hoisted(() => ({ policyFor: vi.fn(), publishPolicy: vi.fn(), promptSections: vi.fn(), modelRoutes: vi.fn() }))

vi.mock('../../services/auth/config', () => ({ authConfig: { mode: 'keycloak' } }))
vi.mock('../../session/SessionProvider', async (original) => ({
  ...(await original<object>()),
  SessionProvider: (await import('../../session/DemoSessionProvider')).DemoSessionProvider,
}))
vi.mock('../../services/administration', async (original) => ({ ...(await original<object>()), ...service }))

const TOOLS = ['list_views', 'describe_view', 'run_sql', 'get_evidence', 'build_chart', 'build_report']
const SECTIONS = [
  { key: 'identity', title: 'Identity', condition: 'always', defaultText: 'You are Lighthouse.' },
  { key: 'catalog', title: 'Catalog', condition: 'run_sql', defaultText: '' },
]
const base: RolePolicy = { enabled: true, model: 'default', prompt: '', skills: ['ACCEPT_RECOMMENDATIONS'], tools: TOOLS }

function editor(policy: RolePolicy, revisions = [1, 0]): PolicyEditor {
  return {
    skills: ['ACCEPT_RECOMMENDATIONS'],
    models: ['default', 'deterministic', 'auto'],
    tools: TOOLS,
    revisions: revisions.map((revision) => ({ revision, publishedBy: revision ? 'local.admin' : 'system', publishedAt: '2026-12-10T17:05:00Z', policy: revision === revisions[0] ? policy : { ...base, enabled: false } })),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  service.policyFor.mockResolvedValue(editor(base))
  service.promptSections.mockResolvedValue(SECTIONS)
  service.modelRoutes.mockResolvedValue([
    { tier: 'light', model: 'gpt-6.1-terra', effort: 'low' },
    { tier: 'standard', model: 'gpt-6.2-sol', effort: 'medium' },
    { tier: 'deep', model: 'gpt-6.2-astra', effort: 'high' },
  ])
})

describe('AI settings', () => {
  it('shows the employee policy with its sections and history', async () => {
    await renderWithProviders(<Policies />, { role: 'Admin' })
    expect(await screen.findByRole('heading', { level: 2, name: 'Employee' })).toBeInTheDocument()
    expect(service.policyFor).toHaveBeenCalledWith('employee')
    expect(screen.getByRole('button', { name: /^Employee/ })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('switch', { name: 'Ask Rocky' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('combobox', { name: 'Model' })).toHaveValue('default')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Accept recommendations' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('Writes after confirmation')).toBeInTheDocument()
    expect(screen.getByText('Read only, within the scope of the role.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Lighthouse actions · MCP tools' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Each role has its own policy/)).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'run_sql' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('switch', { name: 'build_chart' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('Runs one read-only SELECT and turns the rows into a chart for the answer')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'build_report' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('Builds a ready-made report of charts over the analytics views')).toBeInTheDocument()
    const history = screen.getByRole('complementary', { name: 'Version history' })
    expect(within(history).getAllByRole('listitem')).toHaveLength(2)
    expect(within(history).getByRole('button', { name: 'Load version 0' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
  })

  it('separates the action tools of the role and flags that they write on request', async () => {
    service.policyFor.mockResolvedValue({ ...editor(base), tools: [...TOOLS, 'accept_recommendations', 'enrol_course'] })
    await renderWithProviders(<Policies />, { role: 'Admin' })
    const actions = await screen.findByRole('region', { name: 'Lighthouse actions · MCP tools' })
    expect(within(actions).getAllByRole('switch')).toHaveLength(2)
    expect(within(actions).getByRole('switch', { name: 'enrol_course' })).toHaveAttribute('aria-checked', 'false')
    expect(within(actions).getAllByText('Writes on request')).toHaveLength(2)
    const reads = screen.getByRole('region', { name: 'Lighthouse Analytics · MCP tools' })
    expect(within(reads).queryByRole('switch', { name: 'enrol_course' })).not.toBeInTheDocument()
    await userEvent.click(within(actions).getByRole('switch', { name: 'enrol_course' }))
    expect(screen.getByRole('region', { name: 'Unpublished changes' })).toHaveTextContent('MCP tools')
  })

  it('lists the pending changes, warns without run_sql and discards them', async () => {
    await renderWithProviders(<Policies />, { role: 'Admin' })
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Model' }), 'deterministic')
    await userEvent.click(screen.getByRole('switch', { name: 'run_sql' }))
    const bar = screen.getByRole('region', { name: 'Unpublished changes' })
    expect(bar).toHaveTextContent('Unpublished changesmodel, MCP tools')
    expect(screen.getByRole('note')).toHaveTextContent('Without run_sql the model cannot query data')
    await userEvent.click(within(bar).getByRole('button', { name: 'Discard' }))
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Model' })).toHaveValue('default')
  })

  it('treats turning a tool off and on again as no change', async () => {
    await renderWithProviders(<Policies />, { role: 'Admin' })
    const tool = await screen.findByRole('switch', { name: 'describe_view' })
    await userEvent.click(tool)
    await userEvent.click(tool)
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
  })

  it('publishes the next version against the revision it was edited from', async () => {
    const next = { ...base, enabled: false }
    service.publishPolicy.mockResolvedValue(editor(next, [2, 1, 0]))
    await renderWithProviders(<Policies />, { role: 'Admin' })
    await userEvent.click(await screen.findByRole('switch', { name: 'Ask Rocky' }))
    await userEvent.click(screen.getByRole('button', { name: 'Publish version 2' }))
    expect(service.publishPolicy).toHaveBeenCalledWith('employee', 1, next)
    expect(await screen.findByRole('status')).toHaveTextContent('Version 2 published. It applies to the next questions of this role.')
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
  })

  it('shows the Auto routes from the server when Auto is picked', async () => {
    await renderWithProviders(<Policies />, { role: 'Admin' })
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Model' }), 'auto')
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row').slice(1).map((row) => row.textContent)
    expect(rows).toEqual([
      'Deterministicno model—The intent detector recognises the question. The local engine answers, with no tokens.',
      'Fastgpt-6.1-terralowOne fact or one count, with no breakdown.',
      'Standardgpt-6.2-solmediumAnalysis with one or two breakdowns, lists and rankings.',
      'Deepgpt-6.2-astrahighAn action, a comparison, a cause or a trend, three or more breakdowns, or a long conversation.',
    ])
    expect(screen.getByRole('region', { name: 'Unpublished changes' })).toHaveTextContent('model')
  })

  it('publishes a changed prompt part and drops it again when restored', async () => {
    service.publishPolicy.mockResolvedValue(editor(base, [2, 1, 0]))
    await renderWithProviders(<Policies />, { role: 'Admin' })
    await userEvent.click(await screen.findByText('Identity'))
    const text = screen.getByRole('textbox', { name: 'Text of the part Identity' })
    expect(text).toHaveValue('You are Lighthouse.')
    await userEvent.type(text, ' Be brief.')
    expect(screen.getByRole('region', { name: 'Unpublished changes' })).toHaveTextContent('prompt parts')
    expect(screen.getByText('Changed for this role')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Use the base prompt' }))
    expect(text).toHaveValue('You are Lighthouse.')
    expect(screen.getAllByText('Base prompt')).toHaveLength(2)
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
    await userEvent.type(text, ' Be brief.')
    await userEvent.click(screen.getByRole('button', { name: 'Publish version 2' }))
    expect(service.publishPolicy).toHaveBeenCalledWith('employee', 1, { ...base, sections: { identity: 'You are Lighthouse. Be brief.' } })
  })

  it('loads another role when it is picked', async () => {
    await renderWithProviders(<Policies />, { role: 'Admin' })
    await screen.findByRole('heading', { level: 2, name: 'Employee' })
    await userEvent.click(screen.getByRole('button', { name: /^Finance/ }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Finance' })).toBeInTheDocument()
    expect(service.policyFor).toHaveBeenLastCalledWith('finance')
  })
})
