import { useRef, useState } from 'react'
import { ApiError } from '../services/api'
import { askAssistant } from '../services/ask'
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
}

export type AskTurn = { id: number; question: string; activity: AskActivityLog } & (
  | { status: 'asking' }
  | { status: 'answered'; reply: AskReply; turnId?: string; stored?: boolean }
  | { status: 'failed'; problem: AskProblem }
)

const NO_ACTIVITY: AskActivityLog = { steps: [], durationMs: null }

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
  const generation = useRef(0)

  const update = (id: number, change: (turn: AskTurn) => AskTurn) => setTurns((current) => current.map((candidate) => (candidate.id === id ? change(candidate) : candidate)))
  const settle = (turn: AskTurn) => update(turn.id, () => turn)

  const remember = (id: string | null) => {
    currentId.current = id
    setConversationId(id)
  }

  const run = async (id: number, question: string) => {
    const started = generation.current
    const startedAt = performance.now()
    const steps: AskProgress[] = []
    const finished = (): AskActivityLog => ({ steps: [...steps], durationMs: performance.now() - startedAt })
    const progress = (step: AskProgress) => {
      if (started !== generation.current) return
      steps.push(step)
      update(id, (turn) => ({ ...turn, activity: { steps: [...steps], durationMs: null } }))
    }
    try {
      const asked = await askAssistant(question, currentId.current, progress, askedScenarioId)
      if (started !== generation.current) return
      remember(asked.conversationId)
      settle({ id, question, activity: finished(), status: 'answered', reply: asked.reply, ...(asked.turnId ? { turnId: asked.turnId } : {}) })
      onAnswered()
    } catch (error) {
      if (started === generation.current) settle({ id, question, activity: finished(), status: 'failed', problem: askProblemOf(error) })
    }
  }

  const ask = async (text: string) => {
    const question = text.trim()
    if (question === '') return
    const id = ++nextId.current
    setTurns((current) => [...current, { id, question, activity: NO_ACTIVITY, status: 'asking' }])
    await run(id, question)
  }

  const retry = async (turn: AskTurn) => {
    settle({ id: turn.id, question: turn.question, activity: NO_ACTIVITY, status: 'asking' })
    await run(turn.id, turn.question)
  }

  const startNew = () => {
    generation.current += 1
    openRequest.current += 1
    setOpening(false)
    setOpenFailed(false)
    setTurns([])
    remember(null)
  }

  const open = async (id: string) => {
    const request = ++openRequest.current
    setOpening(true)
    setOpenFailed(false)
    try {
      const loaded = await getConversationTurns(id)
      if (request !== openRequest.current) return
      generation.current += 1
      setTurns(loaded.map((turn) => ({ id: ++nextId.current, question: turn.question, activity: NO_ACTIVITY, status: 'answered', reply: turn.reply, stored: true, ...(turn.id ? { turnId: turn.id } : {}) })))
      remember(id)
    } catch {
      if (request === openRequest.current) setOpenFailed(true)
    } finally {
      if (request === openRequest.current) setOpening(false)
    }
  }

  return { turns, conversationId, openFailed, opening, ask, retry, startNew, open }
}
