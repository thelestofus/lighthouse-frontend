import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LOCALES = path.join(ROOT, 'src/i18n/locales')
const LANGS = ['pt', 'es', 'fr']
const LOCK = path.join(LOCALES, '.lock')
const NUMBER_IN_TEXT = /(?<![\p{L}\p{N}_.,/])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?![\p{L}\p{N}_.]|,\d)/gu

function localize(text, lang) {
  const out = text.replace(NUMBER_IN_TEXT, (match, whole, fraction) => {
    if (!whole.includes(',') && !fraction) return match
    const grouped = whole.split(',').join(lang === 'fr' ? ' ' : '.')
    return fraction ? `${grouped},${fraction.slice(1)}` : grouped
  })
  return lang === 'fr' ? out.replace(/(\d)\s?%/gu, '$1 %') : out
}

function read(lang) {
  return JSON.parse(fs.readFileSync(path.join(LOCALES, `${lang}.json`), 'utf8'))
}

function write(lang, dict) {
  const sorted = Object.fromEntries(Object.keys(dict).sort().map((k) => [k, dict[k]]))
  fs.writeFileSync(path.join(LOCALES, `${lang}.json`), JSON.stringify(sorted, null, 1))
}

function withLock(fn) {
  const started = Date.now()
  for (;;) {
    try {
      fs.mkdirSync(LOCK)
      break
    } catch {
      if (Date.now() - started > 20000) throw new Error('locale lock busy: remove src/i18n/locales/.lock if no other run is active')
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
    }
  }
  try {
    return fn()
  } finally {
    fs.rmdirSync(LOCK)
  }
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchTemplate(template, literal) {
  const parts = template.split(/(\{\d+\})/)
  const order = []
  const pattern = parts
    .map((p) => {
      const m = /^\{(\d+)\}$/.exec(p)
      if (!m) return escapeRegex(p)
      order.push(Number(m[1]))
      return '(.+?)'
    })
    .join('')
  const m = new RegExp(`^${pattern}$`, 's').exec(literal)
  if (!m) return null
  const values = []
  order.forEach((index, i) => {
    values[index] = m[i + 1]
  })
  return values
}

function occurrences(haystack, needle) {
  let count = 0
  let from = 0
  for (;;) {
    const i = haystack.indexOf(needle, from)
    if (i < 0) return count
    count++
    from = i + needle.length
  }
}

function derive(template, literals) {
  const dicts = Object.fromEntries(LANGS.map((l) => [l, read(l)]))
  const result = {}
  for (const lang of LANGS) {
    let agreed = null
    for (const literal of literals) {
      const values = matchTemplate(template, literal)
      if (!values) throw new Error(`"${literal}" does not fit template "${template}"`)
      const translated = dicts[lang][literal]
      if (translated === undefined) throw new Error(`${lang}: no translation for "${literal}"`)
      let out = translated
      const order = values
        .map((v, i) => ({ v: localize(v, lang), i }))
        .filter((x) => x.v !== undefined)
        .sort((a, b) => b.v.length - a.v.length)
      const marks = []
      for (const { v, i } of order) {
        const n = occurrences(out, v)
        if (n !== 1) throw new Error(`${lang}: value "${v}" appears ${n} times in "${translated}"`)
        const mark = `\u0000${i}\u0000`
        out = out.replace(v, mark)
        marks.push([mark, `{${i}}`])
      }
      for (const [mark, ph] of marks) out = out.replace(mark, ph)
      if (agreed !== null && agreed !== out) throw new Error(`${lang}: literals disagree: "${agreed}" vs "${out}"`)
      agreed = out
    }
    result[lang] = agreed
  }
  return result
}

function compose(template) {
  const dicts = Object.fromEntries(LANGS.map((l) => [l, read(l)]))
  const result = {}
  for (const lang of LANGS) {
    result[lang] = template
      .split(/(\{\d+\})/)
      .map((part) => {
        if (/^\{\d+\}$/.test(part) || !/[\p{L}]/u.test(part)) return part
        const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(part)
        const core = m[2]
        const translated = dicts[lang][core]
        if (translated === undefined) throw new Error(`${lang}: no translation for fragment "${core}"`)
        return m[1] + translated + m[3]
      })
      .join('')
  }
  return result
}

function save(key, translations) {
  withLock(() => {
    for (const lang of LANGS) {
      const dict = read(lang)
      if (dict[key] !== undefined && dict[key] !== translations[lang]) {
        throw new Error(`${lang}: "${key}" already exists with a different text: "${dict[key]}"`)
      }
      dict[key] = translations[lang]
      write(lang, dict)
    }
  })
  for (const lang of LANGS) console.log(`${lang}: ${JSON.stringify(key)} -> ${JSON.stringify(translations[lang])}`)
}

function sourceKeys() {
  const keys = new Map()
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name !== 'locales') walk(full)
        continue
      }
      if (!/\.(ts|tsx)$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) continue
      const text = fs.readFileSync(full, 'utf8')
      for (const m of text.matchAll(/\b(?:t|tr)\(\s*(['"`])((?:\\.|(?!\1).)*)\1\s*[,)]/gs)) {
        if (m[1] === '`' && m[2].includes('${')) continue
        const key = m[2].replace(/\\(['"`\\])/g, '$1')
        if (!keys.has(key)) keys.set(key, path.relative(ROOT, full))
      }
    }
  }
  walk(path.join(ROOT, 'src'))
  return keys
}

function check() {
  const dicts = Object.fromEntries(LANGS.map((l) => [l, read(l)]))
  let missing = 0
  for (const [key, file] of sourceKeys()) {
    if (!/[\p{L}]/u.test(key.replace(/\{\d+\}/g, ''))) continue
    const absent = LANGS.filter((l) => dicts[l][key] === undefined)
    if (absent.length) {
      missing++
      console.log(`missing in ${absent.join(',')}: ${JSON.stringify(key)}  (${file})`)
    }
  }
  console.log(missing ? `${missing} keys without translation` : 'all keys translated')
  process.exit(missing ? 1 : 0)
}

const [command, ...args] = process.argv.slice(2)
try {
  if (command === 'derive') {
    const [template, ...literals] = args
    if (!template || !literals.length) throw new Error('usage: derive "<template with {0}>" "<literal>" ["<literal>" ...]')
    save(template, derive(template, literals))
  } else if (command === 'compose') {
    const [template] = args
    if (!template) throw new Error('usage: compose "<template whose fragments exist>"')
    save(template, compose(template))
  } else if (command === 'add') {
    const [key, ...rest] = args
    const t = {}
    for (let i = 0; i < rest.length; i += 2) t[rest[i].replace(/^--/, '')] = rest[i + 1]
    if (!key || LANGS.some((l) => typeof t[l] !== 'string')) throw new Error('usage: add "<english>" --pt "..." --es "..." --fr "..."')
    save(key, t)
  } else if (command === 'check') {
    check()
  } else {
    throw new Error('commands: derive, compose, add, check')
  }
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
