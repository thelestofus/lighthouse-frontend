import { createContext, useContext } from 'react'

export type VoicePhase =
  | 'starting'
  | 'ready'
  | 'awake'
  | 'listening'
  | 'transcribing'
  | 'heard'
  | 'asking'
  | 'speaking'
  | 'missed'
  | 'paused'
  | 'blocked'
  | 'denied'
  | 'unsupported'
  | 'unavailable'
  | 'language'

export interface VoiceStatus {
  phase: VoicePhase
  label: string
  text: string
}

export interface AssistantBridge {
  ask: (question: string) => void
}

export interface Voice {
  enabled: boolean
  status: VoiceStatus
  hearing: boolean
  talking: boolean
  talk: () => void
  helpOpen: boolean
  setupOpen: boolean
  openSetup: () => void
  closeSetup: () => void
  enable: () => void
  disable: () => void
  closeHelp: () => void
  openHelp: () => void
  registerAssistant: (bridge: AssistantBridge) => () => void
  assistantAnswered: (paragraphs: readonly string[] | null) => void
}

export const VoiceContext = createContext<Voice | null>(null)

export function useVoice(): Voice | null {
  return useContext(VoiceContext)
}
