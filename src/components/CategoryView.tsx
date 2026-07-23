import { useState } from 'react'
import type { AnswersState, Category, People, PersonKey, ReflectionsState } from '../types'
import { QuestionCard } from './QuestionCard'
import { computeBadge, computeCategoryScore, computeTopGaps } from '../lib/scoring'

interface Props {
  categories: Category[]
  category: Category
  answers: AnswersState
  people: People
  reflections: ReflectionsState
  onAnswer: (person: PersonKey, questionId: string, value: number | string) => void
  onSaveReflection: (categoryId: string, text: string) => void
  onBack: () => void
  onNavigateCategory: (categoryId: string) => void
}

export function CategoryView({
  categories,
  category,
  answers,
  people,
  reflections,
  onAnswer,
  onSaveReflection,
  onBack,
  onNavigateCategory,
}: Props) {
  const [index, setIndex] = useState(0)
  const [showNotes, setShowNotes] = useState(false)
  const question = category.questions[index]
  const score = computeCategoryScore(category, answers)
  const categoryIndex = categories.findIndex((c) => c.id === category.id)
  const note = reflections[category.id]?.text ?? ''
  const isComplete = score.answeredByBoth === score.totalQuestions
  const badge = computeBadge(score)
  const gaps = computeTopGaps(category, answers)
  const nextCategory = categories[categoryIndex + 1]

  return (
    <div
      dir={category.dir}
      className="min-h-screen bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950 px-4 py-6"
    >
      <div className="max-w-md mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            ← Home
          </button>
          <div dir="ltr" className="text-sm text-gray-500 dark:text-gray-400">
            Journey {categoryIndex + 1} / {categories.length}
          </div>
        </div>

        <div className="text-center space-y-1">
          <div className="text-3xl">{category.emoji}</div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{category.title}</h2>
          <p className="text-xs text-gray-400">{category.description}</p>
        </div>

        <div className="flex gap-1.5 justify-center flex-wrap">
          {category.questions.map((q, i) => {
            const answered = answers.a[q.id] !== undefined && answers.b[q.id] !== undefined
            return (
              <button
                key={q.id}
                onClick={() => setIndex(i)}
                className={`w-2.5 h-2.5 rounded-full transition ${
                  i === index
                    ? 'bg-rose-500 scale-125'
                    : answered
                      ? 'bg-emerald-400'
                      : 'bg-gray-200 dark:bg-gray-700'
                }`}
                aria-label={`Question ${i + 1}`}
              />
            )
          })}
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-5 min-h-[280px]">
          <QuestionCard
            key={question.id}
            question={question}
            answers={answers}
            people={people}
            onAnswer={onAnswer}
          />
        </div>

        <div className="flex justify-between gap-3">
          <button
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 py-2 text-sm disabled:opacity-40 text-gray-700 dark:text-gray-300"
          >
            Previous
          </button>
          <button
            disabled={index === category.questions.length - 1}
            onClick={() => setIndex((i) => Math.min(category.questions.length - 1, i + 1))}
            className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 py-2 text-sm disabled:opacity-40 text-gray-700 dark:text-gray-300"
          >
            Next
          </button>
        </div>

        {isComplete && (
          <div
            dir="ltr"
            className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-5 space-y-4"
          >
            <div className="text-center space-y-1">
              <div className="text-3xl">{badge?.emoji}</div>
              <div className="font-semibold text-gray-900 dark:text-gray-100">
                Journey complete: {badge?.title}
              </div>
              <div className="text-xs text-gray-400">
                {people.a} &amp; {people.b} finished{' '}
                <span dir="auto">{category.title}</span>
              </div>
            </div>

            {score.alignment !== null && (
              <div className="text-center">
                <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                  {score.alignment}%
                </div>
                <div className="text-xs text-gray-400">alignment in this journey</div>
              </div>
            )}

            {gaps.length > 0 ? (
              <div className="text-start rounded-lg bg-amber-50 dark:bg-amber-950 p-3 text-sm space-y-1.5">
                <div className="font-medium text-amber-700 dark:text-amber-400">Worth talking through</div>
                {gaps.map((g) => (
                  <div
                    key={g.questionId}
                    dir="auto"
                    className="text-amber-700/80 dark:text-amber-400/80"
                  >
                    • {g.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-sm text-emerald-600 dark:text-emerald-400">
                You're closely aligned across this journey.
              </div>
            )}

            <div>
              <button
                onClick={() => setShowNotes((v) => !v)}
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                💬 Reflection notes {showNotes ? '▲' : '▼'}
              </button>
              {showNotes && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-gray-400">
                    What surprised you most in this category? What did you agree on?
                  </p>
                  <textarea
                    dir="auto"
                    defaultValue={note}
                    onBlur={(e) => onSaveReflection(category.id, e.target.value)}
                    rows={4}
                    placeholder="Write your shared notes here..."
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
                  />
                </div>
              )}
            </div>

            <button
              onClick={() => (nextCategory ? onNavigateCategory(nextCategory.id) : onBack())}
              className="w-full rounded-lg bg-rose-500 hover:bg-rose-600 text-white py-2.5 font-medium transition"
            >
              {nextCategory ? (
                <>
                  Continue to <span dir="auto">{nextCategory.title}</span> →
                </>
              ) : (
                'Back to dashboard'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
