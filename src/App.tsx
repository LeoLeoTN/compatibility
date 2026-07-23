import { useLocalStorage } from './lib/storage'
import type { AnswersState, People, PersonKey, Question, ReflectionsState } from './types'
import { categories as builtInCategories } from './data/categories'
import { applyDisabled, EMPTY_CUSTOM_CONTENT, EMPTY_DISABLED_CONTENT, makeId, mergeCategories } from './lib/customContent'
import type { CustomContent, DisabledContent } from './lib/customContent'
import { loginCouple, syncCouple } from './lib/coupleSync'
import type { CoupleLinkResult, CoupleSession } from './lib/coupleSync'
import type { DashboardResult, MbtiResult, MbtiTypes } from './lib/analysisTypes'
import { PeopleSetup } from './components/PeopleSetup'
import { Home } from './components/Home'
import { CategoryView } from './components/CategoryView'
import { AdminPanel } from './components/AdminPanel'
import { AnalysisView } from './components/AnalysisView'
import { useEffect, useState } from 'react'

const EMPTY_ANSWERS: AnswersState = { a: {}, b: {} }
const SYNC_DEBOUNCE_MS = 800

function App() {
  const [people, setPeople] = useLocalStorage<People | null>('mc_people', null)
  const [answers, setAnswers] = useLocalStorage<AnswersState>('mc_answers', EMPTY_ANSWERS)
  const [reflections, setReflections] = useLocalStorage<ReflectionsState>('mc_reflections', {})
  const [customContent, setCustomContent] = useLocalStorage<CustomContent>(
    'mc_custom_content',
    EMPTY_CUSTOM_CONTENT,
  )
  const [disabledContent, setDisabledContent] = useLocalStorage<DisabledContent>(
    'mc_disabled_content',
    EMPTY_DISABLED_CONTENT,
  )
  const [dashboard, setDashboard] = useLocalStorage<DashboardResult | null>('mc_ai_dashboard', null)
  const [mbtiTypes, setMbtiTypes] = useLocalStorage<MbtiTypes>('mc_ai_mbti_types', {})
  const [mbtiResult, setMbtiResult] = useLocalStorage<MbtiResult | null>('mc_ai_mbti_result', null)
  const [coupleSession, setCoupleSession] = useLocalStorage<CoupleSession | null>('mc_couple', null)
  const [cloudSkipped, setCloudSkipped] = useState(false)
  const [hasLoadedCloudState, setHasLoadedCloudState] = useState(false)
  const [view, setView] = useState<
    | { screen: 'home' }
    | { screen: 'category'; id: string }
    | { screen: 'admin' }
    | { screen: 'analysis' }
  >({ screen: 'home' })

  // Pull the couple's cloud state before allowing any outgoing sync — otherwise
  // a sync tick firing on the default/empty state would overwrite the cloud row.
  useEffect(() => {
    if (!coupleSession) {
      setHasLoadedCloudState(true)
      return
    }
    let cancelled = false
    loginCouple(coupleSession.code, coupleSession.pin)
      .then(({ state }) => {
        if (cancelled) return
        setPeople(state.people)
        setAnswers(state.answers)
        setReflections(state.reflections)
        setCustomContent(state.customContent)
        setDisabledContent(state.disabledContent)
        setDashboard(state.aiDashboard)
        setMbtiTypes(state.aiMbtiTypes)
        setMbtiResult(state.aiMbtiResult)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHasLoadedCloudState(true)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!coupleSession || !hasLoadedCloudState || !people) return
    const timer = setTimeout(() => {
      syncCouple(coupleSession, {
        people,
        answers,
        reflections,
        customContent,
        disabledContent,
        aiDashboard: dashboard,
        aiMbtiTypes: mbtiTypes,
        aiMbtiResult: mbtiResult,
      })
        .then((state) => {
          if (JSON.stringify(state.answers) !== JSON.stringify(answers)) setAnswers(state.answers)
          if (JSON.stringify(state.reflections) !== JSON.stringify(reflections)) setReflections(state.reflections)
          if (JSON.stringify(state.aiDashboard) !== JSON.stringify(dashboard)) setDashboard(state.aiDashboard)
          if (JSON.stringify(state.aiMbtiTypes) !== JSON.stringify(mbtiTypes)) setMbtiTypes(state.aiMbtiTypes)
          if (JSON.stringify(state.aiMbtiResult) !== JSON.stringify(mbtiResult)) setMbtiResult(state.aiMbtiResult)
        })
        .catch(() => {})
    }, SYNC_DEBOUNCE_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    coupleSession,
    hasLoadedCloudState,
    people,
    answers,
    reflections,
    customContent,
    disabledContent,
    dashboard,
    mbtiTypes,
    mbtiResult,
  ])

  // Flush on tab close/hide so edits made just before closing aren't lost to the debounce.
  useEffect(() => {
    if (!coupleSession || !hasLoadedCloudState || !people) return
    const flush = () => {
      syncCouple(
        coupleSession,
        {
          people,
          answers,
          reflections,
          customContent,
          disabledContent,
          aiDashboard: dashboard,
          aiMbtiTypes: mbtiTypes,
          aiMbtiResult: mbtiResult,
        },
        true,
      ).catch(() => {})
    }
    document.addEventListener('pagehide', flush)
    return () => document.removeEventListener('pagehide', flush)
  }, [
    coupleSession,
    hasLoadedCloudState,
    people,
    answers,
    reflections,
    customContent,
    disabledContent,
    dashboard,
    mbtiTypes,
    mbtiResult,
  ])

  const allCategories = mergeCategories(builtInCategories, customContent)
  const categories = applyDisabled(allCategories, disabledContent)

  const applyLinkResult = ({ session, state }: CoupleLinkResult) => {
    setCoupleSession(session)
    setPeople(state.people)
    setAnswers(state.answers)
    setReflections(state.reflections)
    setCustomContent(state.customContent)
    setDisabledContent(state.disabledContent)
    setDashboard(state.aiDashboard)
    setMbtiTypes(state.aiMbtiTypes)
    setMbtiResult(state.aiMbtiResult)
    setHasLoadedCloudState(true)
  }

  if (!people) {
    return (
      <PeopleSetup
        answers={answers}
        reflections={reflections}
        customContent={customContent}
        disabledContent={disabledContent}
        dashboard={dashboard}
        mbtiTypes={mbtiTypes}
        mbtiResult={mbtiResult}
        onLinked={applyLinkResult}
      />
    )
  }

  if (!coupleSession && !cloudSkipped) {
    return (
      <PeopleSetup
        initialPeople={people}
        answers={answers}
        reflections={reflections}
        customContent={customContent}
        disabledContent={disabledContent}
        dashboard={dashboard}
        mbtiTypes={mbtiTypes}
        mbtiResult={mbtiResult}
        onLinked={applyLinkResult}
        onSkipCloud={() => setCloudSkipped(true)}
      />
    )
  }

  const handleAnswer = (person: PersonKey, questionId: string, value: number | string) => {
    setAnswers((prev) => ({
      ...prev,
      [person]: { ...prev[person], [questionId]: { value, updatedAt: Date.now() } },
    }))
  }

  const handleSaveReflection = (categoryId: string, text: string) => {
    setReflections((prev) => ({ ...prev, [categoryId]: { text, updatedAt: Date.now() } }))
  }

  const handleAddCategory = (category: { title: string; emoji: string; description: string }) => {
    setCustomContent((prev) => ({
      ...prev,
      categories: [...prev.categories, { id: makeId('cat'), questions: [], ...category }],
    }))
  }

  const handleAddQuestion = (categoryId: string, question: Question) => {
    setCustomContent((prev) => ({
      ...prev,
      extraQuestions: {
        ...prev.extraQuestions,
        [categoryId]: [...(prev.extraQuestions[categoryId] ?? []), question],
      },
    }))
  }

  const handleDeleteCustomCategory = (categoryId: string) => {
    setCustomContent((prev) => ({
      categories: prev.categories.filter((c) => c.id !== categoryId),
      extraQuestions: Object.fromEntries(
        Object.entries(prev.extraQuestions).filter(([id]) => id !== categoryId),
      ),
    }))
  }

  const handleDeleteCustomQuestion = (categoryId: string, questionId: string) => {
    setCustomContent((prev) => ({
      ...prev,
      extraQuestions: {
        ...prev.extraQuestions,
        [categoryId]: (prev.extraQuestions[categoryId] ?? []).filter((q) => q.id !== questionId),
      },
    }))
  }

  const handleToggleCategoryDisabled = (categoryId: string) => {
    setDisabledContent((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(categoryId)
        ? prev.categoryIds.filter((id) => id !== categoryId)
        : [...prev.categoryIds, categoryId],
    }))
  }

  const handleToggleQuestionDisabled = (questionId: string) => {
    setDisabledContent((prev) => ({
      ...prev,
      questionIds: prev.questionIds.includes(questionId)
        ? prev.questionIds.filter((id) => id !== questionId)
        : [...prev.questionIds, questionId],
    }))
  }

  if (view.screen === 'analysis') {
    return (
      <AnalysisView
        categories={categories}
        answers={answers}
        reflections={reflections}
        people={people}
        dashboard={dashboard}
        setDashboard={setDashboard}
        mbtiTypes={mbtiTypes}
        setMbtiTypes={setMbtiTypes}
        mbtiResult={mbtiResult}
        setMbtiResult={setMbtiResult}
        onBack={() => setView({ screen: 'home' })}
      />
    )
  }

  if (view.screen === 'admin') {
    return (
      <AdminPanel
        allCategories={allCategories}
        disabledContent={disabledContent}
        customContent={customContent}
        coupleCode={coupleSession?.code}
        onAddCategory={handleAddCategory}
        onAddQuestion={handleAddQuestion}
        onDeleteCustomCategory={handleDeleteCustomCategory}
        onDeleteCustomQuestion={handleDeleteCustomQuestion}
        onToggleCategoryDisabled={handleToggleCategoryDisabled}
        onToggleQuestionDisabled={handleToggleQuestionDisabled}
        onBack={() => setView({ screen: 'home' })}
      />
    )
  }

  if (view.screen === 'category') {
    const category = categories.find((c) => c.id === view.id)!
    return (
      <CategoryView
        key={category.id}
        categories={categories}
        category={category}
        answers={answers}
        people={people}
        reflections={reflections}
        onAnswer={handleAnswer}
        onSaveReflection={handleSaveReflection}
        onBack={() => setView({ screen: 'home' })}
        onNavigateCategory={(id) => setView({ screen: 'category', id })}
      />
    )
  }

  return (
    <Home
      categories={categories}
      answers={answers}
      people={people}
      onOpenCategory={(id) => setView({ screen: 'category', id })}
      onOpenAdmin={() => setView({ screen: 'admin' })}
      onOpenAnalysis={() => setView({ screen: 'analysis' })}
    />
  )
}

export default App
