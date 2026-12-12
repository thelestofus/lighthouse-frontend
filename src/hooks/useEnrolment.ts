import { useCallback, useState } from 'react'
import { ApiError } from '../services/api'
import { postEnrolment } from '../services/assignments-api'

export interface Enrolment {
  busy: boolean
  error: unknown
  enrol: () => Promise<void>
}

export function useEnrolment(courseId: string, onChanged: () => void): Enrolment {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const enrol = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      await postEnrolment(courseId)
      onChanged()
    } catch (caught) {
      setError(caught)
      if (caught instanceof ApiError && caught.kind === 'conflict') onChanged()
    } finally {
      setBusy(false)
    }
  }, [courseId, onChanged])

  return { busy, error, enrol }
}
