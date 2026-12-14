import { useId, useRef, useState } from 'react'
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
  cancelFailed?: boolean
  onCancel?: () => void
  disabled?: boolean
}

export function Composer({ placeholder, chips = [], onSubmit, onCancel, cancelFailed, disabled = false }: ComposerProps) {
  const { t } = useI18n()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')

  function stop() {
    onCancel?.()
    input.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled || (onCancel && !text.trim())) return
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
      {cancelFailed && <span role="alert">{t('Could not confirm cancellation. Check any requested changes before trying again.')}</span>}
      <div className={styles.box}>
        <label htmlFor={id} className={styles.label}>
          {placeholder}
        </label>
        <input ref={input} id={id} type="text" value={text} placeholder={placeholder} onChange={(event) => setText(event.target.value)} className={styles.input} />
        {onCancel && (
          <button type="button" className={styles.send} title={t('Stop Rocky')} aria-label={t('Stop Rocky')} onClick={stop}>
            <Icon name="stop" size={18} />
          </button>
        )}
        {(!onCancel || text.trim()) && (
          <button type="submit" aria-label={t('Send')} disabled={disabled} className={styles.send}>
            <Icon name="send" size={18} strokeWidth={2} />
          </button>
        )}
      </div>
    </form>
  )
}
