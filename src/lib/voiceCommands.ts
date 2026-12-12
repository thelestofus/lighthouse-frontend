import type { Lang } from '../i18n/languages'

export type VoiceLang = 'en' | 'pt'

export function voiceLangOf(lang: Lang): VoiceLang | null {
  return lang === 'en' || lang === 'pt' ? lang : null
}

export type FixedCommand = 'stop' | 'help' | 'pause' | 'resume' | 'turnOff' | 'readAll'

type Phrasebook = Record<FixedCommand, readonly string[]>

const PHRASES: Record<VoiceLang, Phrasebook> = {
  en: {
    stop: ['stop', 'stop reading', 'be quiet', 'silence', 'quiet', 'cancel', 'never mind'],
    help: ['help', 'what can i say', 'voice help'],
    pause: ['pause voice', 'pause', 'stop listening'],
    resume: ['resume voice', 'resume', 'start listening'],
    turnOff: ['turn off voice', 'voice off', 'turn voice off', 'disable voice'],
    readAll: ['read all', 'read everything', 'read it all'],
  },
  pt: {
    stop: ['parar', 'para', 'pare', 'silencio', 'chega', 'cancelar', 'cancela'],
    help: ['ajuda', 'o que posso dizer', 'ajuda de voz'],
    pause: ['pausar voz', 'pausa', 'pausar', 'pausar a voz'],
    resume: ['retomar voz', 'retomar', 'retomar a voz', 'continuar voz'],
    turnOff: ['desligar voz', 'desligar a voz', 'desliga a voz', 'desativar voz'],
    readAll: ['ler tudo', 'le tudo', 'leia tudo'],
  },
}

const FILLERS: Record<VoiceLang, readonly string[]> = {
  en: ['please', 'lighthouse', 'farol', 'ok', 'okay', 'i mean', 'uh', 'um', 'hmm', 'can you', 'could you', 'would you', 'just', 'now'],
  pt: ['por favor', 'lighthouse', 'farol', 'ok', 'quer dizer', 'tipo', 'podes', 'pode', 'consegues', 'consegue', 'agora', 'ai'],
}

export function normalizeSpeech(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function stripFillers(text: string, lang: VoiceLang): string {
  let current = ` ${text} `
  for (const filler of FILLERS[lang]) current = current.replaceAll(` ${filler} `, ' ')
  return current.trim()
}

function fixedIn(raw: string, lang: VoiceLang): FixedCommand | null {
  const text = stripFillers(normalizeSpeech(raw), lang)
  if (text === '') return null
  const book = PHRASES[lang]
  return (Object.keys(book) as FixedCommand[]).find((command) => book[command].includes(text)) ?? null
}

const OTHER: Record<VoiceLang, VoiceLang> = { en: 'pt', pt: 'en' }

export function fixedCommandOf(raw: string, primary: VoiceLang): FixedCommand | null {
  return fixedIn(raw, primary) ?? fixedIn(raw, OTHER[primary])
}

export const ACKNOWLEDGEMENTS: Record<VoiceLang, readonly string[]> = {
  en: ['Okay, one moment.', 'Sure, on it.', 'Got it, give me a second.', 'Alright, let me see.'],
  pt: ['Ok, um momento.', 'Certo, deixa comigo.', 'Entendido, só um instante.', 'Tá bom, deixa eu ver.'],
}

export function acknowledgementFor(lang: VoiceLang, seed: number): string {
  const options = ACKNOWLEDGEMENTS[lang]
  return options[Math.abs(Math.floor(seed)) % options.length] ?? options[0] ?? ''
}

const GREETINGS = ['hey', 'hi', 'ok', 'okay', 'ola', 'oi', 'ei', 'e ai']
const WAKE_WORDS: readonly (readonly [string, VoiceLang])[] = [
  ['lighthouse', 'en'],
  ['light house', 'en'],
  ['lite house', 'en'],
  ['lighthouses', 'en'],
  ['light houses', 'en'],
  ['laithouse', 'en'],
  ['laite house', 'en'],
  ['farol', 'pt'],
  ['faroll', 'pt'],
  ['pharol', 'pt'],
]

function wakeOf(words: readonly string[]): { length: number; lang: VoiceLang } | null {
  for (const greeting of ['', ...GREETINGS]) {
    const greetingWords = greeting === '' ? [] : greeting.split(' ')
    if (greetingWords.some((word, index) => words[index] !== word)) continue
    for (const [wake, lang] of WAKE_WORDS) {
      const wakeWords = wake.split(' ')
      if (wakeWords.every((word, index) => words[greetingWords.length + index] === word)) return { length: greetingWords.length + wakeWords.length, lang }
    }
  }
  return null
}

export interface Addressed {
  text: string
  lang: VoiceLang
}

export function addressed(raw: string): Addressed | null {
  const tokens = raw.trim().split(/\s+/)
  const normalized = tokens.map((token) => normalizeSpeech(token)).filter((token) => token !== '')
  const wake = wakeOf(normalized.flatMap((token) => token.split(' ')))
  if (!wake) return null
  const consumed = wake.length
  let remaining = consumed
  let index = 0
  while (index < tokens.length && remaining > 0) {
    const words = normalizeSpeech(tokens[index] ?? '').split(' ').filter((word) => word !== '')
    remaining -= words.length
    index += 1
  }
  return { text: tokens.slice(index).join(' ').replace(/^[\s,.;:!?—–-]+/, '').trim(), lang: wake.lang }
}
