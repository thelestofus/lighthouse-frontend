import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACKNOWLEDGEMENTS } from '../../lib/voiceCommands'
import { renderWithProviders } from '../../test/render'
import { AssistantSessionProvider } from '../Assistant/AssistantSessionProvider'
import { VoiceBar } from './VoiceBar'
import { useVoice } from './voiceContext'
import { VoiceProvider } from './VoiceProvider'

const questions = vi.hoisted(() => ({ askAssistant: vi.fn(), cancelQuestion: vi.fn().mockResolvedValue(undefined) }))
vi.mock('../../services/ask', () => questions)

const capture = vi.hoisted(() => ({ onUtterance: (utterance: { audio: Blob }): void => void utterance, active: [] as boolean[] }))
const transcripts = vi.hoisted(() => ({ queue: [] as string[] }))
const spoken = vi.hoisted(() => ({ lines: [] as string[], stop: vi.fn() }))

vi.mock('../../hooks/useVoiceCapture', () => ({
  useVoiceCapture: ({ onUtterance, active }: { onUtterance: (utterance: { audio: Blob }) => void; active: boolean }) => {
    capture.onUtterance = onUtterance
    capture.active.push(active)
    return { status: active ? 'live' : 'idle', hearing: false, unblock: () => undefined, flush: () => undefined }
  },
}))

vi.mock('../../services/voice', () => ({
  transcribe: () => Promise.resolve(transcripts.queue.shift() ?? ''),
}))

vi.mock('../../lib/speech', () => ({
  speak: (text: string) => {
    spoken.lines.push(text)
    return Promise.resolve()
  },
  prepareSpeech: () => undefined,
  stopSpeaking: spoken.stop,
  spokenText: (paragraphs: readonly string[]) => paragraphs[0] ?? '',
}))

function Bar() {
  const voice = useVoice()
  return voice ? <VoiceBar voice={voice} /> : null
}

async function utter(text: string) {
  transcripts.queue.push(text)
  await act(async () => {
    capture.onUtterance({ audio: new Blob(['audio'], { type: 'audio/webm' }) })
    await Promise.resolve()
  })
}

function assistantSpy(asked: (question: string) => void) {
  return function Assistant() {
    const voice = useVoice()
    useEffect(() => voice?.registerAssistant({ ask: asked }), [voice])
    return null
  }
}

beforeEach(() => {
  window.localStorage.setItem('lighthouse.voice', 'on')
  vi.spyOn(performance, 'now').mockReturnValue(100_000)
})

afterEach(() => {
  window.localStorage.removeItem('lighthouse.voice')
  transcripts.queue.length = 0
  spoken.lines.length = 0
  capture.active.length = 0
  vi.restoreAllMocks()
})

