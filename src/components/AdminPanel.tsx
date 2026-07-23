import { useState } from 'react'
import type { Category, Question, QuestionType } from '../types'
import type { CustomContent, DisabledContent } from '../lib/customContent'
import { makeId } from '../lib/customContent'

const ADMIN_PASSWORD = 'IlyesSywar'
const UNLOCK_KEY = 'mc_admin_unlocked'

interface Props {
  allCategories: Category[]
  disabledContent: DisabledContent
  customContent: CustomContent
  coupleCode?: string
  onAddCategory: (category: { title: string; emoji: string; description: string }) => void
  onAddQuestion: (categoryId: string, question: Question) => void
  onDeleteCustomCategory: (categoryId: string) => void
  onDeleteCustomQuestion: (categoryId: string, questionId: string) => void
  onToggleCategoryDisabled: (categoryId: string) => void
  onToggleQuestionDisabled: (questionId: string) => void
  onBack: () => void
}

export function AdminPanel({
  allCategories,
  disabledContent,
  customContent,
  coupleCode,
  onAddCategory,
  onAddQuestion,
  onDeleteCustomCategory,
  onDeleteCustomQuestion,
  onToggleCategoryDisabled,
  onToggleQuestionDisabled,
  onBack,
}: Props) {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(UNLOCK_KEY) === '1')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div className="w-full max-w-sm space-y-5 text-center">
          <div className="text-4xl">🔒</div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Admin Panel</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Enter the admin password to continue.</p>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (password === ADMIN_PASSWORD) {
                  sessionStorage.setItem(UNLOCK_KEY, '1')
                  setUnlocked(true)
                } else {
                  setError(true)
                }
              }
            }}
            placeholder="Password"
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-center text-gray-900 dark:text-gray-100"
          />
          {error && <p className="text-sm text-rose-500">Incorrect password.</p>}
          <button
            onClick={() => {
              if (password === ADMIN_PASSWORD) {
                sessionStorage.setItem(UNLOCK_KEY, '1')
                setUnlocked(true)
              } else {
                setError(true)
              }
            }}
            className="w-full rounded-lg bg-rose-500 hover:bg-rose-600 text-white py-2.5 font-medium transition"
          >
            Unlock
          </button>
          <button onClick={onBack} className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            ← Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950 px-4 py-6">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            ← Home
          </button>
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300">🛠 Admin Panel</div>
        </div>

        {coupleCode && (
          <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 text-center space-y-1">
            <div className="text-xs text-gray-400">Your couple code</div>
            <div className="text-xl font-bold tracking-widest text-rose-600 dark:text-rose-400">
              {coupleCode}
            </div>
            <p className="text-xs text-gray-400">Share this and your PIN so your partner can join.</p>
          </div>
        )}

        <AddCategoryForm onAddCategory={onAddCategory} />
        <AddQuestionForm categories={allCategories} onAddQuestion={onAddQuestion} />
        <ManageCategoriesList
          categories={allCategories}
          disabledContent={disabledContent}
          onToggleCategoryDisabled={onToggleCategoryDisabled}
          onToggleQuestionDisabled={onToggleQuestionDisabled}
        />
        <CustomContentList
          categories={allCategories}
          customContent={customContent}
          onDeleteCustomCategory={onDeleteCustomCategory}
          onDeleteCustomQuestion={onDeleteCustomQuestion}
        />
      </div>
    </div>
  )
}

