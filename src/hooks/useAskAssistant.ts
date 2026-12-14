import { useCallback, useEffect, useRef, useState } from 'react'
import { useVoice } from '../components/Voice/voiceContext'
import { draftPlayback } from '../lib/draftPlayback'
import { ApiError } from '../services/api'
import { askAssistant, cancelQuestion, type AskDraft } from '../services/ask'
import { getConversationTurns } from '../services/assistant-conversations'
import type { AskProgress, AskReply } from '../services/types/ask'
import { useSession } from '../session/useSession'
import { problemOf } from './useFinanceDecision'
import type { DecisionProblem } from './useFinanceDecision'
import { useSelectedScenario } from './useSelectedScenario'

export type AskProblem = DecisionProblem | { kind: 'unavailable' } | { kind: 'timeout' }

export interface AskActivityLog {
  steps: AskProgress[]
  durationMs: number | null
  startedAt: number | null
}

export type AskTurn = { id: number; question: string; activity: AskActivityLog } & (
  | { status: 'asking'; draft?: AskDraft }
  | { status: 'answered'; reply: AskReply; turnId?: string; stored?: boolean }
  | { status: 'failed'; problem: AskProblem }
)

const NO_ACTIVITY: AskActivityLog = { steps: [], durationMs: null, startedAt: null }

function freshActivity(at: number): AskActivityLog {
  return { steps: [], durationMs: null, startedAt: at }
}

export function askProblemOf(error: unknown): AskProblem {
  if (error instanceof ApiError && error.status === 504) return { kind: 'timeout' }
  if (error instanceof ApiError && error.status === 503) return { kind: 'unavailable' }
  return problemOf(error)
}

export function useAskAssistant(onAnswered: () => void) {
  const { current } = useSession()
  const { scenarioId } = useSelectedScenario()
  const askedScenarioId = current?.role === 'Training' ? scenarioId : null
  const [turns, setTurns] = useState<AskTurn[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [openFailed, setOpenFailed] = useState(false)
  const [opening, setOpening] = useState(false)
  const openRequest = useRef(0)
  const nextId = useRef(0)
  const currentId = useRef<string | null>(null)
  const voice = useVoice()
  const active = useRef<{ id: string; controller: AbortController; sent: boolean } | null>(null)
  const cancelling = useRef(Promise.resolve())
  const [cancelFailed, setCancelFailed] = useState(false)

  const abort = useCallback((notify = true) => {
    const request = active.current
    if (!request) return
    active.current = null
    request.controller.abort()
    if (!request.sent) return
    if (notify) setCancelFailed(false)
    cancelling.current = cancelQuestion(request.id).catch(() => {
      if (notify) setCancelFailed(true)
    })
  }, [])

  useEffect(() => () => {
    abort(false)
    openRequest.current += 1
  }, [abort])

  const cancel = () => {
    voice?.interrupt()
    if (!active.current) return
    abort()
    setTurns((current) => current.filter((turn) => turn.status !== 'asking'))
  }

  const update = (id: number, change: (turn: AskTurn) => AskTurn) => setTurns((current) => current.map((candidate) => (candidate.id === id ? change(candidate) : candidate)))
  const settle = (turn: AskTurn) => update(turn.id, () => turn)

  const remember = (id: string | null) => {
    currentId.current = id
    setConversationId(id)
  }

  const run = async (id: number, question: string, startedAt: number, spoken = false) => {
    const request = { id: crypto.randomUUID(), controller: new AbortController(), sent: false }
    active.current = request
    const { signal } = request.controller
    const steps: AskProgress[] = []
    const playback = draftPlayback((draft) => {
      update(id, (turn) => turn.status === 'asking' ? { ...turn, draft } : turn)
    })
    signal.addEventListener('abort', playback.stop, { once: true })
    const finished = (): AskActivityLog => ({ steps: [...steps], durationMs: performance.now() - startedAt, startedAt })
    const progress = (step: AskProgress) => {
      if (signal.aborted) return
      steps.push(step)
      update(id, (turn) => ({ ...turn, activity: { steps: [...steps], durationMs: null, startedAt } }))
    }
    try {
      await cancelling.current
      if (signal.aborted) return
      request.sent = true
      const asked = await askAssistant(question, currentId.current, progress, askedScenarioId, {
        id: request.id, signal, onDraft: playback.push,
        onSpeech: spoken ? (text) => {
          if (!signal.aborted) voice?.assistantDraft([text])
        } : undefined,
      })
      if (signal.aborted) return
      setCancelFailed(false)
      remember(asked.conversationId)
      settle({ id, question, activity: finished(), status: 'answered', reply: asked.reply, ...(asked.turnId ? { turnId: asked.turnId } : {}) })
      if (spoken) voice?.assistantAnswered(asked.reply.paragraphs, asked.reply.speech)
      onAnswered()
    } catch (error) {
      if (signal.aborted) return
      settle({ id, question, activity: finished(), status: 'failed', problem: askProblemOf(error) })
      if (spoken) voice?.assistantAnswered(null)
    } finally {
      signal.removeEventListener('abort', playback.stop)
      playback.stop()
      if (active.current === request) active.current = null
    }
  }

  const ask = async (text: string, spoken = false) => {
    const question = text.trim()
    if (question === '') return
    if (!spoken) voice?.interrupt()
    abort()
    openRequest.current += 1
    setOpening(false)
    const id = ++nextId.current
    const at = performance.now()
    setTurns((current) => [...current.filter((turn) => turn.status !== 'asking'), { id, question, activity: freshActivity(at), status: 'asking' }])
    await run(id, question, at, spoken)
  }

  const retry = async (turn: AskTurn) => {
    cancel()
    const at = performance.now()
    settle({ id: turn.id, question: turn.question, activity: freshActivity(at), status: 'asking' })
    await run(turn.id, turn.question, at)
  }

  const startNew = () => {
    cancel()
    openRequest.current += 1
    setOpening(false)
    setOpenFailed(false)
    setTurns([])
    remember(null)
  }

  const open = async (id: string) => {
    cancel()
    const request = ++openRequest.current
    setOpening(true)
    setOpenFailed(false)
    try {
      const loaded = await getConversationTurns(id)
      if (request !== openRequest.current) return
      setTurns(loaded.map((turn) => ({ id: ++nextId.current, question: turn.question, activity: NO_ACTIVITY, status: 'answered', reply: turn.reply, stored: true, ...(turn.id ? { turnId: turn.id } : {}) })))
      remember(id)
    } catch {
      if (request === openRequest.current) setOpenFailed(true)
    } finally {
      if (request === openRequest.current) setOpening(false)
    }
  }

  return { turns, conversationId, openFailed, opening, ask, retry, startNew, open, cancel, cancelFailed }
}
