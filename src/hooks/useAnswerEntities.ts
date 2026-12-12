import { useEffect, useState } from 'react'
import { paths } from '../app/paths'
import { EMPTY_DIRECTORY, entityDirectory } from '../lib/answerEntities'
import type { AnswerEntity, EntityDirectory } from '../lib/answerEntities'
import type { Role } from '../services/session'
import { getTeamData } from '../services/team'

type EntitySource = () => Promise<readonly AnswerEntity[]>

const teamMembers: EntitySource = async () => (await getTeamData()).rows.map((row) => ({ name: row.name, to: paths.manager.person(row.id) }))

const SOURCES: Partial<Record<Role, readonly EntitySource[]>> = {
  Manager: [teamMembers],
}

const CACHE_MS = 5 * 60_000
const cache = new Map<Role, { at: number; directory: Promise<EntityDirectory> }>()

async function load(sources: readonly EntitySource[]): Promise<EntityDirectory> {
  const results = await Promise.allSettled(sources.map((source) => source()))
  return entityDirectory(results.flatMap((result) => (result.status === 'fulfilled' ? result.value : [])))
}

function directoryFor(role: Role): Promise<EntityDirectory> {
  const sources = SOURCES[role]
  if (!sources) return Promise.resolve(EMPTY_DIRECTORY)
  const cached = cache.get(role)
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.directory
  const directory = load(sources)
  cache.set(role, { at: Date.now(), directory })
  return directory
}

export function useAnswerEntities(role: Role | undefined): EntityDirectory {
  const [loaded, setLoaded] = useState<{ role: Role; directory: EntityDirectory } | null>(null)
  useEffect(() => {
    if (!role) return
    let alive = true
    void directoryFor(role).then((directory) => {
      if (alive) setLoaded({ role, directory })
    })
    return () => {
      alive = false
    }
  }, [role])
  return loaded && loaded.role === role ? loaded.directory : EMPTY_DIRECTORY
}
