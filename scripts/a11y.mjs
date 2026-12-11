import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium } from 'playwright-core'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const designDir = path.resolve(root, '..', 'design')
const screens = JSON.parse(fs.readFileSync(path.join(root, 'src', 'app', 'screens.json'), 'utf8'))
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BLOCKING = new Set(['serious', 'critical'])
const PARALLEL = 4

function parseArgs(argv) {
  const options = { base: 'http://127.0.0.1:5273', langs: ['en'], dialogs: false, boards: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') options.base = argv[++i]
    else if (argv[i] === '--langs') options.langs = argv[++i].split(',')
    else if (argv[i] === '--dialogs') options.dialogs = true
    else options.boards.push(argv[i])
  }
  return options
}

function boardWidth(name) {
  const source = fs.readFileSync(path.join(designDir, 'boards', `${name}.dc.html`), 'utf8')
  return JSON.parse(source.match(/data-props='([^']*)'/)[1]).$preview.width
}

async function settle(page) {
  await page.waitForFunction(() => (document.querySelector('#root')?.children.length ?? 0) > 0)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForLoadState('networkidle')
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        let quiet = 0
        const tick = () => {
          quiet = document.querySelector('[aria-busy="true"]') ? 0 : quiet + 1
          if (quiet >= 2) resolve(undefined)
          else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
  )
}

const MAX_TRIGGERS = 15
const OVERLAY = '[role="dialog"], aside[aria-label]'
const TRIGGERS = 'button, a'

async function openScreen(browser, options, name, lang) {
  const screen = screens[name]
  const context = await browser.newContext({
    viewport: { width: screen.width ?? boardWidth(name), height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  await page.addInitScript(
    ({ lang, theme, role }) => {
      localStorage.setItem('lighthouse.lang', lang)
      localStorage.setItem('lighthouse.theme', theme)
      if (role) localStorage.setItem('lighthouse.session', role)
      else localStorage.removeItem('lighthouse.session')
    },
    { lang, theme: screen.theme ?? 'light', role: screen.role ?? null },
  )
  await page.goto(options.base + screen.path)
  await settle(page)
  return { context, page }
}

function analyze(page) {
  return new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
}

function listTriggers(selector) {
  const stays = (element) => {
    if (element.matches('a[href]')) return element.getAttribute('href').startsWith('#')
    return !element.disabled
  }
  const hidden = (element) => {
    const box = element.getBoundingClientRect()
    return box.width === 0 || box.height === 0 || getComputedStyle(element).visibility === 'hidden'
  }
  const inMenu = (element) =>
    Boolean(element.closest('[role="menu"], [role="listbox"], header, nav')) ||
    ['menu', 'listbox', 'true'].includes(element.getAttribute('aria-haspopup') ?? '')
  return [...document.querySelectorAll(selector)].filter((element) => !hidden(element) && stays(element) && !inMenu(element))
}

async function auditTrigger(browser, options, name, lang, index) {
  const { context, page } = await openScreen(browser, options, name, lang)
  try {
    const list = await page.evaluateHandle(listTriggers, TRIGGERS)
    const element = (await list.getProperties()).get(String(index))
    if (!element) return null
    await element.asElement().click({ timeout: 2000 })
    await page.waitForSelector(OVERLAY, { state: 'visible', timeout: 1500 })
    await settle(page)
    return (await analyze(page)).violations
  } catch {
    return null
  } finally {
    await context.close()
  }
}

function violationKey(violation) {
  return `${violation.id}|${violation.nodes.map((node) => node.target.join(' ')).join(',')}`
}

async function audit(browser, options, name, lang) {
  const label = `${name}_${lang}`
  const entries = []
  const seen = new Set()
  const add = (where, violations) => {
    const fresh = violations.filter((violation) => !seen.has(violationKey(violation)))
    fresh.forEach((violation) => seen.add(violationKey(violation)))
    entries.push({ label: where, violations: fresh })
  }
  let opened
  try {
    opened = await openScreen(browser, options, name, lang)
    add(label, (await analyze(opened.page)).violations)
    if (!options.dialogs) return entries
    const list = await opened.page.evaluateHandle(listTriggers, TRIGGERS)
    const names = await list.evaluate((elements) =>
      elements.map((element) => (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)),
    )
    await opened.context.close()
    opened = null
    for (const [index, trigger] of names.slice(0, MAX_TRIGGERS).entries()) {
      const violations = await auditTrigger(browser, options, name, lang, index)
      if (violations) add(`${label} [${trigger || `#${index}`}]`, violations)
    }
  } catch (error) {
    entries.push({ label, violations: [], error: String(error.message).split('\n')[0] })
  } finally {
    if (opened) await opened.context.close()
  }
  return entries
}

function describe(result) {
  if (result.error) return [`${result.label} ERR ${result.error}`]
  return result.violations.map(
    (violation) =>
      `${result.label} ${violation.id} ${violation.impact} x${violation.nodes.length} ${violation.nodes[0]?.target.join(' ')}`,
  )
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const names = options.boards.length ? options.boards : Object.keys(screens)
  const unknown = names.filter((name) => !screens[name])
  if (unknown.length) {
    console.log(`unknown boards: ${unknown.join(', ')}`)
    process.exit(1)
  }
  const queue = names.flatMap((name) => options.langs.map((lang) => ({ name, lang })))
  const browser = await chromium.launch({ executablePath: CHROME })
  const results = []
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      results.push(...(await audit(browser, options, next.name, next.lang)))
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker))
  await browser.close()
  results.sort((a, b) => a.label.localeCompare(b.label))
  results.flatMap(describe).forEach((line) => console.log(line))
  const blocking = results.filter(
    (result) => result.error || result.violations.some((violation) => BLOCKING.has(violation.impact)),
  )
  console.log(`${results.length - blocking.length} of ${results.length} without serious or critical violations`)
  process.exit(blocking.length ? 1 : 0)
}

await main()
