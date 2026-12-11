import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(root, 'src')
const tokensFile = path.join(srcDir, 'styles', 'tokens.css')

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

function blankStrings(line) {
  return line.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, (match) => ' '.repeat(match.length))
}

const TS_RULES = [
  { name: 'any used as a type', test: (line) => /(:\s*any\b|\bas\s+any\b|<any>|<any[,\]>\s]|\bany\[\]|\|\s*any\b|\bany\s*\|)/.test(blankStrings(line)) },
  { name: '@ts-ignore', test: (line) => line.includes('@ts-ignore') },
  { name: '@ts-expect-error', test: (line) => line.includes('@ts-expect-error') },
  { name: 'eslint-disable', test: (line) => line.includes('eslint-disable') },
  { name: 'style prop', test: (line, isTsx) => isTsx && /\bstyle=/.test(blankStrings(line)) },
]

const PX_ALLOWED = new Set(['0px', '1px', '2px', '-1px'])

function colorAndPxProblems(line) {
  const problems = []
  const code = line.replace(/var\([^)]*\)/g, '')
  if (/#[0-9a-fA-F]{3,8}\b/.test(code)) problems.push('hex color in CSS Module')
  if (/\brgba?\(/i.test(code)) problems.push('rgb color in CSS Module')
  for (const match of code.matchAll(/(-?\d*\.?\d+)px\b/g)) {
    if (!PX_ALLOWED.has(`${match[1]}px`)) problems.push(`px literal ${match[0]} in CSS Module`)
  }
  return problems
}

function commentLines(text, isCss) {
  const found = []
  const length = text.length
  let line = 1
  let i = 0
  let quote = null
  while (i < length) {
    const ch = text[i]
    const next = text[i + 1]
    if (ch === '\n') line++
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      else if (quote !== '`' && ch === '\n') quote = null
      i++
      continue
    }
    if (ch === '/' && next === '*') {
      found.push(line)
      const end = text.indexOf('*/', i + 2)
      const stop = end === -1 ? length : end + 2
      line += (text.slice(i, stop).match(/\n/g) ?? []).length
      i = stop
      continue
    }
    if (!isCss && ch === '/' && next === '/' && text[i - 1] !== ':') {
      found.push(line)
      while (i < length && text[i] !== '\n') i++
      continue
    }
    if (ch === '"' || ch === "'" || (ch === '`' && !isCss)) quote = ch
    i++
  }
  return found
}

const findings = []

function report(file, line, message) {
  findings.push(`${path.relative(root, file)}:${line} ${message}`)
}

for (const file of walk(srcDir)) {
  const isTs = /\.(ts|tsx)$/.test(file)
  const isCss = file.endsWith('.css')
  if (!isTs && !isCss) continue
  const text = fs.readFileSync(file, 'utf8')
  const isTsx = file.endsWith('.tsx')
  const isModule = file.endsWith('.module.css')
  text.split('\n').forEach((line, index) => {
    if (isTs) for (const rule of TS_RULES) if (rule.test(line, isTsx)) report(file, index + 1, rule.name)
    if (isModule && file !== tokensFile) for (const problem of colorAndPxProblems(line)) report(file, index + 1, problem)
  })
  for (const line of commentLines(text, isCss)) report(file, line, 'comment')
}

if (findings.length) {
  console.log(findings.join('\n'))
  console.log(`${findings.length} problem${findings.length === 1 ? '' : 's'} found`)
  process.exit(1)
}
console.log('check:code ok')
