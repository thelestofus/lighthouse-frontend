import { useNavigate } from 'react-router'
import { paths } from '../../app/paths'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { DEMO_SESSIONS } from '../../services/session'
import type { Role } from '../../services/session'
import { useEnter } from '../../session/useEnter'
import { useSession } from '../../session/useSession'
import { Icon } from '../Icon/Icon'
import { Popover } from '../Popover/Popover'
import { useVoice } from '../Voice/voiceContext'
import styles from './AppShell.module.css'

export function UserMenu({ role, person }: { role: Role; person: string }) {
  const { t } = useI18n()
  const { signOut, theme, setTheme } = useSession()
  const enter = useEnter()
  const navigate = useNavigate()
  const voice = useVoice()

  return (
    <Popover
      placement="bar"
      width={320}
      padding={12}
      trigger={(props) => (
        <button {...props} type="button" className={cx(styles.whoButton, 'quiet')}>
          {`${person} · `}
          <b className={styles.strong}>{t(role)}</b>
        </button>
      )}
    >
      {(close) => (
        <>
          <div className={styles.menuNote}>{t('Switching replaces your access. Roles never combine.')}</div>
          {DEMO_SESSIONS.map((session) => (
            <button
              key={session.role}
              type="button"
              className={cx(styles.menuItem, styles.roleItem, 'quiet', session.role === role && styles.roleItemCurrent)}
              onClick={() => {
                close()
                enter(session.role)
              }}
            >
              <span>{session.person}</span>
              <b className={styles.strong}>{t(session.role)}</b>
            </button>
          ))}
          <div aria-hidden="true" className={styles.menuSeparator} />
          <button
            type="button"
            className={cx(styles.menuItem, styles.actionItem, 'quiet')}
            aria-pressed={theme === 'dark'}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <Icon name="half" size={18} strokeWidth={1.5} />
            <span>{t('Dark theme')}</span>
          </button>
          {voice && (
            <button
              type="button"
              className={cx(styles.menuItem, styles.actionItem, 'quiet')}
              aria-pressed={voice.enabled}
              onClick={() => {
                close()
                if (voice.enabled) voice.disable()
                else voice.openSetup()
              }}
            >
              <Icon name="mic" size={18} strokeWidth={1.5} />
              <span>{t('Voice mode')}</span>
            </button>
          )}
          <button
            type="button"
            className={cx(styles.menuItem, styles.actionItem, 'quiet')}
            onClick={() => {
              close()
              signOut()
              navigate(paths.signIn)
            }}
          >
            <Icon name="signOut" size={18} strokeWidth={1.5} />
            <span>{t('Sign out')}</span>
          </button>
        </>
      )}
    </Popover>
  )
}
