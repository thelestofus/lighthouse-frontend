import { useId, useMemo, useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import type { CatalogueBrowser } from '../../../hooks/useCatalogueBrowser'
import { useI18n } from '../../../i18n/useI18n'
import { readCatalogueAsk } from '../../../lib/catalogueAsk'
import type { CatalogueUnderstood } from '../../../lib/catalogueAsk'
import { buildIndex, searchCatalogue } from '../../../lib/catalogueSearch'
import type { CataloguePrice } from '../../../lib/catalogueSearch'
import { providerLabel } from '../../../services/types/employee-records'
import type { Catalogue } from '../../../services/types/employee-records'
import styles from './CatalogueAsk.module.css'

const DURATION_LABELS: Record<string, string> = {
  u30: 'Under 30 min',
  u60: 'Under 1 h',
  h1: '1 h to 3 h',
  h3: '3 h or more',
}

const PRICE_LABELS: Record<CataloguePrice, string> = {
  '': 'Free and paid',
  free: 'Free',
  paid: 'Paid',
}

function useUnderstoodText() {
  const { t } = useI18n()
  return (item: CatalogueUnderstood): string => {
    if (item.kind === 'provider') return providerLabel(item.value)
    if (item.kind === 'category') return t(item.value)
    if (item.kind === 'duration') return t(DURATION_LABELS[item.value] ?? item.value)
    if (item.kind === 'price') return t(PRICE_LABELS[item.value])
    if (item.kind === 'shortest') return t('Shortest first')
    return t('About “{0}”', item.value)
  }
}

export function CatalogueAsk({ browser, catalogue }: { browser: CatalogueBrowser; catalogue: Catalogue }) {
  const { t } = useI18n()
  const id = useId()
  const describe = useUnderstoodText()
  const index = useMemo(() => buildIndex(catalogue.courses), [catalogue.courses])
  const [text, setText] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const apply = () => {
    if (browser.aiEnabled && text.trim() !== '') {
      setStatus(null)
      void browser.askAi(text).then((outcome) => {
        if (outcome === 'failed') applyRules(text)
      })
      return
    }
    applyRules(text)
  }
  const applyRules = (request: string) => {
    const reading = readCatalogueAsk(request, { providers: catalogue.providers, categories: catalogue.categories, index })
    if (reading.kind === 'unknown') {
      setStatus(t('I could not turn that into a filter. Try a subject, a platform such as LinkedIn, a duration such as under 1 hour, or free or paid.'))
      return
    }
    const found = (filters: typeof reading.filters) => searchCatalogue(index, filters, []).rows.length
    const withoutDuration = { ...reading.filters, duration: '' }
    if (reading.filters.duration !== '' && found(reading.filters) === 0 && found(withoutDuration) > 0) {
      browser.applyFilters(withoutDuration)
      const kept = reading.understood.filter((item) => item.kind !== 'duration')
      setStatus(t('No course with that duration has a known length, so the duration was left out. Showing: {0}', kept.map(describe).join(' · ')))
      return
    }
    browser.applyFilters(reading.filters)
    setStatus(t('Showing: {0}', reading.understood.map(describe).join(' · ')))
  }
  return (
    <div className={styles.ask}>
      <form
        className={styles.box}
        onSubmit={(event) => {
          event.preventDefault()
          apply()
        }}
      >
        <Icon name="spark" size={16} strokeWidth={1.5} />
        <label htmlFor={id} className={styles.label}>
          {t('Describe the course you want')}
        </label>
        <input
          id={id}
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('Describe the course you want, for example short AI courses on LinkedIn')}
          className={styles.input}
        />
        <Button kind="out" size="sm" type="submit">
          {t('Apply')}
        </Button>
      </form>
      {status && (
        <p role="status" className={styles.status}>
          {status}
        </p>
      )}
    </div>
  )
}
