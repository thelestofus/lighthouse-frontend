import { useReducer, useRef } from 'react'

type Values = Record<string, unknown>
type Update = Values | ((state: Values) => Values)

export class DCLogic {
  props: Values = {}
  state: Values = {}

  setState(update: Update): void {
    this.state = { ...this.state, ...(typeof update === 'function' ? update(this.state) : update) }
  }

  renderVals(): Values {
    return {}
  }
}

export function useDC(Logic: new () => DCLogic): Values {
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const ref = useRef<DCLogic | null>(null)
  if (!ref.current) {
    const logic = new Logic()
    const apply = logic.setState.bind(logic)
    logic.setState = (update: Update) => {
      apply(update)
      rerender()
    }
    ref.current = logic
  }
  return ref.current.renderVals()
}

export function g(scope: Values, path: string): unknown {
  let value: unknown = scope
  for (const key of path.split('.')) {
    if (value == null || !(key in Object(value))) return undefined
    value = (value as Values)[key]
  }
  return value
}

export function s(scope: Values, path: string): string {
  const value = g(scope, path)
  return value == null ? '' : String(value)
}

export function h(scope: Values, path: string): ((event: unknown) => void) | undefined {
  const value = g(scope, path)
  return typeof value === 'function' ? (value as (event: unknown) => void) : undefined
}
