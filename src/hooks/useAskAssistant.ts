import { useRef, useState } from 'react'
import { ApiError } from '../services/api'
import { askAssistant } from '../services/ask'
import type { AskReply } from '../services/types/ask'
import { problemOf } from './useFinanceDecision'
import type { DecisionProblem } from './useFinanceDecision'

export type AskProblem = DecisionProblem | { kind: 'unavailable' } | { kind: 'timeout' }

export type AskTurn =
  | { question: string; status: 'asking' }
  | { question: string; status: 'answered'; reply: AskReply }
  | { question: string; status: 'failed'; problem: AskProblem }

export function askProblemOf(error: unknown): AskProblem {
  if (error instanceof ApiError && error.status === 504) return { kind: 'timeout' }
  if (error instanceof ApiError && error.status === 503) return { kind: 'unavailable' }
  return problemOf(error)
}

export function useAskAssistant() {
  const [turn, setTurn] = useState<AskTurn | null>(null)
  const latest = useRef(0)

  const ask = async (text: string) => {
    const question = text.trim()
    if (question === '') return
    const id = ++latest.current
    setTurn({ question, status: 'asking' })
    try {
      const reply = await askAssistant(question)
      if (id === latest.current) setTurn({ question, status: 'answered', reply })
    } catch (error) {
      if (id === latest.current) setTurn({ question, status: 'failed', problem: askProblemOf(error) })
    }
  }

  return { turn, ask }
}
