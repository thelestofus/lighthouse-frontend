import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TokenClaims } from '../services/auth/identity'

const keycloak = vi.hoisted(() => ({
  initKeycloak: vi.fn<() => Promise<boolean>>(),
  tokenClaims: vi.fn<() => TokenClaims>(),
  keepTokenFresh: vi.fn(() => () => undefined),
  loginWithHint: vi.fn(),
  logout: vi.fn(),
  switchTo: vi.fn(),
  resumeSwitch: vi.fn(() => false),
}))

vi.mock('../services/auth/keycloak', () => keycloak)

import { I18nProvider } from '../i18n/I18nProvider'
import { loadDictionary } from '../i18n/dictionaries'
import { KeycloakSessionProvider } from './KeycloakSessionProvider'
import { useSession } from './useSession'

function Probe() {
  const { current, status } = useSession()
  return <p>{`${status}:${current ? `${current.role}:${current.person}` : 'none'}`}</p>
}

async function mount() {
  await loadDictionary('en')
  return render(
    <I18nProvider initialLang="en">
      <KeycloakSessionProvider>
        <Probe />
      </KeycloakSessionProvider>
    </I18nProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('keycloak session', () => {
  it('stays busy and invisible while initializing', async () => {
    keycloak.initKeycloak.mockReturnValue(new Promise(() => undefined))
    const view = await mount()
    expect(view.container.querySelector('[aria-busy="true"]')).not.toBeNull()
    expect(screen.queryByText(/loading|none/)).toBeNull()
  })

  it('exposes the role and the person from the token', async () => {
    keycloak.initKeycloak.mockResolvedValue(true)
    keycloak.tokenClaims.mockReturnValue({ email: 'adriana.ramos.01875@example.invalid', realm_access: { roles: ['manager'] } })
    await mount()
    expect(await screen.findByText('ready:Manager:Adriana Ramos')).toBeInTheDocument()
  })

  it('is signed out and ready without an authenticated user', async () => {
    keycloak.initKeycloak.mockResolvedValue(false)
    await mount()
    expect(await screen.findByText('ready:none')).toBeInTheDocument()
  })

  it('shows an explicit error for an account with several roles', async () => {
    keycloak.initKeycloak.mockResolvedValue(true)
    keycloak.tokenClaims.mockReturnValue({ realm_access: { roles: ['employee', 'manager'] } })
    await mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('This account has no valid role. Ask an administrator to assign exactly one role.')
  })

  it('shows an unavailable error when initialization fails', async () => {
    keycloak.initKeycloak.mockRejectedValue(new Error('down'))
    await mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in is unavailable right now. Try again in a moment.')
  })
})
