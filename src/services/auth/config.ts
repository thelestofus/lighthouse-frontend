export type AuthMode = 'demo' | 'keycloak'

export interface AuthConfig {
  mode: AuthMode
  keycloakUrl: string
  keycloakRealm: string
  keycloakClientId: string
}

function valueOr(value: string | undefined, fallback: string): string {
  return value && value.length > 0 ? value : fallback
}

export const authConfig: AuthConfig = {
  mode: import.meta.env.VITE_AUTH_MODE === 'keycloak' ? 'keycloak' : 'demo',
  keycloakUrl: valueOr(import.meta.env.VITE_KEYCLOAK_URL, 'http://localhost:8180'),
  keycloakRealm: valueOr(import.meta.env.VITE_KEYCLOAK_REALM, 'lighthouse'),
  keycloakClientId: valueOr(import.meta.env.VITE_KEYCLOAK_CLIENT_ID, 'lighthouse-frontend'),
}
