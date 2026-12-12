import type { ReactNode } from 'react'
import { fromIsoDate, toIsoDate } from '../../lib/dayMonthYear'
import { TextField } from './TextField'

export interface DateFieldProps {
  label: ReactNode
  value: string
  onChange: (value: string) => void
  id?: string
  min?: string
  note?: ReactNode
  error?: ReactNode
}

export function DateField({ label, value, onChange, id, min, note, error }: DateFieldProps) {
  return (
    <TextField
      id={id}
      label={label}
      type="date"
      value={toIsoDate(value)}
      min={min}
      onChange={(event) => onChange(fromIsoDate(event.target.value))}
      note={note}
      error={error}
    />
  )
}
