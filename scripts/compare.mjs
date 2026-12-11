import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const designDir = path.resolve(root, '..', 'design')
const referenceDir = path.join(designDir, 'reference')
const boardsDir = path.join(designDir, 'boards')
const screens = JSON.parse(fs.readFileSync(path.join(root, 'src', 'app', 'screens.json'), 'utf8'))
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const ALL_LANGS = ['en', 'pt', 'es', 'fr']
const PARALLEL = 4

function parseArgs(argv) {
  const options = { base: 'http://127.0.0.1:5273', langs: ALL_LANGS, out: '.compare', boards: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') options.base = argv[++i]
    else if (argv[i] === '--langs') options.langs = argv[++i].split(',')
    else if (argv[i] === '--out') options.out = argv[++i]
    else options.boards.push(argv[i])
  }
  return options
}

function boardWidth(name) {
  const source = fs.readFileSync(path.join(boardsDir, `${name}.dc.html`), 'utf8')
  return JSON.parse(source.match(/data-props='([^']*)'/)[1]).$preview.width
}

function referenceFile(name, lang) {
  return path.join(referenceDir, lang === 'en' ? `${name}.png` : `${name}_${lang}.png`)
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

async function screenshot(browser, options, name, lang) {
  const screen = screens[name]
  const page = await browser.newPage({
    viewport: { width: screen.width ?? boardWidth(name), height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.addInitScript(
    ({ lang, theme, role }) => {
      localStorage.setItem('lighthouse.lang', lang)
      localStorage.setItem('lighthouse.theme', theme)
      if (role) localStorage.setItem('lighthouse.session', role)
      else localStorage.removeItem('lighthouse.session')
    },
    { lang, theme: screen.theme ?? 'light', role: screen.role ?? null },
  )
  try {
    await page.goto(options.base + screen.path)
    await settle(page)
    return { shot: await page.screenshot({ fullPage: true }), errors }
  } finally {
    await page.close()
  }
}

function diffInPage([shotBase64, referenceBase64]) {
  const load = (data) =>
    new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('image decode failed'))
      image.src = `data:image/png;base64,${data}`
    })
  const pixels = (image) => {
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.drawImage(image, 0, 0)
    return { canvas, context, data: context.getImageData(0, 0, image.width, image.height) }
  }
  return Promise.all([load(shotBase64), load(referenceBase64)]).then(([shot, reference]) => {
    if (shot.width !== reference.width || shot.height !== reference.height) {
      return { size: `${shot.width}x${shot.height} vs ${reference.width}x${reference.height}` }
    }
    const a = pixels(shot)
    const b = pixels(reference)
    const marked = b.context.getImageData(0, 0, reference.width, reference.height)
    let diff = 0
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -1
    let y1 = -1
    for (let i = 0; i < a.data.data.length; i += 4) {
      const da = a.data.data
      const db = b.data.data
      if (Math.abs(da[i] - db[i]) > 16 || Math.abs(da[i + 1] - db[i + 1]) > 16 || Math.abs(da[i + 2] - db[i + 2]) > 16) {
        diff++
        const p = i / 4
        const x = p % reference.width
        const y = Math.floor(p / reference.width)
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
        marked.data[i] = 255
        marked.data[i + 1] = 0
        marked.data[i + 2] = 0
        marked.data[i + 3] = 255
      }
    }
    const result = { diff, total: a.data.data.length / 4, box: diff ? `${x0},${y0} to ${x1},${y1}` : '' }
    if (diff) {
      b.context.putImageData(marked, 0, 0)
      result.diffImage = b.canvas.toDataURL('image/png').split(',')[1]
    }
    return result
  })
}

async function runCase(browser, diffPage, options, name, lang) {
  const label = `${name}_${lang}`
  const reference = referenceFile(name, lang)
  if (!fs.existsSync(reference)) return { label, failure: 'no reference image' }
  try {
    const { shot, errors } = await screenshot(browser, options, name, lang)
    const result = await diffPage.evaluate(diffInPage, [shot.toString('base64'), fs.readFileSync(reference).toString('base64')])
    const identical = !result.size && result.diff === 0
    if (!identical) {
      fs.writeFileSync(path.join(options.out, `${label}.png`), shot)
      if (result.diffImage) fs.writeFileSync(path.join(options.out, `${label}.diff.png`), Buffer.from(result.diffImage, 'base64'))
    }
    const problems = []
    if (result.size) problems.push(`size ${result.size}`)
    else if (result.diff) problems.push(`diff ${result.diff} px (${((result.diff / result.total) * 100).toFixed(3)}%) ${result.box}`)
    if (errors.length) problems.push(`ERR ${errors.slice(0, 2).join(' | ').slice(0, 200)}`)
    return { label, failure: problems.join(' ') || null }
  } catch (error) {
    return { label, failure: `ERR ${String(error.message).split('\n')[0]}` }
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const names = options.boards.length ? options.boards : Object.keys(screens)
  const unknown = names.filter((name) => !screens[name])
  if (unknown.length) {
    console.log(`unknown boards: ${unknown.join(', ')}`)
    process.exit(1)
  }
  fs.mkdirSync(options.out, { recursive: true })
  const cases = names.flatMap((name) => options.langs.map((lang) => ({ name, lang })))
  const browser = await chromium.launch({ executablePath: CHROME })
  const results = []
  const queue = [...cases]
  const worker = async () => {
    const diffPage = await browser.newPage()
    for (let next = queue.shift(); next; next = queue.shift()) {
      results.push(await runCase(browser, diffPage, options, next.name, next.lang))
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL, cases.length) }, worker))
  await browser.close()
  const failures = results.filter((result) => result.failure).sort((a, b) => a.label.localeCompare(b.label))
  for (const failure of failures) console.log(failure.label.padEnd(32), failure.failure)
  console.log(`${results.length - failures.length} of ${results.length} identical`)
  process.exit(failures.length ? 1 : 0)
}

await main()
