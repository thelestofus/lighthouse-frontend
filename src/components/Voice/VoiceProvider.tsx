import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ASSISTANT } from '../../app/paths'
import { useVoiceCapture } from '../../hooks/useVoiceCapture'
import type { Utterance } from '../../hooks/useVoiceCapture'
import { useI18n } from '../../i18n/useI18n'
import { answerSpeech } from '../../lib/answerSpeech'
import { prepareSpeech, speak, stopSpeaking } from '../../lib/speech'
import { ACKNOWLEDGEMENTS, acknowledgementFor, addressed, fixedCommandOf, voiceLangOf } from '../../lib/voiceCommands'
import type { FixedCommand, VoiceLang } from '../../lib/voiceCommands'
import { echoesVocabulary, screenVocabulary } from '../../lib/voiceVocabulary'
import { ApiError } from '../../services/api'
import type { Role } from '../../services/session'
import { transcribe } from '../../services/voice'
import { VoiceContext } from './voiceContext'
import type { AssistantBridge, Voice, VoicePhase, VoiceStatus } from './voiceContext'
import { statusOf } from './voiceStatus'

export type VoiceRole = Exclude<Role, 'Admin'>

const STORAGE_KEY = 'lighthouse.voice'

function usePageVisible() {
  const [visible, setVisible] = useState(() => document.visibilityState === 'visible')
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return visible
}

const MAX_TALK_MS = 60_000

function storedEnabled(): boolean {
  return window.localStorage.getItem(STORAGE_KEY) === 'on'
}

