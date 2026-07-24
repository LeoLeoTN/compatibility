import type { AnswersState } from '../types'

// Captures exactly what the AI analysis is built from (who answered what, with
// what value) so a cached dashboard can be checked for staleness later. Only
// values matter, not updatedAt — editing an answer to the same value shouldn't
// count as new data, but any changed or newly-answered question (old or newly
// added) will change this string.
export function computeAnswersSignature(answers: AnswersState): string {
  const entries: string[] = []
  for (const person of ['a', 'b'] as const) {
    for (const [questionId, answer] of Object.entries(answers[person])) {
      entries.push(`${person}:${questionId}:${answer.value}`)
    }
  }
  entries.sort()
  return entries.join('|')
}
