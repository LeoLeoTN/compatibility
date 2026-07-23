import type { Category, Question } from '../types'

export interface CustomContent {
  categories: Category[]
  extraQuestions: Record<string, Question[]>
}

export const EMPTY_CUSTOM_CONTENT: CustomContent = { categories: [], extraQuestions: {} }

export function mergeCategories(builtIn: Category[], custom: CustomContent): Category[] {
  const withExtras = (cat: Category): Category => ({
    ...cat,
    questions: [...cat.questions, ...(custom.extraQuestions[cat.id] ?? [])],
  })
  return [...builtIn.map(withExtras), ...custom.categories.map(withExtras)]
}

export function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export interface DisabledContent {
  categoryIds: string[]
  questionIds: string[]
}

export const EMPTY_DISABLED_CONTENT: DisabledContent = { categoryIds: [], questionIds: [] }

export function applyDisabled(categories: Category[], disabled: DisabledContent): Category[] {
  return categories
    .filter((c) => !disabled.categoryIds.includes(c.id))
    .map((c) => ({
      ...c,
      questions: c.questions.filter((q) => !disabled.questionIds.includes(q.id)),
    }))
    .filter((c) => c.questions.length > 0)
}
