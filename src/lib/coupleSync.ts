import type { AnswersState, People, ReflectionsState } from '../types'
import type { CustomContent, DisabledContent } from './customContent'
import type { DashboardResult, MbtiResult, MbtiTypes } from './analysisTypes'

export interface CoupleSession {
  code: string
  pin: string
}

export interface CoupleState {
  people: People
  answers: AnswersState
  reflections: ReflectionsState
  customContent: CustomContent
  disabledContent: DisabledContent
  aiDashboard: DashboardResult | null
  aiMbtiTypes: MbtiTypes
  aiMbtiResult: MbtiResult | null
}

export interface CoupleLinkResult {
  session: CoupleSession
  state: CoupleState
}

async function postJson<T>(url: string, payload: unknown, keepalive = false): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive,
  })
  const raw = await res.text()
  let data: { error?: string } & Record<string, unknown>
  try {
    data = raw ? JSON.parse(raw) : {}
  } catch {
    throw new Error(`Request failed (${res.status})`)
  }
  if (!res.ok) {
    throw new Error(data.error || 'Request failed')
  }
  return data as T
}

export async function createCouple(payload: {
  people: People
  pin: string
  answers: AnswersState
  reflections: ReflectionsState
  customContent: CustomContent
  disabledContent: DisabledContent
  aiDashboard: DashboardResult | null
  aiMbtiTypes: MbtiTypes
  aiMbtiResult: MbtiResult | null
}): Promise<CoupleLinkResult> {
  const { code } = await postJson<{ code: string }>('/api/couple-create', payload)
  return {
    session: { code, pin: payload.pin },
    state: {
      people: payload.people,
      answers: payload.answers,
      reflections: payload.reflections,
      customContent: payload.customContent,
      disabledContent: payload.disabledContent,
      aiDashboard: payload.aiDashboard,
      aiMbtiTypes: payload.aiMbtiTypes,
      aiMbtiResult: payload.aiMbtiResult,
    },
  }
}

export async function loginCouple(code: string, pin: string): Promise<CoupleLinkResult> {
  const state = await postJson<CoupleState>('/api/couple-login', { code, pin })
  return { session: { code, pin }, state }
}

export async function syncCouple(
  session: CoupleSession,
  patch: Partial<CoupleState>,
  keepalive = false,
): Promise<CoupleState> {
  return postJson<CoupleState>('/api/couple-sync', { code: session.code, pin: session.pin, patch }, keepalive)
}
