import { useEffect } from 'react'
import type { useAskAssistant } from '../../hooks/useAskAssistant'
import { useVoice } from './voiceContext'

export function useVoiceAssistant(session: ReturnType<typeof useAskAssistant> | null) {
  const voice = useVoice()
  useEffect(() => {
    if (!session) return
    const unregister = voice?.registerAssistant({ ask: (question) => void session.ask(question, true), cancel: session.cancel })
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[aria-modal="true"]')) return
      if (session.turns.some((turn) => turn.status === 'asking') || voice?.busy) session.cancel()
    }
    window.addEventListener('keydown', escape)
    return () => {
      unregister?.()
      window.removeEventListener('keydown', escape)
    }
  }, [session, voice])
}
