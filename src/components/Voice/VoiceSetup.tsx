import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import type { IconName } from '../Icon/Icon'
import { Modal } from '../Modal/Modal'
import type { Voice } from './voiceContext'
import styles from './Voice.module.css'

const POINTS: readonly (readonly [IconName, string])[] = [
  ['mic', 'The microphone only listens between your first and second press, for up to 1 minute.'],
  ['lock', 'Your speech goes to Lighthouse’s AI service to become text. Audio and transcripts are not stored.'],
  ['check', 'Voice only talks with the assistant. It never opens pages or presses buttons for you.'],
]

export function VoiceSetup({ voice }: { voice: Voice }) {
  const { t } = useI18n()
  return (
    <Modal
      open={voice.setupOpen}
      onClose={voice.closeSetup}
      title={t('Turn on voice mode')}
      width={600}
      footer={
        <div className={styles.footer}>
          <Button kind="out" onClick={voice.closeSetup}>{t('Not now')}</Button>
          <Button onClick={voice.enable}>{t('Turn on voice')}</Button>
        </div>
      }
    >
      <ul className={styles.points}>
        {POINTS.map(([icon, text]) => (
          <li key={text} className={styles.point}>
            <span className={styles.pointIcon}><Icon name={icon} size={18} strokeWidth={1.6} /></span>
            <span className={styles.pointText}>{t(text)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.note}>{t('Voice mode works in English and Portuguese. Your browser asks for the microphone next.')}</p>
    </Modal>
  )
}
