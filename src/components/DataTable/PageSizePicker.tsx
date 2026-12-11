import { useId } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import styles from './PageSizePicker.module.css'

interface PageSizePickerProps {
  sizes: readonly number[]
  value: number
  onChange: (size: number) => void
}

export function PageSizePicker({ sizes, value, onChange }: PageSizePickerProps) {
  const { t } = useI18n()
  const id = useId()
  return (
    <span className={styles.picker}>
      <label htmlFor={id} className={styles.label}>
        {t('Rows per page')}
      </label>
      <span className={styles.control}>
        <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))} className={styles.select}>
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className={styles.chevron}>
          <Icon name="chevronDown" size={14} strokeWidth={1.6} />
        </span>
      </span>
    </span>
  )
}
