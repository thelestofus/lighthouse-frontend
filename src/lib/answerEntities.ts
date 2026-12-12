export interface AnswerEntity {
  name: string
  to: string
}

export type EntitySegment = { kind: 'text'; value: string } | { kind: 'entity'; value: string; entity: AnswerEntity }

export interface EntityDirectory {
  find: (text: string) => AnswerEntity | null
  split: (text: string) => EntitySegment[]
}

const MIN_NAME_LENGTH = 3
const MAX_ENTITIES = 2000

function foldChar(char: string): string {
  const base = char.normalize('NFD')[0] ?? char
  return base.toLowerCase()[0] ?? base
}

export function foldText(text: string): string {
  return Array.from(text, foldChar).join('')
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isWordChar(char: string | undefined): boolean {
  return char !== undefined && /[\p{L}\p{N}]/u.test(char)
}

export const EMPTY_DIRECTORY: EntityDirectory = {
  find: () => null,
  split: (text) => [{ kind: 'text', value: text }],
}

export function entityDirectory(entities: readonly AnswerEntity[]): EntityDirectory {
  const byName = new Map<string, AnswerEntity>()
  for (const entity of entities.slice(0, MAX_ENTITIES)) {
    const key = foldText(entity.name.trim())
    if (key.length < MIN_NAME_LENGTH) continue
    if (byName.has(key) && byName.get(key)?.to !== entity.to) byName.set(key, { name: entity.name, to: '' })
    else byName.set(key, entity)
  }
  const unique = new Map([...byName].filter(([, entity]) => entity.to !== ''))
  if (unique.size === 0) return EMPTY_DIRECTORY
  const pattern = new RegExp([...unique.keys()].sort((a, b) => b.length - a.length).map(escape).join('|'), 'g')
  return {
    find: (text) => unique.get(foldText(text.trim())) ?? null,
    split: (text) => {
      const folded = foldText(text)
      const segments: EntitySegment[] = []
      const chars = Array.from(text)
      let last = 0
      for (const match of folded.matchAll(pattern)) {
        const start = match.index
        const end = start + match[0].length
        if (isWordChar(chars[start - 1]) || isWordChar(chars[end])) continue
        const entity = unique.get(match[0])
        if (!entity) continue
        if (start > last) segments.push({ kind: 'text', value: chars.slice(last, start).join('') })
        segments.push({ kind: 'entity', value: chars.slice(start, end).join(''), entity })
        last = end
      }
      if (last < chars.length) segments.push({ kind: 'text', value: chars.slice(last).join('') })
      return segments.length === 0 ? [{ kind: 'text', value: text }] : segments
    },
  }
}
