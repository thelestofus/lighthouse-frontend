import { useCallback, useEffect, useRef, useState } from 'react'

export type CaptureStatus = 'idle' | 'starting' | 'live' | 'blocked' | 'denied' | 'unsupported'

export interface Utterance {
  audio: Blob
}

interface CaptureOptions {
  active: boolean
  onUtterance: (utterance: Utterance) => void
}

const TICK_MS = 50
const MIN_LEVEL = 0.015
const NOISE_FACTOR = 3
const MIN_SPEECH_MS = 300
const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']

function supported(): boolean {
  return typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof window.AudioContext !== 'undefined'
}

function mimeType(): string {
  return MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? ''
}

function rms(samples: Float32Array): number {
  let sum = 0
  for (const sample of samples) sum += sample * sample
  return samples.length === 0 ? 0 : Math.sqrt(sum / samples.length)
}

interface LevelMeter {
  read: () => number | null
  close: () => void
}

interface TrackProcessor {
  readable: ReadableStream<AudioData>
}

type TrackProcessorConstructor = new (init: { track: MediaStreamTrack }) => TrackProcessor

function trackProcessor(): TrackProcessorConstructor | null {
  const value: unknown = Reflect.get(window, 'MediaStreamTrackProcessor')
  return typeof value === 'function' ? (value as TrackProcessorConstructor) : null
}

function trackMeter(stream: MediaStream, Processor: TrackProcessorConstructor): LevelMeter | null {
  const track = stream.getAudioTracks()[0]?.clone()
  if (!track) return null
  const reader = new Processor({ track }).readable.getReader()
  let peak = 0
  let closed = false
  const pump = async () => {
    while (!closed) {
      const { done, value } = await reader.read()
      if (done) return
      const samples = new Float32Array(value.numberOfFrames)
      value.copyTo(samples, { planeIndex: 0, format: 'f32-planar' })
      value.close()
      peak = Math.max(peak, rms(samples))
    }
  }
  void pump().catch(() => undefined)
  return {
    read: () => {
      const level = peak
      peak = 0
      return level
    },
    close: () => {
      closed = true
      void reader.cancel().catch(() => undefined)
      track.stop()
    },
  }
}

function contextMeter(stream: MediaStream, onState: (running: boolean) => void): LevelMeter & { resume: () => void } {
  const context = new AudioContext()
  const analyser = context.createAnalyser()
  analyser.fftSize = 1024
  context.createMediaStreamSource(stream).connect(analyser)
  const buffer = new Float32Array(analyser.fftSize)
  onState(context.state === 'running')
  context.onstatechange = () => onState(context.state === 'running')
  return {
    read: () => {
      if (context.state !== 'running') return null
      analyser.getFloatTimeDomainData(buffer)
      return rms(buffer)
    },
    close: () => void context.close(),
    resume: () => void context.resume(),
  }
}

interface Recording {
  recorder: MediaRecorder
  chunks: Blob[]
  speechMs: number
}

export function useVoiceCapture({ active, onUtterance }: CaptureOptions) {
  const [status, setStatus] = useState<CaptureStatus>('idle')
  const [hearing, setHearing] = useState(false)
  const handler = useRef(onUtterance)
  const pending = useRef(0)
  const discard = useCallback(() => { pending.current += 1 }, [])
  useEffect(() => discard, [discard])
  const resumeRef = useRef<(() => void) | null>(null)
  const flushRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    handler.current = onUtterance
  }, [onUtterance])

  useEffect(() => {
    if (!active) {
      setStatus('idle')
      setHearing(false)
      return
    }
    if (!supported()) {
      setStatus('unsupported')
      return
    }
    let cancelled = false
    let stream: MediaStream | null = null
    let timer = 0
    let recording: Recording | null = null
    let noise = MIN_LEVEL
    let meter: LevelMeter | null = null
    setStatus('starting')

    const begin = (source: MediaStream): Recording => {
      const type = mimeType()
      const recorder = type === '' ? new MediaRecorder(source) : new MediaRecorder(source, { mimeType: type })
      const created: Recording = { recorder, chunks: [], speechMs: 0 }
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) created.chunks.push(event.data)
      }
      recorder.start()
      return created
    }

    const finish = (current: Recording, send: boolean) => {
      const keep = send && current.speechMs >= MIN_SPEECH_MS
      const ticket = ++pending.current
      current.recorder.onstop = () => {
        if (keep && ticket === pending.current) handler.current({ audio: new Blob(current.chunks, { type: current.recorder.mimeType }) })
      }
      if (current.recorder.state !== 'inactive') current.recorder.stop()
    }

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      } catch {
        if (!cancelled) setStatus('denied')
        return
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const source = stream
      const Processor = trackProcessor()
      const fromTrack = Processor ? trackMeter(source, Processor) : null
      if (fromTrack) {
        meter = fromTrack
        setStatus('live')
      } else {
        const fromContext = contextMeter(source, (running) => setStatus(running ? 'live' : 'blocked'))
        resumeRef.current = fromContext.resume
        meter = fromContext
      }
      const active = meter
      recording = begin(source)
      flushRef.current = () => {
        if (recording) finish(recording, true)
        recording = null
        setHearing(false)
      }
      timer = window.setInterval(() => {
        const level = active.read()
        if (level === null) return
        const voiced = level > Math.max(MIN_LEVEL, noise * NOISE_FACTOR)
        if (!voiced) noise = noise * 0.95 + level * 0.05
        if (voiced && recording) recording.speechMs += TICK_MS
        setHearing(voiced && recording !== null)
      }, TICK_MS)
    }

    void start()

    return () => {
      cancelled = true
      window.clearInterval(timer)
      if (recording) finish(recording, false)
      meter?.close()
      resumeRef.current = null
      flushRef.current = null
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [active])

  const unblock = () => {
    resumeRef.current?.()
  }

  const flush = useCallback(() => {
    flushRef.current?.()
  }, [])

  return { status, hearing, unblock, flush, discard }
}
