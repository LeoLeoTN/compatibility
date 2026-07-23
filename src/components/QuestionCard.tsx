import { useState } from 'react'
import type { AnswersState, People, PersonKey, Question } from '../types'
import { CRITICAL_DIFF_THRESHOLD } from '../lib/scoring'
import { personStyles } from '../lib/personTheme'

interface Props {
  question: Question
  answers: AnswersState
  people: People
  onAnswer: (person: PersonKey, questionId: string, value: number | string) => void
}

export function QuestionCard({ question, answers, people, onAnswer }: Props) {
  const aAnswer = answers.a[question.id]
  const bAnswer = answers.b[question.id]
  const [handoffDone, setHandoffDone] = useState(false)
  const [draft, setDraft] = useState<string>(question.type === 'slider' ? '5' : '')

  const bothAnswered = aAnswer !== undefined && bAnswer !== undefined

  if (bothAnswered) {
    if (question.type === 'slider') {
      const aVal = Number(aAnswer.value)
      const bVal = Number(bAnswer.value)
      const diff = Math.abs(aVal - bVal)
      const flagged = question.critical && diff >= CRITICAL_DIFF_THRESHOLD
      return (
        <div className="space-y-4">
          <QuestionPrompt question={question} />
          <div className="grid grid-cols-2 gap-3">
            <PersonSliderResult person="a" name={people.a} value={aVal} question={question} />
            <PersonSliderResult person="b" name={people.b} value={bVal} question={question} />
          </div>
          <div
            dir="ltr"
            className={`text-sm text-center rounded-lg py-2 font-medium ${
              flagged
                ? 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                : diff <= 2
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
            }`}
          >
            {flagged
              ? '🚩 Critical question, worth talking through together'
              : diff === 0
                ? '🎯 Exact match'
                : diff <= 2
                  ? 'Small difference'
                  : 'Worth discussing'}
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <QuestionPrompt question={question} />
        <div className="space-y-3">
          <PersonTextResult person="a" name={people.a} value={String(aAnswer.value)} />
          <PersonTextResult person="b" name={people.b} value={String(bAnswer.value)} />
        </div>
      </div>
    )
  }

  const currentPerson: PersonKey = aAnswer === undefined ? 'a' : 'b'
  const currentName = currentPerson === 'a' ? people.a : people.b
  const style = personStyles[currentPerson]

  if (currentPerson === 'b' && !handoffDone) {
    return (
      <div className="space-y-6 text-center py-8">
        <div className="text-3xl">🤝</div>
        <p dir="ltr" className="text-gray-600 dark:text-gray-300">
          Pass the device to <span className={`font-semibold ${style.text}`}>{people.b}</span>.
        </p>
        <button
          dir="ltr"
          onClick={() => setHandoffDone(true)}
          className={`rounded-lg ${style.button} text-white px-5 py-2.5 font-medium transition`}
        >
          I'm {people.b}, continue
        </button>
      </div>
    )
  }

  const submit = () => {
    const value = question.type === 'slider' ? Number(draft) : draft
    onAnswer(currentPerson, question.id, value)
    setHandoffDone(false)
    setDraft(question.type === 'slider' ? '5' : '')
  }

  return (
    <div className="space-y-5">
      <QuestionPrompt question={question} />
      <div dir="ltr" className="text-sm text-gray-500 dark:text-gray-400 text-center">
        Your turn, <span className={`font-semibold ${style.text}`}>{currentName}</span>
      </div>

      {question.type === 'slider' ? (
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={10}
            step={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={`w-full ${style.accent}`}
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>{question.lowLabel}</span>
            <span className={`font-semibold ${style.text}`}>{draft}</span>
            <span>{question.highLabel}</span>
          </div>
        </div>
      ) : (
        <textarea
          dir="auto"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={4}
          placeholder="Type your answer..."
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
        />
      )}

      <button
        dir="ltr"
        disabled={question.type === 'text' && !draft.trim()}
        onClick={submit}
        className={`w-full rounded-lg ${style.button} disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white py-2.5 font-medium transition`}
      >
        Save answer
      </button>
    </div>
  )
}

function QuestionPrompt({ question }: { question: Question }) {
  return (
    <div className="flex items-start gap-2">
      {question.critical && <span title="Critical / dealbreaker question">🚩</span>}
      <p className="text-lg font-medium text-gray-900 dark:text-gray-100">{question.text}</p>
    </div>
  )
}

function PersonSliderResult({
  person,
  name,
  value,
  question,
}: {
  person: PersonKey
  name: string
  value: number
  question: Question
}) {
  const style = personStyles[person]
  return (
    <div className={`rounded-lg border ${style.cardBorder} ${style.chipBg} p-3 text-center`}>
      <div dir="ltr" className={`text-xs font-medium ${style.text}`}>
        {name}
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</div>
      <div className="text-[11px] text-gray-400 mt-1">
        {value <= 3 ? question.lowLabel : value >= 7 ? question.highLabel : 'In between'}
      </div>
    </div>
  )
}

function PersonTextResult({ person, name, value }: { person: PersonKey; name: string; value: string }) {
  const style = personStyles[person]
  return (
    <div className={`rounded-lg border ${style.cardBorder} ${style.chipBg} p-3`}>
      <div dir="ltr" className={`text-xs font-medium mb-1 ${style.text}`}>
        {name}
      </div>
      <div dir="auto" className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
        {value}
      </div>
    </div>
  )
}
