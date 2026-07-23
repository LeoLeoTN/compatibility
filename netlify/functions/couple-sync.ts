import { getSupabase, mergeAnswers, mergeReflections, verifyPin } from './lib/couple-db'
import type {
  AnswersState,
  CoupleRow,
  CustomContent,
  DashboardResult,
  DisabledContent,
  MbtiResult,
  MbtiTypes,
  People,
  ReflectionsState,
} from './lib/couple-db'

interface SyncPatch {
  people?: People
  answers?: AnswersState
  reflections?: ReflectionsState
  customContent?: CustomContent
  disabledContent?: DisabledContent
  aiDashboard?: DashboardResult | null
  aiMbtiTypes?: MbtiTypes
  aiMbtiResult?: MbtiResult | null
}

interface SyncRequest {
  code: string
  pin: string
  patch: SyncPatch
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  let payload: SyncRequest
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid request body' }, 400)
  }

  const code = payload?.code?.trim().toUpperCase()
  const pin = payload?.pin?.trim()
  if (!code || !pin || !payload.patch) {
    return jsonResponse({ error: 'Missing code, PIN, or patch' }, 400)
  }

  let supabase: ReturnType<typeof getSupabase>
  try {
    supabase = getSupabase()
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server misconfigured' }, 500)
  }

  const { data: existing, error: fetchError } = await supabase
    .from('couples')
    .select('*')
    .eq('code', code)
    .maybeSingle<CoupleRow>()

  if (fetchError) {
    return jsonResponse({ error: 'Lookup failed', detail: fetchError.message }, 500)
  }
  if (!existing) {
    return jsonResponse({ error: 'No couple found with that code' }, 404)
  }
  if (!verifyPin(pin, existing.pin_hash, existing.pin_salt)) {
    return jsonResponse({ error: 'Incorrect PIN' }, 401)
  }

  const { patch } = payload
  const now = new Date().toISOString()
  const update: Record<string, unknown> = {}

  if (patch.people) {
    update.people = patch.people
    update.people_updated_at = now
  }
  if (patch.answers) {
    update.answers = mergeAnswers(existing.answers, patch.answers)
    update.answers_updated_at = now
  }
  if (patch.reflections) {
    update.reflections = mergeReflections(existing.reflections, patch.reflections)
    update.reflections_updated_at = now
  }
  if (patch.customContent) {
    update.custom_content = patch.customContent
    update.custom_content_updated_at = now
  }
  if (patch.disabledContent) {
    update.disabled_content = patch.disabledContent
    update.disabled_content_updated_at = now
  }
  // Whole-value last-write-wins, like customContent/disabledContent — the AI
  // analysis is generated once as a unit, not edited key-by-key, so there's
  // nothing to merge.
  if (patch.aiDashboard) {
    update.ai_dashboard = patch.aiDashboard
    update.ai_dashboard_updated_at = now
  }
  if (patch.aiMbtiTypes && Object.keys(patch.aiMbtiTypes).length > 0) {
    update.ai_mbti_types = patch.aiMbtiTypes
    update.ai_mbti_updated_at = now
  }
  if (patch.aiMbtiResult) {
    update.ai_mbti_result = patch.aiMbtiResult
    update.ai_mbti_updated_at = now
  }

  if (Object.keys(update).length === 0) {
    return jsonResponse({
      people: existing.people,
      answers: existing.answers,
      reflections: existing.reflections,
      customContent: existing.custom_content,
      disabledContent: existing.disabled_content,
      aiDashboard: existing.ai_dashboard,
      aiMbtiTypes: existing.ai_mbti_types,
      aiMbtiResult: existing.ai_mbti_result,
    })
  }

  const { data: updated, error: updateError } = await supabase
    .from('couples')
    .update(update)
    .eq('code', code)
    .select('*')
    .single<CoupleRow>()

  if (updateError || !updated) {
    return jsonResponse({ error: 'Failed to sync', detail: updateError?.message }, 500)
  }

  return jsonResponse({
    people: updated.people,
    answers: updated.answers,
    reflections: updated.reflections,
    customContent: updated.custom_content,
    disabledContent: updated.disabled_content,
    aiDashboard: updated.ai_dashboard,
    aiMbtiTypes: updated.ai_mbti_types,
    aiMbtiResult: updated.ai_mbti_result,
  })
}

export const config = { path: '/api/couple-sync' }
