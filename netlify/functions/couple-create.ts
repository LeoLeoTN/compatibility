import {
  EMPTY_ANSWERS,
  EMPTY_CUSTOM_CONTENT,
  EMPTY_DISABLED_CONTENT,
  EMPTY_MBTI_TYPES,
  EMPTY_REFLECTIONS,
  generateCode,
  getSupabase,
  hashPin,
} from './lib/couple-db'
import type {
  AnswersState,
  CustomContent,
  DashboardResult,
  DisabledContent,
  MbtiResult,
  MbtiTypes,
  People,
  ReflectionsState,
} from './lib/couple-db'

interface CreateRequest {
  people: People
  pin: string
  answers?: AnswersState
  reflections?: ReflectionsState
  customContent?: CustomContent
  disabledContent?: DisabledContent
  aiDashboard?: DashboardResult | null
  aiMbtiTypes?: MbtiTypes
  aiMbtiResult?: MbtiResult | null
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

const UNIQUE_VIOLATION = '23505'
const MAX_CODE_ATTEMPTS = 5

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  let payload: CreateRequest
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid request body' }, 400)
  }

  if (!payload?.people?.a?.trim() || !payload?.people?.b?.trim() || !payload?.pin?.trim()) {
    return jsonResponse({ error: 'Missing names or PIN' }, 400)
  }

  let supabase: ReturnType<typeof getSupabase>
  try {
    supabase = getSupabase()
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server misconfigured' }, 500)
  }

  const { hash, salt } = hashPin(payload.pin.trim())

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateCode()
    const { data, error } = await supabase
      .from('couples')
      .insert({
        code,
        pin_hash: hash,
        pin_salt: salt,
        people: payload.people,
        answers: payload.answers ?? EMPTY_ANSWERS,
        reflections: payload.reflections ?? EMPTY_REFLECTIONS,
        custom_content: payload.customContent ?? EMPTY_CUSTOM_CONTENT,
        disabled_content: payload.disabledContent ?? EMPTY_DISABLED_CONTENT,
        ai_dashboard: payload.aiDashboard ?? null,
        ai_mbti_types: payload.aiMbtiTypes ?? EMPTY_MBTI_TYPES,
        ai_mbti_result: payload.aiMbtiResult ?? null,
      })
      .select('code')
      .single()

    if (!error && data) {
      return jsonResponse({ code: data.code })
    }
    if (error?.code !== UNIQUE_VIOLATION) {
      return jsonResponse({ error: 'Failed to create couple', detail: error?.message }, 500)
    }
  }

  return jsonResponse({ error: 'Could not generate a unique code, please try again' }, 500)
}

export const config = { path: '/api/couple-create' }