function ManageCategoriesList({
  categories,
  disabledContent,
  onToggleCategoryDisabled,
  onToggleQuestionDisabled,
}: {
  categories: Category[]
  disabledContent: DisabledContent
  onToggleCategoryDisabled: (categoryId: string) => void
  onToggleQuestionDisabled: (questionId: string) => void
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const disabledCategorySet = new Set(disabledContent.categoryIds)
  const disabledQuestionSet = new Set(disabledContent.questionIds)

  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 space-y-3">
      <div>
        <div className="font-medium text-gray-900 dark:text-gray-100">Manage journeys &amp; questions</div>
        <p className="text-xs text-gray-400 mt-0.5">
          Disable a journey or a single question to exclude it from compatibility scoring — useful for
          putting a topic on hold and seeing how it changes the results.
        </p>
      </div>
      <div className="space-y-1.5">
        {categories.map((cat) => {
          const catDisabled = disabledCategorySet.has(cat.id)
          const isExpanded = expandedId === cat.id
          return (
            <div key={cat.id} className="border border-gray-100 dark:border-gray-800 rounded-lg">
              <div className="flex items-center gap-2 p-2">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : cat.id)}
                  className="flex-1 flex items-center gap-2 text-sm min-w-0"
                >
                  <span className="text-gray-400 shrink-0">{isExpanded ? '▾' : '▸'}</span>
                  <span
                    className={`truncate ${
                      catDisabled
                        ? 'line-through text-gray-400'
                        : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {cat.emoji} {cat.title}
                  </span>
                  <span className="text-xs text-gray-400 shrink-0">({cat.questions.length})</span>
                </button>
                <label className="flex items-center gap-1 text-xs shrink-0 text-gray-500 dark:text-gray-400">
                  <input
                    type="checkbox"
                    checked={!catDisabled}
                    onChange={() => onToggleCategoryDisabled(cat.id)}
                  />
                  Enabled
                </label>
              </div>
              {isExpanded && (
                <div className="border-t border-gray-100 dark:border-gray-800 divide-y divide-gray-50 dark:divide-gray-800">
                  {cat.questions.map((q) => {
                    const qDisabled = disabledQuestionSet.has(q.id)
                    return (
                      <div key={q.id} className="flex items-center gap-2 px-3 py-1.5">
                        <span
                          className={`flex-1 text-xs truncate ${
                            qDisabled ? 'line-through text-gray-300' : 'text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {q.critical && '🚩 '}
                          {q.text}
                        </span>
                        <input
                          type="checkbox"
                          checked={!qDisabled}
                          onChange={() => onToggleQuestionDisabled(q.id)}
                          className="shrink-0"
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function AddCategoryForm({
  onAddCategory,
}: {
  onAddCategory: (category: { title: string; emoji: string; description: string }) => void
}) {
  const [emoji, setEmoji] = useState('✨')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const submit = () => {
    if (!title.trim()) return
    onAddCategory({ emoji: emoji.trim() || '✨', title: title.trim(), description: description.trim() })
    setEmoji('✨')
    setTitle('')
    setDescription('')
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 space-y-3">
      <div className="font-medium text-gray-900 dark:text-gray-100">Add a journey (category)</div>
      <div className="flex gap-2">
        <input
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          placeholder="🎯"
          className="w-16 text-center rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-2 text-gray-900 dark:text-gray-100"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Journey title"
          className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
        />
      </div>
      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Short description (optional)"
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
      />
      <button
        disabled={!title.trim()}
        onClick={submit}
        className="w-full rounded-lg bg-rose-500 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white py-2 font-medium transition"
      >
        Add journey
      </button>
    </div>
  )
}

function AddQuestionForm({
  categories,
  onAddQuestion,
}: {
  categories: Category[]
  onAddQuestion: (categoryId: string, question: Question) => void
}) {
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '')
  const [text, setText] = useState('')
  const [type, setType] = useState<QuestionType>('slider')
  const [critical, setCritical] = useState(false)
  const [lowLabel, setLowLabel] = useState('')
  const [highLabel, setHighLabel] = useState('')

  const submit = () => {
    if (!categoryId || !text.trim()) return
    const question: Question = {
      id: makeId('q'),
      text: text.trim(),
      type,
      critical,
      ...(type === 'slider'
        ? { lowLabel: lowLabel.trim() || 'Low', highLabel: highLabel.trim() || 'High' }
        : {}),
    }
    onAddQuestion(categoryId, question)
    setText('')
    setCritical(false)
    setLowLabel('')
    setHighLabel('')
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 space-y-3">
      <div className="font-medium text-gray-900 dark:text-gray-100">Add a question</div>

      <select
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value)}
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.emoji} {c.title}
          </option>
        ))}
      </select>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Question text"
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
      />

      <div className="flex gap-4 text-sm text-gray-700 dark:text-gray-300">
        <label className="flex items-center gap-1.5">
          <input type="radio" checked={type === 'slider'} onChange={() => setType('slider')} />
          Slider
        </label>
        <label className="flex items-center gap-1.5">
          <input type="radio" checked={type === 'text'} onChange={() => setType('text')} />
          Text
        </label>
        <label className="flex items-center gap-1.5 ml-auto">
          <input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} />
          🚩 Critical
        </label>
      </div>

      {type === 'slider' && (
        <div className="flex gap-2">
          <input
            value={lowLabel}
            onChange={(e) => setLowLabel(e.target.value)}
            placeholder="Low label"
            className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
          />
          <input
            value={highLabel}
            onChange={(e) => setHighLabel(e.target.value)}
            placeholder="High label"
            className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
          />
        </div>
      )}

      <button
        disabled={!categoryId || !text.trim()}
        onClick={submit}
        className="w-full rounded-lg bg-rose-500 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white py-2 font-medium transition"
      >
        Add question
      </button>
    </div>
  )
}

function CustomContentList({
  categories,
  customContent,
  onDeleteCustomCategory,
  onDeleteCustomQuestion,
}: {
  categories: Category[]
  customContent: CustomContent
  onDeleteCustomCategory: (categoryId: string) => void
  onDeleteCustomQuestion: (categoryId: string, questionId: string) => void
}) {
  const customCategoryIds = new Set(customContent.categories.map((c) => c.id))
  const builtInEntries = Object.entries(customContent.extraQuestions).filter(
    ([categoryId, qs]) => qs.length > 0 && !customCategoryIds.has(categoryId),
  )

  if (customContent.categories.length === 0 && builtInEntries.length === 0) {
    return (
      <div className="text-center text-xs text-gray-400">No custom journeys or questions added yet.</div>
    )
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 space-y-4">
      <div className="font-medium text-gray-900 dark:text-gray-100">Your additions</div>

      {customContent.categories.map((cat) => (
        <div key={cat.id} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">
              {cat.emoji} {cat.title}
            </span>
            <button
              onClick={() => onDeleteCustomCategory(cat.id)}
              className="text-xs text-rose-500 hover:text-rose-600"
            >
              Delete journey
            </button>
          </div>
          {(customContent.extraQuestions[cat.id] ?? []).map((q) => (
            <div key={q.id} className="flex items-center justify-between text-sm gap-2 pl-4">
              <span className="truncate text-gray-600 dark:text-gray-300">{q.text}</span>
              <button
                onClick={() => onDeleteCustomQuestion(cat.id, q.id)}
                className="text-xs text-rose-500 hover:text-rose-600 shrink-0"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      ))}

      {builtInEntries.map(([categoryId, questions]) => {
        const category = categories.find((c) => c.id === categoryId)
        if (!category) return null
        return (
          <div key={categoryId} className="space-y-1.5">
            <div className="text-xs text-gray-400">
              {category.emoji} {category.title}
            </div>
            {questions.map((q) => (
              <div key={q.id} className="flex items-center justify-between text-sm gap-2">
                <span className="truncate">{q.text}</span>
                <button
                  onClick={() => onDeleteCustomQuestion(categoryId, q.id)}
                  className="text-xs text-rose-500 hover:text-rose-600 shrink-0"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
