import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { ASSISTANT, NOTIFICATIONS } from '../../app/paths'
import { ASSISTANT_PROPOSALS } from '../../app/assistantProposals'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { dataSource } from '../../services/client'
import type { Role } from '../../services/session'
import { AssistantDock } from '../Assistant/AssistantDock'
import { AssistantSessionProvider } from '../Assistant/AssistantSessionProvider'
import { Icon } from '../Icon/Icon'
import { VoiceIndicator, VoiceLayer, VoiceSpacer } from '../Voice/VoiceLayer'
import { VoiceProvider } from '../Voice/VoiceProvider'
import { LanguageMenu } from './LanguageMenu'
import { NotificationBell } from './NotificationBell'
import { NAV } from './navigation'
import { ScenarioNotice } from './ScenarioNotice'
import { UserMenu } from './UserMenu'
import styles from './AppShell.module.css'

const NAV_KEY = 'lighthouse.nav.collapsed'

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <div className={large ? styles.brandLarge : styles.brand}>
      <Icon name="logo" size={24} strokeWidth={1.8} tone="logo" />
      <span className={styles.brandName}>Lighthouse</span>
    </div>
  )
}

function useNavCollapsed() {
  const [collapsed, setCollapsed] = useState(() => window.localStorage.getItem(NAV_KEY) === 'collapsed')
  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    window.localStorage.setItem(NAV_KEY, next ? 'collapsed' : 'expanded')
  }
  return { collapsed, toggle }
}

export interface AppShellProps {
  role: Role
  person: string
  children: ReactNode
}

export function AppShell({ role, person, children }: AppShellProps) {
  const { t } = useI18n()
  const { collapsed, toggle } = useNavCollapsed()
  const toggleLabel = collapsed ? t('Expand the menu') : t('Collapse the menu')
  const shell = (
    <div className={styles.root}>
      <nav aria-label={t('Main')} className={cx(styles.nav, collapsed && styles.navCollapsed)}>
        <div className={styles.navHeader}>
          <Brand />
          <button type="button" className={cx(styles.navToggle, 'quiet')} aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed} onClick={toggle}>
            <Icon name="panel" size={18} strokeWidth={1.5} />
          </button>
        </div>
        {NAV[role].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={collapsed ? t(item.label) : undefined}
            className={({ isActive }) => cx(styles.navLink, isActive ? styles.navLinkActive : 'quiet')}
          >
            <Icon name={item.icon} size={18} strokeWidth={1.5} />
            <span className={styles.navLabel}>{t(item.label)}</span>
          </NavLink>
        ))}
      </nav>
      <main className={styles.main}>
        <div className={styles.topBar}>
          {role !== 'Admin' && (
            <Link to={ASSISTANT[role]} className={cx(styles.ask, 'quiet')}>
              <Icon name="spark" size={18} strokeWidth={1.5} />
              {t('Ask')}
            </Link>
          )}
          {role !== 'Admin' && (role === 'Employee' || dataSource() === 'api') && (
            <NotificationBell to={NOTIFICATIONS[role]} />
          )}
          <VoiceIndicator />
          <LanguageMenu />
          <UserMenu role={role} person={person} />
        </div>
        {role === 'Training' && <ScenarioNotice />}
        {children}
        <VoiceSpacer />
      </main>
      <AssistantDock role={role} proposal={ASSISTANT_PROPOSALS[role]} />
      <VoiceLayer role={role} />
    </div>
  )
  if (role === 'Admin') return shell
  return (
    <VoiceProvider role={role}>
      <AssistantSessionProvider>{shell}</AssistantSessionProvider>
    </VoiceProvider>
  )
}
