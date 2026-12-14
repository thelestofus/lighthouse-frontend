import { afterEach, describe, expect, it, vi } from 'vitest'
import { answerSpeech } from './answerSpeech'
import * as speech from './speech'

afterEach(() => vi.restoreAllMocks())

describe('answer narration', () => {
  it('limits automatic narration to complete sentences and leaves visual details for read all', async () => {
    const speak = vi.spyOn(speech, 'speak').mockResolvedValue(undefined)
    vi.spyOn(speech, 'prepareSpeech').mockImplementation(() => undefined)
    const answer = ['## Overview', 'Two overdue. One is urgent. Check today. More details.', '| Team | Due |', '|---|---|', '| Audit | 2 |', '[[chart:c1]]']
    const finished = vi.fn()
    answerSpeech('en', vi.fn(), finished).update(answer, true)
    await vi.waitFor(() => expect(finished).toHaveBeenCalledOnce())
    expect(speak.mock.calls.map(([text]) => text)).toEqual(['Two overdue.', 'One is urgent.', 'Check today.'])
    speak.mockClear()
    answerSpeech('en', vi.fn(), finished).update(answer, true, true)
    await vi.waitFor(() => expect(finished).toHaveBeenCalledTimes(2))
    expect(speak.mock.calls.map(([text]) => text)).toEqual(['Overview Two overdue.', 'One is urgent.', 'Check today.', 'More details.', 'Team, Due.', 'Audit, 2.'])
  })

  it('never begins a long list or cuts a number at the word limit', async () => {
    const speak = vi.spyOn(speech, 'speak').mockResolvedValue(undefined)
    vi.spyOn(speech, 'prepareSpeech').mockImplementation(() => undefined)
    const done = vi.fn()
    const narrator = answerSpeech('pt', vi.fn(), done)
    narrator.update(['Há 3.500 cursos. ' + 'item '.repeat(39) + '1.000 euros.'], true)
    await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
    expect(speak.mock.calls.map(([text]) => text)).toEqual(['Há 3.500 cursos.'])
  })

  it('waits for complete sentences, prepares the next one and never replays text on completion', async () => {
    let finish!: () => void
    const speak = vi.spyOn(speech, 'speak').mockResolvedValue(undefined)
      .mockImplementationOnce(() => new Promise((resolve) => { finish = resolve }))
    const prepare = vi.spyOn(speech, 'prepareSpeech').mockImplementation(() => undefined)
    const done = vi.fn()
    const narrator = answerSpeech('pt', vi.fn(), done)
    narrator.update(['São **3.'], false)
    expect(speak).not.toHaveBeenCalled()
    narrator.update(['São **3.500** cursos. Existem'], false)
    expect(speak.mock.calls[0][0]).toBe('São 3.500 cursos.')
    const answer = ['São **3.500** cursos. Existem dois prazos. Confira', '[[chart:c1]]', '| Dado |']
    narrator.update(answer, false)
    expect(prepare.mock.calls[0][0]).toEqual(['Existem dois prazos.'])
    expect(speak).toHaveBeenCalledTimes(1)
    narrator.update(answer, true)
    finish()
    await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
    expect(speak.mock.calls.map(([text]) => text)).toEqual(['São 3.500 cursos.', 'Existem dois prazos.', 'Confira'])
  })

  it('aborts pending synthesis and drops queued speech on interruption', async () => {
    let finish!: () => void
    const speak = vi.spyOn(speech, 'speak').mockImplementation(() => new Promise((resolve) => { finish = resolve }))
    const prepare = vi.spyOn(speech, 'prepareSpeech').mockImplementation(() => undefined)
    const done = vi.fn()
    const narrator = answerSpeech('en', vi.fn(), done)
    narrator.update(['First. Second. Third.'], true)
    narrator.cancel()
    expect(speak.mock.calls[0][2]?.aborted).toBe(true)
    expect(prepare.mock.calls[0][2]?.aborted).toBe(true)
    finish()
    await Promise.resolve()
    expect(speak).toHaveBeenCalledOnce()
    expect(done).not.toHaveBeenCalled()
  })
})
