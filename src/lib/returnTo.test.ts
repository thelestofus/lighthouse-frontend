import { describe, expect, it } from 'vitest'
import { returnPath, returnState } from './returnTo'

describe('returnTo', () => {
  it('keeps the path and the query of the page the link was clicked on', () => {
    expect(returnState('/employee/training/voluntary', '?page=2')).toEqual({ from: '/employee/training/voluntary?page=2' })
    expect(returnPath({ from: '/employee/training/voluntary?page=2' })).toBe('/employee/training/voluntary?page=2')
  })

  it('ignores a state that is not an in-app path', () => {
    expect(returnPath(null)).toBeNull()
    expect(returnPath('/employee')).toBeNull()
    expect(returnPath({ from: 42 })).toBeNull()
    expect(returnPath({ from: 'https://example.invalid/x' })).toBeNull()
    expect(returnPath({ from: '//example.invalid/x' })).toBeNull()
  })
})
