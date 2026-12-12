import { useEffect, useRef } from 'react'
import type { AskTurn } from '../../hooks/useAskAssistant'
import { useVoice } from './voiceContext'

export function useVoiceAssistant(ask: ((question: string) => void) | null, turns: readonly AskTurn[]) {
  const voice = useVoice()
  const askRef = useRef(ask)
  const settled = useRef(new Set<number>())
  const registerAssistant = voice?.registerAssistant
  const assistantAnswered = voice?.assistantAnswered

  useEffect(() => {
    askRef.current = ask
  }, [ask])

  const enabled = ask !== null

  useEffect(() => {
    if (!registerAssistant || !enabled) return
    return registerAssistant({ ask: (question) => askRef.current?.(question) })
  }, [registerAssistant, enabled])

  useEffect(() => {
    if (!assistantAnswered || !enabled) return
    for (const turn of turns) {
      if (turn.status === 'asking' || settled.current.has(turn.id)) continue
      settled.current.add(turn.id)
      assistantAnswered(turn.status === 'answered' ? turn.reply.paragraphs : null)
    }
  }, [turns, assistantAnswered, enabled])
}
