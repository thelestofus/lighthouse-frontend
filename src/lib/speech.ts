import { synthesize } from '../services/voice'
import type { VoiceLang } from './voiceCommands'

const VOICE_LANG: Record<VoiceLang, readonly string[]> = {
  en: ['en-GB', 'en-US', 'en'],
  pt: ['pt-BR', 'pt-PT', 'pt'],
}

const MARKDOWN = /[*_`#>|]/g
const TABLE_LINE = /^\s*\|/
const MAX_SPOKEN_CHARS = 600
const CACHE_LIMIT = 24

const cache = new Map<string, { audio: Promise<Blob>; signal?: AbortSignal }>()
let current: { audio: HTMLAudioElement; done: () => void } | null = null
let generation = 0

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function voiceFor(lang: VoiceLang): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()
  for (const code of VOICE_LANG[lang]) {
    const found = voices.find((voice) => voice.lang.toLowerCase().startsWith(code.toLowerCase()))
    if (found) return found
  }
  return null
}

function speakInBrowser(text: string, lang: VoiceLang): Promise<void> {
  if (!speechSupported()) return Promise.resolve()
  const synthesis = window.speechSynthesis
  synthesis.cancel()
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = VOICE_LANG[lang][0]
    const voice = voiceFor(lang)
    if (voice) utterance.voice = voice
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    synthesis.speak(utterance)
  })
}

function audioFor(text: string, lang: VoiceLang, signal?: AbortSignal): Promise<Blob> {
  const key = `${lang}:${text}`
  const cached = cache.get(key)
  if (cached && !cached.signal?.aborted) return cached.audio
  const request = synthesize(text, lang, signal)
  request.catch(() => {
    if (cache.get(key)?.audio === request) cache.delete(key)
  })
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value ?? '')
  cache.set(key, { audio: request, signal })
  return request
}

function play(blob: Blob): Promise<void> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    const done = () => {
      URL.revokeObjectURL(url)
      if (current?.audio === audio) current = null
      resolve()
    }
    current = { audio, done }
    audio.onended = done
    audio.onerror = done
    audio.play().catch(done)
  })
}

export function prepareSpeech(texts: readonly string[], lang: VoiceLang, signal?: AbortSignal): void {
  for (const text of texts) void audioFor(text, lang, signal).catch(() => undefined)
}

export async function speak(text: string, lang: VoiceLang, signal?: AbortSignal): Promise<void> {
  const spoken = text.trim().slice(0, MAX_SPOKEN_CHARS)
  if (spoken === '' || signal?.aborted) return
  stopSpeaking()
  const turn = generation
  let blob: Blob
  try {
    blob = await audioFor(spoken, lang, signal)
  } catch {
    if (turn === generation && !signal?.aborted) await speakInBrowser(spoken, lang)
    return
  }
  if (turn === generation && !signal?.aborted) await play(blob)
}

export function stopSpeaking(): void {
  generation += 1
  if (current) {
    current.audio.pause()
    current.done()
  }
  if (speechSupported()) window.speechSynthesis.cancel()
}

export function spokenText(paragraphs: readonly string[], readAll: boolean): string {
  return paragraphs.flatMap((paragraph) => paragraph.split('\n')).map((line) => {
    if (TABLE_LINE.test(line)) {
      if (!readAll || /^[\s|:-]+$/.test(line)) return ''
      line = line.split('|').map((cell) => cell.trim()).filter(Boolean).join(', ') + '.'
    }
    if (!readAll && /^\s*#{1,6}\s/.test(line)) return ''
    return line
      .replace(/\[\[(?:chart|requests):[^\]]*\]\]/gi, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/^\s*[-+*]\s+/, '')
      .replace(MARKDOWN, '').trim()
  }).filter(Boolean).join(' ')
}
