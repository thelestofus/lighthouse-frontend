import type { I18n } from '../../i18n/context'
import type { VoicePhase, VoiceStatus } from './voiceContext'

type Translate = I18n['t']

export function statusOf(t: Translate, phase: VoicePhase, detail = ''): VoiceStatus {
  switch (phase) {
    case 'starting':
      return { phase, label: t('Starting the microphone'), text: '' }
    case 'ready':
      return { phase, label: t('Press the mic to talk'), text: detail || t('Then ask Lighthouse anything, in English or Portuguese.') }
    case 'awake':
      return { phase, label: t('I’m listening'), text: detail || t('Press the mic again when you finish.') }
    case 'listening':
      return { phase, label: t('Listening'), text: detail || t('Press the mic again when you finish.') }
    case 'transcribing':
      return { phase, label: t('Transcribing'), text: detail }
    case 'heard':
      return { phase, label: t('Heard'), text: detail }
    case 'asking':
      return { phase, label: t('Asking Lighthouse'), text: detail }
    case 'speaking':
      return { phase, label: t('Reading the answer'), text: detail }
    case 'missed':
      return { phase, label: t('I didn’t catch that'), text: detail || t('Press the mic and try again.') }
    case 'paused':
      return { phase, label: t('Voice paused'), text: t('Lighthouse only reacts to “resume voice”.') }
    case 'blocked':
      return { phase, label: t('Click anywhere to start listening'), text: t('The browser needs one click before it can use the microphone.') }
    case 'denied':
      return { phase, label: t('Microphone blocked'), text: t('Allow the microphone in the browser settings to use voice mode.') }
    case 'unsupported':
      return { phase, label: t('Voice mode is not supported in this browser'), text: t('Use a recent version of Chrome, Edge or Safari.') }
    case 'unavailable':
      return { phase, label: t('Voice is not available right now'), text: detail || t('Nothing was changed. Try again in a moment.') }
    case 'language':
      return { phase, label: t('Voice mode works in English and Portuguese'), text: t('Switch the language to use it.') }
  }
}
