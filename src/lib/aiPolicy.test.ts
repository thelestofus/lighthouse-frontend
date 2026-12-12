import { describe, expect, it } from 'vitest'
import { approximateTokens, policyChanges, toggled, withSection } from './aiPolicy'

const base = { enabled: true, model: 'default', prompt: '', skills: ['REMINDER', 'REQUEST_DECISIONS'], tools: ['list_views', 'run_sql'] }

describe('policyChanges', () => {
  it('reports nothing when only the order of skills and tools differs', () => {
    expect(policyChanges(base, { ...base, skills: ['REQUEST_DECISIONS', 'REMINDER'], tools: ['run_sql', 'list_views'] })).toEqual([])
  })

  it('lists every changed part in a fixed order', () => {
    expect(policyChanges(base, { enabled: false, model: 'deterministic', prompt: 'Short.', skills: ['REMINDER'], tools: ['list_views'], sections: { rules: 'Changed.' } }))
      .toEqual(['enabled', 'model', 'skills', 'tools', 'sections', 'prompt'])
  })

  it('treats missing and empty sections as the same and compares each text', () => {
    expect(policyChanges(base, { ...base, sections: {} })).toEqual([])
    expect(policyChanges({ ...base, sections: { rules: 'A' } }, { ...base, sections: { rules: 'A' } })).toEqual([])
    expect(policyChanges({ ...base, sections: { rules: 'A' } }, { ...base, sections: { rules: 'B' } })).toEqual(['sections'])
    expect(policyChanges({ ...base, sections: { rules: 'A' } }, { ...base, sections: { identity: 'A' } })).toEqual(['sections'])
  })
})

describe('withSection', () => {
  it('stores a text that differs from the default and drops one that equals it', () => {
    expect(withSection(undefined, 'rules', 'Mine.', 'Default.')).toEqual({ rules: 'Mine.' })
    expect(withSection({ rules: 'Mine.', identity: 'Other.' }, 'rules', 'Default.', 'Default.')).toEqual({ identity: 'Other.' })
    expect(withSection({ rules: 'Mine.' }, 'rules', 'Newer.', 'Default.')).toEqual({ rules: 'Newer.' })
  })
})

describe('approximateTokens', () => {
  it('counts about four characters per token', () => {
    expect(approximateTokens('')).toBe(0)
    expect(approximateTokens('abcdefgh')).toBe(2)
    expect(approximateTokens('abcdefghij')).toBe(3)
  })
})

describe('toggled', () => {
  it('adds an item once and removes it', () => {
    expect(toggled(['a'], 'a', true)).toEqual(['a'])
    expect(toggled(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(toggled(['a', 'b'], 'a', false)).toEqual(['b'])
  })
})
