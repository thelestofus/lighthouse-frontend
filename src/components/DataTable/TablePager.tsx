import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { PageSizePicker } from './PageSizePicker'
import type { TableState } from './useTableState'
import styles from './TablePager.module.css'

export function TablePager<Row extends { id: string }>({ table }: { table: TableState<Row> }) {
  const { t } = useI18n()
  return (
    <div className={styles.pager}>
      {table.pageSizes.length > 0 ? (
        <div className={styles.summary}>
          <span className={styles.muted}>{t('Showing {0}–{1} of {2}', table.from, table.to, table.total)}</span>
          <PageSizePicker sizes={table.pageSizes} value={table.pageSize} onChange={table.setPageSize} />
        </div>
      ) : (
        <span className={styles.muted}>{t('Showing {0}–{1} of {2}', table.from, table.to, table.total)}</span>
      )}
      <div className={styles.controls}>
        <span className={styles.muted}>{t('Page {0} of {1}', table.page, table.pages)}</span>
        {table.canPrevious ? (
          <Button kind="out" size="sm" onClick={table.previous}>
            <Icon name="chevronLeft" size={16} strokeWidth={1.6} />
            {t('Previous')}
          </Button>
        ) : (
          <button type="button" disabled className={styles.disabled}>
            <Icon name="chevronLeft" size={16} strokeWidth={1.6} />
            {t('Previous')}
          </button>
        )}
        {table.canNext ? (
          <Button kind="out" size="sm" onClick={table.next}>
            {t('Next')}
            <Icon name="chevronRight" size={16} strokeWidth={1.6} />
          </Button>
        ) : (
          <button type="button" disabled className={styles.disabled}>
            {t('Next')}
            <Icon name="chevronRight" size={16} strokeWidth={1.6} />
          </button>
        )}
      </div>
    </div>
  )
}