describe('VoiceProvider', () => {
  it('speaks the streamed briefing once and keeps the full reply for a local read-all command', async () => {
    let resolve!: (value: unknown) => void
    questions.askAssistant.mockImplementationOnce(() => new Promise((done) => { resolve = done }))
    await renderWithProviders(
      <VoiceProvider role="Training"><AssistantSessionProvider><Bar /></AssistantSessionProvider></VoiceProvider>,
      { role: 'Training', lang: 'pt' },
    )
    await utter('Como foi a sincronização?')
    const request = questions.askAssistant.mock.calls.at(-1)?.[4]
    await act(async () => request.onSpeech('Uma exceção. '))
    expect(spoken.lines.at(-1)).toBe('Uma exceção.')
    await act(async () => resolve({ conversationId: 'c1', reply: { paragraphs: ['Resumo. Detalhe. Fim. Última linha.'], speech: 'Uma exceção.' } }))
    expect(spoken.lines.filter((line) => line === 'Uma exceção.')).toHaveLength(1)
    expect(spoken.lines).not.toContain('Detalhe.')
    const calls = questions.askAssistant.mock.calls.length
    await utter('Rocky, leia tudo')
    expect(questions.askAssistant).toHaveBeenCalledTimes(calls)
    expect(spoken.lines.slice(-4)).toEqual(['Resumo.', 'Detalhe.', 'Fim.', 'Última linha.'])
  })

  it('sends what was said to the assistant and never opens or presses anything on the screen', async () => {
    const asked = vi.fn()
    const opened = vi.fn()
    const approve = vi.fn()
    const Assistant = assistantSpy(asked)
    await renderWithProviders(
      <VoiceProvider role="Manager">
        <Assistant />
        <main>
          <a href="#pedidos" onClick={(event) => {
            event.preventDefault()
            opened()
          }}>Pedidos</a>
          <button type="button" onClick={approve}>Aprovar</button>
        </main>
        <Bar />
      </VoiceProvider>,
      { role: 'Manager', lang: 'pt' },
    )

    await utter('Pedidos')
    await waitFor(() => expect(asked).toHaveBeenLastCalledWith('Pedidos'))
    await utter('Vai pros pedidos.')
    await waitFor(() => expect(asked).toHaveBeenLastCalledWith('Vai pros pedidos.'))
    await utter('Aprovar.')
    await waitFor(() => expect(asked).toHaveBeenLastCalledWith('Aprovar.'))
    await utter('Mostrar números')
    await waitFor(() => expect(asked).toHaveBeenLastCalledWith('Mostrar números'))

    expect(asked).toHaveBeenCalledTimes(4)
    expect(opened).not.toHaveBeenCalled()
    expect(approve).not.toHaveBeenCalled()
    expect(screen.queryByText('Não percebi')).not.toBeInTheDocument()
  })

  it('drops a leading Rocky before asking and answers a bare call', async () => {
    const asked = vi.fn()
    const Assistant = assistantSpy(asked)
    await renderWithProviders(
      <VoiceProvider role="Employee">
        <Assistant />
        <Bar />
      </VoiceProvider>,
      { role: 'Employee' },
    )

    await utter('Rocky, which trainings are overdue?')
    await waitFor(() => expect(asked).toHaveBeenCalledWith('which trainings are overdue?'))

    await utter('Rocky.')
    await waitFor(() => expect(spoken.lines.at(-1)).toBe('Yes?'))
    expect(asked).toHaveBeenCalledTimes(1)
  })

  it('stops the current answer and never reads its late result after cancellation', async () => {
    const user = userEvent.setup()
    const voice = { current: null as ReturnType<typeof useVoice> }
    const asked = vi.fn()
    const Assistant = assistantSpy(asked)
    function Probe() {
      voice.current = useVoice()
      return null
    }
    await renderWithProviders(<VoiceProvider role="Manager"><Assistant /><Probe /><Bar /></VoiceProvider>, { role: 'Manager' })
    await utter('Which courses are due?')
    spoken.stop.mockClear()
    await user.click(await screen.findByRole('button', { name: 'Stop Rocky' }))
    expect(spoken.stop).toHaveBeenCalled()
    await act(async () => voice.current?.assistantAnswered(['Stale reply']))
    expect(spoken.lines).not.toContain('Stale reply')
    await utter('How many are overdue?')
    await act(async () => voice.current?.assistantAnswered(['Current reply']))
    expect(spoken.lines.at(-1)).toBe('Current reply')
  })

  it('ignores a cancelled voice reply while a new spoken question is pending in the same conversation', async () => {
    const reply = (text: string) => ({ conversationId: 'c1', reply: { paragraphs: [text] } })
    let oldReply!: (value: unknown) => void
    let newReply!: (value: unknown) => void
    questions.askAssistant.mockResolvedValueOnce(reply('First reply'))
      .mockImplementationOnce(() => new Promise((resolve) => { oldReply = resolve }))
      .mockImplementationOnce(() => new Promise((resolve) => { newReply = resolve }))
    await renderWithProviders(
      <VoiceProvider role="Manager"><AssistantSessionProvider><Bar /></AssistantSessionProvider></VoiceProvider>,
      { role: 'Manager' },
    )
    await utter('Which courses are due?')
    await utter('Give me a detailed report')
    await utter('Cancel')
    await utter('List the ones due tomorrow')
    expect(questions.cancelQuestion).toHaveBeenCalledTimes(1)
    expect(questions.askAssistant.mock.calls[2][1]).toBe('c1')
    expect(questions.askAssistant.mock.calls[1][4].signal.aborted).toBe(true)
    await act(async () => oldReply(reply('Discarded reply')))
    await act(async () => newReply(reply('Replacement reply')))
    expect(spoken.lines).not.toContain('Discarded reply')
    expect(spoken.lines.at(-1)).toBe('Replacement reply')
  })

  it('only listens after the mic is pressed, until it is pressed again', async () => {
    const user = userEvent.setup()
    await renderWithProviders(
      <VoiceProvider role="Manager">
        <Bar />
      </VoiceProvider>,
      { role: 'Manager' },
    )
    expect(await screen.findByText('Press the mic to talk')).toBeInTheDocument()
    expect(screen.getByText('Then ask Rocky anything, in English or Portuguese.')).toBeInTheDocument()
    expect(capture.active.at(-1)).toBe(false)

    await user.click(screen.getByRole('button', { name: 'Talk' }))
    expect(capture.active.at(-1)).toBe(true)
    expect(screen.getByText('Press the mic again when you finish.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Stop listening' }))
    expect(capture.active.at(-1)).toBe(false)
    expect(screen.getByRole('button', { name: 'Talk' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Press the mic to talk')).toBeInTheDocument()
  })

  it('answers out loud right away before asking the assistant', async () => {
    const asked = vi.fn()
    const Assistant = assistantSpy(asked)
    await renderWithProviders(
      <VoiceProvider role="Manager">
        <Assistant />
        <Bar />
      </VoiceProvider>,
      { role: 'Manager', lang: 'pt' },
    )

    await utter('Quem da minha equipa está em atraso?')
    await waitFor(() => expect(asked).toHaveBeenCalledWith('Quem da minha equipa está em atraso?'))
    expect(spoken.lines).toHaveLength(1)
    expect(ACKNOWLEDGEMENTS.pt).toContain(spoken.lines[0])
  })

  it('sends what the person says right after interrupting a spoken answer with the mic', async () => {
    const asked = vi.fn()
    const Assistant = assistantSpy(asked)
    const voice = { current: null as ReturnType<typeof useVoice> }
    function Probe() {
      voice.current = useVoice()
      return null
    }
    await renderWithProviders(
      <VoiceProvider role="Manager">
        <Assistant />
        <Probe />
        <Bar />
      </VoiceProvider>,
      { role: 'Manager' },
    )
    await utter('Who in my team is overdue?')
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1))
    await act(async () => voice.current?.assistantAnswered(['Five people are overdue.']))
    expect(spoken.lines).toContain('Five people are overdue.')

    await utter('Remind them by Friday.')

    await waitFor(() => expect(asked).toHaveBeenLastCalledWith('Remind them by Friday.'))
  })

  it('speaks during a live turn and ignores later text and completion after Escape', async () => {
    const user = userEvent.setup()
    let finish!: (value: unknown) => void
    questions.askAssistant.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    await renderWithProviders(
      <VoiceProvider role="Manager"><AssistantSessionProvider><Bar /></AssistantSessionProvider></VoiceProvider>,
      { role: 'Manager' },
    )
    await utter('Which requests are pending?')
    const request = questions.askAssistant.mock.calls.at(-1)?.[4]
    await act(async () => {
      request.onDraft({ paragraphs: ['Full report. More'], charts: [] })
      request.onSpeech('Two requests. One')
    })
    await waitFor(() => expect(spoken.lines).toContain('Two requests.'))
    expect(spoken.lines).not.toContain('Full report.')
    await user.keyboard('{Escape}')
    expect(request.signal.aborted).toBe(true)
    await act(async () => {
      request.onDraft({ paragraphs: ['Two requests. One was late. More'], charts: [] })
      request.onSpeech('Two requests. One was late. More')
      finish({ conversationId: 'c1', reply: { paragraphs: ['Full report. More details.'], speech: 'Two requests. One was late.' } })
    })
    expect(spoken.lines.filter((text) => text === 'Two requests.')).toHaveLength(1)
    expect(spoken.lines).not.toContain('One was late.')
  })

  it('never speaks over the person while the mic is recording', async () => {
    const user = userEvent.setup()
    const asked = vi.fn()
    const Assistant = assistantSpy(asked)
    const voice = { current: null as ReturnType<typeof useVoice> }
    function Probe() {
      voice.current = useVoice()
      return null
    }
    await renderWithProviders(
      <VoiceProvider role="Manager">
        <Assistant />
        <Probe />
        <Bar />
      </VoiceProvider>,
      { role: 'Manager' },
    )
    await utter('Who in my team is overdue?')
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1))
    spoken.lines.length = 0

    await user.click(screen.getByRole('button', { name: 'Talk' }))
    await act(async () => voice.current?.assistantAnswered(['Five people are overdue.']))

    expect(spoken.lines).toHaveLength(0)
    expect(screen.getByText('Press the mic again when you finish.')).toBeInTheDocument()
  })

  it('tells the person when the interface language has no voice support', async () => {
    await renderWithProviders(
      <VoiceProvider role="Employee">
        <Bar />
      </VoiceProvider>,
      { role: 'Employee', lang: 'fr' },
    )
    expect(await screen.findByText('Le mode vocal fonctionne en anglais et en portugais')).toBeInTheDocument()
  })
})
