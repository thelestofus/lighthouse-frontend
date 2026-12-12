import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const FIXTURES_DIR = path.resolve('src/services/fixtures') + path.sep
const SESSIONS_FIXTURE = path.join(FIXTURES_DIR, 'sessions.json')
const API_SESSIONS = path.resolve('src/services/api-sessions.json')
const LOCALES_DIR = path.resolve('src/i18n/locales') + path.sep
const EMPTY_FIXTURE = '\0omitted-fixture'
const PERSON_FIELDS = new Set(['person', 'name', 'manager', 'owner', 'actor', 'employee', 'approver', 'requestedBy', 'awardedTo', 'who', 'reviewer', 'trainingOwner', 'afterApprover'])
const PERSON_NAME = /^\p{Lu}\p{L}+( \p{Lu}\p{L}+){1,2}$/u

function fixtureFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? fixtureFiles(full) : [full]
  })
}

function collectNames(value: unknown, field: string, names: Set<string>): void {
  if (Array.isArray(value)) value.forEach((item) => collectNames(item, field, names))
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => collectNames(item, key, names))
  else if (typeof value === 'string' && PERSON_FIELDS.has(field) && PERSON_NAME.test(value)) names.add(value)
}

function fixturePersonNames(dictionary: Record<string, string>): string[] {
  const names = new Set<string>()
  fixtureFiles(FIXTURES_DIR).forEach((file) => collectNames(JSON.parse(fs.readFileSync(file, 'utf8')), '', names))
  return [...names].filter((name) => !(name in dictionary)).map((name) => name.toLowerCase())
}

function withoutPersonalKeys(json: string): string {
  const dictionary: Record<string, string> = JSON.parse(json)
  const names = fixturePersonNames(dictionary)
  const kept = Object.entries(dictionary).filter(([key]) => !names.some((name) => key.toLowerCase().includes(name)))
  return JSON.stringify(Object.fromEntries(kept))
}

export function omitFixtures(): Plugin {
  return {
    name: 'lighthouse:omit-fixtures',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer || !source.endsWith('.json')) return null
      const resolved = path.resolve(path.dirname(importer), source)
      if (resolved === SESSIONS_FIXTURE) return API_SESSIONS
      return resolved.startsWith(FIXTURES_DIR) ? EMPTY_FIXTURE : null
    },
    load(id) {
      return id === EMPTY_FIXTURE ? 'export default {}' : null
    },
    transform(code, id) {
      return id.startsWith(LOCALES_DIR) && id.endsWith('.json') ? withoutPersonalKeys(code) : null
    },
  }
}
