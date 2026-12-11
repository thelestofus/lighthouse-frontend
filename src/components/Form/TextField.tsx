import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { Field, fieldDescription } from './Field'
import styles from './Form.module.css'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  label: ReactNode
  id?: string
  note?: ReactNode
  error?: ReactNode
  hiddenLabel?: boolean
}

export function TextField({ label, id, note, error, hiddenLabel, type = 'text', ...rest }: TextFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  return (
    <Field id={fieldId} label={label} hiddenLabel={hiddenLabel} note={note} error={error}>
      <input
        {...rest}
        id={fieldId}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescription(fieldId, note, error)}
        className={styles.input}
      />
    </Field>
  )
}
