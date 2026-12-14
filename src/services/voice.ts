import { apiFetch, apiJson } from './api'
import type { VoiceLang } from '../lib/voiceCommands'

const TRANSCRIPTIONS_PATH = '/api/learning/voice/transcriptions'
const TRANSCRIPTION_TIMEOUT_MS = 20_000

interface ApiTranscription {
  text: string
}

function fileNameOf(audio: Blob): string {
  if (audio.type.includes('ogg')) return 'utterance.ogg'
  if (audio.type.includes('mp4')) return 'utterance.mp4'
  return 'utterance.webm'
}

export async function transcribe(audio: Blob, language: VoiceLang | 'auto', vocabulary: string, signal?: AbortSignal): Promise<string> {
  const form = new FormData()
  form.append('audio', audio, fileNameOf(audio))
  form.append('language', language)
  if (vocabulary !== '') form.append('vocabulary', vocabulary)
  const result = await apiJson<ApiTranscription>(TRANSCRIPTIONS_PATH, { method: 'POST', body: form, signal, timeoutMs: TRANSCRIPTION_TIMEOUT_MS })
  return typeof result.text === 'string' ? result.text.trim() : ''
}

const SPEECH_PATH = '/api/learning/voice/speech'
const SPEECH_TIMEOUT_MS = 15_000

export async function synthesize(text: string, language: VoiceLang, signal?: AbortSignal): Promise<Blob> {
  const response = await apiFetch(SPEECH_PATH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, language }),
    signal,
    timeoutMs: SPEECH_TIMEOUT_MS,
  })
  return response.blob()
}
