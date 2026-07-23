import { useState } from 'react'
import type { AnswersState, People, ReflectionsState } from '../types'
import type { CustomContent, DisabledContent } from '../lib/customContent'
import type { DashboardResult, MbtiResult, MbtiTypes } from '../lib/analysisTypes'
import { createCouple, loginCouple } from '../lib/coupleSync'
import type { CoupleLinkResult } from '../lib/coupleSync'

interface Props {
  initialPeople?: People
  answers: AnswersState
  reflections: ReflectionsState
  customContent: CustomContent
  disabledContent: DisabledContent
  dashboard: DashboardResult | null
  mbtiTypes: MbtiTypes
  mbtiResult: MbtiResult | null
  onLinked: (result: CoupleLinkResult) => void
  onSkipCloud?: () => void
}

export function PeopleSetup({
  initialPeople,
  answers,
  reflections,
  customContent,
  disabledContent,
  dashboard,
  mbtiTypes,
  mbtiResult,
  onLinked,
  onSkipCloud,
}: Props) {
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [a, setA] = useState(initialPeople?.a ?? '')
  const [b, setB] = useState(initialPeople?.b ?? '')
  const [pin, setPin] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [createdResult, setCreatedResult] = useState<CoupleLinkResult | null>(null)
  const [copied, setCopied] = useState(false)

  const canSubmit =
    mode === 'create' ? a.trim() && b.trim() && pin.trim() : code.trim() && pin.trim()

  const submit = async () => {
    if (!canSubmit || busy) return
    setError('')
    setBusy(true)
    try {
      if (mode === 'create') {
        const result = await createCouple({
          people: { a: a.trim(), b: b.trim() },
          pin: pin.trim(),
          answers,
          reflections,
          customContent,
          disabledContent,
          aiDashboard: dashboard,
          aiMbtiTypes: mbtiTypes,
          aiMbtiResult: mbtiResult,
        })
        // Show the generated code before continuing — it only ever appears
        // this once, so the partner needs a chance to copy it down.
        setCreatedResult(result)
      } else {
        const result = await loginCouple(code.trim().toUpperCase(), pin.trim())
        onLinked(result)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  if (createdResult) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="text-5xl">🎉</div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Your couple code</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Share this code and your PIN with your partner so they can join from any device. You can
            always find it again later from the admin screen.
          </p>
          <div className="rounded-xl border-2 border-dashed border-rose-300 dark:border-rose-800 bg-white dark:bg-gray-900 py-4">
            <div className="text-3xl font-bold tracking-widest text-rose-600 dark:text-rose-400">
              {createdResult.session.code}
            </div>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(createdResult.session.code).then(() => {
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
              })
            }}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 py-2 font-medium transition"
          >
            {copied ? 'Copied!' : 'Copy code'}
          </button>
          <button
            onClick={() => onLinked(createdResult)}
            className="w-full rounded-lg bg-rose-500 text-white py-2.5 font-medium transition"
          >
            Continue
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-rose-50 to-white dark:from-gray-900 dark:to-gray-950">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="text-5xl">🧭</div>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Marriage Compass</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          {mode === 'create'
            ? 'Create a shared PIN so both of you can pick up your answers from any device.'
            : "Enter the couple code and PIN to load your shared answers on this device."}
        </p>

        <div className="flex rounded-lg border border-gray-300 dark:border-gray-700 overflow-hidden text-sm font-medium">
          <button
            onClick={() => setMode('create')}
            className={`flex-1 py-2 transition ${
              mode === 'create'
                ? 'bg-rose-500 text-white'
                : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400'
            }`}
          >
            Start new
          </button>
          <button
            onClick={() => setMode('join')}
            className={`flex-1 py-2 transition ${
              mode === 'join'
                ? 'bg-rose-500 text-white'
                : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400'
            }`}
          >
            Join with code
          </button>
        </div>

        <div className="space-y-3 text-left">
          {mode === 'create' ? (
            <>
              <div>
                <label className="text-sm font-medium text-rose-600 dark:text-rose-400">Partner 1</label>
                <input
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
                  value={a}
                  onChange={(e) => setA(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-violet-600 dark:text-violet-400">Partner 2</label>
                <input
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-gray-100"
                  value={b}
                  onChange={(e) => setB(e.target.value)}
                  placeholder="Their name"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Choose a PIN</label>
                <input
                  type="password"
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-center text-gray-900 dark:text-gray-100"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="e.g. 4-digit PIN"
                />
                <p className="mt-1 text-xs text-gray-400">
                  Share this PIN and the code you'll get next with your partner so they can join.
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Couple code</label>
                <input
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-center uppercase tracking-widest text-gray-900 dark:text-gray-100"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ABC123"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">PIN</label>
                <input
                  type="password"
                  className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-center text-gray-900 dark:text-gray-100"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter the shared PIN"
                />
              </div>
            </>
          )}
        </div>

        {error && <p className="text-sm text-rose-500">{error}</p>}

        <button
          disabled={!canSubmit || busy}
          onClick={submit}
          className="w-full rounded-lg bg-rose-500 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white py-2.5 font-medium transition"
        >
          {busy ? 'Please wait…' : mode === 'create' ? 'Create & continue' : 'Join'}
        </button>

        {onSkipCloud && (
          <button
            onClick={onSkipCloud}
            className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            Continue without cloud sync for now
          </button>
        )}
      </div>
    </div>
  )
}
