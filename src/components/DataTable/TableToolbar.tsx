import { useId } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { Button } from '../Button/Button'
import { Select } from '../Form/Select'
import type { SelectMinWidth, SelectOption } from '../Form/Select'
import { Icon } from '../Icon/Icon'
import type { TableState } from './useTableState'
import styles from './TableToolbar.module.css'

export interface FilterControl {
  id: string
  label: string
  allLabel: string
  options: readonly SelectOption[]
  minWidth?: SelectMinWidth
}

interface SearchProps<Row extends { id: string }> {
  table: TableState<Row>
  placeholder: string
  wide: boolean
}

function Search<Row extends { id: string }>({ table, placeholder, wide }: SearchProps<Row>) {
  const { t } = useI18n()
  const id = useId()
  const listId = `${id}-list`
  const expanded = table.suggestions.length > 0
  return (
    <div className={wide ? styles.searchWide : styles.search}>
      <div className={styles.box}>
        <Icon name="search" size={18} strokeWidth={1.5} />
        <label htmlFor={id} className={styles.hidden}>
          {placeholder}
        </label>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          autoComplete="off"
          value={table.query}
          onChange={(event) => table.setQuery(event.target.value)}
          placeholder={placeholder}
          className={styles.input}
        />
        {table.hasQuery && (
          <button type="button" onClick={table.clearQuery} aria-label={t('Clear search')} className={styles.clear}>
            <Icon name="clear" size={14} strokeWidth={1.6} />
          </button>
        )}
      </div>
      {expanded && (
        <ul id={listId} role="listbox" className={cx(styles.list, wide && styles.listWide)}>
          {table.suggestions.map((value) => (
            <li key={value} role="option" aria-selected="false">
              <button type="button" onClick={() => table.pickSuggestion(value)} className={styles.suggestion}>
                <Icon name="search" size={14} strokeWidth={1.5} tone="muted" />
                {value}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface TableToolbarProps<Row extends { id: string }> {
  table: TableState<Row>
  wideSuggestions?: boolean
  searchPlaceholder?: string
  filters?: readonly FilterControl[]
  right?: ReactNode
}

export function TableToolbar<Row extends { id: string }>({ table, wideSuggestions = false, searchPlaceholder, filters = [], right }: TableToolbarProps<Row>) {
  const { t } = useI18n()
  return (
    <div className={cx(styles.toolbar, wideSuggestions && styles.toolbarWide)}>
      {table.searchable && <Search table={table} placeholder={searchPlaceholder ?? t('Search')} wide={wideSuggestions} />}
      {filters.map((filter) => (
        <Select
          key={filter.id}
          label={filter.label}
          options={[{ value: '', label: filter.allLabel }, ...filter.options]}
          value={table.filterValue(filter.id)}
          onChange={(value) => table.setFilter(filter.id, value)}
          minWidth={filter.minWidth ?? 170}
        />
      ))}
      {table.anyActive && (
        <Button kind="ghost" size="sm" onClick={table.clearAll}>
          {t('Clear')}
        </Button>
      )}
      {right}
    </div>
  )
}
