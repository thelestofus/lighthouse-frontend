const MAX_QUESTIONS = 3

interface AskedTurn {
  question: string
  followUps?: readonly string[]
}

function key(question: string): string {
  return question.trim().toLocaleLowerCase()
}

export function nextQuestions(turns: readonly AskedTurn[], defaults: readonly string[]): string[] {
  const asked = new Set(turns.map((turn) => key(turn.question)))
  const latest = [...turns].reverse().find((turn) => (turn.followUps?.length ?? 0) > 0)
  const pool = latest?.followUps ?? defaults
  return pool.filter((question) => !asked.has(key(question))).slice(0, MAX_QUESTIONS)
}
