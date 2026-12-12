import type { AskActivity, AskOutcome, AskProgress } from '../services/types/ask'

export interface ActivityGroup {
  activity: AskActivity
  outcome: AskOutcome
  count: number
  elapsedMs: number
}

export function groupActivity(steps: readonly AskProgress[]): ActivityGroup[] {
  return steps.reduce<ActivityGroup[]>((groups, step) => {
    const last = groups.at(-1)
    if (last && last.activity === step.activity && last.outcome === step.outcome) {
      return [...groups.slice(0, -1), { ...last, count: last.count + 1, elapsedMs: step.elapsedMs }]
    }
    return [...groups, { activity: step.activity, outcome: step.outcome, count: 1, elapsedMs: step.elapsedMs }]
  }, [])
}

export function wholeSeconds(ms: number): number {
  return Math.max(0, Math.round(ms / 1000))
}
