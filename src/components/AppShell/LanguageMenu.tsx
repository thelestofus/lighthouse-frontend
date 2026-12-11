import { useI18n } from '../../i18n/useI18n'
import { LANGS, LANGUAGE_INFO } from '../../i18n/languages'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import { Popover } from '../Popover/Popover'
import styles from './AppShell.module.css'

export function LanguageMenu() {
  const { t, lang, setLang } = useI18n()
  return (
    <Popover
      placement="bar"
      width={220}
      padding={8}
      trigger={(props) => (
        <button {...props} type="button" aria-label={t('Language')} className={cx(styles.langButton, 'quiet')}>
          <Icon name="globe" size={18} strokeWidth={1.4} />
          <span className={styles.langCode}>{LANGUAGE_INFO[lang].code}</span>
          <Icon name="chevronDown" size={14} strokeWidth={1.6} />
        </button>
      )}
    >
      {(close) =>
        LANGS.map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-current={code === lang ? 'true' : undefined}
            className={cx(styles.menuItem, styles.langItem, code === lang ? styles.menuItemCurrent : 'quiet')}
            onClick={() => {
              setLang(code)
              close()
            }}
          >
            <span>{LANGUAGE_INFO[code].label}</span>
            <span className={styles.menuMuted}>{LANGUAGE_INFO[code].code}</span>
          </button>
        ))
      }
    </Popover>
  )
}
