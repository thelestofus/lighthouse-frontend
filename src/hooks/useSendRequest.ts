import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/api'
import { sendRequest } from '../services/requests'
import type { NewRequestInput } from '../services/types/employee-records'

export interface SendRequest {
  busy: boolean
  waiting: boolean
  error: unknown
  send: (input: NewRequestInput) => Promise<boolean>
  renew: () => void
}

const MS_PER_SECOND = 1000

export function useSendRequest(onConflict: () => void): SendRequest {
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const key = useRef(crypto.randomUUID())
  const timer = useRef<number | null>(null)

  useEffect(() => () => window.clearTimeout(timer.current ?? undefined), [])

  const renew = useCallback(() => {
    key.current = crypto.randomUUID()
    setError(null)
  }, [])

  const fail = useCallback(
    (caught: unknown) => {
      setError(caught)
      if (!(caught instanceof ApiError)) return
      if (caught.kind === 'conflict') onConflict()
      if (caught.kind === 'tooManyRequests') {
        setWaiting(true)
        timer.current = window.setTimeout(() => setWaiting(false), (caught.retryAfterSeconds ?? 0) * MS_PER_SECOND)
      }
    },
    [onConflict],
  )

  const send = useCallback(
    async (input: NewRequestInput) => {
      setBusy(true)
      setError(null)
      try {
        await sendRequest(input, key.current)
        return true
      } catch (caught) {
        fail(caught)
        return false
      } finally {
        setBusy(false)
      }
    },
    [fail],
  )

  return { busy, waiting, error, send, renew }
}
