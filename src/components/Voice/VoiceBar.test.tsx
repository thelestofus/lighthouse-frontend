import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { VoiceBar } from './VoiceBar'
import { useVoice } from './voiceContext'
import { VoiceProvider } from './VoiceProvider'

const sent = vi.hoisted(() => ({ audio: [] as Blob[] }))

vi.mock('../../services/voice', () => ({
  transcribe: (audio: Blob) => {
    sent.audio.push(audio)
    return Promise.resolve('')
  },
}))

vi.mock('../../lib/speech', () => ({
  speak: () => Promise.resolve(),
  prepareSpeech: () => undefined,
  stopSpeaking: () => undefined,
  spokenText: () => '',
}))

const microphone = { level: 0 }
const SPEAKING = 0.3
const SILENT = 0

class FakeAudioContext {
  state = 'running'
  onstatechange: (() => void) | null = null
  createAnalyser() {
    return { fftSize: 1024, getFloatTimeDomainData: (buffer: Float32Array) => buffer.fill(microphone.level) }
  }
  createMediaStreamSource() {
    return { connect: () => undefined }
  }
  close() {
    return Promise.resolve()
  }
  resume() {
    return Promise.resolve()
  }
}

class FakeMediaRecorder {
  static isTypeSupported() {
    return true
  }
  state = 'inactive'
  mimeType = 'audio/webm;codecs=opus'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  start() {
    this.state = 'recording'
  }
  stop() {
    this.state = 'inactive'
    window.setTimeout(() => {
      this.ondataavailable?.({ data: new Blob(['speech'], { type: this.mimeType }) })
      this.onstop?.()
    }, 0)
  }
}

const track = { stop: () => undefined }
const stream = { getTracks: () => [track], getAudioTracks: () => [track] }

function Bar() {
  const voice = useVoice()
  return voice ? <VoiceBar voice={voice} /> : null
}

async function elapse(ms: number) {
  await act(() => vi.advanceTimersByTimeAsync(ms))
}

async function startTalking() {
  await renderWithProviders(
    <VoiceProvider role="Employee">
      <Bar />
    </VoiceProvider>,
    { role: 'Employee' },
  )
  expect(await screen.findByText('Press the mic to talk')).toBeInTheDocument()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
  fireEvent.click(screen.getByRole('button', { name: 'Talk' }))
  await elapse(0)
  expect(screen.getByRole('button', { name: 'Stop listening' })).toBeEnabled()
}

beforeEach(() => {
  window.localStorage.setItem('lighthouse.voice', 'on')
  microphone.level = SILENT
  vi.stubGlobal('AudioContext', FakeAudioContext)
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
  Object.defineProperty(window.navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => Promise.resolve(stream) } })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(window.navigator, 'mediaDevices')
  sent.audio.length = 0
})

describe('VoiceBar', () => {
  it('sends what was said when the mic is pressed again while the person is still talking', async () => {
    await startTalking()
    microphone.level = SPEAKING
    await elapse(600)

    fireEvent.click(screen.getByRole('button', { name: 'Stop listening' }))
    await elapse(0)

    expect(sent.audio).toHaveLength(1)
    expect(sent.audio[0].type).toBe('audio/webm;codecs=opus')
    await elapse(2_000)
    expect(sent.audio).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Talk' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps recording through pauses and sends everything only when the mic is pressed again', async () => {
    await startTalking()
    microphone.level = SPEAKING
    await elapse(600)
    microphone.level = SILENT
    await elapse(3_000)
    microphone.level = SPEAKING
    await elapse(600)
    microphone.level = SILENT
    await elapse(3_000)
    expect(sent.audio).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Stop listening' }))
    await elapse(0)

    expect(sent.audio).toHaveLength(1)
  })

  it('records nothing before the mic is pressed', async () => {
    const recorders = vi.fn()
    vi.stubGlobal('MediaRecorder', class extends FakeMediaRecorder {
      constructor() {
        super()
        recorders()
      }
    })
    await renderWithProviders(
      <VoiceProvider role="Employee">
        <Bar />
      </VoiceProvider>,
      { role: 'Employee' },
    )
    expect(await screen.findByText('Press the mic to talk')).toBeInTheDocument()
    expect(recorders).not.toHaveBeenCalled()
  })

  it('sends what was said and stops listening after one minute', async () => {
    await startTalking()
    microphone.level = SPEAKING
    await elapse(59_900)
    expect(sent.audio).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Stop listening' })).toHaveAttribute('aria-pressed', 'true')

    await elapse(200)
    expect(sent.audio).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Talk' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('sends nothing when the mic is pressed again without speech', async () => {
    await startTalking()
    await elapse(600)

    fireEvent.click(screen.getByRole('button', { name: 'Stop listening' }))
    await elapse(0)

    expect(sent.audio).toHaveLength(0)
  })

  it('drops what was being said when voice mode is turned off', async () => {
    await startTalking()
    microphone.level = SPEAKING
    await elapse(600)

    fireEvent.click(screen.getByRole('button', { name: 'Turn off voice mode' }))
    await elapse(0)

    expect(sent.audio).toHaveLength(0)
  })
})
