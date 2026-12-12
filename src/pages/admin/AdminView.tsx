import type { ReactNode } from 'react'
import { Page } from '../../components/Page/Page'
import type { PageWidth } from '../../components/Page/Page'
import { PageHeader } from '../../components/Layout/PageHeader'
import { useI18n } from '../../i18n/useI18n'
import { authConfig } from '../../services/auth/config'

interface AdminViewProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  width?: PageWidth
  children: ReactNode
}

export function AdminView({ title, subtitle, actions, width = 'medium', children }: AdminViewProps) {
  const { t } = useI18n()
  const managed = authConfig.mode === 'keycloak'
  return <Page title={t(title)} width={width}>
    <PageHeader title={t(title)} subtitle={subtitle && t(subtitle)} actions={managed ? actions : undefined} />
    {managed ? children : <p>{t('Sign in with a company admin account to manage these settings.')}</p>}
  </Page>
}
