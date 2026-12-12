export interface PolicyShape {
  enabled: boolean
  model: string
  prompt: string
  skills: readonly string[]
  tools: readonly string[]
}

export type PolicyChange = 'enabled' | 'model' | 'skills' | 'tools' | 'prompt'

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item))
}

export function policyChanges(base: PolicyShape, draft: PolicyShape): PolicyChange[] {
  const changes: PolicyChange[] = []
  if (base.enabled !== draft.enabled) changes.push('enabled')
  if (base.model !== draft.model) changes.push('model')
  if (!sameSet(base.skills, draft.skills)) changes.push('skills')
  if (!sameSet(base.tools, draft.tools)) changes.push('tools')
  if (base.prompt !== draft.prompt) changes.push('prompt')
  return changes
}

export function toggled(items: readonly string[], item: string, on: boolean): string[] {
  return on ? [...items.filter((name) => name !== item), item] : items.filter((name) => name !== item)
}
