import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { Icon } from '../../components/Icon/Icon'
import { cx } from '../../lib/cx'
import styles from './CourseForm.module.css'

export function FieldBlock({ children }: { children: ReactNode }) {
  return <div className={styles.field}>{children}</div>
}

export function FieldLabel({ htmlFor, text, hint, hidden = false }: { htmlFor: string; text: string; hint?: string; hidden?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={hidden ? styles.hiddenLabel : styles.label}>
      {hint ? `${text} ` : text}
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  )
}

export function FieldNote({ children }: { children: ReactNode }) {
  return <div className={styles.note}>{children}</div>
}

export function FieldProblemText({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null
  return (
    <div className={styles.problem}>
      <Icon name="bang" />
      {children}
    </div>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input autoComplete="off" {...rest} className={cx(styles.input, className)} />
}

export function TextAreaInput(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={styles.textarea} />
}

export function SelectInput({ children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={styles.selectWrap}>
      <select {...rest} className={styles.select}>
        {children}
      </select>
      <span aria-hidden="true" className={styles.chevron}>
        <Icon name="chevronDown" size={16} strokeWidth={1.6} />
      </span>
    </div>
  )
}

export function UnitInput({ unit, hiddenUnit = false, children }: { unit: string; hiddenUnit?: boolean; children: ReactNode }) {
  return (
    <div className={styles.inline}>
      {children}
      <span aria-hidden={hiddenUnit || undefined} className={styles.unit}>
        {unit}
      </span>
    </div>
  )
}

export function ActiveSwitch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className={styles.switch}>
      <span aria-hidden="true" className={cx(styles.track, on && styles.trackOn)}>
        <span className={styles.knob} />
      </span>
      {label}
    </button>
  )
}
