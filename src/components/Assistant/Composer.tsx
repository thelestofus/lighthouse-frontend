import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import styles from './Assistant.module.css'

export interface ComposerChip {
  label: string
  onSelect: () => void
}

export interface ComposerProps {
  placeholder: string
  chips?: readonly ComposerChip[]
  onSubmit: (text: string) => void
  disabled?: boolean
}

export function Composer({ placeholder, chips = [], onSubmit, disabled = false }: ComposerProps) {
  const { t } = useI18n()
  const id = useId()
  const [text, setText] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    onSubmit(text)
    setText('')
  }

  return (
    <form className={styles.composer} onSubmit={submit}>
      {chips.length > 0 && (
        <div className={styles.chips}>
          {chips.map((chip) => (
            <Button key={chip.label} kind="pill" onClick={chip.onSelect}>
              {chip.label}
            </Button>
          ))}
        </div>
      )}
      <div className={styles.box}>
        <label htmlFor={id} className={styles.label}>
          {placeholder}
        </label>
        <input id={id} type="text" value={text} placeholder={placeholder} onChange={(event) => setText(event.target.value)} className={styles.input} />
        <button type="submit" aria-label={t('Send')} disabled={disabled} className={styles.send}>
          <Icon name="send" size={18} strokeWidth={2} />
        </button>
      </div>
    </form>
  )
}
