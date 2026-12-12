import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { Account } from '../../services/administration'
import Users from './Users'

const service = vi.hoisted(() => ({
  accounts: vi.fn(),
  changeAccount: vi.fn(),
  createAccount: vi.fn(),
}))

vi.mock('../../services/auth/config', () => ({ authConfig: { mode: 'keycloak' } }))
vi.mock('../../session/SessionProvider', async (original) => ({
  ...(await original<object>()),
  SessionProvider: (await import('../../session/DemoSessionProvider')).DemoSessionProvider,
}))
vi.mock('../../services/administration', async (original) => ({ ...(await original<object>()), ...service }))

const me: Account = { id: '1', username: 'local.admin', email: 'admin@example.com', enabled: true, roles: ['admin'], self: true }
const manager: Account = { id: '2', username: 'adriana.ramos', email: 'adriana@example.com', enabled: true, roles: ['manager'], self: false }
const inactive: Account = { id: '3', username: 'raquel.esteves', email: 'raquel@example.com', enabled: false, roles: ['employee'], self: false }

beforeEach(() => {
  vi.clearAllMocks()
  service.accounts.mockResolvedValue({ users: [me, manager, inactive], hasNext: false })
})

describe('Users', () => {
  it('lists accounts with role, status and no edit button on the own account', async () => {
    await renderWithProviders(<Users />, { role: 'Admin' })
    const rows = await screen.findAllByRole('row')
    expect(rows).toHaveLength(4)
    expect(within(rows[1]).getByText('local.admin')).toBeInTheDocument()
    expect(within(rows[1]).getByText('You')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Your account')).toBeInTheDocument()
    expect(within(rows[1]).queryByRole('button')).not.toBeInTheDocument()
    expect(within(rows[2]).getByText('Manager')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Active')).toBeInTheDocument()
    expect(within(rows[3]).getByText('Inactive')).toBeInTheDocument()
    expect(screen.getByText('Page 1 · 20 per page')).toBeInTheDocument()
  })

  it('searches by the trimmed text and starts at the first page', async () => {
    await renderWithProviders(<Users />, { role: 'Admin' })
    await screen.findByText('adriana.ramos')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search users' }), '  ramos ')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(service.accounts).toHaveBeenLastCalledWith('ramos', 0))
  })

  it('edits role and status in a drawer and confirms with an audit note', async () => {
    service.changeAccount.mockResolvedValue({ ...manager, roles: ['finance'], enabled: false })
    await renderWithProviders(<Users />, { role: 'Admin' })
    await userEvent.click(await screen.findByRole('button', { name: 'Edit adriana.ramos' }))
    const drawer = await screen.findByRole('dialog', { name: 'adriana.ramos' })
    expect(within(drawer).getByRole('radio', { name: /^Manager/ })).toBeChecked()
    await userEvent.click(within(drawer).getByRole('radio', { name: /^Finance/ }))
    const active = within(drawer).getByRole('switch', { name: 'Active account' })
    expect(active).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(active)
    expect(active).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }))
    expect(service.changeAccount).toHaveBeenCalledWith('2', 'finance', false)
    expect(await screen.findByRole('status')).toHaveTextContent('Changes saved for adriana.ramos. Recorded in the audit log.')
    expect(service.accounts).toHaveBeenCalledTimes(2)
  })

  it('creates an account with a generated temporary password and the chosen role', async () => {
    service.createAccount.mockResolvedValue({ ...manager, id: '9', username: 'nova.pessoa' })
    await renderWithProviders(<Users />, { role: 'Admin' })
    await screen.findByText('adriana.ramos')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    const drawer = await screen.findByRole('dialog', { name: 'Create account' })
    const password = within(drawer).getByLabelText('Temporary password')
    expect((password as HTMLInputElement).value).toMatch(/^[\w]{4}(-[\w]{4}){3}$/)
    await userEvent.type(within(drawer).getByLabelText('First name'), 'Nova')
    await userEvent.type(within(drawer).getByLabelText('Last name'), 'Pessoa')
    await userEvent.type(within(drawer).getByLabelText('Username'), 'nova.pessoa')
    await userEvent.type(within(drawer).getByLabelText('Email'), 'nova@example.com')
    await userEvent.click(within(drawer).getByRole('radio', { name: /^Training/ }))
    await userEvent.click(within(drawer).getByRole('button', { name: 'Create account' }))
    const form = service.createAccount.mock.calls[0][0] as FormData
    expect(Object.fromEntries(form)).toEqual({
      firstName: 'Nova', lastName: 'Pessoa', username: 'nova.pessoa', email: 'nova@example.com',
      temporaryPassword: (password as HTMLInputElement).value, role: 'training',
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Account created.')
  })

  it('keeps the drawer open with the server message when saving fails', async () => {
    const { ApiError } = await import('../../services/api-error')
    service.changeAccount.mockRejectedValue(new ApiError({ status: 409, title: 'Conflict', detail: 'The username is already in use.', instance: '/x', correlationId: 'c', fieldErrors: [], retryAfterSeconds: null }))
    await renderWithProviders(<Users />, { role: 'Admin' })
    await userEvent.click(await screen.findByRole('button', { name: 'Edit adriana.ramos' }))
    const drawer = await screen.findByRole('dialog', { name: 'adriana.ramos' })
    await userEvent.click(within(drawer).getByRole('button', { name: 'Save' }))
    expect(await within(drawer).findByRole('alert')).toHaveTextContent('The username is already in use.')
  })
})
