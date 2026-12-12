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

const cache = new Map<string, Promise<Blob>>()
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

function audioFor(text: string, lang: VoiceLang): Promise<Blob> {
  const key = `${lang}:${text}`
  const cached = cache.get(key)
  if (cached) return cached
  const request = synthesize(text, lang)
  request.catch(() => cache.delete(key))
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value ?? '')
  cache.set(key, request)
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

export function prepareSpeech(texts: readonly string[], lang: VoiceLang): void {
  for (const text of texts) void audioFor(text, lang).catch(() => undefined)
}

export async function speak(text: string, lang: VoiceLang): Promise<void> {
  const spoken = text.trim().slice(0, MAX_SPOKEN_CHARS)
  if (spoken === '') return
  stopSpeaking()
  const turn = generation
  let blob: Blob
  try {
    blob = await audioFor(spoken, lang)
  } catch {
    if (turn === generation) await speakInBrowser(spoken, lang)
    return
  }
  if (turn === generation) await play(blob)
}

export function stopSpeaking(): void {
  generation += 1
  if (current) {
    current.audio.pause()
    current.done()
  }
  if (speechSupported()) window.speechSynthesis.cancel()
}

export function spokenText(paragraphs: readonly string[], all: boolean): string {
  const lines = paragraphs.filter((line) => !TABLE_LINE.test(line)).map((line) => line.replace(MARKDOWN, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim()).filter((line) => line !== '')
  return all ? lines.join(' ') : (lines[0] ?? '')
}
