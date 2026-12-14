import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import type { MockCourse } from './catalogue.ts'
import { EMPLOYEE_ID, teamNames } from './learning-assignments.ts'

interface Module {
  courseId: string
  mandatory: boolean
}

interface Seed {
  pathId: string
  title: string
  personId: string
  assignedOn: string
  dueOn: string
  modules: (Module & { moduleId: string; completedOn: string | null })[]
}

interface Definition {
  pathId: string
  title: string
  revision: number
  modules: Module[]
}

function input(request: MockRequest): Record<string, unknown> {
  try {
    return JSON.parse(request.body.toString()) ?? {}
  } catch {
    return {}
  }
}

function validModule(item: unknown): item is Module {
  return typeof item === 'object' && item !== null && 'courseId' in item && typeof item.courseId === 'string'
    && 'mandatory' in item && typeof item.mandatory === 'boolean'
}

const roles = ['manager', 'training']
const base = '/api/learning/paths'

export function createPathRoutes(courses: MockCourse[], seed: Seed): MockRoute[] {
  const paths: Definition[] = [{ pathId: seed.pathId, title: seed.title, modules: seed.modules, revision: 0 }]
  const assigned = [{ pathId: seed.pathId, personId: EMPLOYEE_ID, assignedOn: seed.assignedOn, dueOn: seed.dueOn }]
  const reports = teamNames()
  const visible = (request: MockRequest, id: string) => !request.roles?.includes('manager') || reports.has(id)

  function view(path: Definition, personId?: string) {
    const record = assigned.find((item) => item.pathId === path.pathId && item.personId === personId)
    const modules = path.modules.map(({ courseId, mandatory }, index) => {
      const course = courses.find((item) => item.id === courseId)
      const original = seed.modules.find((item) => item.courseId === courseId)
      const completedOn = personId === EMPLOYEE_ID ? original?.completedOn ?? null : null
      return { courseId, mandatory, title: course?.title ?? courseId, active: course?.active ?? false, provider: course?.provider ?? '',
        number: index + 1, moduleId: original?.moduleId ?? courseId, completed: !!completedOn, completedOn, completionEvidence: null }
    })
    const mandatoryModules = modules.filter((item) => item.mandatory).length
    const completedModules = modules.filter((item) => item.mandatory && item.completed).length
    const percent = record && mandatoryModules ? Math.floor(100 * completedModules / mandatoryModules) : null
    return { ...path, available: modules.every((item) => item.active) && mandatoryModules > 0, modules,
      assignedOn: record?.assignedOn ?? null, dueOn: record?.dueOn ?? null, mandatoryModules, completedModules, percent }
  }

  function catalogue(request: MockRequest): MockReply {
    const params = request.url.searchParams
    const id = params.get('personId') ?? undefined
    if (id && !visible(request, id)) return { status: 404 }
    const term = params.get('q')?.toLowerCase() ?? ''
    const found = paths.filter((item) => (item.title + ' ' + item.pathId).toLowerCase().includes(term))
    const page = Number(params.get('page') ?? 0)
    const size = Number(params.get('size') ?? 20)
    const items = found.slice(page * size, (page + 1) * size).map((path) => view(path, id))
    return { status: 200, body: { items, page, size, totalPages: Math.ceil(found.length / size), totalItems: found.length } }
  }

  function save(request: MockRequest): MockReply {
    const { title, revision, modules } = input(request)
    if (typeof title !== 'string' || !title.trim() || title.length > 160 || !Array.isArray(modules) || !modules.every(validModule)
      || !modules.some((item) => item.mandatory) || modules.length > 100 || new Set(modules.map((item) => item.courseId)).size !== modules.length) return { status: 400 }
    if (!modules.every((item) => courses.some((course) => course.id === item.courseId && course.active))) return { status: 409 }
    const current = paths.find((path) => path.pathId === request.params.id)
    if (request.method === 'PUT' && !current) return { status: 404 }
    if (current && revision !== current.revision) return { status: 409 }
    const path = current ?? { pathId: 'LP' + String(paths.length + 1).padStart(3, '0'), title, modules, revision: 0 }
    if (current) Object.assign(current, { title, modules, revision: current.revision + 1 })
    else paths.push(path)
    return { status: current ? 200 : 201, body: view(path) }
  }

  function assign(request: MockRequest): MockReply {
    const { personId, targetDate, revision } = input(request)
    const today = new Date().toISOString().slice(0, 10)
    if (typeof personId !== 'string' || !personId || typeof targetDate !== 'string' || targetDate < today) return { status: 400 }
    const path = paths.find((item) => item.pathId === request.params.id)
    if (!path || !visible(request, personId)) return { status: 404 }
    if (path.revision !== revision || !view(path).available) return { status: 409 }
    const prior = assigned.find((item) => item.personId === personId && item.pathId === path.pathId)
    if (!prior) assigned.push({ pathId: path.pathId, personId, assignedOn: today, dueOn: targetDate })
    return { status: 200, body: { pathId: path.pathId, personId, targetDate: prior?.dueOn ?? targetDate, created: !prior } }
  }

  const mine = () => paths.map((path) => view(path, EMPLOYEE_ID)).filter((path) => path.assignedOn).map((path) => ({
    ...path, id: path.pathId, personId: seed.personId, validationError: null,
    status: path.percent === 100 ? 'COMPLETE' : path.percent ? 'IN_PROGRESS' : 'NOT_STARTED',
  }))

  return [
    { method: 'GET', pattern: base + '/mine', roles: ['employee'], handle: () => ({ status: 200, body: mine() }) },
    { method: 'GET', pattern: base + '/catalogue', roles, handle: catalogue },
    { method: 'POST', pattern: base, roles: ['training'], handle: save },
    { method: 'PUT', pattern: base + '/:id', roles: ['training'], handle: save },
    { method: 'POST', pattern: base + '/:id/assignments', roles, handle: assign },
  ]
}
