import { Button } from '../../../components/Button/Button'
import { Select } from '../../../components/Form/Select'
import { Icon } from '../../../components/Icon/Icon'
import type { CatalogueBrowser } from '../../../hooks/useCatalogueBrowser'
import { useI18n } from '../../../i18n/useI18n'
import { providerLabel } from '../../../services/types/employee-records'
import type { Catalogue } from '../../../services/types/employee-records'
import styles from '../Catalogue.module.css'

const PRICE_OPTIONS = [
  { value: 'free', label: 'Free' },
  { value: 'paid', label: 'Paid' },
] as const

const DURATION_OPTIONS = [
  { value: 'known', label: 'Duration known' },
  { value: 'missing', label: 'Duration missing' },
  { value: 'u30', label: 'Under 30 min' },
  { value: 'm30', label: '30 min to 1 h' },
  { value: 'u60', label: 'Under 1 h' },
  { value: 'h1', label: '1 h to 3 h' },
  { value: 'h3', label: '3 h or more' },
] as const

export function CatalogueTry({ browser, example }: { browser: CatalogueBrowser; example: string }) {
  const { t } = useI18n()
  return (
    <div className={styles.try}>
      <span className={styles.tryLabel}>{t('Try')}</span>
      <Button kind="pill" onClick={browser.tryExample}>
        <Icon name="rocky" size={16} strokeWidth={1.5} />
        {t(example)}
      </Button>
    </div>
  )
}

export function CatalogueFilters({ browser, catalogue }: { browser: CatalogueBrowser; catalogue: Catalogue }) {
  const { t } = useI18n()
  const { filters } = browser
  return (
    <div className={styles.filters}>
      <div className={styles.filterGroup}>
        <Select
          label={t('Provider')}
          options={[{ value: '', label: t('All providers') }, ...catalogue.providers.map((provider) => ({ value: provider, label: providerLabel(provider) }))]}
          value={filters.provider}
          onChange={(value) => browser.setFilter('provider', value)}
          minWidth={180}
        />
        <Select
          label={t('Category')}
          options={[{ value: '', label: t('All categories') }, ...catalogue.categories.map((category) => ({ value: category, label: t(category) }))]}
          value={filters.category}
          onChange={(value) => browser.setFilter('category', value)}
          minWidth={180}
        />
        <Select
          label={t('Duration')}
          options={[{ value: '', label: t('Any duration') }, ...DURATION_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))]}
          value={filters.duration}
          onChange={(value) => browser.setFilter('duration', value)}
          minWidth={180}
        />
        <Select
          label={t('Price')}
          options={[{ value: '', label: t('Free and paid') }, ...PRICE_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))]}
          value={filters.price}
          onChange={(value) => browser.setFilter('price', value)}
          minWidth={160}
        />
        {browser.narrowed && (
          <Button kind="ghost" size="sm" onClick={browser.clearAll}>
            {t('Clear')}
          </Button>
        )}
      </div>
      {!browser.smart && (
        <Select
          label={t('Sort by')}
          options={[
            { value: 'title', label: t('Sort by title') },
            { value: 'short', label: t('Shortest first') },
          ]}
          value={filters.sort}
          onChange={(value) => browser.setFilter('sort', value)}
          minWidth={180}
        />
      )}
    </div>
  )
}
