import { describe, expect, it } from 'vitest'
import pt from '../i18n/locales/pt.json'
import es from '../i18n/locales/es.json'
import fr from '../i18n/locales/fr.json'
import { getAssistant } from './assistant'
import { getMyTraining } from './my-training'
import { getNotifications } from './notifications'

const DICTIONARIES: Record<string, string>[] = [pt, es, fr]
const TEXT_LISTS = new Set(['sources', 'trace'])

function collectKeys(node: unknown, keys: Set<string>, parent = ''): void {
  if (Array.isArray(node)) {
    node.forEach((item) => {
      if (typeof item === 'string' && TEXT_LISTS.has(parent)) keys.add(item)
      else collectKeys(item, keys)
    })
    return
  }
  if (typeof node !== 'object' || node === null) return
  const record = node as Record<string, unknown>
  if (record.type === 'template' && typeof record.template === 'string') keys.add(record.template)
  if (record.type === 'label' && typeof record.value === 'string') keys.add(record.value)
  if (record.type === 'note') {
    if (typeof record.text === 'string') keys.add(record.text)
    if (typeof record.lead === 'string') keys.add(record.lead)
  }
  for (const [name, child] of Object.entries(record)) collectKeys(child, keys, name)
}

describe('employee learning fixtures', () => {
  it('only reference texts that exist in every language', async () => {
    const keys = new Set<string>()
    collectKeys(await getMyTraining(), keys)
    collectKeys(await getNotifications(), keys)
    collectKeys(await getAssistant(), keys)
    const missing = [...keys].filter((key) => DICTIONARIES.some((dictionary) => dictionary[key] === undefined))
    expect(missing).toEqual([])
  })
})
