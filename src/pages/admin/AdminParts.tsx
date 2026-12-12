import { useId } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { ROLES } from '../../services/session'
import type { Role } from '../../services/session'
import styles from './Admin.module.css'

const ROLE_NOTES: Record<Role, string> = {
  Employee: 'Sees only their own records, requests and certifications.',
  Manager: 'Sees the direct team and decides the requests waiting for the manager.',
  Training: 'Sees every employee, the catalogue, the imports and the IFCAM sync.',
  Finance: 'Sees the paid requests that reached Finance and decides them.',
  Admin: 'Manages accounts and AI settings.',
}

export function roleOf(value: string): Role | undefined {
  return ROLES.find((role) => role.toLowerCase() === value)
}

export function roleNote(role: Role): string {
  return ROLE_NOTES[role]
}

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  labelledBy?: string
  label?: string
}

export function Switch({ checked, onChange, labelledBy, label }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} aria-label={label}
      onClick={() => onChange(!checked)} className={cx(styles.switch, checked && styles.switchOn)}>
      <span aria-hidden="true" className={styles.knob} />
    </button>
  )
}

interface ChoiceProps {
  name: string
  value: string
  checked: boolean
  title: string
  note?: string
  onPick: (value: string) => void
}

export function Choice({ name, value, checked, title, note, onPick }: ChoiceProps) {
  return (
    <label className={styles.choice}>
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onPick(value)} className={styles.radio} />
      <span className={styles.choiceText}>
        <span className={styles.strong}>{title}</span>
        {note && <span className={styles.muted}>{note}</span>}
      </span>
    </label>
  )
}

export function RoleChoice({ value, onChange }: { value: string; onChange: (role: string) => void }) {
  const { t } = useI18n()
  return (
    <fieldset className={styles.choices}>
      <legend className={styles.legend}>{t('Role')}</legend>
      {ROLES.map((role) => (
        <Choice key={role} name="role" value={role.toLowerCase()} checked={value === role.toLowerCase()}
          title={t(role)} note={t(ROLE_NOTES[role])} onPick={onChange} />
      ))}
      <p className={styles.note}>{t('Each account has one role. Roles never combine.')}</p>
    </fieldset>
  )
}

export function Card({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={styles.card}>
      <div>
        <h3 id={id} className={styles.cardTitle}>{title}</h3>
        <p className={styles.cardNote}>{note}</p>
      </div>
      {children}
    </section>
  )
}
