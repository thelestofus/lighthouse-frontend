import { describe, expect, it } from 'vitest'
import { addressed, fixedCommandOf, normalizeSpeech, voiceLangOf } from './voiceCommands'

describe('fixedCommandOf', () => {
  it('recognises voice controls in English and Portuguese, ignoring punctuation, accents and fillers', () => {
    expect(fixedCommandOf('Stop, please!', 'en')).toBe('stop')
    expect(fixedCommandOf('Cancela.', 'pt')).toBe('stop')
    expect(fixedCommandOf('O que posso dizer?', 'pt')).toBe('help')
    expect(fixedCommandOf('Retomar voz', 'pt')).toBe('resume')
    expect(fixedCommandOf('Read all', 'en')).toBe('readAll')
  })

  it('understands Portuguese on an English screen and the other way round', () => {
    expect(fixedCommandOf('Desligar voz', 'en')).toBe('turnOff')
    expect(fixedCommandOf('Stop reading', 'pt')).toBe('stop')
  })

  it('leaves questions, page names and former navigation commands to the assistant', () => {
    expect(fixedCommandOf('Who in my team is overdue?', 'en')).toBeNull()
    expect(fixedCommandOf('Go to requests', 'en')).toBeNull()
    expect(fixedCommandOf('Vai pros pedidos', 'pt')).toBeNull()
    expect(fixedCommandOf('Show numbers', 'en')).toBeNull()
    expect(fixedCommandOf('Confirmar', 'pt')).toBeNull()
    expect(fixedCommandOf('Não', 'pt')).toBeNull()
    expect(fixedCommandOf('Voltar', 'pt')).toBeNull()
    expect(fixedCommandOf('Scroll down', 'en')).toBeNull()
    expect(fixedCommandOf('Obrigado.', 'pt')).toBeNull()
  })

  it('ignores empty speech', () => {
    expect(fixedCommandOf(' ... ', 'en')).toBeNull()
    expect(fixedCommandOf('Por favor.', 'pt')).toBeNull()
  })
})

describe('helpers', () => {
  it('normalises speech and maps interface languages to voice languages', () => {
    expect(normalizeSpeech('  Ação: R-088!  ')).toBe('acao r 088')
    expect(voiceLangOf('pt')).toBe('pt')
    expect(voiceLangOf('fr')).toBeNull()
  })
})

describe('addressed', () => {
  it('keeps what comes after the wake word', () => {
    expect(addressed('Rocky, open approvals.')).toBe('open approvals.')
    expect(addressed('Hey Rocky open my team')).toBe('open my team')
    expect(addressed('Rocky, abre aprovações.')).toBe('abre aprovações.')
    expect(addressed('Olá, Roque: quem tem formações em atraso?')).toBe('quem tem formações em atraso?')
    expect(addressed('Rocky.')).toBe('')
  })

  it('ignores speech that is not addressed to Rocky', () => {
    expect(addressed('Abre aprovações, Rocky')).toBeNull()
    expect(addressed('Lighthouse, open approvals.')).toBeNull()
    expect(addressed('Farol, abre aprovações.')).toBeNull()
    expect(addressed('Vamos almoçar?')).toBeNull()
    expect(addressed('')).toBeNull()
  })
})
