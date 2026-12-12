import { Brand } from '../../components/AppShell/AppShell'
import { LanguageMenu } from '../../components/AppShell/LanguageMenu'
import { Button } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { BarePage } from '../../components/Page/Page'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { DEMO_SESSIONS } from '../../services/session'
import type { DemoSession } from '../../services/session'
import { useEnter } from '../../session/useEnter'
import styles from './SignIn.module.css'

function useSummary(): (session: DemoSession) => string {
  const { t } = useI18n()
  return (session) => {
    switch (session.role) {
      case 'Employee':
        return t('{0} · own trainings, requests and certificates', session.person)
      case 'Manager':
        return t('{0} · {1} direct reports and their approvals', session.person, session.directReports ?? 0)
      case 'Training':
        return t('{0} · company data, catalogue and directory', session.person)
      case 'Admin':
        return t('User accounts and AI settings')
      case 'Finance':
        return t('{0} · paid requests only', session.person)
    }
  }
}

export default function SignIn() {
  const { t } = useI18n()
  const enter = useEnter()
  const summary = useSummary()

  return (
    <BarePage title={t('Lighthouse · Sign in')} padded={false}>
      <div className={styles.screen}>
        <div className={styles.topBar}>
          <LanguageMenu />
        </div>
        <main className={styles.main}>
          <div className={styles.card}>
            <Brand large />
            <div role="status" className={styles.signedOut}>
              <Icon name="check" size={18} strokeWidth={1.6} />
              <span>{t('You are signed out.')}</span>
            </div>
            <div>
              <h1 className={styles.title}>{t('Sign in')}</h1>
              <p className={styles.lead}>{t('Use your company account. Your role decides what you see.')}</p>
            </div>
            <Button full onClick={() => enter()}>
              {t('Continue with company account')}
            </Button>
            <div className={styles.divider}>
              <span aria-hidden="true" className={styles.rule} />
              <span>{t('Demo sessions')}</span>
              <span aria-hidden="true" className={styles.rule} />
            </div>
            <nav aria-label={t('Demo sessions')} className={styles.sessions}>
              {DEMO_SESSIONS.map((session) => (
                <button key={session.role} type="button" className={cx(styles.session, 'quiet')} onClick={() => enter(session.role)}>
                  <span className={styles.sessionText}>
                    <span className={styles.sessionRole}>{t(session.role)}</span>
                    <span className={styles.sessionSummary}>{summary(session)}</span>
                  </span>
                  <Icon name="chevronRight" size={16} strokeWidth={1.6} />
                </button>
              ))}
            </nav>
            <p className={styles.note}>{t('Each session has one role. Roles never combine, and switching signs the previous one out.')}</p>
          </div>
        </main>
      </div>
    </BarePage>
  )
}
