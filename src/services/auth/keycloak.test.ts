import { beforeEach, describe, expect, it, vi } from 'vitest'

const instance = vi.hoisted(() => ({
  init: vi.fn<(options: object) => Promise<boolean>>(),
  login: vi.fn<(options: object) => Promise<void>>(),
  logout: vi.fn<(options: object) => Promise<void>>(),
  updateToken: vi.fn<(minValidity: number) => Promise<boolean>>(),
  isTokenExpired: vi.fn<() => boolean>(),
  token: 'access-token' as string | undefined,
  tokenParsed: { email: 'a.b@example.invalid' } as object | undefined,
}))

vi.mock('keycloak-js', () => ({ default: vi.fn(function Keycloak() {
    return instance
  }) }))

async function load() {
  vi.resetModules()
  return import('./keycloak')
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
  window.sessionStorage.clear()
  instance.init.mockResolvedValue(false)
  instance.login.mockResolvedValue(undefined)
  instance.logout.mockResolvedValue(undefined)
  instance.updateToken.mockResolvedValue(true)
  instance.isTokenExpired.mockReturnValue(false)
})

describe('keycloak adapter', () => {
  it('initializes with PKCE S256, query response mode and check-sso', async () => {
    const { initKeycloak } = await load()
    await initKeycloak()
    await initKeycloak()
    expect(instance.init).toHaveBeenCalledTimes(1)
    expect(instance.init).toHaveBeenCalledWith({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      responseMode: 'query',
      checkLoginIframe: false,
    })
  })

  it('logs in with the hint of each role and redirects to the given path', async () => {
    const { loginWithHint } = await load()
    loginWithHint('Finance', '/finance/approvals')
    loginWithHint(undefined, '/')
    expect(instance.login).toHaveBeenNthCalledWith(1, {
      redirectUri: `${window.location.origin}/finance/approvals`,
      loginHint: 'pedro.almeida.finance',
    })
    expect(instance.login).toHaveBeenNthCalledWith(2, { redirectUri: `${window.location.origin}/`, loginHint: undefined })
  })

  it('logs out back to /sign-in', async () => {
    const { logout } = await load()
    logout()
    expect(instance.logout).toHaveBeenCalledWith({ redirectUri: `${window.location.origin}/sign-in` })
  })

  it('switches by logging out and resumes with the new role hint', async () => {
    const first = await load()
    first.switchTo('Training')
    expect(instance.logout).toHaveBeenCalledTimes(1)
    expect(window.sessionStorage.getItem('lighthouse.switch')).toBe('Training')

    const second = await load()
    expect(second.resumeSwitch()).toBe(true)
    expect(instance.login).toHaveBeenCalledWith({
      redirectUri: `${window.location.origin}/training`,
      loginHint: 'pedro.almeida.training',
    })
    expect(second.resumeSwitch()).toBe(false)
  })

  it('ignores an invalid switch payload and clears it', async () => {
    window.sessionStorage.setItem('lighthouse.switch', '{"role":"Admin"}')
    const { resumeSwitch } = await load()
    expect(resumeSwitch()).toBe(false)
    expect(instance.login).not.toHaveBeenCalled()
    expect(window.sessionStorage.getItem('lighthouse.switch')).toBeNull()
  })

  it('returns the token from the gateway and null when refresh fails', async () => {
    const { keycloakGateway } = await load()
    await expect(keycloakGateway.token()).resolves.toBe('access-token')
    expect(instance.updateToken).toHaveBeenCalledWith(30)
    instance.updateToken.mockRejectedValue(undefined)
    await expect(keycloakGateway.renew()).resolves.toBeNull()
    expect(instance.updateToken).toHaveBeenLastCalledWith(-1)
  })

  it('caps repeated logins from the gateway', async () => {
    const { keycloakGateway } = await load()
    keycloakGateway.login()
    keycloakGateway.login()
    expect(instance.login).toHaveBeenCalledTimes(1)
  })

  describe('token refresh timer', () => {
    async function tick() {
      vi.useFakeTimers()
      const { keepTokenFresh } = await load()
      const stop = keepTokenFresh()
      await vi.advanceTimersByTimeAsync(10_000)
      stop()
    }

    it('does not log in when refresh fails but the token is still valid', async () => {
      instance.updateToken.mockRejectedValue(new Error('network'))
      await tick()
      expect(instance.login).not.toHaveBeenCalled()
    })

    it('logs in when refresh fails and the token has expired', async () => {
      instance.updateToken.mockRejectedValue(new Error('rejected'))
      instance.isTokenExpired.mockReturnValue(true)
      await tick()
      expect(instance.login).toHaveBeenCalledTimes(1)
    })

    it('does nothing when refresh succeeds', async () => {
      await tick()
      expect(instance.updateToken).toHaveBeenCalledWith(30)
      expect(instance.login).not.toHaveBeenCalled()
    })
  })
})
