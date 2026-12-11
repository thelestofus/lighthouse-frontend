import { useI18n } from '../i18n/useI18n'
import { Button } from '../components/Button/Button'
import styles from './SessionError.module.css'

export type SessionErrorKind = 'role' | 'unavailable'

interface Props {
  kind: SessionErrorKind
  onSignOut: () => void
}

export function SessionError({ kind, onSignOut }: Props) {
  const { t } = useI18n()
  const message =
    kind === 'role'
      ? t('This account has no valid role. Ask an administrator to assign exactly one role.')
      : t('Sign-in is unavailable right now. Try again in a moment.')

  return (
    <div className={styles.screen}>
      <div role="alert" className={styles.card}>
        <p className={styles.message}>{message}</p>
        {kind === 'role' ? (
          <Button full onClick={onSignOut}>
            {t('Sign out')}
          </Button>
        ) : (
          <Button full onClick={() => window.location.reload()}>
            {t('Try again')}
          </Button>
        )}
      </div>
    </div>
  )
}
