import type { AnswersState, Category, People, ReflectionsState } from '../types'

export function buildAnalysisPayload(
  categories: Category[],
  answers: AnswersState,
  reflections: ReflectionsState,
  people: People,
) {
  return {
    people,
    categories: categories.map((cat) => ({
      title: cat.title,
      description: cat.description,
      reflectionNote: reflections[cat.id]?.text || undefined,
      questions: cat.questions.map((q) => ({
        text: q.text,
        type: q.type,
        critical: q.critical ?? false,
        lowLabel: q.lowLabel,
        highLabel: q.highLabel,
        aAnswer: answers.a[q.id]?.value,
        bAnswer: answers.b[q.id]?.value,
      })),
    })),
  }
}
