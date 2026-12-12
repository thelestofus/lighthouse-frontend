import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const options = { compliance: 'mock', learning: 'mock', auth: 'demo' }
for (const argument of process.argv.slice(2)) {
  const match = /^--(compliance|learning|auth)=(\w+)$/.exec(argument)
  if (!match) throw new Error(`Unknown option ${argument}. Use --compliance=mock|real --learning=mock|real --auth=demo|keycloak`)
  options[match[1]] = match[2]
}

const mockPort = process.env.MOCK_PORT ?? '8090'
const mockUrl = `http://127.0.0.1:${mockPort}`
const target = (side, realUrl) => (options[side] === 'real' ? realUrl : mockUrl)
const children = []

function run(command, args, env) {
  const child = spawn(command, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } })
  child.on('exit', (code) => {
    for (const other of children) if (other !== child && other.exitCode === null) other.kill('SIGTERM')
    process.exitCode = code ?? 0
  })
  children.push(child)
}

run(process.execPath, ['mock/server.ts'], { MOCK_PORT: mockPort })
run(path.join(root, 'node_modules', '.bin', 'vite'), ['--host', '127.0.0.1', '--port', process.env.PORT ?? '5273', '--strictPort'], {
  VITE_DATA_SOURCE: 'api',
  VITE_AUTH_MODE: options.auth,
  LIGHTHOUSE_MOCK_URL: mockUrl,
  LIGHTHOUSE_COMPLIANCE_URL: target('compliance', process.env.LIGHTHOUSE_COMPLIANCE_URL ?? 'http://localhost:8081'),
  LIGHTHOUSE_LEARNING_URL: target('learning', process.env.LIGHTHOUSE_LEARNING_URL ?? 'http://localhost:8082'),
})
console.log(`Lighthouse dev: compliance=${options.compliance} learning=${options.learning} auth=${options.auth}`)

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    for (const child of children) if (child.exitCode === null) child.kill('SIGTERM')
  })
}
