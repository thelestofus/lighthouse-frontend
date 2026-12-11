import { authConfig } from './config'
import { keycloakGateway } from './keycloak'

export interface AuthGateway {
  token: () => Promise<string | null>
  renew: () => Promise<string | null>
  login: () => void
}

const demoGateway: AuthGateway = {
  token: () => Promise.resolve(null),
  renew: () => Promise.resolve(null),
  login: () => undefined,
}

export const authGateway: AuthGateway = authConfig.mode === 'keycloak' ? keycloakGateway : demoGateway
