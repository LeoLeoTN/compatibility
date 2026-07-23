import { computeBadge, computeCategoryScore, computeOverallScore, alignmentColor } from '../lib/scoring'
import type { AnswersState, Category, People } from '../types'

interface Props {
  categories: Category[]
  answers: AnswersState
  people: People
  onOpenCategory: (id: string) => void
  onOpenAdmin: () => void
  onOpenAnalysis: () => void
}

export function Home({
  categories,
  answers,
  people,
  onOpenCategory,
  onOpenAdmin,
  onOpenAnalysis,
}: Props) {
  const overall = computeOverallScore(categories, answers)
  const totalQuestions = categories.reduce((sum, c) => sum + c.questions.length, 0)
  const answeredByBoth = categories.reduce(
    (sum, c) => sum + computeCategoryScore(c, answers).answeredByBoth,
    0,
  )
  const completion = Math.round((answeredByBoth / totalQuestions) * 100)
  const allAnswered = totalQuestions > 0 && answeredByBoth === totalQuestions

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950 px-4 py-8">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1">
          <div className="text-4xl">🧭</div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Marriage Compass</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            <span className="text-rose-600 dark:text-rose-400 font-medium">{people.a}</span>
            {' & '}
            <span className="text-violet-600 dark:text-violet-400 font-medium">{people.b}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-5 text-center space-y-3">
          <div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Overall alignment</div>
            <div className="text-4xl font-bold text-gray-900 dark:text-gray-100">
              {overall === null ? '—' : `${overall}%`}
            </div>
          </div>
          <div>
            <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
            <div className="text-xs text-gray-400 mt-1">{completion}% of questions answered by both</div>
          </div>
        </div>

        <button
          disabled={!allAnswered}
          onClick={onOpenAnalysis}
          className={`w-full rounded-xl py-3 font-medium transition ${
            allAnswered
              ? 'bg-gradient-to-r from-violet-500 to-rose-500 text-white hover:opacity-90'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
          }`}
        >
          {allAnswered
            ? '🧠 Get AI Compatibility Analysis'
            : `🧠 Answer everything to unlock (${completion}%)`}
        </button>

        <div className="space-y-3">
          {categories.map((cat) => {
            const score = computeCategoryScore(cat, answers)
            const progress = Math.round((score.answeredByBoth / score.totalQuestions) * 100)
            const badge = computeBadge(score)
            return (
              <button
                key={cat.id}
                dir={cat.dir}
                onClick={() => onOpenCategory(cat.id)}
                className="w-full text-start rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 flex items-center gap-4 hover:border-rose-200 dark:hover:border-rose-900 transition"
              >
                <div className="text-3xl">{cat.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium text-gray-900 dark:text-gray-100">{cat.title}</div>
                    <div className="flex items-center gap-2 shrink-0 text-xs">
                      {badge && <span title={badge.title}>{badge.emoji}</span>}
                      {score.needsDiscussion.length > 0 && <span>🚩 {score.needsDiscussion.length}</span>}
                    </div>
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {score.answeredByBoth}/{score.totalQuestions} answered
                  </div>
                  <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden mt-2">
                    <div
                      className={`h-full ${alignmentColor(score.alignment)} transition-all`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
                <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 w-12 text-end">
                  {score.alignment === null ? '—' : `${score.alignment}%`}
                </div>
              </button>
            )
          })}
        </div>

        <div className="text-center pt-2">
          <button
            onClick={onOpenAdmin}
            className="text-xs text-gray-300 dark:text-gray-600 hover:text-gray-400 dark:hover:text-gray-500"
          >
            ⚙ Admin
          </button>
        </div>
      </div>
    </div>
  )
}
