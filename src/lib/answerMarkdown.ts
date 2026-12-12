export type AnswerBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'chart'; id: string }

export type InlinePart =
  | { kind: 'text'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'date'; value: string }
  | { kind: 'term'; value: string }
  | { kind: 'request'; value: string }
  | { kind: 'course'; value: string }
  | { kind: 'certification'; value: string }

const TABLE_RULE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/
const LIST_ITEM = /^([-*•]|\d+[.)])\s+/
const HEADING = /^#{1,6}\s+/
const CHART_MARKER = /\[\[chart:([A-Za-z0-9_-]{1,40})\]\]/g
const CHART_LINE = /^\[\[chart:([A-Za-z0-9_-]{1,40})\]\]$/
const REQUEST_ID = /^(?:R\d{3,}|REQ-[A-Z0-9]{6,12})$/
const COURSE_ID = /^C\d{5}$/
const CERTIFICATION_ID = /^(?:CERT\d{3,}|CRT-[A-Z2-7]{8})$/
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\b\d{4}-\d{2}-\d{2}\b|\b(?:R\d{3,}|REQ-[A-Z0-9]{6,12})\b|\bC\d{5}\b|\b(?:CERT\d{3,}|CRT-[A-Z2-7]{8})\b|\b[A-Z]{2,}(?:_[A-Z]+)*\b)/
const REQUEST_IN_TEXT = /\b(?:R\d{3,}|REQ-[A-Z0-9]{6,12})\b/
const CERTIFICATION_IN_TEXT = /\b(?:CERT\d{3,}|CRT-[A-Z2-7]{8})\b/
const COURSE_IN_TEXT = /\bC\d{5}\b/
const COLUMN_ID = /^(?=\S*\d)[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/
const HEADER_SUFFIX = /\s*(?:id|#|code|codigo)$/

export type EntityKind = 'request' | 'course' | 'certification'

const ENTITY_ORDER: readonly EntityKind[] = ['request', 'certification', 'course']
const IN_TEXT: Record<EntityKind, RegExp> = { request: REQUEST_IN_TEXT, course: COURSE_IN_TEXT, certification: CERTIFICATION_IN_TEXT }
const ID_HEADERS: Record<EntityKind, readonly string[]> = {
  request: ['request', 'pedido', 'solicitud', 'demande'],
  course: ['course', 'curso', 'cours', 'formation'],
  certification: ['certification', 'certificate', 'certificacao', 'certificado', 'certificat'],
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll('\\|', '|'))
}

function splitTables(group: readonly string[]): string[][] {
  const tables: string[][] = []
  group.forEach((line, index) => {
    const startsTable = index === 0 || (TABLE_RULE.test(group[index + 1] ?? '') && !TABLE_RULE.test(line))
    if (startsTable) tables.push([line])
    else tables[tables.length - 1].push(line)
  })
  return tables
}

function oneTable(group: readonly string[]): AnswerBlock[] {
  if (group.length < 2 || !TABLE_RULE.test(group[1])) return group.map((text) => ({ kind: 'paragraph', text }))
  const [head, ...rows] = group.filter((line) => !TABLE_RULE.test(line)).map(cells)
  return [{ kind: 'table', head, rows }]
}

function tableBlock(group: readonly string[]): AnswerBlock[] {
  return splitTables(group).flatMap(oneTable)
}

function take(lines: readonly string[], start: number, keep: (line: string) => boolean): string[] {
  const group: string[] = []
  for (let index = start; index < lines.length && keep(lines[index]); index++) group.push(lines[index])
  return group
}

function chartLines(line: string): string[] {
  if (line.startsWith('|')) return [line]
  const markers = [...line.matchAll(CHART_MARKER)].map((match) => match[0])
  if (markers.length === 0) return [line]
  const text = line.replace(CHART_MARKER, ' ').replace(/\s{2,}/g, ' ').trim()
  return [...(text === '' ? [] : [text]), ...markers]
}

export function answerBlocks(source: readonly string[]): AnswerBlock[] {
  const lines = source.map((line) => line.trim()).filter((line) => line !== '').flatMap(chartLines)
  const blocks: AnswerBlock[] = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index]
    const chart = CHART_LINE.exec(line)
    if (chart) {
      blocks.push({ kind: 'chart', id: chart[1] })
      index += 1
    } else if (line.startsWith('|')) {
      const group = take(lines, index, (next) => next.startsWith('|'))
      blocks.push(...tableBlock(group))
      index += group.length
    } else if (LIST_ITEM.test(line)) {
      const group = take(lines, index, (next) => LIST_ITEM.test(next))
      blocks.push({ kind: 'list', ordered: /^\d/.test(line), items: group.map((item) => item.replace(LIST_ITEM, '')) })
      index += group.length
    } else {
      blocks.push(HEADING.test(line) ? { kind: 'heading', text: line.replace(HEADING, '') } : { kind: 'paragraph', text: line })
      index += 1
    }
  }
  return blocks
}

