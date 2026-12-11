import type { ReactNode } from 'react'
import { Icon } from '../Icon/Icon'
import { FormLabel } from './FormLabel'
import styles from './Form.module.css'

export interface FieldProps {
  id: string
  label: ReactNode
  hiddenLabel?: boolean
  note?: ReactNode
  error?: ReactNode
  children: ReactNode
}

export function fieldDescription(id: string, note: ReactNode, error: ReactNode): string | undefined {
  const ids = [note ? `${id}-note` : null, error ? `${id}-error` : null].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

export function Field({ id, label, hiddenLabel, note, error, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <FormLabel htmlFor={id} hidden={hiddenLabel}>
        {label}
      </FormLabel>
      {children}
      {note && (
        <div id={`${id}-note`} className={styles.note}>
          {note}
        </div>
      )}
      {error && (
        <div id={`${id}-error`} role="alert" className={styles.error}>
          <Icon name="bang" />
          {error}
        </div>
      )}
    </div>
  )
}
