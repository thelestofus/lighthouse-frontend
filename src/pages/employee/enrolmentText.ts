import { ApiError } from '../../services/api'

type Translate = (key: string, ...values: (string | number)[]) => string

export function enrolmentFailureText(error: unknown, t: Translate): string | null {
  if (error === null) return null
  if (error instanceof ApiError && error.problemType === 'course-not-available') return t('This course is no longer available.')
  if (error instanceof ApiError && error.problemType === 'course-not-free') return t('This course is not free. Send a request instead.')
  if (error instanceof ApiError && error.problemType === 'course-mandatory') return t('This course is mandatory for you, so you cannot enrol in it voluntarily.')
  return t('The enrolment could not be saved. Nothing was changed.')
}
