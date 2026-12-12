import { useId } from 'react'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './Select.module.css'

export type SelectMinWidth = 150 | 160 | 170 | 180 | 190 | 200 | 210 | 230 | 240

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps {
  label: string
  options: readonly SelectOption[]
  value: string
  onChange: (value: string) => void
  id?: string
  hideLabel?: boolean
  full?: boolean
  minWidth?: SelectMinWidth
  disabled?: boolean
}

export function Select({ label, options, value, onChange, id, hideLabel = true, full = false, minWidth = 160, disabled = false }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  return (
    <div className={cx(styles.field, full ? styles.full : styles[`min${minWidth}`])}>
      <label htmlFor={selectId} className={hideLabel ? styles.hiddenLabel : styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <select id={selectId} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} className={styles.select}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className={styles.chevron}>
          <Icon name="chevronDown" size={16} strokeWidth={1.6} />
        </span>
      </div>
    </div>
  )
}
