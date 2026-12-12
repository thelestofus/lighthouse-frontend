import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SAMPLES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../samples/training-ops')

export function readSample<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(SAMPLES, name), 'utf8')) as T
}

export function pageOf<T>(items: readonly T[], url: URL): { items: T[]; page: number; size: number; totalItems: number; totalPages: number } {
  const page = Math.max(Number(url.searchParams.get('page') ?? 0), 0)
  const size = Math.min(Math.max(Number(url.searchParams.get('size') ?? 20), 1), 200)
  return { items: items.slice(page * size, (page + 1) * size), page, size, totalItems: items.length, totalPages: Math.ceil(items.length / size) }
}
