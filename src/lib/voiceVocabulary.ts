import { normalizeSpeech } from './voiceCommands'

const VOICE_UI = '[data-voice-ui]'
const ID_PATTERN = /\b(?:REQ-[A-Z0-9]{6,12}|[A-Z]{1,6}-?\d{2,6})\b/g
const MAX_IDS = 8
const WAKE_TERMS = ['Lighthouse', 'Farol']

function openDialog(root: Document): HTMLElement | null {
  const dialogs = Array.from(root.querySelectorAll<HTMLElement>('[aria-modal="true"]')).filter((dialog) => !dialog.closest(VOICE_UI))
  return dialogs.at(-1) ?? null
}

export function screenVocabulary(root: Document): string {
  const container = openDialog(root) ?? root.querySelector('main')
  const text = container?.textContent ?? ''
  return Array.from(new Set(text.match(ID_PATTERN) ?? []))
    .slice(0, MAX_IDS)
    .join(', ')
}

export function echoesVocabulary(transcript: string, vocabulary: string): boolean {
  const known = new Set([...vocabulary.split(','), ...WAKE_TERMS].map((term) => normalizeSpeech(term)).filter((term) => term !== ''))
  const pieces = transcript.split(',').map((piece) => normalizeSpeech(piece)).filter((piece) => piece !== '')
  return pieces.length >= 2 && pieces.every((piece) => known.has(piece))
}
