import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { PromptEditor } from '../../services/administration'
import Prompt from './Prompt'

const service = vi.hoisted(() => ({ promptEditor: vi.fn(), publishPrompt: vi.fn() }))

vi.mock('../../services/auth/config', () => ({ authConfig: { mode: 'keycloak' } }))
vi.mock('../../session/SessionProvider', async (original) => ({
  ...(await original<object>()),
  SessionProvider: (await import('../../session/DemoSessionProvider')).DemoSessionProvider,
}))
vi.mock('../../services/administration', async (original) => ({ ...(await original<object>()), ...service }))

const sections = [
  { key: 'identity', title: 'Identity', condition: 'always' },
  { key: 'catalog', title: 'View catalog', condition: 'run_sql' },
]

function editor(revisions: number[], identity = 'You are Lighthouse.'): PromptEditor {
  return {
    sections,
    revisions: revisions.map((revision, index) => ({
      revision,
      parts: { identity: index === 0 ? identity : 'Old identity.', catalog: 'Views you can query.' },
      publishedBy: revision === 1 ? 'system' : 'local.admin',
      publishedAt: '2026-12-12T05:00:00Z',
    })),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  service.promptEditor.mockResolvedValue(editor([2, 1]))
})

describe('AI prompt', () => {
  it('shows every part of the base prompt with its condition and the history', async () => {
    await renderWithProviders(<Prompt />, { role: 'Admin' })
    expect(await screen.findByText('Version 2 in use · published by local.admin on 12/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Identity')).toBeInTheDocument()
    expect(screen.getByText('View catalogue')).toBeInTheDocument()
    expect(screen.getByText('With run_sql')).toBeInTheDocument()
    expect(screen.getByText('The list of the views the role can read, with their columns, is added after this text for each question.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Text of the part Identity' })).toHaveValue('You are Lighthouse.')
    expect(screen.getAllByText('{{chartTool}}')[0]).toBeInTheDocument()
    expect(screen.getAllByText('{{reportTool}}')[0]).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Load version 1' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
  })

  it('publishes the edited parts against the version they came from', async () => {
    service.publishPrompt.mockResolvedValue(editor([3, 2, 1], 'You are Lighthouse. Be brief.'))
    await renderWithProviders(<Prompt />, { role: 'Admin' })
    await userEvent.type(await screen.findByRole('textbox', { name: 'Text of the part Identity' }), ' Be brief.')
    expect(screen.getByRole('region', { name: 'Unpublished changes' })).toHaveTextContent('identity')
    expect(screen.getByText('Not published')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Publish version 3' }))
    expect(service.publishPrompt).toHaveBeenCalledWith(2, { identity: 'You are Lighthouse. Be brief.', catalog: 'Views you can query.' })
    expect(await screen.findByRole('status')).toHaveTextContent('Version 3 of the base prompt published. It applies to the next questions of every role.')
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
  })

  it('undoes one change and loads an older version into the editor', async () => {
    await renderWithProviders(<Prompt />, { role: 'Admin' })
    const text = await screen.findByRole('textbox', { name: 'Text of the part Identity' })
    await userEvent.type(text, ' Extra.')
    await userEvent.click(screen.getByRole('button', { name: 'Undo the change' }))
    expect(text).toHaveValue('You are Lighthouse.')
    expect(screen.queryByRole('region', { name: 'Unpublished changes' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Load version 1' }))
    expect(text).toHaveValue('Old identity.')
    expect(screen.getByRole('region', { name: 'Unpublished changes' })).toHaveTextContent('identity')
  })

  it('shows the publish error and offers a reload', async () => {
    service.publishPrompt.mockRejectedValue(new Error('conflict'))
    await renderWithProviders(<Prompt />, { role: 'Admin' })
    await userEvent.type(await screen.findByRole('textbox', { name: 'Text of the part Identity' }), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Publish version 3' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })
})
