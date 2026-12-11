import { useId } from 'react'
import type { ReactNode, TextareaHTMLAttributes } from 'react'
import { Field, fieldDescription } from './Field'
import styles from './Form.module.css'

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'> {
  label: ReactNode
  id?: string
  note?: ReactNode
  error?: ReactNode
  hiddenLabel?: boolean
}

export function TextArea({ label, id, note, error, hiddenLabel, rows = 4, ...rest }: TextAreaProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  return (
    <Field id={fieldId} label={label} hiddenLabel={hiddenLabel} note={note} error={error}>
      <textarea
        {...rest}
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={fieldDescription(fieldId, note, error)}
        className={styles.textarea}
      />
    </Field>
  )
}
