import { useCallback, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useAskAssistant } from '../../hooks/useAskAssistant'
import { useVoiceAssistant } from '../Voice/useVoiceAssistant'
import { AssistantSessionContext } from './assistantSession'
import type { AssistantSession } from './assistantSession'

export function AssistantSessionProvider({ children }: { children: ReactNode }) {
  const listeners = useRef(new Set<() => void>())
  const notify = useCallback(() => {
    for (const listener of listeners.current) listener()
  }, [])
  const session = useAskAssistant(notify)
  useVoiceAssistant((question) => void session.ask(question), session.turns)
  const onAnswered = useCallback((listener: () => void) => {
    listeners.current.add(listener)
    return () => {
      listeners.current.delete(listener)
    }
  }, [])
  const value = useMemo<AssistantSession>(() => ({ ...session, onAnswered }), [session, onAnswered])
  return <AssistantSessionContext.Provider value={value}>{children}</AssistantSessionContext.Provider>
}
