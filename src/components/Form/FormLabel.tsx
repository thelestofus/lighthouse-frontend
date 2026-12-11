import type { ReactNode } from 'react'
import styles from './Form.module.css'

export interface FormLabelProps {
  htmlFor: string
  hidden?: boolean
  children: ReactNode
}

export function FormLabel({ htmlFor, hidden = false, children }: FormLabelProps) {
  return (
    <label htmlFor={htmlFor} className={hidden ? styles.hiddenLabel : styles.label}>
      {children}
    </label>
  )
}
