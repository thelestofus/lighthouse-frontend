import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import type { CatalogueBrowser } from '../../../hooks/useCatalogueBrowser'
import styles from './CataloguePager.module.css'

export function CataloguePager({ browser }: { browser: CatalogueBrowser }) {
  const { t, fmt } = useI18n()
  const { page } = browser
  return (
    <div className={styles.pager}>
      <span className={styles.muted}>{t('Showing {0}–{1} of {2}', browser.from, browser.to, browser.total)}</span>
      <nav aria-label={t('Pages')} className={styles.pages}>
        {browser.canPrevious ? (
          <Button kind="out" size="sm" aria-label={t('Previous page')} onClick={() => browser.goTo(page - 1)}>
            <Icon name="chevronLeft" size={16} strokeWidth={1.6} />
            {t('Previous')}
          </Button>
        ) : (
          <button type="button" disabled className={styles.disabled}>
            <Icon name="chevronLeft" size={16} strokeWidth={1.6} />
            {t('Previous')}
          </button>
        )}
        {browser.pageItems.map((item) => {
          if (item.kind === 'gap') {
            return (
              <span key={`gap-${item.before}`} aria-hidden="true" className={styles.gap}>
                …
              </span>
            )
          }
          const label = fmt.plain(item.index + 1)
          if (item.index === page) {
            return (
              <span key={item.index} aria-current="page" className={styles.current}>
                {label}
              </span>
            )
          }
          return (
            <button key={item.index} type="button" onClick={() => browser.goTo(item.index)} aria-label={t('Page {0}', item.index + 1)} className={cx('quiet', styles.number)}>
              {label}
            </button>
          )
        })}
        {browser.canNext ? (
          <Button kind="out" size="sm" aria-label={t('Next page')} onClick={() => browser.goTo(page + 1)}>
            {t('Next')}
            <Icon name="chevronRight" size={16} strokeWidth={1.6} />
          </Button>
        ) : (
          <button type="button" disabled className={styles.disabled}>
            {t('Next')}
            <Icon name="chevronRight" size={16} strokeWidth={1.6} />
          </button>
        )}
      </nav>
    </div>
  )
}