export function inlineParts(text: string, isTerm: (token: string) => boolean): InlinePart[] {
  return text
    .split(INLINE)
    .filter((piece) => piece !== '')
    .map((piece): InlinePart => {
      if (piece.startsWith('**') && piece.endsWith('**') && piece.length > 4) return { kind: 'strong', value: piece.slice(2, -2) }
      if (piece.startsWith('`') && piece.endsWith('`') && piece.length > 2) return { kind: 'code', value: piece.slice(1, -1) }
      if (/^\d{4}-\d{2}-\d{2}$/.test(piece)) return { kind: 'date', value: piece }
      if (REQUEST_ID.test(piece)) return { kind: 'request', value: piece }
      if (COURSE_ID.test(piece)) return { kind: 'course', value: piece }
      if (CERTIFICATION_ID.test(piece)) return { kind: 'certification', value: piece }
      if (isTerm(piece)) return { kind: 'term', value: piece }
      return { kind: 'text', value: piece }
    })
}

export function tableRequestIds(source: readonly string[]): Set<string> {
  const ids = new Set<string>()
  for (const block of answerBlocks(source)) {
    if (block.kind !== 'table') continue
    for (const row of block.rows) {
      const id = requestIdOf(row)
      if (id) ids.add(id)
    }
  }
  return ids
}

function firstIdOf(cells: readonly string[], pattern: RegExp): string | null {
  for (const cell of cells) {
    const match = pattern.exec(cell)
    if (match) return match[0]
  }
  return null
}

export function requestIdOf(cells: readonly string[]): string | null {
  return firstIdOf(cells, REQUEST_IN_TEXT)
}

export function certificationIdOf(cells: readonly string[]): string | null {
  return firstIdOf(cells, CERTIFICATION_IN_TEXT)
}

function headerKind(header: string): EntityKind | null {
  const folded = plainCell(header).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(HEADER_SUFFIX, '').trim()
  return ENTITY_ORDER.find((kind) => ID_HEADERS[kind].includes(folded)) ?? null
}

export function idColumnsOf(head: readonly string[]): (EntityKind | null)[] {
  return head.map(headerKind)
}

const ID_SHAPES: readonly [EntityKind, RegExp][] = [['request', REQUEST_ID], ['certification', CERTIFICATION_ID], ['course', COURSE_ID]]

export function cellEntityOf(cell: string, column: EntityKind | null): { kind: EntityKind; id: string } | null {
  const id = plainCell(cell)
  const shaped = ID_SHAPES.find(([, shape]) => shape.test(id))
  if (shaped) return { kind: shaped[0], id }
  return column !== null && COLUMN_ID.test(id) ? { kind: column, id } : null
}

export function entityOrderOf(columns: readonly (EntityKind | null)[]): EntityKind[] {
  const named = [...new Set(columns.filter((kind): kind is EntityKind => kind !== null))]
  return [...named, ...ENTITY_ORDER.filter((kind) => !named.includes(kind))]
}

export function entityIdOf(row: readonly string[], columns: readonly (EntityKind | null)[], kind: EntityKind): string | null {
  const index = columns.indexOf(kind)
  const fromColumn = index >= 0 ? cellEntityOf(row[index] ?? '', kind) : null
  return (fromColumn?.kind === kind ? fromColumn.id : null) ?? firstIdOf(row, IN_TEXT[kind])
}

export type TableView = 'stats' | 'bars' | 'rows'

const NUMBER_CELL = /^-?\d[\d\s.,]*(%|\s?EUR)?(\s+[\p{L}]+)*$/u

export function plainCell(cell: string): string {
  return cell.replace(/\*\*|`/g, '').trim()
}

export function leadingNumber(cell: string): number | null {
  const match = /^-?\d[\d\s]*(?:[.,]\d+)?/.exec(plainCell(cell))
  if (!match) return null
  const value = Number(match[0].replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

function numeric(cell: string): boolean {
  return NUMBER_CELL.test(plainCell(cell))
}

export function tableView(head: readonly string[], rows: readonly (readonly string[])[]): TableView {
  if (rows.length === 1 && head.length >= 2 && head.length <= 4 && rows[0].every(numeric)) return 'stats'
  if (head.length === 2 && rows.length >= 2 && rows.every((row) => numeric(row[1] ?? '') && requestIdOf(row) === null)) return 'bars'
  return 'rows'
}
