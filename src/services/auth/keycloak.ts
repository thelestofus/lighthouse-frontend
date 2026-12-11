import Keycloak from 'keycloak-js'
import { HOME, paths } from '../../app/paths'
import { isRole } from '../session'
import type { Role } from '../session'
import { authConfig } from './config'
import type { AuthGateway } from './gateway'
import { LOGIN_HINT } from './identity'
import type { TokenClaims } from './identity'

const SWITCH_KEY = 'lighthouse.switch'
const LOGIN_MARKER_KEY = 'lighthouse.login-at'
const LOGIN_MIN_INTERVAL_MS = 10_000
const REFRESH_MARGIN_SECONDS = 30
const REFRESH_CHECK_MS = 10_000

let client: Keycloak | null = null
let initialization: Promise<boolean> | null = null

function keycloak(): Keycloak {
  client ??= new Keycloak({ url: authConfig.keycloakUrl, realm: authConfig.keycloakRealm, clientId: authConfig.keycloakClientId })
  return client
}

function absolute(path: string): string {
  return `${window.location.origin}${path}`
}

export function initKeycloak(): Promise<boolean> {
  initialization ??= keycloak().init({
    onLoad: 'check-sso',
    pkceMethod: 'S256',
    responseMode: 'query',
    checkLoginIframe: false,
  })
  return initialization
}

export function tokenClaims(): TokenClaims {
  return keycloak().tokenParsed ?? {}
}

export function loginWithHint(role: Role | undefined, redirectPath: string): void {
  void keycloak().login({ redirectUri: absolute(redirectPath), loginHint: role ? LOGIN_HINT[role] : undefined })
}

export function logout(): void {
  void keycloak().logout({ redirectUri: absolute(paths.signIn) })
}

export function switchTo(role: Role): void {
  window.sessionStorage.setItem(SWITCH_KEY, role)
  logout()
}

export function resumeSwitch(): boolean {
  const stored = window.sessionStorage.getItem(SWITCH_KEY)
  if (stored === null) return false
  window.sessionStorage.removeItem(SWITCH_KEY)
  if (!isRole(stored)) return false
  loginWithHint(stored, HOME[stored])
  return true
}

async function refresh(minValidity: number): Promise<string | null> {
  await initKeycloak()
  try {
    await keycloak().updateToken(minValidity)
    return keycloak().token ?? null
  } catch {
    return null
  }
}

function loginRecentlyStarted(): boolean {
  const startedAt = Number(window.sessionStorage.getItem(LOGIN_MARKER_KEY))
  return Number.isFinite(startedAt) && Date.now() - startedAt < LOGIN_MIN_INTERVAL_MS
}

function login(): void {
  if (loginRecentlyStarted()) return
  window.sessionStorage.setItem(LOGIN_MARKER_KEY, String(Date.now()))
  void keycloak().login({ redirectUri: window.location.href })
}

export function keepTokenFresh(): () => void {
  const timer = window.setInterval(() => {
    void refresh(REFRESH_MARGIN_SECONDS).then((token) => {
      if (!token && keycloak().isTokenExpired()) login()
    })
  }, REFRESH_CHECK_MS)
  return () => window.clearInterval(timer)
}

export const keycloakGateway: AuthGateway = {
  token: () => refresh(REFRESH_MARGIN_SECONDS),
  renew: () => refresh(-1),
  login,
}
