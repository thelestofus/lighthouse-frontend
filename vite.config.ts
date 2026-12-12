import fs from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { omitFixtures } from './vite.omit-fixtures.ts'

function fixtureRoutesTo(mockUrl: string | undefined): Record<string, string> {
  if (!mockUrl) return {}
  const routes: Record<string, { path: string }> = JSON.parse(fs.readFileSync('src/services/data-routes.json', 'utf8'))
  return Object.fromEntries(Object.values(routes).map(({ path }) => [`^${path}(/|\\?|$)`, mockUrl]))
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  return {
    plugins: [react(), ...(env.VITE_DATA_SOURCE === 'api' ? [omitFixtures()] : [])],
    build: { chunkSizeWarningLimit: 2000 },
    server: {
      proxy: {
        ...fixtureRoutesTo(env.LIGHTHOUSE_MOCK_URL),
        '/api/compliance': env.LIGHTHOUSE_COMPLIANCE_URL || 'http://localhost:8081',
        '/api/learning': env.LIGHTHOUSE_LEARNING_URL || 'http://localhost:8082',
      },
    },
  }
})
