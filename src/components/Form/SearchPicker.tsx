import { useId, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { foldedLowerCase } from '../../lib/text'
import { Icon } from '../Icon/Icon'
import styles from './SearchPicker.module.css'

export interface PickerOption {
  value: string
  label: string
  meta?: string
  keywords?: string
}

export interface SearchPickerProps {
  label: string
  placeholder: string
  options: readonly PickerOption[]
  value: string
  onChange: (value: string) => void
}

function matches(option: PickerOption, query: string): boolean {
  const words = foldedLowerCase(query).split(/\s+/).filter(Boolean)
  const haystack = foldedLowerCase([option.label, option.meta ?? '', option.keywords ?? ''].join(' '))
  return words.every((word) => haystack.includes(word))
}

export function SearchPicker({ label, placeholder, options, value, onChange }: SearchPickerProps) {
  const { t } = useI18n()
  const id = useId()
  const [query, setQuery] = useState('')
  const shown = query.trim() ? options.filter((option) => matches(option, query)) : options
  return (
    <div className={styles.picker}>
      <label htmlFor={`${id}-search`} id={`${id}-label`} className={styles.label}>
        {label}
      </label>
      <div className={styles.box}>
        <Icon name="search" size={18} strokeWidth={1.5} />
        <input
          id={`${id}-search`}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={placeholder}
          className={styles.input}
        />
      </div>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className={styles.options}>
        {shown.map((option) => {
          const selected = option.value === value
          return (
            <label key={option.value} className={cx(styles.option, selected && styles.selected)}>
              <input type="radio" name={id} value={option.value} checked={selected} onChange={() => onChange(option.value)} className={styles.radio} />
              <span className={styles.text}>
                <span className={styles.title}>{option.label}</span>
                {option.meta && <span className={styles.meta}>{option.meta}</span>}
              </span>
              {selected && <Icon name="check" size={18} strokeWidth={1.8} />}
            </label>
          )
        })}
        {shown.length === 0 && <p className={styles.empty}>{t('No course matches your search.')}</p>}
      </div>
      <div aria-live="polite" className={styles.count}>
        {t('{0} of {1} courses', shown.length, options.length)}
      </div>
    </div>
  )
}