export function VoiceProvider({ role, children }: { role: VoiceRole; children: ReactNode }) {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const voiceLang = voiceLangOf(lang)
  const [enabled, setEnabled] = useState(storedEnabled)
  const [setupOpen, setSetupOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [talking, setTalking] = useState(false)
  const talkingRef = useRef(false)
  const [status, setStatus] = useState<VoiceStatus>(() => statusOf(t, 'starting'))
  const bridge = useRef<AssistantBridge | null>(null)
  const paused = useRef(false)
  const awaitingAnswer = useRef(false)
  const narration = useRef<ReturnType<typeof answerSpeech> | null>(null)
  const lastAnswer = useRef<readonly string[]>([])
  const revision = useRef(0)
  const transcription = useRef<AbortController | null>(null)
  const talkTimer = useRef(0)
  const stopTalking = useRef<() => void>(() => undefined)

  const show = useCallback(
    (phase: VoicePhase, detail = '') => {
      const idle = phase === 'listening'
      setStatus(statusOf(t, idle ? (talkingRef.current ? 'awake' : 'ready') : phase, detail))
    },
    [t],
  )

  const silence = useCallback(() => {
    revision.current += 1
    awaitingAnswer.current = false
    narration.current?.cancel()
    narration.current = null
    transcription.current?.abort()
    transcription.current = null
    window.clearTimeout(talkTimer.current)
    stopSpeaking()
  }, [])

  useEffect(() => silence, [silence])

  const say = useCallback(
    async (phase: VoicePhase, text: string, detail = text) => {
      if (talkingRef.current) return
      const started = ++revision.current
      show(phase, detail)
      if (voiceLang) await speak(text, voiceLang)
      if ((phase === 'speaking' || phase === 'heard') && started === revision.current) show('listening')
    },
    [show, voiceLang],
  )

  const askAssistant = (question: string) => {
    silence()
    awaitingAnswer.current = true
    if (voiceLang) void say('asking', acknowledgementFor(voiceLang, Date.now()), question)
    else show('asking', question)
    if (bridge.current) bridge.current.ask(question)
    else navigate(ASSISTANT[role], { state: { question, spoken: true } })
  }

  const runFixed = (command: FixedCommand) => {
    if (paused.current && command !== 'resume' && command !== 'turnOff') return
    const actions: Record<FixedCommand, () => void> = {
      stop,
      help: () => setHelpOpen(true),
      pause: () => {
        paused.current = true
        silence()
        show('paused')
      },
      resume: () => {
        paused.current = false
        show('listening')
      },
      turnOff: () => disable(),
      readAll: () => {
        silence()
        narrate(lastAnswer.current, true, true)
      },
    }
    actions[command]()
  }

  const handleText = (text: string, language: VoiceLang) => {
    const command = fixedCommandOf(text, language)
    if (command) runFixed(command)
    else if (!paused.current) askAssistant(text)
  }

  const route = (text: string, language: VoiceLang) => {
    const call = addressed(text)
    if (call === '') void say('heard', t('Yes?'))
    else handleText(call ?? text, language)
  }

  const handleUtterance = async (utterance: Utterance) => {
    if (!voiceLang) return
    transcription.current?.abort()
    const controller = new AbortController()
    transcription.current = controller
    const shown = !paused.current
    if (shown) show('transcribing')
    try {
      const vocabulary = screenVocabulary(document)
      const text = await transcribe(utterance.audio, 'auto', vocabulary, controller.signal)
      if (controller.signal.aborted) return
      if (text !== '' && !echoesVocabulary(text, vocabulary)) route(text, voiceLang)
      else if (shown) show('listening')
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 429) show('unavailable', t('Too many requests. Try again in {0} seconds.', error.retryAfterSeconds ?? 60))
      else if (error instanceof ApiError && error.status === 400) show('missed')
      else show('unavailable')
    } finally {
      if (transcription.current === controller) transcription.current = null
    }
  }

  const visible = usePageVisible()
  const capture = useVoiceCapture({ active: enabled && visible && talking && voiceLang !== null && !setupOpen, onUtterance: handleUtterance })
  const { flush, discard } = capture

  const interrupt = useCallback(() => {
    if (!enabled) return
    silence()
    discard?.()
    talkingRef.current = false
    setTalking(false)
    if (enabled && voiceLang) show(paused.current ? 'paused' : 'listening')
  }, [silence, discard, enabled, voiceLang, show])

  const stop = useCallback(() => {
    if (bridge.current?.cancel) bridge.current.cancel()
    else interrupt()
  }, [interrupt])

  const changeTalking = useCallback(
    (next: boolean) => {
      if (next) stop()
      talkingRef.current = next
      setTalking(next)
      window.clearTimeout(talkTimer.current)
      if (next) {
        talkTimer.current = window.setTimeout(() => stopTalking.current(), MAX_TALK_MS)
      }
      show('listening')
    },
    [show, stop],
  )

  useEffect(() => {
    stopTalking.current = () => {
      flush()
      changeTalking(false)
    }
  }, [flush, changeTalking])

  useEffect(() => {
    if (talking && !visible) changeTalking(false)
  }, [talking, visible, changeTalking])

  useEffect(() => {
    if (enabled && voiceLang && capture.status === 'live') prepareSpeech(ACKNOWLEDGEMENTS[voiceLang], voiceLang)
  }, [enabled, voiceLang, capture.status])

  const disable = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY)
    interrupt()
    setHelpOpen(false)
    setEnabled(false)
  }, [interrupt])

  const showRef = useRef(show)

  useEffect(() => {
    showRef.current = show
  }, [show])

  useEffect(() => {
    if (!enabled) return
    const update = showRef.current
    if (!voiceLang) update('language')
    else if (capture.status === 'starting') update('starting')
    else if (capture.status === 'live') update(paused.current ? 'paused' : 'listening')
    else if (capture.status === 'idle' && !transcription.current && !awaitingAnswer.current) update('listening')
    else if (capture.status === 'blocked' || capture.status === 'denied' || capture.status === 'unsupported') update(capture.status)
  }, [enabled, voiceLang, capture.status])

  useEffect(() => {
    if (capture.status !== 'blocked') return
    const resume = () => capture.unblock()
    window.addEventListener('pointerdown', resume, { once: true })
    return () => window.removeEventListener('pointerdown', resume)
  }, [capture])

  const narrate = useCallback((paragraphs: readonly string[], final: boolean, readAll = false) => {
    if (!voiceLang || talkingRef.current || paused.current) return
    narration.current ??= answerSpeech(voiceLang, (text) => show('speaking', text), () => {
      narration.current = null
      show('listening')
    })
    narration.current.update(paragraphs, final, readAll)
  }, [show, voiceLang])

  const value = useMemo<Voice>(
    () => ({
      enabled,
      status,
      hearing: capture.hearing,
      talking,
      busy: enabled && (talking || ['transcribing', 'asking', 'speaking', 'heard'].includes(status.phase)),
      interrupt,
      stop,
      talk: () => {
        if (talkingRef.current) stopTalking.current()
        else changeTalking(true)
      },
      helpOpen,
      setupOpen,
      openSetup: () => setSetupOpen(true),
      closeSetup: () => setSetupOpen(false),
      enable: () => {
        window.localStorage.setItem(STORAGE_KEY, 'on')
        paused.current = false
        setSetupOpen(false)
        setEnabled(true)
      },
      disable,
      openHelp: () => setHelpOpen(true),
      closeHelp: () => setHelpOpen(false),
      registerAssistant: (next) => {
        bridge.current = next
        return () => {
          if (bridge.current === next) bridge.current = null
        }
      },
      assistantDraft: (paragraphs) => {
        if (enabled && awaitingAnswer.current) narrate(paragraphs, false)
      },
      assistantAnswered: (paragraphs, speech) => {
        if (!enabled || !awaitingAnswer.current) return
        awaitingAnswer.current = false
        if (paragraphs === null) {
          silence()
          void say('missed', t('I couldn’t finish the answer. Check any requested changes before trying again.'))
          return
        }
        lastAnswer.current = paragraphs
        narrate(speech ? [speech] : paragraphs, true)
      },
    }),
    [enabled, status, capture.hearing, talking, changeTalking, interrupt, stop, helpOpen, setupOpen, disable, say, narrate, silence, t],
  )

  return <VoiceContext.Provider value={value}>{children}</VoiceContext.Provider>
}
