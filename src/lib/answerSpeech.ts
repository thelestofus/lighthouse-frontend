import { prepareSpeech, speak, spokenText, stopSpeaking } from './speech'
import type { VoiceLang } from './voiceCommands'

const MAX_LENGTH = 600

function sentences(text: string, final: boolean): string[] {
  const result: string[] = []
  let rest = text
  while (rest) {
    const boundary = /[.!?…]["”’)]*(?=\s)/u.exec(rest)
    let end = boundary ? boundary.index + boundary[0].length : final ? rest.length : 0
    if (end > MAX_LENGTH || (!end && rest.length > MAX_LENGTH)) {
      end = rest.lastIndexOf(' ', MAX_LENGTH)
      if (end <= 0) end = MAX_LENGTH
    }
    if (!end) break
    const sentence = rest.slice(0, end).trim()
    if (sentence) result.push(sentence)
    rest = rest.slice(end).trimStart()
  }
  return result
}

export function answerSpeech(lang: VoiceLang, speaking: (text: string) => void, finished: () => void) {
  const controller = new AbortController()
  const { signal } = controller
  let queue: string[] = []
  let started = 0
  let playing = false
  let complete = false
  let prepared = ''

  const prefetch = () => {
    const next = queue[started]
    if (!next || next === prepared) return
    prepared = next
    prepareSpeech([next], lang, signal)
  }

  const play = async () => {
    if (playing) {
      prefetch()
      return
    }
    playing = true
    while (!signal.aborted && started < queue.length) {
      const current = queue[started++]
      speaking(current)
      const audio = speak(current, lang, signal)
      prefetch()
      await audio
    }
    playing = false
    if (complete && !signal.aborted) finished()
  }

  return {
    update(paragraphs: readonly string[], final: boolean) {
      if (signal.aborted || complete) return
      const text = spokenText(paragraphs, true)
      const trailingSpace = /\s$/.test(paragraphs.join('\n'))
      const next = sentences(text + (trailingSpace ? ' ' : ''), final)
      if (queue.slice(0, started).some((line, index) => line !== next[index])) {
        if (!final) return
        controller.abort()
        stopSpeaking()
        finished()
        return
      }
      queue = next
      complete = final
      void play()
    },
    cancel: () => controller.abort(),
  }
}
