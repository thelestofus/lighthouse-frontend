import { describe, expect, it } from 'vitest'
import { policyChanges, toggled } from './aiPolicy'

const base = { enabled: true, model: 'default', prompt: '', skills: ['REMINDER', 'REQUEST_DECISIONS'], tools: ['list_views', 'run_sql'] }

describe('policyChanges', () => {
  it('reports nothing when only the order of skills and tools differs', () => {
    expect(policyChanges(base, { ...base, skills: ['REQUEST_DECISIONS', 'REMINDER'], tools: ['run_sql', 'list_views'] })).toEqual([])
  })

  it('lists every changed part in a fixed order', () => {
    expect(policyChanges(base, { enabled: false, model: 'deterministic', prompt: 'Short.', skills: ['REMINDER'], tools: ['list_views'] }))
      .toEqual(['enabled', 'model', 'skills', 'tools', 'prompt'])
  })
})

describe('toggled', () => {
  it('adds an item once and removes it', () => {
    expect(toggled(['a'], 'a', true)).toEqual(['a'])
    expect(toggled(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(toggled(['a', 'b'], 'a', false)).toEqual(['b'])
  })
})
