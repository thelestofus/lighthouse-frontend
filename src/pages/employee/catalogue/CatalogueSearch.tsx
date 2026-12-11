import { useId } from 'react'
import { Icon } from '../../../components/Icon/Icon'
import { cx } from '../../../lib/cx'
import { useI18n } from '../../../i18n/useI18n'
import type { CatalogueBrowser } from '../../../hooks/useCatalogueBrowser'
import { PROVIDER_LABELS } from '../../../services/types/employee-records'
import styles from './CatalogueSearch.module.css'

export function CatalogueSearch({ browser }: { browser: CatalogueBrowser }) {
  const { t } = useI18n()
  const id = useId()
  const listId = `${id}-list`
  const { suggestions, highlight, filters } = browser
  const active = suggestions[highlight] ? `${id}-option-${highlight}` : undefined

  return (
    <div
      className={styles.box}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) browser.closeSuggestions()
      }}
    >
      <label htmlFor={id} className={styles.hidden}>
        {t('Search the catalogue')}
      </label>
      <span aria-hidden="true" className={styles.icon}>
        <Icon name="search" size={18} strokeWidth={1.5} />
      </span>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        aria-controls={listId}
        aria-activedescendant={active}
        autoComplete="off"
        value={filters.query}
        onChange={(event) => browser.setQuery(event.target.value)}
        onKeyDown={browser.onKeyDown}
        placeholder={t('Search course titles, or describe what you want to learn')}
        className={styles.input}
      />
      {filters.query.length > 0 && (
        <button type="button" onClick={browser.clearQuery} aria-label={t('Clear search')} className={cx('quiet', styles.clear)}>
          <Icon name="clear" size={14} strokeWidth={1.6} />
        </button>
      )}
      {suggestions.length > 0 && (
        <ul id={listId} role="listbox" aria-label={t('Matching course titles')} className={styles.list} onMouseDown={(event) => event.preventDefault()}>
          {suggestions.map((suggestion, position) => (
            <li key={suggestion.entry.course.id} id={`${id}-option-${position}`} role="option" aria-selected={position === highlight}>
              <button type="button" onClick={() => browser.pickSuggestion(suggestion)} className={cx('quiet', styles.option, position === highlight && styles.highlighted)}>
                <span className={styles.optionText}>
                  {suggestion.before}
                  <b className={styles.match}>{suggestion.match}</b>
                  {suggestion.after}
                </span>
                <span className={styles.optionProvider}>{PROVIDER_LABELS[suggestion.entry.course.provider]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
