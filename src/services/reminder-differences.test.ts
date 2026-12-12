import { describe, expect, it } from 'vitest'
import { ApiError } from './api-error'
import { reminderDifferencesOf } from './reminder-differences'

function conflict(extensions: Record<string, unknown>): ApiError {
  return new ApiError({ status: 409, title: 'Conflict', detail: '', instance: '', correlationId: 'c', fieldErrors: [], retryAfterSeconds: null, extensions })
}

describe('reminderDifferencesOf', () => {
  it('reads the differences of a 409', () => {
    const error = conflict({ differences: [{ personId: 'p1', courseId: 'C1', expectedDeadline: '2026-12-01', currentDeadline: null }] })
    expect(reminderDifferencesOf(error)).toEqual([{ personId: 'p1', courseId: 'C1', expectedDeadline: '2026-12-01', currentDeadline: null }])
  })

  it('skips malformed entries', () => {
    expect(reminderDifferencesOf(conflict({ differences: [{ personId: 'p1' }, 'x', null, { personId: 'p2', courseId: 'C2', currentDeadline: '2026-12-02' }] }))).toEqual([
      { personId: 'p2', courseId: 'C2', expectedDeadline: null, currentDeadline: '2026-12-02' },
    ])
  })

  it('is empty without differences or for other errors', () => {
    expect(reminderDifferencesOf(conflict({}))).toEqual([])
    expect(reminderDifferencesOf(new Error('x'))).toEqual([])
  })
})
