import { createContext, useContext } from 'react'
import type { useAskAssistant } from '../../hooks/useAskAssistant'

export type AssistantSession = ReturnType<typeof useAskAssistant> & {
  onAnswered: (listener: () => void) => () => void
}

export const AssistantSessionContext = createContext<AssistantSession | null>(null)

export function useAssistantSession(): AssistantSession | null {
  return useContext(AssistantSessionContext)
}
