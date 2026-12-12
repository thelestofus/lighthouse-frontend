export interface PolicyShape {
  enabled: boolean
  model: string
  prompt: string
  skills: readonly string[]
  tools: readonly string[]
  sections?: Readonly<Record<string, string>>
}

export type PolicyChange = 'enabled' | 'model' | 'skills' | 'tools' | 'sections' | 'prompt'

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item))
}

function sameSections(a: Readonly<Record<string, string>> = {}, b: Readonly<Record<string, string>> = {}): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}

export function policyChanges(base: PolicyShape, draft: PolicyShape): PolicyChange[] {
  const changes: PolicyChange[] = []
  if (base.enabled !== draft.enabled) changes.push('enabled')
  if (base.model !== draft.model) changes.push('model')
  if (!sameSet(base.skills, draft.skills)) changes.push('skills')
  if (!sameSet(base.tools, draft.tools)) changes.push('tools')
  if (!sameSections(base.sections, draft.sections)) changes.push('sections')
  if (base.prompt !== draft.prompt) changes.push('prompt')
  return changes
}

export function toggled(items: readonly string[], item: string, on: boolean): string[] {
  return on ? [...items.filter((name) => name !== item), item] : items.filter((name) => name !== item)
}

export function withSection(sections: Readonly<Record<string, string>> = {}, key: string, text: string, defaultText: string): Record<string, string> {
  const rest = Object.fromEntries(Object.entries(sections).filter(([name]) => name !== key))
  return text === defaultText ? rest : { ...rest, [key]: text }
}

export function approximateTokens(text: string): number {
  return Math.round(text.length / 4)
}
