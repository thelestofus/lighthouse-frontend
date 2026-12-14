import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import type { IconName } from '../Icon/Icon'
import type { Voice, VoicePhase } from './voiceContext'
import styles from './Voice.module.css'

const LEVELS = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7'] as const

const TAIL: Partial<Record<VoicePhase, IconName>> = {
  heard: 'check',
  speaking: 'rocky',
  missed: 'question',
  paused: 'micOff',
  denied: 'micOff',
  unsupported: 'micOff',
  unavailable: 'bang',
  language: 'globe',
  blocked: 'mic',
}

const QUIET: readonly VoicePhase[] = ['paused', 'denied', 'unsupported', 'unavailable', 'language', 'blocked', 'missed']
const BUSY: readonly VoicePhase[] = ['starting', 'transcribing', 'asking']
const UNUSABLE: readonly VoicePhase[] = ['starting', 'denied', 'unsupported', 'language']

function Tail({ phase, hearing }: { phase: VoicePhase; hearing: boolean }) {
  if (phase === 'ready') return null
  if (BUSY.includes(phase)) return <span aria-hidden="true" className={styles.spinner} />
  const icon = TAIL[phase]
  if (icon) return <Icon name={icon} size={22} strokeWidth={1.6} className={QUIET.includes(phase) ? styles.tailQuiet : styles.tail} />
  return (
    <span aria-hidden="true" className={cx(styles.meter, hearing && styles.meterLive)}>
      {LEVELS.map((level) => (
        <span key={level} className={cx(styles.level, styles[level])} />
      ))}
    </span>
  )
}

export function VoiceBar({ voice }: { voice: Voice }) {
  const { t } = useI18n()
  const { phase, label, text } = voice.status
  const off = QUIET.includes(phase)
  return (
    <div className={styles.dock} data-voice-ui="">
      <div role="status" aria-live="polite" className={styles.bar}>
        <button
          type="button"
          className={cx(styles.mic, off && styles.micOff, voice.talking && styles.micLive)}
          aria-pressed={voice.talking}
          aria-label={voice.talking ? t('Stop listening') : t('Talk')}
          title={voice.talking ? t('Stop listening') : t('Talk')}
          disabled={UNUSABLE.includes(phase)}
          onClick={voice.talk}
        >
          <Icon name={off ? 'micOff' : 'mic'} size={22} strokeWidth={1.7} />
        </button>
        <span className={styles.copy}>
          <span className={cx(styles.label, off && styles.labelQuiet)}>{label}</span>
          {text !== '' && <span className={styles.text}>{text}</span>}
        </span>
        {voice.busy && !voice.talking ? (
          <button type="button" className={cx(styles.close, 'quiet')} aria-label={t('Stop Rocky')} title={t('Stop Rocky')} onClick={voice.stop}>
            <Icon name="stop" size={18} />
          </button>
        ) : <Tail phase={phase} hearing={voice.hearing} />}
        <span className={styles.actions}>
          <button type="button" className={cx(styles.action, 'quiet')} onClick={voice.openHelp}>
            <Icon name="question" size={16} strokeWidth={1.6} />
            {t('What can I say?')}
          </button>
        </span>
        <button type="button" className={cx(styles.close, 'quiet')} aria-label={t('Turn off voice mode')} title={t('Turn off voice mode')} onClick={voice.disable}>
          <Icon name="close" size={18} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  )
}
