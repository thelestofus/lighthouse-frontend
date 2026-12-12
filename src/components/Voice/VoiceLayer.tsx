import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import type { Role } from '../../services/session'
import { Icon } from '../Icon/Icon'
import { VoiceBar } from './VoiceBar'
import { useVoice } from './voiceContext'
import { VoiceHelp } from './VoiceHelp'
import { VoiceSetup } from './VoiceSetup'
import styles from './Voice.module.css'

export function VoiceIndicator() {
  const { t } = useI18n()
  const voice = useVoice()
  if (!voice?.enabled) return null
  return (
    <button type="button" className={cx(styles.toggle, 'quiet')} aria-label={t('Voice mode is on. Turn it off')} onClick={voice.disable}>
      <span aria-hidden="true" className={styles.dot} />
      <Icon name="mic" size={18} strokeWidth={1.5} />
      {t('Voice on')}
    </button>
  )
}

export function VoiceSpacer() {
  const voice = useVoice()
  if (!voice?.enabled) return null
  return <div aria-hidden="true" className={styles.spacer} />
}

export function VoiceLayer({ role }: { role: Role }) {
  const voice = useVoice()
  if (!voice || role === 'Admin') return null
  return (
    <>
      <VoiceSetup voice={voice} />
      {voice.enabled && (
        <>
          <VoiceBar voice={voice} />
          <VoiceHelp voice={voice} role={role} />
        </>
      )}
    </>
  )
}
