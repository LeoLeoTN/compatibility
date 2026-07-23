import type { AnswersState, Category } from '../types'

const SLIDER_MAX = 10
export const CRITICAL_DIFF_THRESHOLD = 4

export interface CategoryScore {
  categoryId: string
  alignment: number | null
  answeredByBoth: number
  totalQuestions: number
  needsDiscussion: string[]
}

function bothAnswered(answers: AnswersState, questionId: string) {
  return answers.a[questionId] !== undefined && answers.b[questionId] !== undefined
}

export function computeCategoryScore(category: Category, answers: AnswersState): CategoryScore {
  const sliderQuestions = category.questions.filter((q) => q.type === 'slider')
  let alignmentSum = 0
  let alignmentCount = 0
  const needsDiscussion: string[] = []

  for (const q of sliderQuestions) {
    if (!bothAnswered(answers, q.id)) continue
    const aVal = Number(answers.a[q.id].value)
    const bVal = Number(answers.b[q.id].value)
    const diff = Math.abs(aVal - bVal)
    const alignment = 100 - (diff / SLIDER_MAX) * 100
    alignmentSum += alignment
    alignmentCount += 1
    if (q.critical && diff >= CRITICAL_DIFF_THRESHOLD) {
      needsDiscussion.push(q.id)
    }
  }

  const answeredByBoth = category.questions.filter((q) => bothAnswered(answers, q.id)).length

  return {
    categoryId: category.id,
    alignment: alignmentCount > 0 ? Math.round(alignmentSum / alignmentCount) : null,
    answeredByBoth,
    totalQuestions: category.questions.length,
    needsDiscussion,
  }
}

export function computeOverallScore(categories: Category[], answers: AnswersState) {
  const scores = categories
    .map((c) => computeCategoryScore(c, answers))
    .filter((s) => s.alignment !== null) as (CategoryScore & { alignment: number })[]

  if (scores.length === 0) return null
  const sum = scores.reduce((acc, s) => acc + s.alignment, 0)
  return Math.round(sum / scores.length)
}

export function alignmentColor(alignment: number | null) {
  if (alignment === null) return 'bg-gray-300 dark:bg-gray-600'
  if (alignment >= 80) return 'bg-emerald-500'
  if (alignment >= 60) return 'bg-amber-500'
  return 'bg-rose-500'
}

export interface Badge {
  emoji: string
  title: string
}

export function computeBadge(score: CategoryScore): Badge | null {
  if (score.answeredByBoth < score.totalQuestions) return null
  if (score.needsDiscussion.length > 0) return { emoji: '🌉', title: 'Bridge Builders' }
  if (score.alignment !== null && score.alignment >= 85) return { emoji: '🤝', title: 'Common Ground' }
  return { emoji: '💬', title: 'Honest Conversations' }
}

const GAP_THRESHOLD = 3

export interface GapInsight {
  questionId: string
  text: string
  diff: number
}

export function computeTopGaps(category: Category, answers: AnswersState, limit = 2): GapInsight[] {
  const gaps: GapInsight[] = []
  for (const q of category.questions) {
    if (q.type !== 'slider') continue
    if (!bothAnswered(answers, q.id)) continue
    const diff = Math.abs(Number(answers.a[q.id].value) - Number(answers.b[q.id].value))
    if (diff >= GAP_THRESHOLD) gaps.push({ questionId: q.id, text: q.text, diff })
  }
  return gaps.sort((x, y) => y.diff - x.diff).slice(0, limit)
}
