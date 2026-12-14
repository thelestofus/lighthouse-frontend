import { useI18n } from '../../i18n/useI18n'
import type { VoiceRole } from './VoiceProvider'
import { Drawer } from '../Drawer/Drawer'
import type { Voice } from './voiceContext'
import styles from './Voice.module.css'

const ANYWHERE: readonly (readonly [string, string])[] = [
  ['Press the mic', 'Starts recording: talk freely in English or Portuguese'],
  ['Press the mic again', 'Sends what you said to the assistant. Recording also stops after 1 minute'],
  ['“Stop”, “cancel”', 'Stops the current answer and keeps the conversation'],
  ['“Read all”', 'Reads the whole last answer'],
]

const ASK: Record<VoiceRole, readonly string[]> = {
  Employee: ['“How many hours do I still need?”', '“Which trainings are overdue?”', '“Which certifications expire this year?”'],
  Manager: ['“Who in my team is overdue?”', '“Remind my team about trainings due Friday”', '“Summarise R088”'],
  Training: ['“Why did compliance drop this week?”', '“Check certification CERT005”', '“Which business unit is most at risk?”'],
  Finance: ['“Which requests wait for Finance?”', '“Summarise R006”', '“What did we pay for this course before?”'],
}

export function VoiceHelp({ voice, role }: { voice: Voice; role: VoiceRole }) {
  const { t } = useI18n()
  const ask = ASK[role]
  return (
    <Drawer open={voice.helpOpen} onClose={voice.closeHelp} title={t('What can I say?')}>
      <div className={styles.sections}>
        <section>
          <h3 className={styles.sectionTitle}>{t('Anywhere')}</h3>
          <ul className={styles.lines}>
            {ANYWHERE.map(([say, does]) => (
              <li key={say} className={styles.line}>
                <span className={styles.say}>{t(say)}</span>
                <span className={styles.does}>{t(does)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className={styles.sectionTitle}>{t('Or just ask')}</h3>
          <div className={styles.chips}>
            {ask.map((question) => (
              <span key={question} className={styles.chip}>{t(question)}</span>
            ))}
          </div>
        </section>
        <p className={styles.note}>{t('Voice only talks with the assistant. It never opens pages or presses buttons for you.')}</p>
      </div>
    </Drawer>
  )
}
