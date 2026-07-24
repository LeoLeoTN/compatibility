import { useEffect, useMemo, useState } from 'react'
import type { AnswersState, Category, People, PersonKey, ReflectionsState } from '../types'
import type { DashboardResult, MbtiResult, MbtiTypes } from '../lib/analysisTypes'
import { MBTI_TYPES } from '../lib/analysisTypes'
import { buildAnalysisPayload } from '../lib/buildAnalysisPayload'
import { computeAnswersSignature } from '../lib/answersSignature'
import { requestAnalysis, requestMbtiAnalysis } from '../lib/api'
import { personStyles } from '../lib/personTheme'

interface Props {
  categories: Category[]
  answers: AnswersState
  reflections: ReflectionsState
  people: People
  dashboard: DashboardResult | null
  setDashboard: (value: DashboardResult | null) => void
  mbtiTypes: MbtiTypes
  setMbtiTypes: (value: MbtiTypes) => void
  mbtiResult: MbtiResult | null
  setMbtiResult: (value: MbtiResult | null) => void
  onBack: () => void
}

type FetchStatus = 'loading' | 'done' | 'error'

export function AnalysisView({
  categories,
  answers,
  reflections,
  people,
  dashboard,
  setDashboard,
  mbtiTypes,
  setMbtiTypes,
  mbtiResult,
  setMbtiResult,
  onBack,
}: Props) {
  // Recomputed from the current answers on every render, but answers can't
  // change while this screen is mounted (answering happens on other screens),
  // so it's stable for the lifetime of a single visit here.
  const currentAnswersSignature = useMemo(() => computeAnswersSignature(answers), [answers])
  const isDashboardStale = (d: DashboardResult | null) => !d || d.sourceAnswersSignature !== currentAnswersSignature

  const [status, setStatus] = useState<FetchStatus>(
    dashboard && !isDashboardStale(dashboard) ? 'done' : 'loading',
  )
  const [error, setError] = useState('')
  const [regenerateKey, setRegenerateKey] = useState(0)

  const [mbtiStatus, setMbtiStatus] = useState<'idle' | 'loading' | 'done' | 'error'>(
    mbtiResult ? 'done' : 'idle',
  )
  const [mbtiError, setMbtiError] = useState('')
  const [editingMbti, setEditingMbti] = useState(!mbtiResult)
  const [draftA, setDraftA] = useState(mbtiTypes.a ?? '')
  const [draftB, setDraftB] = useState(mbtiTypes.b ?? '')

  useEffect(() => {
    if (regenerateKey === 0 && dashboard && !isDashboardStale(dashboard)) return
    let cancelled = false
    setStatus('loading')
    requestAnalysis(buildAnalysisPayload(categories, answers, reflections, people))
      .then((result) => {
        if (cancelled) return
        setDashboard({ ...result, sourceAnswersSignature: currentAnswersSignature })
        setStatus('done')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Something went wrong')
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regenerateKey])

  const handleRegenerate = () => {
    setDashboard(null)
    setRegenerateKey((k) => k + 1)
  }

  const submitMbti = () => {
    if (!draftA || !draftB) return
    setMbtiTypes({ a: draftA, b: draftB })
    setMbtiStatus('loading')
    requestMbtiAnalysis({
      ...buildAnalysisPayload(categories, answers, reflections, people),
      mbti: { a: draftA, b: draftB },
      priorHeadline: dashboard?.headline,
    })
      .then((result) => {
        setMbtiResult(result)
        setMbtiStatus('done')
        setEditingMbti(false)
      })
      .catch((err) => {
        setMbtiError(err instanceof Error ? err.message : 'Something went wrong')
        setMbtiStatus('error')
      })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950 px-4 py-6">
      <div className="max-w-md mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            ← Home
          </button>
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
            🧠 AI Compatibility Analysis
          </div>
        </div>

        {status === 'loading' && (
          <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-8 text-center space-y-3">
            <div className="text-3xl animate-pulse">🧠</div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Reading through {people.a} &amp; {people.b}'s answers and writing the analysis...
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-rose-200 dark:border-rose-900 p-5 space-y-3 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
            <button
              onClick={() => setRegenerateKey((k) => k + 1)}
              className="text-sm text-gray-500 dark:text-gray-400 underline"
            >
              Try again
            </button>
          </div>
        )}

        {status === 'done' && dashboard && (
          <>
            <div className="rounded-2xl bg-gradient-to-r from-violet-500 to-rose-500 text-white p-5 text-center">
              <div dir="auto" className="text-sm font-medium leading-relaxed">
                {dashboard.headline}
              </div>
            </div>

            <InsightCard icon="🌟" title="What stood out" tone="violet" items={dashboard.standoutMoments} />
            <InsightCard icon="💪" title="Strengths" tone="emerald" items={dashboard.strengths} />
            <InsightCard icon="⚠️" title="Weaknesses" tone="rose" items={dashboard.weaknesses} />
            <InsightCard icon="🎯" title="Areas to improve" tone="amber" items={dashboard.areasToImprove} />
            <InsightCard icon="🔭" title="Blind spots" tone="sky" items={dashboard.blindSpots} />

            {(dashboard.lovableAboutA.length > 0 || dashboard.lovableAboutB.length > 0) && (
              <div className="grid grid-cols-2 gap-3">
                <PersonInsightCard
                  person="a"
                  icon="💕"
                  heading={`Loves about ${people.a}`}
                  items={dashboard.lovableAboutA}
                />
                <PersonInsightCard
                  person="b"
                  icon="💕"
                  heading={`Loves about ${people.b}`}
                  items={dashboard.lovableAboutB}
                />
              </div>
            )}

            {(dashboard.frictionAboutA.length > 0 || dashboard.frictionAboutB.length > 0) && (
              <div className="grid grid-cols-2 gap-3">
                <PersonInsightCard
                  person="a"
                  icon="⚡"
                  heading={`May frustrate re: ${people.a}`}
                  items={dashboard.frictionAboutA}
                />
                <PersonInsightCard
                  person="b"
                  icon="⚡"
                  heading={`May frustrate re: ${people.b}`}
                  items={dashboard.frictionAboutB}
                />
              </div>
            )}

            <CollapsibleText title="📖 Read the full analysis" text={dashboard.fullAnalysis} />

            <div className="text-center">
              <button
                onClick={handleRegenerate}
                className="text-xs text-gray-300 dark:text-gray-600 hover:text-gray-400 dark:hover:text-gray-500"
              >
                🔄 Regenerate analysis
              </button>
            </div>

            <div className="border-t border-gray-200 dark:border-gray-800 pt-4 space-y-4">
              <div className="text-center space-y-1">
                <div className="text-2xl">🧬</div>
                <div className="font-semibold text-gray-900 dark:text-gray-100">
                  Add MBTI types for deeper insight
                </div>
                <p className="text-xs text-gray-400">
                  Adds a personality-informed layer on top of the analysis above.
                </p>
              </div>

              {editingMbti && (
                <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4 space-y-3">
                  <MbtiSelect label={`${people.a}'s type`} value={draftA} onChange={setDraftA} />
                  <MbtiSelect label={`${people.b}'s type`} value={draftB} onChange={setDraftB} />

                  {mbtiStatus === 'error' && (
                    <p className="text-sm text-rose-600 dark:text-rose-400">{mbtiError}</p>
                  )}

                  <button
                    disabled={!draftA || !draftB || mbtiStatus === 'loading'}
                    onClick={submitMbti}
                    className="w-full rounded-lg bg-gradient-to-r from-violet-500 to-rose-500 disabled:from-gray-300 disabled:to-gray-300 dark:disabled:from-gray-700 dark:disabled:to-gray-700 text-white py-2.5 font-medium transition"
                  >
                    {mbtiStatus === 'loading' ? 'Analyzing...' : 'Unlock MBTI insights'}
                  </button>
                </div>
              )}

              {mbtiStatus === 'done' && mbtiResult && !editingMbti && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-r from-violet-500 to-rose-500 text-white p-5 text-center">
                    <div dir="auto" className="text-sm font-medium leading-relaxed">
                      {mbtiResult.pairingHeadline}
                    </div>
                  </div>

                  <InsightCard icon="💪" title="MBTI strengths" tone="emerald" items={mbtiResult.mbtiStrengths} />
                  <InsightCard
                    icon="⚡"
                    title="MBTI friction points"
                    tone="rose"
                    items={mbtiResult.mbtiFrictionPoints}
                  />
                  <InsightCard
                    icon="💬"
                    title="Communication tips"
                    tone="sky"
                    items={mbtiResult.communicationTips}
                  />
                  <InsightCard icon="🌱" title="Growth areas" tone="amber" items={mbtiResult.growthAreas} />

                  <CollapsibleText
                    title="📖 Read the full MBTI analysis"
                    text={mbtiResult.fullMbtiAnalysis}
                  />

                  <div className="text-center">
                    <button
                      onClick={() => setEditingMbti(true)}
                      className="text-xs text-gray-300 dark:text-gray-600 hover:text-gray-400 dark:hover:text-gray-500"
                    >
                      Edit MBTI types
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const TONE_STYLES: Record<'emerald' | 'rose' | 'amber' | 'sky' | 'violet', { chipBg: string; text: string }> = {
  emerald: { chipBg: 'bg-emerald-50 dark:bg-emerald-950', text: 'text-emerald-700 dark:text-emerald-400' },
  rose: { chipBg: 'bg-rose-50 dark:bg-rose-950', text: 'text-rose-700 dark:text-rose-400' },
  amber: { chipBg: 'bg-amber-50 dark:bg-amber-950', text: 'text-amber-700 dark:text-amber-400' },
  sky: { chipBg: 'bg-sky-50 dark:bg-sky-950', text: 'text-sky-700 dark:text-sky-400' },
  violet: { chipBg: 'bg-violet-50 dark:bg-violet-950', text: 'text-violet-700 dark:text-violet-400' },
}

function InsightCard({
  icon,
  title,
  items,
  tone,
}: {
  icon: string
  title: string
  items: string[]
  tone: keyof typeof TONE_STYLES
}) {
  if (!items || items.length === 0) return null
  const style = TONE_STYLES[tone]
  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4">
      <div
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium mb-3 ${style.chipBg} ${style.text}`}
      >
        <span>{icon}</span>
        <span>{title}</span>
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} dir="auto" className="text-sm text-gray-700 dark:text-gray-300 flex gap-2">
            <span className={`shrink-0 ${style.text}`}>•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PersonInsightCard({
  person,
  icon,
  heading,
  items,
}: {
  person: PersonKey
  icon: string
  heading: string
  items: string[]
}) {
  if (!items || items.length === 0) return null
  const style = personStyles[person]
  return (
    <div className={`rounded-2xl border ${style.cardBorder} ${style.chipBg} p-3`}>
      <div dir="ltr" className={`text-xs font-medium mb-2 ${style.text}`}>
        {icon} {heading}
      </div>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} dir="auto" className="text-xs text-gray-700 dark:text-gray-300">
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CollapsibleText({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-2xl bg-white dark:bg-gray-900 shadow-sm border border-gray-100 dark:border-gray-800 p-4">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
      >
        <span>{title}</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div
          dir="auto"
          className="mt-3 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed"
        >
          {text}
        </div>
      )}
    </div>
  )
}

function MbtiSelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div>
      <label className="text-xs text-gray-500 dark:text-gray-400">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
      >
        <option value="">Select type...</option>
        {MBTI_TYPES.map((t) => (
          <option key={t.code} value={t.code}>
            {t.code} — {t.name}
          </option>
        ))}
      </select>
    </div>
  )
}
